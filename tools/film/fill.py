"""Fills the few single frames the recorder missed from the frames on either side, by optical flow. fill.py frames_dir  (needs opencv)"""
import os, re, sys
import cv2, numpy as np
d = sys.argv[1]; have = {int(f[:5]) for f in os.listdir(d) if re.fullmatch(r"\d{5}\.jpg", f)}; done, skipped = [], []
flow = lambda a, b: cv2.calcOpticalFlowFarneback(a, b, None, .5, 5, 31, 4, 7, 1.5, 0)
for n in range(min(have), max(have)):
    if n in have: continue
    if not {n - 1, n + 1} <= have: skipped.append(n); continue
    A, B = (cv2.imread(f"{d}/{k:05d}.jpg") for k in (n - 1, n + 1)); a, b = (cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) for im in (A, B))
    y, x = np.mgrid[0:A.shape[0], 0:A.shape[1]].astype(np.float32); f, g = flow(a, b), flow(b, a)
    half = lambda im, v: cv2.remap(im, x - .5 * v[..., 0], y - .5 * v[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    cv2.imwrite(f"{d}/{n:05d}.jpg", cv2.addWeighted(half(A, f), .5, half(B, g), .5, 0), [cv2.IMWRITE_JPEG_QUALITY, 96]); done.append(n)
print("filled", len(done), "skipped", skipped)
