"""Turns a slow screen recording of the scripted take into one image per lens frame.
frames.py film.mkv outdir [first last]   reads the counter strip at the bottom edge and keeps one good copy of each frame."""
import os, subprocess, sys
import numpy as np
from PIL import Image
W, H, BITS = 1960, 1260, 13
src, out = sys.argv[1], sys.argv[2]; lo, hi = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1, 1 << BITS)
os.makedirs(out, exist_ok=True)
K = 19.06                                                  # pixels per cm at 100 cm, measured from the strip itself
xs = [W / 2 - 2 + (i - BITS) * 1.6 * K for i in range(2 * BITS)]; y0, y1 = 1250, 1256
def read(f):
    g = f[y0:y1].mean((0, 2)); c = [g[int(x - 7):int(x + 7)].mean() for x in xs]
    d = [c[2 * b] - c[2 * b + 1] for b in range(BITS)]
    return sum((1 << b) for b in range(BITS) if d[b] > 0), min(abs(v) for v in d)
p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
seen, now, copy, count, hidden, since = {}, 0, None, 0, [], 0
def keep(n, f): Image.fromarray(f).save(f"{out}/{n:05d}.jpg", quality=97, subsampling=0)
while True:
    b = p.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    f = np.frombuffer(b, np.uint8).reshape(H, W, 3); n, sure = read(f); count += 1; since += 1
    if n == 0 and sure >= 25: continue                       # the camera is still on its way
    if sure < 25 or not now <= n <= now + since + 1 or not lo <= n <= hi:      # the hand is over the counter: tell the pictures apart instead
        t = f[:1240:8, ::8].astype(np.int16)
        if hidden and np.abs(t - hidden[-1][0]).mean() < .5: hidden[-1][1] = f
        else: hidden.append([t, f])
        continue
    if hidden and now:
        gap = n - now - 1
        for i, (_, h) in enumerate(hidden[:max(gap, 0)] if len(hidden) <= gap else [hidden[round(j * (len(hidden) - 1) / max(1, gap - 1))] for j in range(max(gap, 0))]):
            k = now + 1 + (i if len(hidden) >= gap else round(i * (gap - 1) / max(1, len(hidden) - 1))); keep(k, h); seen[k] = 1
    hidden, since = [], 0
    seen[n] = seen.get(n, 0) + 1
    if n != now and copy is not None: keep(now, copy)
    if n != now or seen[n] == 2: copy = f                     # the second grab cannot be half drawn
    now = n
if copy is not None: keep(now, copy)
ns = sorted(seen); gaps = [n for n in range(ns[0], ns[-1] + 1) if n not in seen] if ns else []
print(f"{count} grabs, {len(ns)} frames {ns[:1]}..{ns[-1:]}, missing {len(gaps)}: {gaps[:20]}")
