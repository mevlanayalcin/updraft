"""Bakes the Updraft cumulus with a small volumetric renderer (numpy only).

A union of puffs is filled with fractal noise, lit by one sun with self-shadowing, and
integrated along the view axis. Out come two 4x4 atlases and the relief of every picture in them:
  CloudGrow.png   16 growth steps, seen from the front
  CloudWalk.png   the finished cloud from 16 directions, so you can walk around it
  CloudRelief.ts  how far each puff stands out, so the cards have real depth and neighbouring views line up

cloud.py voxels cell_px texture_dir script_dir
"""
import sys, time
import numpy as np
from PIL import Image

rng = np.random.default_rng(8041)
W, H, D = 28.0, 27.0, 28.0          # cm covered by one cell; the cell floor sits 1.2 cm under the cloud base
FLOOR = 1.2
GRID, RELIEF_CM = 17, 0.45
SUN = np.array([-0.61, 0.77, 0.06]); SUN /= np.linalg.norm(SUN)

def sat(x): return np.clip(x, 0.0, 1.0)
def smooth(a, b, x):
    t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t)

def upsample(g, shape):
    out = g.astype(np.float32)
    for ax, n in enumerate(shape):
        m = out.shape[ax]; p = np.linspace(0, m - 1.001, n, dtype=np.float32)
        i = p.astype(int); f = p - i; f = f * f * (3 - 2 * f); sh = [1, 1, 1]; sh[ax] = n
        f = f.reshape(sh); out = np.take(out, i, ax) * (1 - f) + np.take(out, np.minimum(i + 1, m - 1), ax) * f
    return out

def fbm(shape, cells, octaves, gain=0.52):
    tot = np.zeros(shape, np.float32); amp = 1.0; norm = 0.0
    for o in range(octaves):
        c = [int(round(k * 2 ** o)) + 2 for k in cells]
        n = upsample(rng.uniform(-1, 1, c), shape)
        tot += amp * n; norm += amp; amp *= gain
    return tot / norm

# x, y, z, rx, ry, rz (cm, y from the cloud base), growth start and end (s)
PUFFS = [
 (-0.4, 0.7, 0.2, 4.0, 1.5, 3.4, 0.00, 0.22),
 ( 0.2, 2.2, 0.0, 9.0, 4.0, 8.4, 0.12, 0.78),
 (-6.4, 3.9, 0.6, 4.6, 4.6, 4.7, 0.30, 0.95),
 ( 6.8, 3.5, 0.2, 4.6, 4.2, 4.6, 0.40, 1.05),
 ( 3.0, 4.0, 6.6, 4.3, 4.3, 4.3, 0.45, 1.10),
 (-1.4, 4.0,-6.3, 4.8, 4.4, 4.6, 0.45, 1.12),
 (-0.4, 7.6,-0.8, 7.4, 7.2, 6.8, 0.43, 1.28),
 (-5.9, 9.0, 2.8, 4.7, 4.9, 4.8, 0.74, 1.46),
 ( 5.4,11.6,-2.8, 5.4, 5.4, 5.2, 0.88, 1.58),
 (-1.4, 9.8, 6.2, 4.2, 4.2, 4.2, 0.94, 1.62),
 (-1.6,11.6,-5.9, 5.0, 5.0, 4.8, 0.98, 1.66),
 ( 5.0, 9.6, 4.2, 4.1, 4.2, 4.1, 0.84, 1.54),
 (-1.2,14.4, 0.0, 6.0, 5.9, 5.6, 1.04, 1.82),
 (-2.8,19.2, 0.4, 4.7, 5.0, 4.7, 1.27, 2.00),
 ( 3.0,16.8,-1.6, 4.6, 4.5, 4.4, 1.34, 1.92),
 ( 1.6,16.0, 3.9, 4.1, 4.0, 4.1, 1.12, 1.86),
 (-3.4,13.4,-4.6, 4.1, 4.2, 4.1, 1.10, 1.84),
]

class Volume:
    """Density and sun occlusion on a regular grid indexed [y, x, z]."""
    def __init__(s, n):
        s.nx, s.ny, s.nz = n, n, n
        s.X = (((np.arange(n) + .5) / n - .5) * W).astype(np.float32)
        s.Y = ((np.arange(n) + .5) / n * H - FLOOR).astype(np.float32)
        s.Z = (((np.arange(n) + .5) / n - .5) * D).astype(np.float32)
        sh = (n, n, n)
        s.billow = fbm(sh, (6, 6, 6), 3); s.curd = 1 - 2 * np.abs(fbm(sh, (13, 13, 13), 3)); s.fine = fbm(sh, (30, 30, 30), 2)

    def density(s, t):
        X, Y, Z = s.X[None, :, None], s.Y[:, None, None], s.Z[None, None, :]; F = None
        for (cx, cy, cz, rx, ry, rz, a, b) in PUFFS:
            g = float(smooth(a, b, np.float32(t)))
            if g < 0.02: continue
            q = np.sqrt(g); r = g ** .8
            d = (1 - np.sqrt(((X - cx * q) / (rx * r)) ** 2 + ((Y - cy * g) / (ry * r)) ** 2 + ((Z - cz * q) / (rz * r)) ** 2)) * min(rx, ry, rz) * r
            if F is None: F = d
            else:
                k = 0.9; h = np.maximum(k - np.abs(F - d), 0) / k; F = np.maximum(F, d) + .25 * k * h * h
        grow = float(smooth(0.0, 0.9, np.float32(t)))
        F = F + (0.45 + .75 * grow) * s.billow + (.25 + .55 * grow) * (s.curd - .35) + .30 * s.fine
        return smooth(-0.05, 0.62, F) * smooth(-0.3, 0.6 + 1.5 * grow, Y + (.4 + .9 * grow) * s.billow + .6 * grow * s.fine)      # flat but frayed underneath

    def occlusion(s, dens):
        vx, vy, vz = W / s.nx, H / s.ny, D / s.nz
        dx, dz = SUN[0] / SUN[1] * vy / vx, SUN[2] / SUN[1] * vy / vz; step = vy / SUN[1]
        acc = np.zeros((s.nx, s.nz), np.float32); occ = np.zeros_like(dens)
        def shift(a, d, ax):
            i = int(np.floor(d)); f = d - i
            return np.roll(a, -i, ax) * (1 - f) + np.roll(a, -i - 1, ax) * f
        for j in range(s.ny - 1, -1, -1):
            acc = shift(shift(acc, dx, 0), dz, 1); occ[j] = acc; acc = acc + dens[j] * step
        return occ

def lin(h): return np.array([(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)], np.float32)
SUNLIGHT, SKY = lin("#FFEED0") * 1.36, lin("#7C97BA") * .52

def integrate(dens, occ, Y, Z):
    """Front to back along the last axis, nearest voxel last (+z faces the viewer). Returns the picture and the mean depth of what is seen."""
    thick = smooth(3, 16, Y[dens.max((1, 2)) > .3].max(initial=0)); gloom = (thick * (1 - smooth(0, 12, Y)))[:, None, None]             # the taller the cloud, the darker its base
    sun = (.77 * np.exp(-.40 * occ) + .23 * np.exp(-.088 * occ)) * (1 - .70 * gloom)
    ny, nx, nz = dens.shape; T = np.ones((ny, nx), np.float32); C = np.zeros((ny, nx, 3), np.float32); far = np.zeros((ny, nx), np.float32)
    a = 1 - np.exp(-1.15 * dens * D / nz)
    for k in range(nz - 1, -1, -1):
        w = a[:, :, k] * T; far += w * Z[k]
        C += w[..., None] * (sun[:, :, k, None] * SUNLIGHT + (1 - .65 * gloom) * SKY); T *= 1 - a[:, :, k]
    A = 1 - T; rgb = C / np.maximum(A, 1e-4)[..., None]
    rgb = rgb / (1 + .22 * rgb ** 2)                             # soft shoulder so sunlit tops keep their detail
    return np.dstack([np.clip(rgb, 0, 1) ** (1 / 2.2), A])[::-1], far, A

def blur(a, r):
    k = np.exp(-np.arange(-3 * r, 3 * r + 1) ** 2 / (2 * r * r)); k /= k.sum()
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * r, "edge"), k, "valid"), ax, a)
    return a

def relief(far, A):
    """Mean depth on a GRID x GRID mesh, bottom row first, carried outwards past the outline. One character per point, RELIEF_CM apart."""
    n = len(A); out = np.zeros_like(far); have = np.zeros_like(far)
    for r in (max(1, n // 60), n // 24, n // 12, n // 6, n // 3):
        w = blur(A, r); f = (1 - have) * sat(w / .25); out += f * blur(far, r) / np.maximum(w, 1e-5); have += f
    i = np.linspace(0, n - 1, GRID).round().astype(int); z = (out / np.maximum(have, 1e-4))[np.ix_(i, i)]
    return "".join(chr(63 + int(np.clip(round(v / RELIEF_CM), -28, 28))) for v in z.ravel())

def rotated(vol, s, yaw):
    c, n = np.cos(yaw), np.sin(yaw); X, Z = np.meshgrid(s.X, s.Z, indexing="ij")
    x = c * X + n * Z; z = -n * X + c * Z
    fx = sat((x / W + .5)) * s.nx - .5; fz = sat((z / D + .5)) * s.nz - .5
    x0 = np.clip(np.floor(fx).astype(int), 0, s.nx - 2); z0 = np.clip(np.floor(fz).astype(int), 0, s.nz - 2)
    u = np.clip(fx - x0, 0, 1).astype(np.float32); v = np.clip(fz - z0, 0, 1).astype(np.float32)
    return (vol[:, x0, z0] * (1 - u) * (1 - v) + vol[:, x0 + 1, z0] * u * (1 - v) + vol[:, x0, z0 + 1] * (1 - u) * v + vol[:, x0 + 1, z0 + 1] * u * v)

def sheet(cells, cell):
    out = np.zeros((4 * cell, 4 * cell, 4), np.float32)
    for i, im in enumerate(cells):
        im = Image.fromarray((sat(im) * 255 + .5).astype(np.uint8), "RGBA")
        if im.width != cell: im = im.resize((cell, cell), Image.LANCZOS)
        a = np.asarray(im, np.float32) / 255; e = np.ones(cell, np.float32); e[:3] = e[-3:] = 0
        a = a.copy(); a[..., 3] *= e[None, :] * e[:, None]; r, c = divmod(i, 4)
        out[r * cell:(r + 1) * cell, c * cell:(c + 1) * cell] = a
    # bleed colour into transparent texels so filtering never picks up black fringes
    m = out[..., 3:4] > .02; fill = (out[..., :3] * m).sum((0, 1)) / max(1, m.sum())
    out[..., :3] = np.where(m, out[..., :3], fill)
    return Image.fromarray((sat(out) * 255 + .5).astype(np.uint8), "RGBA")

if __name__ == "__main__":
    n, cell, dst, scripts = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3], sys.argv[4]
    t0 = time.time(); s = Volume(n); print("noise", round(time.time() - t0, 1), flush=True); sheets, reliefs = {"Grow": [], "Walk": []}, {"Grow": [], "Walk": []}
    def shoot(name, d, o):
        im, far, A = integrate(d, o, s.Y, s.Z); sheets[name].append(im); reliefs[name].append(relief(far, A)); print(name, len(sheets[name]), round(time.time() - t0, 1), flush=True)
    for i in range(16):
        d = s.density(.20 + 1.80 * i / 15); o = s.occlusion(d); shoot("Grow", d, o)
    for i in range(16): shoot("Walk", rotated(d, s, i * np.pi / 8), rotated(o, s, i * np.pi / 8))
    for name, cells in sheets.items(): sheet(cells, cell).save(f"{dst}/Cloud{name}.png", optimize=True)
    with open(scripts + "/CloudRelief.ts", "w") as f:
        f.write(f"/** Baked by tools/art/cloud.py: how far each of the cloud's pictures stands out, on a {GRID} x {GRID} grid, one character per point. */\n")
        f.write(f"export const RELIEF_GRID = {GRID}, RELIEF_CM = {RELIEF_CM};\n")
        for name, r in reliefs.items(): f.write(f'export const {name.upper()}_RELIEF =\n  "' + '" +\n  "'.join(r) + '";\n')
