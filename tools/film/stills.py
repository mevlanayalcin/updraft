"""Gallery pictures for the Devpost page and the README, cut from the take's own frames. stills.py frames_dir log.txt outdir"""
import os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
def first(*paths): return next(p for p in (os.path.join(HERE, "..", *q.split("/")) for q in paths) if os.path.exists(p))
CLOUDS, FONT = first("../Assets/Textures", "art/out"), first("../Assets/Fonts/Andika-Bold.ttf", "art/font/Andika-Bold.ttf")
frames, log, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); marks = {}
for line in open(log, errors="replace"):
    m = re.search(r"\bMARK (\d+) (\w+)", line)
    if m: marks[m[2]] = int(m[1])
have = np.array(sorted(int(f[:5]) for f in os.listdir(frames) if re.fullmatch(r"\d{5}\.jpg", f)))
def frame(mark, off): n = int(have[np.argmin(np.abs(have - marks[mark] - off))]); return Image.open(f"{frames}/{n:05d}.jpg").convert("RGB")
def cut(im, w, cx, cy, ratio, size):
    """crop w pixels wide around (cx, cy), in fractions of the frame"""
    h = w / ratio; x = min(max(cx * im.width - w / 2, 0), im.width - w); y = min(max(cy * im.height - h / 2, 0), 1244 - h)
    return im.resize(size, Image.LANCZOS, box=(x, y, x + w, y + h))
def font(s): return ImageFont.truetype(FONT, s)
def label(im, text, xy, size, colour=(255, 240, 214), anchor="la"):
    sh = Image.new("L", im.size); ImageDraw.Draw(sh).text((xy[0], xy[1] + 2), text, font=font(size), fill=255, anchor=anchor); sh = sh.filter(ImageFilter.GaussianBlur(size / 6)).point(lambda v: min(200, int(v * 1.7)))
    im.paste((12, 9, 8), (0, 0), sh); ImageDraw.Draw(im).text(xy, text, font=font(size), fill=colour, anchor=anchor)
G = (1500, 1000); R = 1.5
S = lambda im, n: im.save(f"{out}/{n}.png", optimize=True)
S(cut(frame("rain", 40), 1500, .5, .5, R, G), "01-rain")
S(cut(frame("lift", 66), 1180, .49, .56, R, G), "02-lift")
S(cut(frame("damper", 62), 1240, .52, .60, R, G), "03-change-the-air")
S(cut(frame("done4", 100), 1440, .594, .49, R, G), "04-three-glasses")
sheet = Image.new("RGB", G, (40, 32, 29)); a = Image.open(os.path.join(CLOUDS, "CloudGrow.png")).convert("RGBA"); b = Image.open(os.path.join(CLOUDS, "CloudWalk.png")).convert("RGBA"); c = a.width // 4
for k, (src, y0, t) in enumerate(((a, 40, "One cloud growing, 8 of 16 steps"), (b, 520, "The same cloud from 8 of 16 directions"))):
    label(sheet, t, (54, y0), 36)
    for i in range(8):
        n = 2 * i + (1 if k == 0 else 0); im = src.crop((n % 4 * c, n // 4 * c, n % 4 * c + c, n // 4 * c + c)).resize((200, 200), Image.LANCZOS); sheet.paste(im, (50 + i * 174, y0 + 130), im)
S(sheet, "05-how-the-cloud-is-made")
hero = cut(frame("rain5", 70), 1900, .5, .5, 16 / 9, (1280, 720)); shade = Image.new("L", hero.size); ImageDraw.Draw(shade).ellipse([660, -190, 1560, 330], fill=150)
hero.paste((24, 19, 17), (0, 0), shade.filter(ImageFilter.GaussianBlur(90))); label(hero, "Updraft", (742, 60), 124); label(hero, "Make it rain on your", (748, 228), 42); label(hero, "coffee table", (748, 278), 42); S(hero, "thumbnail-16x9")
S(cut(frame("rain5", 60), 1460, .54, .5, R, (900, 600)), "thumbnail-3x2")
fs = [n for n in range(marks["wisp"] - 24, marks["done"] - 30, 5)]; tmp = f"{out}/_gif"; os.makedirs(tmp, exist_ok=True)
for i, n in enumerate(fs): cut(Image.open(f"{frames}/{int(have[np.argmin(np.abs(have - n))]):05d}.jpg").convert("RGB"), 1640, .5, .5, R, (600, 400)).save(f"{tmp}/{i:03d}.png")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "12", "-i", f"{tmp}/%03d.png", "-vf", "split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=bayer:bayer_scale=4", "-loop", "0", f"{out}/00-lift-to-rain.gif"])
subprocess.run(["rm", "-r", tmp]); print({f: os.path.getsize(f"{out}/{f}") // 1024 for f in sorted(os.listdir(out))})
