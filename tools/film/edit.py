"""Cuts the demo video from single lens frames and rebuilds its soundtrack from the lens's own cues.
edit.py cut.json frames_dir log.txt out.mp4 [--draft]"""
import json, multiprocessing, os, re, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
def first(*paths): return next(p for p in (os.path.join(HERE, "..", *q.split("/")) for q in paths) if os.path.exists(p))
SOUNDS, FONT = first("../Assets/Sounds", "art/snd"), first("../Assets/Fonts/Andika-Bold.ttf", "art/font/Andika-Bold.ttf")
cut, frames, log, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3], sys.argv[4]; draft = "--draft" in sys.argv
FPS, SR, W, H, TALL = 30, 48000, 1920, 1080, 1244                 # the bottom of each frame carries the counter
have = np.array(sorted(int(f[:5]) for f in os.listdir(frames) if re.fullmatch(r"\d{5}\.jpg", f)))
cues = [(int(m[1]), m[2], float(m[3])) for m in (re.search(r"\bCUE (\d+) (\w+) ([\d.]+)", line) for line in open(log, errors="replace")) if m]

# --- timeline: one entry per output frame ------------------------------------------------------------------------------
# a view is (source frame, zoom, centre); a shot with "panels" shows several runs side by side and takes its sound from the last one
plan = []
for s in cut["shots"]:
    speed = s.get("speed", 1.0); n = int(round((s["to"] - s["from"]) / speed)); z0, z1 = s.get("zoom", [1, 1]); c0, c1 = s.get("centre", [[.5, .5], [.5, .5]])
    for i in range(n):
        k = i / max(1, n - 1); e = k * k * (3 - 2 * k); at = s["from"] + i * speed
        plan.append((at, z0 + (z1 - z0) * e, [c0[j] + (c1[j] - c0[j]) * e for j in (0, 1)], [min(a + i * speed, b) for a, b in s["panels"]] if "panels" in s else None))
total = len(plan); print("length", round(total / FPS, 2), "s")

# --- sound -------------------------------------------------------------------------------------------------------------
def wav(n):
    with wave.open(os.path.join(SOUNDS, n + ".wav")) as w: return np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
N = int(total / FPS * SR) + SR; mix = np.zeros(N, np.float32); src = np.array([p[0] for p in plan])
gains = {"AirLoop": 1.5, "RainLoop": 1.35, "Glass": .9, "Pinch": 1.2, "Place": 1.3, "Condense": 1.6, "Reset": 1.4}
for loop in ("AirLoop", "RainLoop"):
    ev = [(f, v) for f, n, v in cues if n == loop]
    if not ev: continue
    f, v = np.array([e[0] for e in ev], float), np.array([e[1] for e in ev]); env = np.where(src < f[0], 0, v[np.clip(np.searchsorted(f, src, "right") - 1, 0, None)])
    env = np.convolve(env, np.ones(5) / 5, "same"); t = np.arange(int(total / FPS * SR)); w = wav(loop)
    mix[:len(t)] += np.interp(t / SR * FPS, np.arange(total), env) * w[t % len(w)] * gains[loop]
for i in range(total):
    prev = src[i - 1] if i and 0 < src[i] - src[i - 1] < 4 else src[i] - 1
    for f, n, v in cues:
        if n.endswith("Loop") or not prev < f <= src[i]: continue
        w = wav(n) * v * gains.get(n.rstrip("01234"), 1); at = int(i / FPS * SR); mix[at:at + len(w)] += w[:N - at]
mix = mix[:int(total / FPS * SR)]; fade = np.clip(np.arange(len(mix)) / (.25 * SR), 0, 1) * np.clip((len(mix) - np.arange(len(mix))) / (1.2 * SR), 0, 1)
mix *= fade * cut.get("level", 3.0); mix = np.tanh(mix * 1.1) / 1.1 * .89
tmp = out + ".wav"
with wave.open(tmp, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes())

# --- words -------------------------------------------------------------------------------------------------------------
def words(text, size, y, x=None, mid=W / 2, colour=(255, 240, 214)):
    """x puts the left edge there; otherwise the words are centred on mid"""
    font = ImageFont.truetype(FONT, size); im = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(im); px = mid - d.textlength(text, font=font) / 2 if x is None else x
    sh = Image.new("L", (W, H)); ImageDraw.Draw(sh).text((px, y + 2), text, font=font, fill=255); sh = sh.filter(ImageFilter.GaussianBlur(9)).point(lambda v: min(215, int(v * 1.9)))
    im.paste((12, 9, 8, 255), (0, 0), sh); d.text((px, y), text, font=font, fill=colour + (255,)); return im
caps = [(c["at"], c["at"] + c["for"], words(c["text"], c.get("size", 52), c.get("y", 982), c.get("x"), c.get("mid", W / 2))) for c in cut["captions"]]

# --- pictures ----------------------------------------------------------------------------------------------------------
held = {}
def source(at, slot):
    n = int(have[np.argmin(np.abs(have - at))])
    if held.get(slot, (None,))[0] != n: held[slot] = (n, Image.open(f"{frames}/{n:05d}.jpg").convert("RGB"))
    return held[slot][1]
def framed(im, zoom, centre, size):
    cw = im.width / zoom * size[0] / W; ch = cw * size[1] / size[0]; x = np.clip(centre[0] * im.width - cw / 2, 0, im.width - cw); y = np.clip(centre[1] * im.height - ch / 2, 0, TALL - ch)
    return im.resize(size, Image.LANCZOS, box=(x, y, x + cw, y + ch))
enc = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", tmp, "-c:v", "libx264", "-preset", "veryfast" if draft else "medium", "-crf", "24" if draft else "16",
       "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "224k", "-movflags", "+faststart", "-shortest", out]
def render(i):
    at, zoom, centre, panels = plan[i]
    if panels:
        f = Image.new("RGBA", (W, H), (14, 11, 10, 255)); w = W // len(panels)
        for k, a in enumerate(panels): f.paste(framed(source(a, k), zoom, centre, (w - 6, H)), (k * w + 3, 0))
    else: f = framed(source(at, "one"), zoom, centre, (W, H)).convert("RGBA")
    t = i / FPS
    for a, b, layer in caps:
        if a <= t < b:
            k = min(1, (t - a) / .16, (b - t) / .16)
            if k < 1: layer = layer.copy(); layer.putalpha(layer.getchannel("A").point(lambda v: int(v * k)))
            f.alpha_composite(layer)
    f = f.convert("RGB"); edge = min(1, (total - i) / 14, (i + 1) / 5)
    return (f if edge == 1 else Image.eval(f, lambda v: int(v * edge))).tobytes()
p = subprocess.Popen(enc, stdin=subprocess.PIPE)
with multiprocessing.get_context("fork").Pool(2) as pool:
    for picture in pool.imap(render, range(total), chunksize=12): p.stdin.write(picture)
p.stdin.close(); p.wait(); os.remove(tmp); print("wrote", out)
