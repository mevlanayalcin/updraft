---
status: approved
---

> **Superseded.** This is the plan for the first version, submitted on 26 December 2026. The current plan is [`../design-brief.md`](../design-brief.md).

# Design brief: Updraft

<!-- Planned with the Learn AR with SPECS plan-lens skill (challengepost/learn-specs) and checked
against references/ar-design-rules.md and references/preview-limits.md. The learner is Mevlana
Yalcin, building solo for Learn AR with SPECS Round 3. -->

## The one spatial moment
Standing at a small virtual table in your room, you pinch a warm parcel of air, lift it, and watch
it expand and cool: the cloud blooms around it at the dew point (1,000 m) and rain falls onto the
table at 2,500 m.

## Why it belongs on glasses
- Uses: draws in the world, leaves your body free, shares your view
- Why it's better than the phone or laptop version: a phone can play a rain animation, but it can't
  put a weather system at table scale in your room, let you grab the air itself, and let you walk
  around the cloud while rain lands where you can reach it. The sky becomes something you hold.

## Product or overlay
- Type: product (the virtual thing is the experience)
- What the real version would sense: nothing; it is a teaching model, not a recognition app
- Stand-in for the preview: none needed

## Where things live
- Where the user is looking during the main task: down at the table (about 0.8 m away, a little
  below eye level), then up the lift column to about 1.2-1.4 m high, all in front of the user.
- Virtual table: 70 cm x 50 cm, centered 0.8 m in front of the user, top at 0.75 m height (default).
- Air parcel: 9 cm glowing amber orb, starting 25 cm above the table center (about 1.0 m high). It
  visibly expands to 13 cm as it rises, because expansion is what cools it (exaggerated for clarity).
- Lift column: a faint light altitude ruler 62.5 cm tall above the table, marked 0 m, 1,000 m and
  2,500 m in model meters (1 cm on the ruler = 40 model meters).
- Temperature gauge: a 12 cm tall vertical bar floating 10 cm to the right of the parcel, reading
  24 C at the table, 14 C at 1,000 m and 7 C at 2,500 m, with a bright "dew point 14 C" line at the
  1,000 m mark.
- Cloud: soft white puffs that appear around the parcel from 1,000 m (14 C) and grow into a ~35 cm
  cloud by 2,500 m (7 C).
- Rain: short light streaks falling from the cloud to the table, starting at 2,500 m.
- Rain gauge: a clear 6 cm tall, 4 cm wide cylinder on the table under the cloud; it fills over
  about 3 seconds while it rains.
- Caption card: one short light line at the top of the column, <= 6 words, changing by state:
  "Grab the warm air." -> "Rising air expands and cools." -> "Dew point. Cloud begins." ->
  "It's raining."
- Physics note: simplified atmospheric model. Dry air cools ~10 C per km below cloud base
  (24 C at 0 m -> 14 C at 1,000 m); above cloud base it cools ~4.7 C per km as condensation
  releases heat (14 C at 1,000 m -> 7 C at 2,500 m).

## Hands and input
- Grab and lift the parcel: pinch on the orb, hold, and move up; the parcel follows the lift
  column between 0 m and 2,500 m model meters (clamped and smoothed so it cannot drift off the
  ruler).
- Release: open the pinch; the parcel stays where you left it so you can look around the cloud.
- Reset: one big "Again" button (14 cm wide, 6 cm tall) on the front edge of the table returns the
  parcel to 0 m, clears the cloud and rain, and empties the rain gauge.
- Targets are big and highlight when aimed at.
- Voice (if any) and the button that does the same job: none.

## When things show
- On start: the parcel is at 0 m, amber, with the gauge at 24 C, the dew-point line at 1,000 m
  marked, and the caption "Grab the warm air." visible.
- From 1,000 m (14 C): cloud puffs begin to form, the dew-point line glows, and the caption reads
  "Dew point. Cloud begins."
- From 2,500 m (7 C): the cloud is full and rain falls into the rain gauge; the caption changes to
  "It's raining." Rain latches until "Again".
- Below 1,000 m again before rain: the cloud fades out and the caption returns to
  "Rising air expands and cools."; the gauge keeps its water until "Again".
- If something needs attention out of view: none; everything stays in front of the user.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. On launch, a glowing amber air parcel floats above a virtual table with a temperature gauge
   reading 24 C and an altitude of 0 m, and the caption says "Grab the warm air."
2. Pinching the parcel and dragging up raises the altitude reading, lowers the temperature, and
   grows the parcel from 9 cm to 13 cm; the dew point line (14 C) is crossed at 1,000 m and white
   cloud puffs begin to form around the parcel.
3. Lifting to 2,500 m (7 C) produces a full white cloud and rain falling onto the table; the rain
   gauge visibly fills; the caption reads "It's raining."
4. Lowering the parcel below 1,000 m before rain clears the cloud, or pinching "Again" clears the
   cloud and rain and returns the parcel to 24 C at 0 m.
5. All labels are readable from the standing position, and the parcel and "Again" button are both
   within arm's reach in front of the user.

## Out of scope
- Real weather data, real-world recognition, wind, snow, hail, and saved progress between sessions.
- No sound is required; a soft rain loop is optional if simple.

## Risks and open questions
- The display is additive, so the cloud, parcel, gauge and text must stay light and bright; dark
  panels would disappear. The cloud's softness with primitives and particles is the main look risk.
- Comfort over long use and real hand tracking are feel unproven; the preview only proves the logic
  and layout.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
