# Tools

Python 3 with `numpy` and `Pillow`. The video also needs `ffmpeg`, and `fill.py` needs `opencv-python-headless`.

**Art.** Everything in `Assets/Textures` and `Assets/Sounds` comes from here.

```
python tools/art/textures.py Assets/Textures
python tools/art/sounds.py Assets/Sounds
python tools/art/cloud.py 240 512 Assets/Textures Assets/Scripts     # about ten minutes on two slow cores
```

**Film.** The video is one scripted take, `Assets/Tests/FilmTake.ts`, run as a LEAF scenario. Each rendered frame moves the Lens on by 1/30 s
and shows a small counter below the picture.

1. `dolly.ts`, run in the Lens Studio editor, moves the Preview camera when the take asks for it.
2. `frames.py` reads the counter in a slow screen recording and keeps one picture per Lens frame. `fill.py` fills the few it missed from their neighbours.
3. `make_cut.py` and `edit.py` cut the frames together, add the captions, and put the Lens's sounds back at the frames the Lens logged.
4. `stills.py` cuts the gallery pictures and the animation in the README from the same frames.
