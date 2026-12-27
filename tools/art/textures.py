"""Draws every other Updraft texture procedurally (numpy + Pillow). Nothing is downloaded or traced."""
import sys
import numpy as np
from PIL import Image
OUT = sys.argv[1]
def sat(x): return np.clip(x, 0.0, 1.0)
def smooth(a, b, x):
    t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t)
def gauss(x, s): return np.exp(-.5 * (x / s) ** 2)
def rgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
class Noise:
    def __init__(s, seed): s.g = np.random.default_rng(seed).uniform(-1, 1, (256, 256))
    def at(s, x, y):
        xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - xi, y - yi
        u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); g = lambda i, j: s.g[(yi + j) & 255, (xi + i) & 255]
        return (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v
    def fbm(s, x, y, o=4, gain=.5):
        t = 0; a = 1; n = 0
        for i in range(o): t = t + a * s.at(x * 2 ** i + 17.3 * i, y * 2 ** i - 9.1 * i); n += a; a *= gain
        return t / n
def grid(w, h=None, ss=2):
    h = h or w; y, x = np.mgrid[0:h * ss, 0:w * ss]
    return (x + .5) / (w * ss) * 2 - 1, 1 - (y + .5) / (h * ss) * 2
def save(name, a, col=(1, 1, 1), ss=2):
    a = sat(a); h, w = a.shape; col = np.broadcast_to(np.asarray(col, float), (h, w, 3))
    im = Image.fromarray((np.dstack([sat(col), a]) * 255 + .5).astype(np.uint8), "RGBA")
    # premultiplied downsample keeps edges clean
    p = np.asarray(im, float) / 255; q = p.copy(); q[..., :3] *= p[..., 3:]
    q = q.reshape(h // ss, ss, w // ss, ss, 4).mean((1, 3)); al = q[..., 3:]
    c = np.where(al > 1e-3, q[..., :3] / np.maximum(al, 1e-3), col.reshape(h // ss, ss, w // ss, ss, 3).mean((1, 3)))
    Image.fromarray((np.dstack([sat(c), al]) * 255 + .5).astype(np.uint8), "RGBA").save(f"{OUT}/{name}.png", optimize=True)

# --- warm air: a pocket of rising air, tinted at runtime by its temperature --------------------
def air():
    n1 = Noise(127)
    x, y = grid(384); r = np.hypot(x, y); th = np.arctan2(y, x)
    edge = .86 + .012 * np.sin(3 * th + .7) + .006 * np.sin(5 * th - 1.3) + .022 * n1.fbm(2.4 * x + 9, 2.4 * y)
    d = edge - r; cover = smooth(-.12, .30, d); vol = np.sqrt(sat(1 - (r / edge) ** 2)); lit = sat(.52 + .34 * y - .24 * x)
    rim = gauss(d - .085, .065) * (.12 + .88 * lit ** 1.6)
    a = cover * (.14 + .28 * vol + .08 * n1.fbm(3 * x, 3 * y)) + .26 * rim
    tone = .72 + .28 * lit + .30 * rim
    save("AirBody", a, np.dstack([np.minimum(1, tone)] * 3))
    u, v = grid(32); q = np.hypot(u, v); save("Speck", gauss(q, .32) * (1 - smooth(.75, 1, q)))
    save("AirHalo", .42 * np.exp(-3.6 * r * r) * (1 - smooth(.72, 1, r)))

def flow():
    """Sixteen looping steps of warm currents: soft ribbons that waver as they climb through the pocket and spread out near the top."""
    cell, ss = 256, 2; x, y = grid(cell, ss=ss); r = np.hypot(x, y); sheet = np.zeros((4 * cell * ss, 4 * cell * ss))
    fan = .62 + .38 * smooth(-1.0, .7, y); inside = (1 - smooth(.50, .86, r)) * smooth(-.95, -.40, y)
    # across, sway, wavelength, phase, gap between puffs, puff phase, width, brightness; phases stay close so the ribbons run side by side
    ribbons = [(-.60, .070, 1.25, .30, 1.5, .62, .052, .62), (-.27, .092, 1.15, .22, 1.4, .10, .070, 1.0), (.08, .084, 1.20, .12, 1.6, .78, .060, .80), (.40, .094, 1.10, .20, 1.4, .36, .068, .95), (.70, .060, 1.25, .08, 1.5, .90, .050, .55)]
    for f in range(16):
        t = f / 16; im = 0
        for x0, amp, wave, p, puff, q, wide, glow in ribbons:
            c = fan * x0 + amp * np.sin(2 * np.pi * (y / wave - t + p)) + .30 * amp * np.sin(2 * np.pi * (2 * y / wave - 2 * t + 3 * p))
            im = im + glow * (.30 + .70 * (.5 + .5 * np.sin(2 * np.pi * (y / puff - t + q))) ** 1.5) * gauss(x - c, wide * (.80 + .45 * smooth(-.6, .8, y)))
        r0, c0 = divmod(f, 4); sheet[r0 * cell * ss:(r0 + 1) * cell * ss, c0 * cell * ss:(c0 + 1) * cell * ss] = .72 * inside * im
    save("AirFlow", sheet, ss=ss)

# --- how damp the air is: a drop that fills up ------------------------------------------------------------------
def drop():
    x, y = grid(192); th = np.linspace(0, np.pi, 260); cx, cy = .60 * np.sin(th) * np.sin(th / 2) ** 1.5, .84 * np.cos(th)
    d = np.min(np.hypot(np.abs(x)[..., None] - cx, y[..., None] - cy), -1); inside = np.abs(x) < np.interp(y, cy[::-1], cx[::-1], left=0, right=0)
    save("DropLine", (1 - smooth(.040, .075, d)) + .12 * inside)
    save("DropFill", inside * smooth(.105, .135, d))
    x, y = grid(256, 96); u, v = np.abs(x) * 256 / 96, y                 # a chevron on either side, for "slide me"
    save("SlideHint", (1 - smooth(.085, .125, np.abs(u - 2.36 + .62 * np.abs(v)))) * (1 - smooth(.52, .60, np.abs(v))))

def rain():
    x, y = grid(32, 128); v = (1 - y) / 2; w = .05 + .16 * v
    save("RainStreak", smooth(0, .30, v) * (1 - smooth(.93, 1, v)) * (.95 * gauss(x, w) + .22 * gauss(x, 2.6 * w)), rgb("#D6F1FA"))
    x, y = grid(128); r = np.hypot(x, y); n = Noise(12)
    save("Splash", (gauss(r - .74, .050) + .42 * gauss(r - .46, .035)) * sat(.80 + .45 * n.fbm(3 * x, 3 * y)), rgb("#D9F4FA"))

def wet():
    n, m = Noise(61), Noise(88); x, y = grid(512, 512); q = np.hypot(x + .16 * n.fbm(2.2 * x, 2.2 * y), y + .16 * n.fbm(2.2 * x + 5, 2.2 * y))
    pool = 1 - smooth(.60, .84, q + .22 * n.fbm(3.1 * x, 3.1 * y)); edge = gauss(q + .22 * n.fbm(3.1 * x, 3.1 * y) - .72, .020)
    glint = smooth(.18, .62, m.fbm(2.6 * x, 15 * y, 4)); lit = sat(.55 + .5 * y - .35 * x)
    save("WetSheen", (.17 * pool + .36 * pool * glint * lit + .15 * edge * lit) * (1 - smooth(.9, 1, np.maximum(abs(x), abs(y)))), rgb("#CFE8EC"))

# --- rings: u runs across the band, v once around -----------------------------------------------
def rings():
    x, y = grid(64, 256); v = (1 - y) / 2
    save("RingLine", .95 * gauss(x, .11) + .20 * gauss(x, .42) * (1 - smooth(.8, 1, abs(x))))
    x, y = grid(64, 1024); u = ((1 - y) / 2 * 44) % 1                      # the same ring in 44 dashes, for last time's
    save("RingDashes", (.95 * gauss(x, .13) + .14 * gauss(x, .42) * (1 - smooth(.8, 1, abs(x)))) * smooth(.0, .07, u) * (1 - smooth(.52, .59, u)))
    x, y = grid(512); r = np.hypot(x, y); th = np.arctan2(y, x)
    # base ring with 48 inward ticks, every sixth one longer, and an opening at the front
    a = gauss(r - .955, .0032) + .16 * gauss(r - .955, .016)
    k = 48; ph = (th / (2 * np.pi) * k) % 1; ph = np.minimum(ph, 1 - ph); idx = np.round(th / (2 * np.pi) * k) % 6
    arc = ph / k * 2 * np.pi * r; ln = np.where(idx == 0, .046, .022)
    a = np.maximum(a, .80 * (1 - smooth(.0016, .0040, arc)) * smooth(.940 - ln, .944 - ln, r) * (1 - smooth(.936, .941, r)))
    save("BaseRing", a)

def glass():
    x, y = grid(256, 384); v = (1 + y) / 2; w = .70 + .22 * v; d = np.abs(x) - w; inside = 1 - smooth(-.01, .015, d)
    left = gauss(x + .74 * w, .040) * smooth(.10, .28, v) * (1 - .85 * gauss(v - .645, .035)); right = gauss(x - .84 * w, .020)
    foot = smooth(.0, .012, v) * (1 - smooth(.055, .085, v)) * inside
    a = inside * (.045 + .10 * smooth(.45, 1, abs(x) / w) ** 2) + .74 * gauss(d + .012, .014) + inside * (.50 * left + .26 * right) + .30 * foot
    save("GlassWall", a * smooth(.0, .008, v) * (1 - smooth(.990, 1, v)), rgb("#E4F3F1"))
    x, y = grid(256); r = np.hypot(x, y)
    save("GlassRim", .95 * gauss(r - .945, .016) * (.45 + .55 * sat(.5 - .5 * y)) + .10 * (r < .93), rgb("#EFF8F4"))
    lit = sat(.55 + .45 * y - .3 * x)
    save("WaterTop", (1 - smooth(.93, .985, r)) * (.42 + .30 * lit) + .60 * gauss(r - .935, .022), rgb("#C2EEF2"))
    x, y = grid(64, 128); v = (1 + y) / 2
    lo, hi = rgb("#4F9DBC"), rgb("#8FDDE8")
    save("Water", .46 + .22 * v + .22 * smooth(.55, 1, abs(x)) + .20 * gauss(x + .55, .10), lo + (hi - lo) * v[..., None])

def again():
    x, y = grid(128); r = np.hypot(x, y); th = np.degrees(np.arctan2(y, x)) % 360
    n = Noise(3); wob = .020 * n.fbm(2 * x, 2 * y); arc = (1 - smooth(.075, .105, np.abs(r - .60 + wob))) * ((th > 62) | (th < 12))
    # arrow head at 62 degrees, pointing clockwise
    hx, hy = .60 * np.cos(np.radians(55)), .60 * np.sin(np.radians(55)); t = np.radians(55 - 90)
    u = (x - hx) * np.cos(t) + (y - hy) * np.sin(t); w = -(x - hx) * np.sin(t) + (y - hy) * np.cos(t)
    save("AgainArrow", np.maximum(arc, (1 - smooth(-.01, .02, np.abs(w) - .62 * (.30 - u))) * smooth(-.10, -.07, u) * (u < .31)))
    x, y = grid(256, 112); q = np.maximum(np.abs(x) - .56, 0) * 256 / 112; r = np.hypot(q, y)
    save("Pill", .20 * (1 - smooth(.90, .95, r)) + .80 * gauss(r - .905, .022))

for f in (air, flow, drop, rain, wet, rings, glass, again): f()
Image.new("RGBA", (8, 8), (255, 255, 255, 255)).save(f"{OUT}/White.png")

def extras():
    # splash as four fading steps side by side
    x, y = grid(128); r = np.hypot(x, y); n = Noise(12); base = (gauss(r - .74, .050) + .42 * gauss(r - .46, .035)) * sat(.80 + .45 * n.fbm(3 * x, 3 * y))
    save("Splash", np.hstack([base * k for k in (1, .72, .42, .18)]), rgb("#D9F4FA"))
extras()
