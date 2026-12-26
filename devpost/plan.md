**Format note:** the brief asks for "ONLY the 4 required header lines" but doesn't define them, so I used the seven-section structure. Send the four headers and I'll recast it. No tools were used, and API and component names need checking against the installed template.

# Updraft: Build Plan

**Fix before building: the science is wrong.** Rising dry air cools about 10°C per km, so 24°C air can't reach 12°C at 500 m. Use these values everywhere:

| Altitude | Parcel | State |
|---|---|---|
| 0 m | 24°C | Warm, invisible vapor |
| 1,000 m | 14°C | Dew point reached, cloud starts |
| 2,500 m | 7°C | Full cloud, rain |

Below cloud base it cools 10°C/km; above it, about 4.7°C/km, because condensation releases heat. The README should say this is a simplified model.

## 1) Concept
**Updraft: lift a warm piece of air off your table until it rains.**

For curious kids, and the adults they ask "why does it rain?"

Why judges pick it:
- **Design:** one gesture, one cause, one payoff, one reset.
- **Innovation:** you handle the air itself instead of watching a weather diagram.
- **Presentation:** it's understandable with the sound off.

The parcel must visibly **expand** as it rises (9 cm to 13 cm, exaggerated). Expansion causes the cooling; without it, the Lens teaches the wrong reason.

## 2) MVP vs stretch
**MVP**
- Table, amber parcel, 60 cm altitude ruler (0–2,500 m)
- Vertical grab and lift with live temperature
- Dew point marker at 1,000 m
- Cloud growth, rain, filling gauge
- Four captions and an Again button
- Lowering the parcel before rain reverses the cloud

**Stretch, in order**
1. Sound
2. Dry/humid air toggle that moves the cloud base
3. Finer cloud detail

**Cut:** voice, real-surface detection, multiplayer, scores, menus.

## 3) Architecture & isolation/VPS deployment
**Strategy:** use CLAD for planning, scene work and verification, with one small controller. Run plan-lens for real; its output is devpost/design-brief.md.

**Scene**
- UpdraftRoot
  - Table
  - AltitudeRuler (Ticks, DewPointLine)
  - ParcelHandle (collider, Interactable, InteractableManipulation)
  - ParcelVisual
  - Cloud (8–12 puffs)
  - Rain
  - RainGauge (Glass, Water)
  - Labels (Temperature, Altitude, Caption)
  - AgainButton

**Scripts**
- **ParcelModel.ts:** pure functions from altitude to temperature, size and cloud amount.
- **UpdraftController.ts:** states READY, LIFTING, CONDENSING, RAINING; input, visuals, reset.

**Interaction**
- The user moves an invisible handle. The visual follows only its clamped, smoothed Y position, so it can't drift off the ruler.
- Disable rotation and scaling.
- Releasing before rain holds the parcel in place.
- Rain latches at 2,500 m until Again.
- If InteractableManipulation misbehaves with the preview mouse, use Interactable drag events with the same clamp.

**Performance:** unlit materials, instanced puffs, one capped rain emitter, no real-time shadows.

**VPS**
- Run as a dedicated non-root user with its own Wine prefix and Xvfb display.
- Keep port 50040 on localhost.
- Work in C:\lens\updraft, save after every passing milestone, then commit.
- Keep Lens Studio open; recompile rather than restart.
- **Never commit .mcp.json or its Bearer token.** Gitignore it and commit a redacted example.

## 4) Visual/audio direction (Astra 6.3)
- **Look:** a luminous scientific instrument, not a cartoon weather app.
- **Palette:** amber #FFB347, cloud white #F4F8FF, rain cyan #6FD6FF, dew point mint #A8FFDC. Black is transparent on additive displays, so never rely on dark shapes.
- **Color logic:** amber fades to white as the parcel cools.
- **Type:** one clean sans; large temperature numerals; captions of six words or fewer.
- **Captions:** "Grab the warm air." / "Rising air expands and cools." / "Dew point. Cloud begins." / "It's raining."
- **Audio:** soft low hum, airy bloom at the dew point, close gentle rain. Use original or clearly licensed sound and log sources.
- **Banner and thumbnail:** a real preview capture of hand, parcel and rain, with the word "Updraft". No generated fake screenshots.

## 5) Demo script + social/submission copy
**Video: target 1:35, hard limit 1:55.** Mevlana narrates in his own voice, with English captions. This is a draft to rewrite in his words.

| Time | Picture | Line |
|---|---|---|
| 0:00–0:05 | Rain falling on table | "I just made it rain on a table." |
| 0:05–0:18 | Mevlana or title | "Why does it rain? Most of us answer with a diagram. I wanted an answer you could hold." |
| 0:18–0:58 | Uncut preview run | "This is warm air. As I lift it, it expands and cools. At 14 degrees it reaches its dew point, and a cloud begins. Keep going, and it rains." |
| 0:58–1:08 | Again, second lift | "Lower it before the rain, and the cloud disappears." |
| 1:08–1:27 | Concept-kill, brief, Lens Studio | "I started with 30 ideas and planned this one with the Devpost skill pack. An AI agent built it through CLAD. We corrected the physics before building." |
| 1:27–1:35 | Final scene | "Updraft is for anyone who has been asked why it rains." |

Show "Recorded in Lens Studio preview" on screen. Add a true personal reason only if Mevlana supplies one.

**YouTube:** upload, set to Public, add captions and thumbnail, then test the link logged out.

**Devpost**
- **Title:** Updraft
- **Tagline:** Lift warm air off your table until it rains.
- **Description:** "Updraft is a SPECS Lens for curious kids, teachers and parents. Grab a parcel of warm air and lift it. It expands, cools, reaches its dew point and becomes a cloud that rains on your table. It runs in Lens Studio preview and uses a simplified atmospheric model."
- **What I learned:** Mevlana writes this from the build log.
- **Built with:** Lens Studio, TypeScript, CLAD, Lens Studio MCP, Spectacles Interaction Kit, and the AI tools actually used.

**Repo root:** Lens Studio project files, devpost/ (design-brief.md, concept-kill.md), tests/leaf/, media/, README.md, CREDITS.md. The README covers the pitch, GIF, how to open and use it, model, limitations and AI disclosure.

**X, @birmorvanpir**
1. "Why does it rain? I built a Lens where you lift warm air off a table until it does." + clip
2. How expansion cools air + dew point clip
3. What went wrong in the build + repo and video links

Post elsewhere only where project sharing is welcome.

## 6) Build order with milestones
Each gate needs a clean compile, clean logs, a screenshot and a save.

1. **Preflight:** recheck rules; confirm MCP, preview and save/reopen work from the short path.
2. **Plan:** plan-lens brief with corrected physics.
3. **Input spike:** a plain sphere lifts, clamps and releases with the preview mouse. **No art until this passes.**
4. **Model:** check 0, 1,000 and 2,500 m values.
5. **Full loop in grey-box:** lift, cloud, rain, gauge, Again.
6. **Art and audio:** Astra's pass, checked on light and dark preview backgrounds.
7. **LEAF scenarios:** full lift rains; partial lift doesn't; lowering reverses the cloud; Again restores everything; three consecutive runs work.
8. **Capture test:** record one full run and check smoothness.
9. **Freeze:** clean clone opens and runs; secret scan passes.
10. **Video, then the Kiro Fable 5.2 + Gemini 4 Carbon gate.**
11. **Submit.**

**Calendar limits:** feature freeze Jan 15, video final Jan 20, submit Jan 22. The official deadline is Jan 25, 17:00 ET (Jan 26, 01:00 GMT+3).

**Submission checklist**
- [ ] Mevlana confirms age, residence and registration
- [ ] Video public and under 2:00
- [ ] Repo public, or shared with testing@devpost.com and jholmes@devpost.com
- [ ] Project files and devpost/ at repo root
- [ ] No tokens or company names
- [ ] Description and learnings complete
- [ ] Devpost status shows Submitted, not Draft

## 7) Risks & blockers

| Risk | Response |
|---|---|
| Choppy preview without a GPU | Cut particles and puffs first. If still poor, Mevlana approves capture on another machine with native Lens Studio. Disclose any speed-up. |
| Grab fails in preview | Milestone 3 exposes it early; use drag events. |
| MCP token changes on restart | Reread the local config and reconnect; never hardcode it. |
| Wine crash or corrupted project | Commit at each gate; keep the last good copy outside the working folder. |
| Low memory | Add swap; run nothing else during preview or capture. |
| CLAD incompatible with the executor | **Unverified.** Test at preflight; the rules require building through CLAD. |
| Template or asset licensing | **Unverified.** Check before making the repo public. |

**Needed from Mevlana:** eligibility confirmation, voice recording, personal reason, account logins, final submit.