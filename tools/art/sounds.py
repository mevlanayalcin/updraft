"""Synthesises every Updraft sound from noise and decaying sine modes (numpy only). 48 kHz, mono, 16 bit."""
import sys, wave
import numpy as np
OUT, SR = sys.argv[1], 48000
rng = np.random.default_rng(8041)
def T(s): return np.arange(int(s * SR)) / SR
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def shaped(n, f):                                        # noise filtered in the frequency domain, so loops are seamless
    X = np.fft.rfft(rng.standard_normal(n)); y = np.fft.irfft(X * f(np.fft.rfftfreq(n, 1 / SR)), n); return y / (np.sqrt(np.mean(y * y)) + 1e-9)
def BP(n, f0, q): return shaped(n, lambda f: 1 / np.sqrt(1 + (q * (np.maximum(f, 1) / f0 - f0 / np.maximum(f, 1))) ** 2))
def cut(y, lo=None, hi=None):
    X = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR)
    if lo: X *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 6)
    if hi: X *= 1 / np.sqrt(1 + (f / hi) ** 6)
    return np.fft.irfft(X, len(y))
def mode(t, f, d, a): return a * np.sin(2 * np.pi * f * t) * np.exp(-t / d)
def out(name, y, rms, peak, loop=False, attack=.003):
    if not loop:
        t = np.arange(len(y)) / SR; y = y * np.clip(t / attack, 0, 1) * np.clip((t[-1] - t) / .008, 0, 1)
    act = np.abs(y) > .05 * np.abs(y).max(); y = y / np.sqrt(np.mean(y[act] ** 2)) * 10 ** (rms / 20)
    lim = 10 ** (peak / 20); y = lim * np.tanh(y / lim)
    with wave.open(f"{OUT}/{name}.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
    print(name, round(len(y) / SR, 2), "s peak", round(20 * np.log10(np.abs(y).max()), 1))

t = T(6); n = len(t)
out("AirLoop", cut((.58 * BP(n, 410, .72) + .28 * BP(n, 910, 1.1) + .14 * BP(n, 1850, 1.5)) * (.83 + .11 * np.sin(2 * np.pi * t / 3) + .06 * np.sin(2 * np.pi * t / 2 + .8)), lo=160), -33, -20, True)
t = T(.09); out("Pinch", mode(t, 1180, .013, .75) + mode(t, 2410, .007, .22) + .15 * BP(len(t), 3200, 1.4) * np.exp(-t / .006), -25, -12, attack=.0015)
t = T(.30); y = mode(t, 284, .068, .74) + mode(t, 493, .042, .36) + mode(t, 1170, .024, .18) + .11 * BP(len(t), 1900, .8) * np.exp(-t / .013)
k = int(.023 * SR); y[k:] += .16 * y[:-k]; out("Place", y, -23, -9)
t = T(.62); y = .10 * BP(len(t), 3000, .6) * smooth(0, .12, t) * (1 - smooth(.18, .60, t))
for s, f, d, a in ((0, 1760, .030, .65), (.041, 2830, .018, .29), (.079, 2110, .036, .44), (.146, 3190, .020, .22), (.207, 1590, .045, .35)):
    i = int(s * SR); u = t[:len(t) - i]; ph = 2 * np.pi * f * (u + .06 * np.minimum(u, .012) ** 2 / .024); y[i:] += a * np.sin(ph) * np.exp(-u / d)
out("Condense", y, -27, -13)
t = T(8); n = len(t); y = .35 * BP(n, 780, .7) + .43 * BP(n, 2100, .85) + .22 * BP(n, 4700, 1.1); y *= .55
for _ in range(int(86 * 8)):
    L = int(rng.uniform(.018, .075) * SR); i = rng.integers(0, n); u = np.arange(L) / SR
    g = rng.uniform(.25, 1.1) * np.sin(2 * np.pi * rng.uniform(900, 4900) * u + rng.uniform(0, 6)) * np.exp(-u / rng.uniform(.005, .022)); y[(i + np.arange(L)) % n] += g
out("RainLoop", cut(y, lo=180, hi=8500), -26, -11, True)
for i in range(5):
    p = i / 4; t = T(.24); wall = 2380 - 290 * p
    out(f"Glass{i}", mode(t, 680 + 530 * p, .039, .63) + mode(t, wall, .074, .27) + mode(t, wall * 1.61, .029, .11) + .13 * BP(len(t), 3600, 1.2) * np.exp(-t / .010), -26, -11)
t = T(.50); f = 1800 * (520 / 1800) ** np.clip(t / .33, 0, 1); ph = 2 * np.pi * np.cumsum(f) / SR
nz = BP(len(t), 60, .5); y = nz * np.sin(ph) * smooth(0, .045, t) * (1 - smooth(.16, .42, t)); i = int(.35 * SR); y[i:] += mode(t[:len(t) - i], 760, .028, .5)
out("Reset", y, -28, -14)
