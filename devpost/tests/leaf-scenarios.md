# LEAF scenario outline (for a native Lens Studio install)

These are the LEAF scenarios written against the done criteria. In this build environment (Lens
Studio 5.26 on Linux under Wine 12) the LEAF editor plugin did not load (`leaf_status` →
`pluginInstalled: false`), so they are kept here as the test plan to run where the LEAF panel is
available. The same flows were exercised manually with the preview mouse and panel captures —
see `verification.md`.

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
