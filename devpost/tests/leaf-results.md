# Test results

Run on 27 December 2026 in Lens Studio 5.26.0.26121504, Preview device SPECS, room *Evening Room* without its image-marker card, LEAF 4.0.1, in a
fresh clone of this repository. **7 of 7 passed.**

Each scenario starts a fresh Lens and plays it only through InteractionKit. Time is stepped by a fixed 1/15 s per frame, so
the result does not depend on how fast the machine renders.

Some starts were cancelled by LEAF before the scenario began, because Preview restarts slowly on the server used here. They
were started again. No scenario that began has failed on this version.

| Scenario | Result | Checks |
|---|---|---|
| `1_place_on_table` | passed | Starts with one instruction. The ring lies at the height of the tabletop World Query found, and does not move after the pinch |
| `2_lift_cools_the_air` | passed | Temperature follows 10 °C per km to within 0.1 °C. The air swells. There is no cloud below the ring. Let go and it stays |
| `3_cloud_starts_at_the_ring` | passed | A first wisp above the ring, 14 °C at the ring, and the wisp fades when the air is lowered again |
| `4_rain_fills_the_glass` | passed | 27 drops in the glass (4.33 cm of water) and 297 on the table. No words while it rains |
| `5_again_keeps_the_glass` | passed | The full glass moves aside with its 4.33 cm. The new glass is empty and the air is back on the table. The hint about damper air appears |
| `6_damp_versus_dry` | passed | Drop to the damp end: ring at 500 m, a dashed ring stays at last time's 1,000 m, more water than before. Drop to the dry end: ring at 1,800 m, less water than the first run. Never more than three things to read |
| `7_within_reach` | passed | A modelled body, with arms of ordinary length, plays a whole round from where it stands: ring, lift to the top, *Again*, drop |

Covers every done criterion in the [design brief](../design-brief.md): 1 to 6 map to criteria 1 to 6, and 7 checks reach.

## By hand, with a mouse

Two full rounds with an ordinary mouse, standing at the coffee table of *Evening Room*: click the ring, press on the warm air
and drag it to the top, let go, wait for the rain, press *Again*, drag the drop to the damp side, lift again. The first round
filled the glass to 4.33 cm and the damp one to 5.59 cm. The first lift also works in mid-air, from the place where Preview
starts you.

## What testing caught

- **The air could fly off to infinity.** The scripted hand never showed it, but a mouse drag did. InteractionKit's
  manipulation component, limited to one axis and driven by a distant ray, fed its own movement back into itself. `Grip.ts` now
  measures the pinch and never moves itself.
- **An arm could not reach the warm air.** An early run of `7_within_reach` failed with `ray failed to converge on "AirGrip"`,
  because the ring's grip area was in the way. Small things now win over the ring behind them.
- **A grip switched off while a hand was still on it.** InteractionKit then waited for a hover that never ended. Grips now
  stay on until the hand has left.

## Not tested

- Real SPECS hardware: hand tracking, comfort, frame rate.
- World Query with a real table. In Preview it finds the coffee table of *Evening Room* and the ring lies on it.
