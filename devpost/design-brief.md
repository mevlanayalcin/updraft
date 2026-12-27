---
status: built
---

# Design brief: Updraft

<!-- Follows the template and rules of the Learn AR with SPECS plan-lens skill (challengepost/learn-specs).
An AI agent filled it in from the entrant's instructions. It is not a transcript of an interview.
Version 2: the first build drew its own table, showed eight labels at once, and its rain never reached the table.
This version uses the table that is really in the room.
Changed after a test audience of one (an AI art director judging the video cold): you used to drag the cloud-start ring itself, so the
answer was also the question. Now you change the air and the ring answers. And last time's result used to be a thin line on the glass.
Now the glass itself stays.
Who it is for: curious adults, who nod along when the forecast mentions the dew point. The first version said "for curious kids". That was wrong for
this platform: SPECS accounts are for people of 18 and over, and Snap's developer policy asks not to target minors. -->

## The one spatial moment
At your own coffee table, you pinch a pocket of warm air and lift it. It swells and cools, turns into a cloud at a
ring of green light, and rains onto the real wood and into a glass.

## Why it belongs on glasses
- Uses: draws in the world, leaves your body free
- Why it's better than the phone or laptop version: you lift the air with your own hand, at a real place on a real
  table, and you can walk around the cloud you made while it rains. On a phone one hand holds the phone.

## Product or overlay
- Type: product (the virtual thing is the experience)
- What it senses: the tabletop, with World Query, so the ring lies down on the real table by itself
- Stand-in for the preview: none. World Query finds the coffee table in Preview's Evening Room too. Where there is no surface the ring floats and you place it by hand

## Where things live
- The table is the real one in the room. The Lens draws no table.
- Ring of light: 29 cm across, flat on the table, about 1 m away and below eye level.
- Warm air: 6 cm across, floating 4 cm above the table, swelling to 9 cm as it rises.
- Lift: 32 cm for 2,500 m of sky (1 cm is about 80 m).
- Green ring: where cloud starts. 17 cm up for the starting air. It sinks to 11 cm for damp air and rises to 27 cm for dry air. A dashed ring stays where the cloud started last time.
- Damp-air control: a drop, 4 cm tall, that slides along the near edge of the table ring. It fills up towards the damp end.
- Cloud: flat, frayed base at the green ring, up to 42 cm above the table and 25 cm wide.
- Glass: an ordinary tumbler, 6.7 cm tall, standing in the rain. Full ones move to the right of the ring and stay there: the last two, each with a small drop that shows how damp its air was.
- Temperature: one number that rides beside the air.

## Hands and input
- Pinch and drag, for everything: put the ring down, lift the air, slide the drop.
- One button, "Again", 10 cm wide on the near edge of the ring. It appears only after the rain.
- Let go at any height and the air waits there.
- Voice: none.

## When things show
- On start: the ring follows your gaze and lies on whatever table you look at. "Pinch to put it on your table."
- After placing: the glass, the green ring and the warm air grow out of the table ring. "Pinch and lift the warm air." 24 °C.
- While lifting: the temperature, and "Cloud starts here" beside the green ring.
- Crossing the ring: the first wisp, and "Tiny drops make a cloud" for two seconds.
- While it rains: no words at all.
- After the rain: one line about the result, and "Again".
- After "Again": the full glass moves aside, an empty one takes its place, the drop appears, and one hint: "Slide the drop for damper air."
- While sliding: more specks of water in the air, and "Cloud starts lower" beside the green ring as it sinks.
- Never more than three things to read at once.

## Done criteria
Each one can be checked in Lens Studio's preview, and each has a LEAF scenario.
1. Looking at the table lays the ring on it. A pinch keeps it exactly there.
2. Lifting the air lowers the temperature by 10 °C per 1,000 m and makes the air swell. Let go and it stays.
3. The first wisp appears when the air reaches the green ring, at 14 °C for the starting air. Lower it and the wisp fades.
4. At the top it rains: every drop lands on the table or in the glass, and the glass fills. No words while it rains.
5. "Again" moves the full glass aside with its water and puts an empty one in the rain.
6. With damper air the cloud starts lower and the glass fills higher than last time. With drier air, the opposite.

## Out of scope
- Real weather data, wind, snow, saved progress, a quiz, a score, other people's glasses.

## Risks and open questions
- The display adds light, so white cloud over a bright window will look thin.
- Whether a pinch on real hardware feels as steady as in the preview: feel unproven.
- World Query has only been tried on Preview's furniture, not on a real table: feel unproven.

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
