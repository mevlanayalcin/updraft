# Updraft

**Lift warm air off your table until it rains.**

Updraft is a SPECS Lens built for **Learn AR with SPECS — Round 3** (Devpost × Snap). It turns the
science of why it rains into one thing you do with your hand: lift a parcel of warm air off a
small virtual table, watch it expand and cool, and at the dew point a cloud blooms around it and
rain lands on the table.

![Updraft — raining in Lens Studio 5.26 preview](devpost/screenshots/03-raining.png)

- **Built for:** curious kids and the grown-ups who keep answering "why does it rain?" — plus
  teachers and museum floors.
- **Runs in:** Lens Studio 5.26 preview, SPECS 27 device, Interactive input (SPECS Base Template +
  InteractionKit 4.0). No SPECS glasses required.
- **Demo video:** https://youtu.be/xfaVHGxfZPc
- **Devpost:** https://devpost.com/software/updraft

## The moment

1. A glowing amber parcel of air floats above a glass table at **24 °C** and **0 m**.
   Caption: "Grab the warm air."
2. Lift the parcel. It expands (9 cm → 13 cm) and cools. The temperature gauge drops toward the
   bright mint **dew point 14 °C** line at **1,000 m**. Caption: "Rising air expands and cools."
3. At **1,000 m** the dew point is crossed: white cloud puffs start to form around the parcel.
   Caption: "Dew point. Cloud begins."
4. At **2,500 m** (**7 °C**) the cloud is full and rain falls onto the table, filling the clear
   rain gauge. Caption: "It's raining."
5. Press **Again** on the front edge of the table to reset and run it again.

In Lens Studio's Interactive Preview the parcel lifts on a click/drag (the preview mouse stands in
for a pinch); on SPECS, pinch-and-lift is handled by InteractionKit (`Interactable` +
`InteractableManipulation`) and the **Again** button is an `Interactable` too.

## Why glasses

A laptop can play a rain animation. Glasses can put a weather system at table scale in your room,
let you grab the air itself, and let you walk around the cloud while rain lands where you can
reach it. It draws in the world, shares your view, and leaves your body free.

## The science (simplified atmospheric model)

- 0 m: 24 °C, dry air. Dry air cools **10 °C per 1,000 m** as it rises → **14 °C at 1,000 m**.
- 14 °C is the parcel's dew point: condensation begins and the **cloud base is at 1,000 m**.
- Above cloud base, condensation releases heat, so the parcel cools more slowly, about
  **4.7 °C per 1,000 m** → **7 °C at 2,500 m**, where the cloud is full and rain starts.
- The parcel visibly expands as it rises because expansion is what cools it (exaggerated from
  9 cm to 13 cm for legibility).

## Repository layout

```
Updraft.esproj                 Lens Studio 5.26 project (SPECS Base Template)
Assets/
  Scene.scene                  scene with Camera (World tracking), Lighting, InteractionKit, UpdraftRoot
  Scripts/UpdraftController.ts the single controller script that builds and drives Updraft
  Meshes/                      Sphere, Box, Cylinder (primitive meshes)
  Materials/                   12 unlit materials (warm, hot core, cloud, rain, dew line, …)
  Render/                      Base Template render assets
Packages/InteractionKit.lspkg  InteractionKit 4.0 (Installed via Base Template)
devpost/
  design-brief.md              plan-lens design brief (approved)
  concept-kill.md              30 one-sentence ideas → blind pairwise → top 3 → Updraft
  plan.md                      Bedrock Opus 5.6 build plan (fleet-plan)
  astra-direction.md           GPT-6.3 Astra visual/audio direction (fleet-astra)
  tests/verification.md        done-criteria checks with preview captures and runtime logs
  tests/leaf-scenarios.md      LEAF scenario outline for a native Lens Studio install
  screenshots/                 native preview-panel captures (ready, dew point, raining, reset)
```

## How to open and try it

1. Install Lens Studio 5.25 or later (tested with **5.26.0** on Windows; also ran under Wine 12 on
   Linux for this build).
2. Open `Updraft.esproj`. Keep the `Packages/InteractionKit.lspkg` package.
3. Open **Preview** → device **SPECS 27** → input **Interactive** (Evening Outdoor room works well).
4. In the Preview, click the amber parcel to lift it: first click takes it to the 1,000 m dew
   point, second click to the 2,500 m summit where it rains. Click **Again** to reset. You can
   also drag up/down while holding the mouse button to move it continuously.

## Verification

- TypeScript compile: `RecompileTypeScriptTool` → **succeeded**.
- Preview runtime: `RunAndCollectLogsTool` refresh → **success**, no runtime errors; the script
  logs `Updraft: onAwake`, `parcel interactable enabled=true colliders=1 targeting=3`,
  `again interactable enabled=true colliders=1`, `Updraft: events wired`, `Updraft: onStart`.
- Done criteria 1–5 verified with real mouse input in Preview 1 and native panel captures —
  see [`devpost/tests/verification.md`](devpost/tests/verification.md) and
  `devpost/screenshots/`.
- LEAF status: the Leaf 4.0.1 package and the LEAF plugin were installed from the Asset Library
  and reported ready, but `run_leaf_scenario` was **not executed** in this headless Linux/Wine
  Lens Studio session. The same flows were exercised with the preview mouse and panel captures
  and are written up as scenarios in
  [`devpost/tests/leaf-scenarios.md`](devpost/tests/leaf-scenarios.md). LEAF tests are not
  required by the official Round 3 rules (which require planning with the skill pack, building
  through CLAD in Lens Studio preview, a public video and a repo with `devpost/`).

## Limitations (preview-only Lens)

- Simplified physics model (constant lapse rates, fixed dew point, exaggerated expansion).
- No real weather data, no real-world recognition, no wind/snow/hail, no saved progress between
  sessions, no sound.
- Rain latches at the summit until **Again**; lowering the parcel before rain reverses the cloud.
- Comfort over long use, real hand tracking, and recognition are **feel unproven** — only the
  logic and layout were verified in Lens Studio preview.
- Does not record, identify, or follow people.

## What I learned

I started with 30 one-sentence ideas, ran a blind pairwise tournament, and picked Updraft because
it is one gesture and one "aha" — lift air, make rain. The physics check changed the design: dry
air cools about 10 °C per kilometre, so 24 °C air reaches its 14 °C dew point at 1,000 m (not
500 m), and above cloud base condensation releases heat so it cools ~4.7 °C per km to 7 °C at
2,500 m. I also learned that the preview interaction is the product: making the parcel, dew-point
line, cloud, rain and gauge provable with a click mattered more than adding features.

## Credits and AI disclosure

- **Planning:** Devpost Learn `plan-lens` skill pack (`challengepost/learn-specs`); design brief
  in `devpost/design-brief.md`. Concept tournament in `devpost/concept-kill.md`.
- **Build:** built in Lens Studio 5.26 through the **Lens Studio MCP server**
  (`http://localhost:50040/mcp`, MCP client `updraft-builder v0.1`) with the **CLAD plugin**
  (`ls-clad` from `lens-studio-devs/ls-extensions`). CLAD usage: cloned the plugin
  (`skills/`, `agents/`, `hooks/`, `references/`), followed its `specs-*` skills
  (`specs-project-init`, `specs-bootstrap-scene`, `specs-build-experience`,
  `specs-preview-interaction`, `verify-preview`, …), ran its editor-api script
  `save-project-safe.ts` via `ExecuteEditorCode`, and initialised the project with its agent
  setup (`CLAUDE.md`, `AGENTS.md`, `Docs/`, `.clad/`, agent MCP configs). Lens Studio's CLAD
  tool bridge recorded **188 external CLAD tool calls** in
  `PluginsUserPreferences/CladToolUsage.data.yaml`. MCP tools used for the build: `scene-graphql`,
  `asset-graphql`, `ExecuteEditorCode`, `RecompileTypeScriptTool`, `RunAndCollectLogsTool`,
  `CapturePanelScreenshotTool`, `PreviewPanelTool`, `ListInstalledPackagesTool`,
  `InstallLensStudioPackage`, `SearchLensStudioAssetLibrary`, `leaf_status`.
  A Bedrock Opus 5.6 planning pass (`fleet-plan`) and a GPT-6.3 Astra art-direction pass
  (`fleet-astra`) informed the layout, palette and motion.
- **AI disclosure:** The Lens script, scene and materials were authored by an AI coding agent
  (DeepSeek V4.1 Flash 1214 Max in the T3 Code harness) under the human entrant's direction;
  the concept choice, rules compliance, video and submission were reviewed by the entrant.
- **Assets:** primitive meshes and unlit materials generated inside Lens Studio; no third-party
  models, music, fonts or textures were used. The Lens itself is silent; the demo video's rain
  noise and soft pad are procedural audio generated in ffmpeg during editing (added in
  post-production, not part of the Lens).
