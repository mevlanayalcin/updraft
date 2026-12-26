# UPDRAFT — Visual & Audio Direction

**Art direction: a miniature atmospheric laboratory.** Think precision meteorological instruments, suspended water droplets and sunlight through mist. The room is the backdrop. Every illuminated mark explains something.

## 1. Visual identity

| Element | Color | Lens Studio treatment |
|---|---|---|
| Warm parcel | `#FFAA38` | Unlit vertex-color sphere, luminous rim |
| Cool parcel | `#FFE6B5` | Gradually desaturated, translucent core |
| Cloud | `#F2F8FF` | Soft-edged overlapping particle billboards |
| Rain | `#6FCBFF` | Narrow tapered particle streaks |
| Dew line | `#53EFCD` | Solid unlit horizontal rule |
| Ruler | `#91ABBC` | Thin unlit geometry, 65% intensity |
| Text | `#F5FAFF` | Unlit, full intensity |
| Again | `#FFB64F` | Outlined button with matching lettering |
| Table edge | `#7896A8` | Fine illuminated perimeter, 45% intensity |

**Parcel:** A single continuous sphere with a brighter outer 12% and faint internal vertical convection wisps. Interpolate amber → pale according to temperature. Preserve a visible amber nucleus inside the forming cloud.

**Cloud:** Seven asymmetrical, overlapping flattened ellipsoids. Broad, relatively flat underside, uneven cauliflower crown. Largest lobe slightly off-center. Avoid identical cotton balls.

**Rain:** 1.5–2.5 cm streaks, approximately 1 mm wide, 35–50 drops/second. Tiny expanding rings disappear on table contact.

**Additive discipline:** Black contributes nothing. Control brightness through RGB intensity. Avoid stacked additive whites, fake dark panels, bloom filters and filled table surfaces. Test against a bright wall.

## 2. Typography

**Barlow** — Google Fonts. Industrial, approachable, excellent numerals.

| Usage | Weight | Visible capital height |
|---|---:|---:|
| Temperature | Bold 700 | 3.2 cm |
| State caption | SemiBold 600 | 2.5 cm |
| Again | Bold 700 | 2.4 cm |
| Dew point | SemiBold 600 | 2.0 cm |
| Altitude labels | Medium 500 | 1.6 cm |

At 1.1 m, measure rendered glyphs. Keep captions on one line above the experiment, ruler left, temperature right. Label every 500 m. Face text toward the viewer with restrained yaw adjustment. Reserve 3 cm clearance around moving geometry.

## 3. Motion & feel

- **Hover:** Rim brightens 25% over 140 ms. Two small opposing grip arcs appear.
- **Pinch:** Arcs close over 90 ms. Follow vertical hand movement directly with approximately 45 ms smoothing.
- **Cloud:** First condensation over 420 ms. Stagger subsequent lobes by 70 ms using cubic ease-out. Growth follows altitude.
- **Rain:** Ramp emission over 350 ms. Drops accelerate downward. Fill gauge linearly over 4.5 seconds, starting at first impact.
- **Again:** 18 × 7 cm rounded rectangle. Hover thickens outline. Press recedes 3 mm over 80 ms.
- **Reset:** Rain stops, cloud dissolves in 280 ms, parcel descends and warms over 650 ms using smoothstep. No overshoot.

## 4. Original procedural audio

Render mono 48 kHz WAV assets. Keep peaks below −6 dBFS.

| Cue | Synthesis recipe |
|---|---|
| Warm air | 196 Hz sine + 392 Hz at −18 dB. Four-second loop, 0.25 Hz amplitude modulation ±6%. Fade out as air cools. |
| Pinch | 620→410 Hz sine sweep, 65 ms, 3 ms attack, exponential decay. |
| Dew point | Pink noise, band-pass 1.2→3.6 kHz, 750 ms, 180 ms attack, smooth decay. |
| Rain | Six-second crossfaded pink-noise loop, 600 Hz–8 kHz, randomized 12 ms filtered ticks at 45/second. |
| Reset | Filtered noise sweep 2.8 kHz→350 Hz, 480 ms, 30 ms attack. |

Under Wine, skip the continuous hum first if playback crackles. Prioritize condensation and rain.

## 5. Banner & thumbnail

Use a **real preview capture** at peak rainfall, with the hand, cloud, gauge and ruler visible.

- **README:** 1600 × 600. Experiment occupies right 60%. Left-aligned `UPDRAFT` in Barlow Bold 700, uppercase, tracking +0.08em. Below: `Lift warm air. Make rain.`
- **YouTube:** 1280 × 720. Tight crop around cloud and hand. Upper-left `MAKE IT RAIN` in white Barlow Bold, `RAIN` amber. Small `UPDRAFT` beneath. Darken only the photographic background behind editorial text.

## 6. Demo edit — 1:36

| Time | Picture |
|---|---|
| 0–5s | Final lift, sudden rainfall, gauge filling. |
| 5–13s | Reset. Establish room, table and interaction. |
| 13–32s | Uninterrupted pinch and lift. Show expansion and cooling. |
| 32–47s | Hold at 1,000 m. Explain condensation. |
| 47–62s | Complete ascent. Show rainfall and collection. |
| 62–77s | Real Lens Studio hierarchy, altitude mapping and cloud construction. |
| 77–91s | Second complete interaction, minimal narration. |
| 91–96s | Rain continues beneath wordmark. |

Use hard cuts, human narration and original SFX. White Barlow SemiBold subtitles, 48 px at 1080p. Identify preview footage honestly. No simulated headset footage.

## 7. Taste vetoes

No smiling clouds, neon holographic dashboards, glowing hexagons, decorative equations, confetti rain, oversized floating menus, cinematic trailer bass, stock music or synthetic enthusiasm.

**The signature moment is the first white wisp appearing exactly as the amber parcel crosses the mint dew line. Protect that moment.**