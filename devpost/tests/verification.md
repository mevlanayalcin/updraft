# Verification — done criteria

The Lens was verified in Lens Studio 5.26.0's **Preview 1** panel (SPECS 27 device, Interactive
input, Evening Outdoor room) by driving the preview with real mouse clicks and reading the
runtime log (`RunAndCollectLogsTool`) plus native panel captures (`CapturePanelScreenshotTool`).

> LEAF note: the Leaf 4.0.1 package and the LEAF plugin were installed and reported ready
> (`leaf_status`: `leafPackageInstalled: true`, `pluginInstalled: true`), but `run_leaf_scenario`
> was not exercised in this headless Wine Lens Studio session. The done criteria below were
> checked with scripted preview mouse input and native panel captures instead. The same criteria
> map 1:1 to LEAF scenarios on a native Lens Studio install (see `devpost/tests/leaf-scenarios.md`).
> The official Round 3 rules do not require LEAF tests; they require planning with the skill pack,
> building through CLAD in Lens Studio preview, a public video and a repo with devpost/.

| # | Done criterion | Check | Result | Evidence |
|---|---|---|---|---|
| 1 | On launch, a glowing amber air parcel floats above a virtual table with a temperature gauge reading 24 °C and an altitude of 0 m, and the caption says "Grab the warm air." | Refresh preview, capture panel | PASS — amber parcel at 24 °C, gauge full, "0 m" readout, caption "Grab the warm air." | `devpost/screenshots/01-ready.png` |
| 2 | Pinching/dragging up raises the altitude reading, lowers the temperature, and grows the parcel from 9 cm to 13 cm; the dew point line (14 °C) is crossed at 1,000 m and white cloud puffs begin to form around the parcel. | Tap/lift the parcel; capture at 1,000 m | PASS — parcel rises to the mint dew-point line, gauge reads 14 °C, altitude 1,000 m, caption "Dew point. Cloud begins.", parcel expanded and turned pale gold. | `devpost/screenshots/02-dew-point.png` |
| 3 | Lifting to 2,500 m (7 °C) produces a full white cloud and rain falling onto the table; the rain gauge visibly fills; the caption reads "It's raining." | Lift to 2,500 m, wait 3 s, capture | PASS — full white cloud, light-blue rain streaks, gauge water rising, gauge reads 7 °C, altitude 2,500 m, caption "It's raining." | `devpost/screenshots/03-raining.png` |
| 4 | Lowering the parcel below 1,000 m before rain clears the cloud, or pinching "Again" clears the cloud and rain and returns the parcel to 24 °C at 0 m. | Click "Again" zone, capture | PASS — cloud and rain cleared, gauge empty, parcel back at 24 °C / 0 m, caption "Grab the warm air." | `devpost/screenshots/04-reset.png` |
| 5 | All labels are readable from the standing position, and the parcel and "Again" button are both within arm's reach in front of the user. | Inspect panel captures | PASS — labels readable in captures; apparatus sits 0.8–1.1 m in front of the camera, centered below eye level. | screenshots 01–04 |

## Runtime log evidence
- `RunAndCollectLogsTool` refresh: `status: success`, no runtime errors; script prints
  `Updraft: onAwake`, `Updraft: parcel interactable enabled=true colliders=1 targeting=3`,
  `Updraft: again interactable enabled=true colliders=1`, `Updraft: events wired`,
  `Updraft: onStart`.
- TypeScript compile: `RecompileTypeScriptTool` → `status: succeeded`.

## Physics model (simplified)
- 0 m: 24 °C, dry air; cools 10 °C per 1,000 m (dry adiabatic lapse rate) → 14 °C at 1,000 m.
- Dew point 14 °C reached at 1,000 m → cloud base.
- Above cloud base condensation releases heat: cools ~4.7 °C per 1,000 m → 7 °C at 2,500 m,
  where the cloud is full and rain starts. Rain latches until "Again".
