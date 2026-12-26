# LEAF scenario outline (for a native Lens Studio install)

Status: **not executed**. These LEAF scenarios were written against the done criteria as the test
plan for a native Lens Studio install where `run_leaf_scenario` can be driven. In this build
environment (Lens Studio 5.26 on Linux under Wine 12) the LEAF package 4.0.1 and the LEAF plugin
were installed and reported ready (`leaf_status`: `leafPackageInstalled: true`,
`pluginInstalled: true`), but the LEAF scenario runner was not exercised in the headless Wine
session. The same flows were instead exercised with the preview mouse and native panel captures
— see `verification.md`.

The official Learn AR with SPECS Round 3 rules (https://learn-specs.devpost.com/rules) do not
require LEAF tests: they require the Project to be planned with the Devpost Learn skill pack,
built via the CLAD plugin / Lens Studio / Lens Studio MCP, to run in the Lens Studio preview, and
note that "Judges are not required to test the Project and may choose to judge based solely on
the text description, images, and video provided in the Submission." LEAF is part of CLAD's
tooling guidance, not a rule.

1. **Ready state** — after reset, `ParcelHandle` is at altitude 0, `TempLabel` reads `24°C`,
   `AltLabel` reads `0 m`, `Caption` reads `Grab the warm air.`
2. **Lift to dew point** — pinch/drag `ParcelHandle` up to the 1,000 m mark; assert `TempLabel`
   reads `14°C`, `Caption` reads `Dew point. Cloud begins.`, and at least one `CloudPuff_*` is
   enabled.
3. **Lift to summit** — continue to 2,500 m; assert `TempLabel` reads `7°C`, `Caption` reads
   `It's raining.`, rain drops are enabled, and after 4.2 s the rain gauge water object is at
   full height.
4. **Lower before rain** — lift to 1,200 m then lower below 1,000 m; assert cloud puffs disable
   and caption returns to `Rising air expands and cools.`
5. **Again** — pinch `AgainButton`; assert parcel returns to 0 m, `TempLabel` `24°C`, caption
   `Grab the warm air.`, cloud and rain disabled, gauge water empty.
