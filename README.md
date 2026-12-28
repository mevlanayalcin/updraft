# Updraft

**Lift warm air off your own table until it rains.** An AR Lens for SPECS.

![Warm air lifted off a coffee table turns into a cloud and rains into a glass](devpost/screenshots/00-lift-to-rain.gif)

Ask why it rains and you usually get a diagram: arrows up, a cloud, arrows down. The step that explains it, air
cooling as it rises, is invisible and happens about a kilometre overhead. Updraft puts that kilometre on your coffee
table and lets you do it by hand.

It is for curious adults: everyone who nods along when the forecast mentions the dew point, and could not say what it is.

[Watch the demo](https://youtu.be/cGQwa3pM7WI) · [Devpost page](https://devpost.com/software/updraft-h6u12n)

## What you do

1. **Set the table.** Look at your table and a ring of light lies down on it. Pinch to keep it there. The Lens draws no table of its own.
2. **Lift.** Pinch the pocket of warm air and raise it. It swells, and its temperature drops from 24 °C.
3. **Cross the green ring.** Here the air has cooled to its dew point. Its water starts to condense, and the first wisp appears.
4. **Keep going.** The cloud grows with your hand. At the top it rains on the table and into a glass. You can walk around the cloud while it falls.
5. **Change one thing.** Press *Again*. Your full glass moves aside and an empty one takes its place. Slide the drop along the table ring to make the air damper or drier, and watch the green ring move away from the dashed one, which marks where the cloud started last time. Guess what will happen, then lift again. The glasses stand side by side, so you can see who was right.

![Three glasses on the coffee table: dry air with little water, the first try, damp air almost full](devpost/screenshots/04-three-glasses.png)

*Dry air, first try, damp air. The drop above each glass shows how damp its air was.*

There is one gesture, pinch and drag, and never more than three things to read. While it rains there is nothing to read.

## Why glasses

You use your hand to lift the air, at a real place on a real table, and you can lean in or walk around what you made.
On a phone one hand holds the phone, and the cloud lives behind a screen.

## Open it

You need Lens Studio 5.26 (Windows 11, or a Mac with Apple silicon). No glasses needed.

1. Clone this repository and open `Updraft.esproj`.
2. In the Preview panel choose **SPECS** as the device and an **Interactive** room such as *Evening Room*.
3. Click the ring, then press on the warm air and drag it up. That works right where you start, in mid-air.
4. To use the coffee table, walk up to it first (WASD, Q and E for height, right-drag to look) and look down at it. The ring finds the tabletop. Click, and lift.

To run the tests, open the LEAF panel and start any scenario from the list below. The first time, wait until Lens Studio has finished
compressing the textures: LEAF cancels a run if Preview is slow to restart.

## The model

| | Cloud starts | Temperature there | Temperature at 2,500 m | Glass fills to |
|---|---:|---:|---:|---:|
| Damp air (drop to the right) | 500 m | 19 °C | 10 °C | 5.6 cm |
| Start setting | 1,000 m | 14 °C | 7 °C | 4.3 cm |
| Dry air (drop to the left) | 1,800 m | 6 °C | 3 °C | 2.2 cm |

Rising air cools about 10 °C per kilometre until its water condenses, then about 4.7 °C per kilometre, because
condensing releases heat. That is why damp air ends up warmer at the top. Both are typical real values, though the second one
varies with temperature, and damp air really does make a lower cloud. The rain amounts are an illustration, not a calculation. All of it is in
[`WeatherModel.ts`](Assets/Scripts/WeatherModel.ts).

## Tests

Seven LEAF scenarios cover the done criteria in the design brief. They play the Lens through InteractionKit with LEAF's
simulated hand, and all seven pass in Preview. Results, and what they caught: [`devpost/tests/leaf-results.md`](devpost/tests/leaf-results.md).

| Scenario | What it proves |
|---|---|
| `1_place_on_table` | The ring lies on the tabletop World Query found, and stays exactly there |
| `2_lift_cools_the_air` | Temperature follows 10 °C per km, the air swells, and it stays where you let go |
| `3_cloud_starts_at_the_ring` | The first wisp appears at the ring, and fades if you lower the air again |
| `4_rain_fills_the_glass` | 297 drops reach the table and 27 the glass, and there is no text while it rains |
| `5_again_keeps_the_glass` | The full glass moves aside with its water, and the next one is empty |
| `6_damp_versus_dry` | The drop moves the green ring to 500 m and 1,800 m, and a dashed ring stays where the cloud started last time. Damp air rains more than the first run and dry air less. Never more than three things to read |
| `7_within_reach` | A modelled body plays a whole round from where it stands: it places the ring, lifts the air to the top, presses *Again* and slides the drop |

## Inside

| File | Role |
|---|---|
| `Assets/Scripts/Updraft.ts` | The experience: stages, words, and what each pinch means |
| `Assets/Scripts/Cloud.ts` | The cloud: 16 growth steps, then 16 viewing directions, each pushed into relief |
| `Assets/Scripts/Rain.ts`, `Glass.ts`, `WarmAir.ts` | What you see fall, fill and rise |
| `Assets/Scripts/Slider.ts`, `Drop.ts` | The drop that sets how damp the air is |
| `Assets/Scripts/Grip.ts` | One small wrapper around InteractionKit for everything you can pinch |
| `Assets/Scripts/Surface.ts` | Finds the real tabletop with World Query |
| `Assets/Tests/` | LEAF scenarios, and `FilmTake.ts`, the scripted take behind the video |
| `tools/art/` | The programs that made every texture and sound |
| `tools/film/` | The programs that turned the take into the video |

The cloud is not a photo or a downloaded asset. `tools/art/cloud.py` fills a volume with fractal noise, lights it from
one sun with self-shadowing, darkens the base as the cloud gets thick, and renders it from 16 directions. It also writes down how far each puff stands out, so the
Lens can give the pictures real depth and neighbouring views line up as you walk around. The specks in the warm air are its
water: more of them when the air is damp. The sounds are synthesised in `tools/art/sounds.py`.

## How it was made

- **Built by an AI coding agent.** The agent chose the concept, wrote the code, textures, sounds, tests and this README, and
  recorded and edited the video, from the entrant's instructions. A second AI model gave art direction and judged early cuts
  of the video.
- **Planning:** the Devpost `plan-lens` template and rules, in [`devpost/design-brief.md`](devpost/design-brief.md). The agent filled it in; it is not a transcript of an interview.
- **CLAD:** this version was built by following CLAD's skill documents (`specs-interaction-recipes`, `materials`,
  `specs-audio`, `specs-world-query`, `specs-leaf-write-scenarios`, `specs-leaf-run-in-preview`, `preview-inspection`) and its
  save script, through the Lens Studio MCP server.
- **How the video was filmed:** Lens Studio ran under Wine on a server without a graphics card, at one to two seconds per
  frame. So the take is scripted: every rendered frame moves the Lens on by 1/30 s, and the frames are played back at 30 per
  second. The hand is LEAF's simulated hand pinching through InteractionKit, given a skin tone for the video, and the camera move is scripted too. The sound is the Lens's own audio files, laid
  back in at the moments the Lens logged. The side-by-side part shows three lifts from the same take, in step, at 1.3 times speed, and putting the ring down runs at 1.2 times speed. The recorder missed 36 of 2,829 frames, which are
  filled in from their neighbours (`tools/film/fill.py`). The room is Lens Studio's *Evening Room* without its image-marker card. Preview's *maximize
  viewport* is on and its lens tint is off, so you see more of the room than through the glasses. The Lens itself is still drawn only inside the
  field of view Preview gives the glasses, which is why the hand is sometimes cut off at an edge.

## Limits

- Tested in Lens Studio Preview only, with LEAF and with a mouse. It has never run on SPECS hardware, so comfort, hand-tracking and speed on the glasses are unproven.
- Built and tested with the Windows version of Lens Studio running under Wine on Linux. It has not been opened on a Windows or macOS computer yet.
- World Query finds the coffee table in Preview's *Evening Room*. Other rooms, a real table and real glasses are untested. Without a surface, the ring floats and you place it by hand.
- The cloud is 16 baked views in relief, not a live volume. From the side and a little above it looks solid; straight from above it would not.
- No saved progress and no live weather data.

## Credits

Lens Studio's SPECS Base Template and unlit material, InteractionKit, LEAF and Bitmoji 3D (Snap). Andika by SIL International, under the
[SIL Open Font License](Assets/Fonts/OFL.txt). Everything else in `Assets` was made for this project. The code written for it is under the [MIT licence](LICENSE); Snap's packages keep
their own terms.
