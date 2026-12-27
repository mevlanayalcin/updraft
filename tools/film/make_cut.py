"""Writes cut.json: the shot list and the words, timed from the marks the take logged.
make_cut.py log.txt cut.json"""
import json, re, sys
marks = {}
for line in open(sys.argv[1], errors="replace"):
    m = re.search(r"\bMARK (\d+) (\w+)", line) or re.search(r"\b(?P<x>CUT) (\d+)", line)
    if m and m[0].startswith("MARK"): marks[m[2]] = int(m[1])
    elif m: marks["end"] = int(m[2])
shots, caps, t = [], [], 0.0
def shot(a, b, words=(), **kw):
    """words: (text, start offset in s, seconds)"""
    global t
    A = marks[a[0]] + a[1]; B = marks[b[0]] + b[1]; n = (B - A) / 30 / kw.get("speed", 1)
    shots.append({"from": A, "to": B, **kw})
    for w in words: caps.append({"text": w[0], "at": round(t + w[1], 2), "for": w[2], **(w[3] if len(w) > 3 else {})})
    t += n; return n
def side_by_side(runs, end, speed, words=()):
    """every run from its own "lift" mark, in step; the last one gives the sound"""
    global t
    A = marks[f"lift{runs[-1]}"]; n = end / 30 / speed
    shots.append({"from": A, "to": A + end, "speed": speed, "zoom": [.89, .89], "centre": [[.43, .5], [.43, .5]], "panels": [[marks[f"lift{r}"], marks[f"done{r}"] + 6] for r in runs]})
    for w in words: caps.append({"text": w[0], "at": round(t + w[1], 2), "for": w[2], **(w[3] if len(w) > 3 else {})})
    t += n
marks["start"] = 1
# cold open: the pay-off
shot(("rain2", 22), ("rain2", 130), [("Make it rain on your own coffee table.", .4, 3.0)], zoom=[1, 1.06], centre=[[.5, .5], [.48, .5]])
shot(("start", 4), ("reach", 0), [("\u201cWhy does it rain?\u201d", .2, 1.5), ("You can\u2019t see warm air rise.", 1.8, 1.7), ("Lens Studio Preview, simulated hand", .2, 5.4, {"size": 26, "y": 34, "x": 44})])
shot(("reach", 0), ("lift", 0), [("Updraft lets you lift it by hand.", 1.0, 2.7)], speed=1.2)
shot(("lift", 0), ("wisp", 0), [("As warm air rises, it swells and cools.", .5, 3.2)], zoom=[1, 1.22], centre=[[.5, .5], [.5, .54]])
shot(("wisp", 0), ("wisp", 46), [("At the green ring, its water turns to cloud.", .1, 3.1)], zoom=[1.22, 1.22], centre=[[.5, .54], [.5, .54]])
shot(("wisp", 46), ("rain", 0), zoom=[1.22, 1], centre=[[.5, .54], [.5, .5]])
shot(("rain", 0), ("done", 0), [("Higher up, the drops grow heavy and fall.", .3, 3.2)])
shot(("done", 0), ("again", 0), [("The glass measures the rain.", .1, 2.0)])
shot(("again", 0), ("damper", 0), [("Keep that glass. Make the air damper.", .3, 2.5)], zoom=[1, 1.18], centre=[[.5, .5], [.48, .56]])
shot(("damper", 0), ("lift2", 0), [("Will it rain more or less?", .9, 2.8)], zoom=[1.18, 1.18], centre=[[.48, .56], [.48, .56]])
shot(("lift2", 0), ("rain2", 0), [("Same lift. The cloud starts lower.", .6, 3.0)], zoom=[1.18, 1], centre=[[.48, .56], [.5, .5]])
shot(("rain2", 0), ("again2", 0))
shot(("drier", 0), ("lift4", 0), [("What about drier air?", .3, 2.8)], zoom=[1.1, 1.1], centre=[[.48, .52], [.48, .52]])
together = t
side_by_side((4, 3, 2), 302, 1.3, [("Three lifts from one take, 1.3x speed", 4.1, 3.4, {"size": 30, "y": 1000}), ("Dry air", .2, 7.4, {"size": 48, "y": 34, "mid": 320}), ("First try", .2, 7.4, {"size": 48, "y": 34, "mid": 960}), ("Damp air", .2, 7.4, {"size": 48, "y": 34, "mid": 1600}), ("Three kinds of air. The same lift.", .6, 3.2)])
shot(("done4", 58), ("again4", -2), [("Damp air made the most rain.", .2, 3.4), ("Dry", .2, 3.4, {"size": 40, "y": 326, "mid": 643}), ("First", .2, 3.4, {"size": 40, "y": 326, "mid": 1031}), ("Damp", .2, 3.4, {"size": 40, "y": 326, "mid": 1207})], zoom=[1.35, 1.35], centre=[[.594, .5], [.594, .5]])
shot(("rain5", 44), ("done5", 4), [("Updraft", .4, 3.6, {"size": 120, "y": 404, "x": 84}), ("For everyone who nods", .7, 3.3, {"size": 42, "y": 570, "x": 90}), ("along to the forecast.", .7, 3.3, {"size": 42, "y": 624, "x": 90})])
for c in caps:
    if c["text"].startswith("Lens Studio Preview"): c["for"] = round(together - c["at"] - .1, 2)
json.dump({"shots": shots, "captions": caps, "level": 3.0}, open(sys.argv[2], "w"), indent=1, ensure_ascii=False)
print("shots", len(shots), "length", round(t, 1), "s"); [print(f"{c['at']:6.2f}  {c['text']}") for c in caps]
