# M1.5C: Station grounding shadows

**Status:** 1 Dec 2026.
- **Shadows:** the C3 candidate is approved by the owner and installed unchanged.
- **Static Lite:** synchronized by a targeted delta, not a full re-bake (§12).
- **Creative Studio smoke:** investigated. It is a perception effect of correct scene depth, not a defect, so no change was made (§11).

§1–9 are the review-stage record; §10–13 are the finalization.

**Branch:** `feat/lab-v2`, from `56fc21c`.

**Scope:** desktop Cinematic lab (`/lab-v2`), the grounding of four stations: Engineering, Educational, Creative Studio, Experience. Playground is the reference and is not modified.

## Summary

| | |
|---|---|
| **Why the stations looked different** | Playground stands on the floor through three layers: a tight contact rim, an **occlusion** (the polished floor in front of its base is dimmed, because it reflects the dark station instead of the room's lamps), and a strong **ambient** shadow when raised (up to 0.81). The other four have only M1.4G's contact band. At rest their floor sheen runs right up to the stone. Raised, their soft shadow is at most 0.3, so they seem to float. |
| **Also found** | The four stations' soft shadows were built from 10–13 stacked low-alpha SVG shapes. Chromium composites each shape in 8 bits, and the rounding piles up towards black, about one level per shape on a dark floor (18 shapes at α 0.014 took 17 levels off a floor of 38, where one α 0.25 layer takes 10). A stacked-shape approach cannot hit a calibrated profile. |
| **Correction** | Each of the four gets Playground's occlusion and ambient, generated from its own ground contour by `scripts/m15c-ground.py` as single alpha images, each composited once (as Playground's occlusion PNG is). The occlusion uses the reference profile in scene px, minus what the station's own contact band already provides. The ambient uses Playground's radial model, scaled to each station's own rise. |
| **Result at rest** | From 4 px below the foot, all four match Playground's darkening to within ±0.02 down to 60 px (table in §4). |
| **Result raised** | Educational matches the reference gap, and Engineering is close. Creative Studio and Experience darken the same way wherever their strip is unlit. Under the lit strip, the strip's own (approved, powered) floor light shows through (§8). |
| **Unchanged** | Playground; lift distances and timing; contact shadows (`m14g/contact.png`); stone, strips, powered lighting, connections, hub, camera, palette; homepage and project pages (pixel-identical, §13). Lite, tablet and phone views change only by the same floor dimming, through Static Lite (§12). |

## 1. Current shadow implementations (at `56fc21c`)

| Station | Contact at rest | Off the floor | Floor sheen in front |
|---|---|---|---|
| **Playground** (reference) | `PlaygroundGround` contact: a CSS radial-gradient rim round the fitted foot ellipse. Opacity 0.9, falling to 0.3 with `--lp` | `PlaygroundGround` ambient: a radial gradient (0.9 → 0) in an ellipse 1.08× wide, 1.47× high and 3 px lower at full lift; opacity 0.9 × `--lp` | `m14g1/playground-occlusion.png` (α ≤ 0.255), reflection-modelled (`m14g-floor.py`). It drops 18 px × `--lp` and fades 30 %, like the reflection |
| Engineering | Its share of `m14g/contact.png` (α ≤ 0.46), clipped; fades to 0.3 by full lift | Blurred SVG path (`feGaussianBlur`), opacity 0.3 × `--el` | none |
| Educational | Its share of `contact.png`. At lift, it is handed to rising copies (side, edge) | 10 stepped ellipses, total 0.3 | M1.4AA's `REFLECT`: 13 stepped ellipses, nominal 0.3, about 22 px deep |
| Creative Studio | Its share of `contact.png`; a rising edge copy | 10 stepped outlines, total 0.3 (`cre-aloft`) | none |
| Experience | Its share of `contact.png`; a rising edge copy | 10 stepped outlines, total 0.3 (`exp-aloft`) | none |

**No baked shadows** in the station artwork: the recovered stations' PNGs end at the stone. Playground's `stations/playground.png` ends at its base (α 250 → 2 across one row).

**Floor lighting.** The four stations' rings and reflections are additive light in `m14h4/floor-light.png`. Creative Studio and Experience also have their strips' standby spill on the floor right at the foot (`m14j3/creative-floor-rest.png`, `m14j4/experience-floor-*.png`, plus-lighter). When powered, the strips' floor light is drawn with the station (above the ground layers).

## 2. Playground's reference characteristics (measured)

Darkening = 1 − (frame ÷ the same frame with the grounding hidden), luminance, median across the front.

- **Contact:** 0.34 / 0.33 / 0.13 over the first three floor rows below the base, then nothing. Crisp, about 3 px.
- **Occlusion** (every column the same): 0.17 at the foot, peak 0.255 at 16 px, then 0.21 @30, 0.17 @40, 0.11 @60, 0.07 @80, 0.04 @100, 0 at about 116 px. Its sides soften over about 36 px and narrow with depth.
- **Ambient at full lift** (18 px): the gap darkens from 0.68 under the platform to 0.50 at the old foot line, 0.27 at +0.25 × rise, and about 0 by +0.75 × rise. Radially it is tight at the front (≈ 11 px falloff) and wide at the sides (≈ 54 px). At the foot its sides are only ≈ 0.1.
- **With the lift:** the contact eases off (0.9 → 0.3). The ambient grows and advances from under the base: its front edge at 18 × (`lp` − 0.2) px. The occlusion drops with the reflection.

## 3. Differences found in the other four (at `56fc21c`)

| Darkening at depth below foot (px) | 1 | 2 | 4 | 8 | 14 | 30 | 60 |
|---|---|---|---|---|---|---|---|
| Playground (ref.) | 0.44 | 0.29 | 0.21 | 0.24 | 0.26 | 0.21 | 0.11 |
| Engineering | 0.16 | 0.39 | 0.20 | 0.07 | 0 | 0 | 0 |
| Educational | 0.51 | 0.52 | 0.34 | 0.20 | 0.08 | 0 | 0 |
| Creative Studio | 0.20 | 0.28 | 0.15 | 0.06 | 0 | 0 | 0 |
| Experience | 0.19 | 0.28 | 0.16 | 0.06 | 0 | 0 | 0 |

(`results/rest-profile-before.json`)

- **At rest:** the contact is comparable, but nothing follows it. The floor's sheen reaches the stone, and the band ends abruptly at about 8–10 px.
- **Raised:** a soft shadow of at most 0.3 (Playground: 0.81). The gap under the raised stone stays almost as light as the open floor (`work/sheets/cmp-five-p100-1x.png`, "before").
- **Stacked-shape rounding:** see Summary. This also makes M1.4AA's `REFLECT` render darker than its nominal 0.3. It measures 0.30 at the foot and is 0.13 at 10 px, where the nominal value is 0.10.

## 4. Corrections (the candidate)

**Generated assets:** `scripts/m15c-ground.py` writes new files only (`public/scene/v2/m15c/`). Each station gets:
- `<station>-occlusion.png`: on the floor;
- `<station>-ambient.png`: off the floor.

The assets are black, alpha only, and cropped. Placement is written to `components/lab/station-ground-data.ts`. The ground contours are the existing ones from the Lift components (M1.4J). The backs are moved 6 px further under the stone, so they stay hidden at full height.

- **Occlusion:**
  - Target: Playground's total at each depth (rim and occlusion), with its lateral softening (36 px) and narrowing (0.35 px per px).
  - Per pixel, it adds only what the station's own contact band (`contact.png` α) leaves short of that target. For Educational it also subtracts `REFLECT` as rendered, so M1.4AA's band stays exactly as set.
  - It is drawn **under the floor's light** (`SceneV2`, after the environment), so rings, reflections, strip spill and powered light keep all of theirs.
  - With the lift it moves rise × `v` down and fades 30 %, as Playground's does.
- **Ambient:**
  - Playground's radial gradient. Along each ray from the foot's centre, the shadow's edge is the foot pushed out by 0.75 × rise (Playground: 14.1 px front, 12.6 px sides, on 18 px).
  - It keeps the reference's tight front and soft, light sides. An earlier distance-based version left dark "wings" at the platform ends; this version replaces it.
  - Opacity follows `v`. The image moves up rise × (1 − `v`), so its front edge is at rise × (`v` − 0.25) (Playground: 18 × (`lp` − 0.2)). Its sides spread with `v` (per-station `spread`).
- **Contact:** unchanged (`contact.png` shares, their lift hand-offs, M1.4AA's `REFLECT`).
- **Lite mode:** Engineering's ambient is still not mounted in lite. The others are transparent at `v` = 0, as before.

### At rest, after (`results/rest-profile-c3.json`)

| Depth (px) | 1 | 2 | 4 | 8 | 14 | 20 | 30 | 40 | 60 | 80 |
|---|---|---|---|---|---|---|---|---|---|---|
| Playground (ref.) | 0.44 | 0.29 | 0.21 | 0.24 | 0.26 | 0.25 | 0.21 | 0.16 | 0.11 | 0.07 |
| Engineering | 0.26 | 0.39 | 0.22 | 0.24 | 0.25 | 0.25 | 0.20 | 0.06* | 0.07 | 0.07 |
| Educational | 0.51 | 0.52 | 0.34 | 0.24 | 0.26 | 0.25 | 0.21 | 0.16 | 0.10 | 0* |
| Creative Studio | 0.26 | 0.29 | 0.23 | 0.24 | 0.24 | 0.25 | 0.22 | 0.17 | 0.10 | 0.06 |
| Experience | 0.25 | 0.29 | 0.23 | 0.25 | 0.26 | 0.25 | 0.22 | 0.17 | 0.12 | 0.07 |

\* Where something drawn above the floor covers it: the connection line below Engineering, and the hub in front of Educational.

### Raised, full height (`results/lift-profile-c3.json`; depth in units of the station's own rise; 0 = resting foot line)

| Depth / rise | −0.75 | −0.5 | −0.25 | 0 | +0.25 | +0.5 |
|---|---|---|---|---|---|---|
| Playground (ref., 18 px) | 0.68 | 0.63 | 0.54 | 0.50 | 0.27 | 0.10 |
| Educational (10 px) | 0.73 | 0.63 | 0.48 | 0.30 | 0.22 | 0.19 |
| Engineering (12 px) | 0.55 | 0.46 | 0.32 | 0.19 | 0.12 | 0.04 |
| Creative Studio (10 px) | 0.24 | 0.25 | 0.20 | 0.15 | 0.12 | 0.04 |
| Experience (10 px) | 0.31 | 0.25 | 0.20 | 0.18 | 0.14 | 0.04 |

Creative Studio and Experience are medians across the whole front. Under the **unlit** stretch of Experience's strip, the gap darkens 0.35–0.46. Under the lit stretch it darkens 0.12–0.18, because the strip's own powered floor light is added on top (§8). At 0.35 and 0.65 of the lift, Educational follows the reference; the other three are lighter mid-lift for the same reason.

## 5. Files changed

| File | Change |
|---|---|
| `components/lab/station-ground.tsx` (new) | `GroundOcclusion`, `GroundAmbient`: an image at its scene rectangle in a frame-sized SVG (as `SceneImageInSvg`, gated by `PlateGate`) |
| `components/lab/station-ground-data.ts` (new, generated) | Rectangles, centres, spread |
| `components/lab/{Engineering,Educational,Creative,Experience}Lift.tsx` | The old soft shadow (blurred path or stepped shapes) is replaced by `GroundAmbient`. New `<Station>Occlusion` export. Foot contours moved to the generator. No `LiftSpec` or timing line changed |
| `components/lab/SceneV2.tsx` | Mounts the four occlusions between the environment and the floor light. Playground's code is untouched |
| `scripts/m15c-ground.py` (new) | Generator (reads `m14g/contact.png`; Playground's constants are documented in it) |
| `public/scene/v2/m15c/*.png` (new, 8 files, 2.5–7 KB each) | Candidate assets at new paths. Nothing under `public/` was replaced |
| `docs/m1.5c/` | This record, scripts, results |

Not touched: `scripts/visual/cdp.mjs` (pre-existing modification), `docs/m1.4l/KOREEZ-CONTENT-AUDIT.md` (untracked), `tsconfig.json` (a `next build` with a separate dist dir rewrites it; restored), `AGENTS.md`.

## 6. Verification

- **TypeScript:** `tsc --noEmit` clean.
- **Isolation** (`results/isolation.json`): M1.4Z's 22 cases.
  - Setup: production builds of `56fc21c` (temporary worktree, `:3111`) and this tree (`:3110`), both webpack. Reduced motion, so stations rest.
  - **Lite** (4 cases), **tablet portrait**, **all phone portrait/landscape cases**, **homepage** (5) and **project pages** (5): 0 px differing, identical DOM fingerprints.
  - **Cinematic** (5 cases): differs as intended. 13 fewer elements (the stepped shapes became one image each); the fingerprint rows shift accordingly.
  - Cinematic regions (`results/cinematic-diff-regions.json`): in the four resting-view cases, **every differing pixel is inside the four occlusion rectangles, and none is lighter**.
  - At 1920 × 945 with Playground selected (camera zoomed), 6,953 sparse px differ outside those regions. Nearly all are 1-level deltas on pairs of rows about 254 px apart (raster-tile seams under the zoom). 164 px exceed 8 levels, all on rows 440–441 across the arcade cabinet. The baseline against itself differs by 0 (`results/isolation-base-noise.json`), so this is from the changed layer tree: half-pixel resampling at one tile seam. No shadow content is involved.
- **Lift and return** (`sc-shoot.mjs`): for each station, its lift number is held at 0, 0.35, 0.65 and 1 under identical camera and powered lighting. Each frame also has a twin with all grounding hidden.
  - **Return:** after leaving, every station's frame equals the rest frame (0 px), except Educational: 5,206 px ≤ 6 levels inside `REFLECT`'s box. The baseline shows the same (5,196 px, ≤ 6) after any hover. That is `REFLECT`'s stacked-shape rounding once its layer has been composited; it is pre-existing and untouched (`results/return-vs-rest.json`).
  - **Timing:** the real rise, scrubbed to 700 / 900 / 1100 / 1400 / 2200 ms after hover. Station bodies match the baseline at every time (≤ 2 levels; a few pixels at the platform ends where the new shadow meets the measured box) (`results/live-timing.json`).
- **Static Lite:** `npm run static-lite:check` reports stale sources (expected; see §7). Served Lite is pixel-identical (isolation above). **Not re-baked.**
- Not run: long historical suites, production deploy.

## 7. Static Lite synchronization (after approval, not before)

- `check.mjs` lists the five changed components, the two new modules and the eight new assets.
- Lite holds every lift at 0, so only the **occlusions** reach the baked images. The ambients are not mounted (Engineering) or are transparent (the others).
- A re-bake will change `plate.webp` only inside the four occlusion rectangles in `station-ground-data.ts`. It will also change the hover crops that overlap those rectangles:

  | Hover crop | Overlapping occlusions |
  |---|---|
  | `on-engineering` | Engineering, Educational |
  | `on-educational` | Educational |
  | `on-playground` | Educational |
  | `on-creative` | Engineering, Educational, Creative Studio |
  | `on-experience` | Educational, Experience |

- Procedure: `scripts/static-lite/README.md` (bake, review, `check.mjs --write`).
- Compare the re-bake against the current images outside those rectangles, to separate the candidate from the known full-rebake drift (M1.4AC §10).

## 8. Remaining trade-offs

1. **Powered strips light the gap (Creative Studio, Experience).** Their strips run along the very bottom edge, and the powered floor light is drawn above the ground layers. Raised, the floor under a lit stretch is lit by the strip itself. Playground's strip sits mid-height, so its gap stays dark. Darkening that light would change approved powered lighting, so it is left. Under unlit stretches the shadow matches the reference language.
2. **The first one or two rows at the foot** of Creative Studio and Experience reach 0.29 (Playground: 0.44). Their standby spill is added over the occlusion there. Strengthening this would mean drawing over their strip light.
3. **One occlusion profile in scene px for all.** Creative Studio and Experience are nearer the camera, but the profile is not scaled up for them. The same floor and gloss give the same fade (as `m14g-floor.py`'s single reflection model). A scaled version would spread to about 190 px under them.
4. **`REFLECT` (M1.4AA) still uses stacked shapes**, so it renders darker than nominal and shifts ≤ 6 levels after compositing. It is kept as approved. Converting it to one image would remove the shift but change its look slightly; that would be a separate decision.
5. **One raster-tile seam** in the zoomed Playground camera at 1920 (§6).

## 9. Review images

All images are in `docs/m1.5c/work/` (ignored by Git, like earlier milestones' review images). Captures are 1672 × 941, DPR 1, with every animation paused at the same time.

| File | What |
|---|---|
| `sheets/F1-full-lab-rest.png` | **Whole lab at normal size**, before and candidate |
| `sheets/rest-five-c3-1x.png`, `-2x.png` | **The five resting shadows**, Playground framed as reference (before: `rest-five-before-*`) |
| `sheets/cmp-five-rest-1x.png`, `cmp-five-p100-1x.png` | All five at rest and raised, before beside candidate, 1:1 |
| `sheets/cmp-<station>-2x.png` | Per station: rest, 0.35, 0.65, raised, returned; before beside candidate |
| `sheets/c3-<station>-states-2x.png` | The candidate's sequence alone |
| `sheets/lifted-3x-c3.png` | Raised, 3×: before, candidate, candidate without grounding |
| `before/`, `c3/` | Raw frames: `*-rest`, `*-<station>-p000…p100` (+ `-noground`), `*-return`, `*-live-<ms>` |
| `isolation/` | The 22 isolation cases, baseline and candidate |

Scripts (in `scripts/`):
- `sc-shoot.mjs`: captures;
- `sc-layers.mjs`: layer list and frames without grounding;
- `sc-sheets.py`: review sheets;
- `sc-profile.py`, `sc-lift-profile.py`, `sc-measure.py`: measurements;
- `sc-isolation.mjs`: isolation.

## 10. Finalization: the approved shadows

The approved C3 candidate is installed unchanged.

- **Assets:** `scripts/m15c-ground.py` regenerates all eight images **byte-identical**. `station-ground-data.ts` differs only by its header comment; the rectangles and spreads are the same.
- **No `LiftSpec`, timing, hotspot or station-layout line changed** (diff against `56fc21c`).
- **Re-capture against C3:** the final tree was re-captured with the same script (71 frames: rest, four held lift heights with and without grounding, return, five real-time frames per station). The frames match the approved C3 frames **in every grounding region** (`results/final-vs-c3.json`). The only differences are elsewhere: the development server's animated corner indicator, Playground's arcade canvas (JS-driven, not paused), and 57 px at 1 level.
- **Per-station requirements:**
  - Playground: untouched.
  - Educational: M1.4AA's reflection band untouched.
  - Creative Studio and Experience: their powered floor light still draws over the shadows.

## 11. Creative Studio smoke

**Report:** the steam near Creative Studio seems to move unnaturally across the platform's front stone face.

### What it is

Two **still images**, no animation of any kind (`CreativeFront`, `components/lab/CreativeLift.tsx`). There is no CSS animation, canvas, video or sprite sheet, and no parallax on `/lab-v2`.

| Layer | When | How |
|---|---|---|
| `m14e/fg-steam.png` | On the floor | Additive (plus-lighter), in the static foreground. The plate's own steam over this station; a little of the haze is also in the recovered stone (`m14f/creative.png`) |
| `m14j3/creative-steam.png` | Off the floor (`cre-aloft`) | Additive, clipped to the steam's rectangle (236, 704, 106 × 102); the whole plume |
| `m14j3/creative-fill.png` | Off the floor | The stone without that haze, rising with the station |

The swap between the two happens while `--cl` goes from 0.012 to 0.052, the first 0.5 px of the 10 px rise. It runs back at the end of the descent.

### Measured (`scripts/sm-sequence.mjs`, `sm-hold.mjs`)

- **Position:** the two plumes coincide; the best alignment is a 0 px offset (centroids within 3–4 px, the lifted one slightly brighter). The plume's base is centred on the cup rim (x ≈ 285), just above it.
- **Before the lift:** during the hover's power-on (0–700 ms), **nothing changes inside the steam rectangle** (0 px). The strip pulse does not pass behind it.
- **The swap is seamless.** Across it (0.52 px of rise) the steam rectangle changes by a mean of **1.77** levels; pure motion over the same distance changes it by **1.63** and **1.66**.
- **The lift** changes the rectangle by a mean of 16.9 levels. All of it is the stone face, its bright top edge, its ledge and its powered bottom strip moving 10 px up behind the plume. The plume itself is identical in every frame.
- **Reduced motion:** Creative stays on the floor (`--cl` 0), the resting steam stays shown, and nothing runs.
- No cropping, distortion, rectangle edge or loop: nothing animates, so there is no loop boundary.

### Root cause and decision

The steam is in front of the platform and does not rise with it, which is the correct depth: the cup stands on the table, not on the stone. But the plume is a frozen still, so during the lift the only motion inside it is the stone sliding up behind it. The eye attributes that motion to the translucent plume, so it reads as smoke sliding over the stone.

The powered bottom strip then rises into the plume's base, which can read as steam coming from the stone. The behaviour is as intended: it is not attached to a moving layer, mis-positioned or cropped.

**No change made.** The only real remedy is to give the steam its own gentle motion (a continuous effect, i.e. a design change), which this milestone excludes. That is left to the owner (§14).

**Evidence:** `work/sheets/S3-smoke-sequence-3x.png` shows the cup and plume at rest, powered on the floor, across the swap, mid-rise and lifted, plus what changes over the lift (the stone, not the plume). The raw frames are `work/smoke/cur/`.

## 12. Static Lite synchronization

**Why not a full re-bake:** a capture of the *unchanged* layered Lite scene already differs from the approved `plate.webp` in 10,767 px (max 82). The differences sit on raster-tile seam rows (y 0, 508–509, 762–763), some of which cross the shadow rectangles. That is the known re-bake drift.

**Method** (`docs/m1.5c/scripts/sl-pairs.mjs`, `sl-sync.py`):

1. Capture each Lite state in `bake.mjs`'s exact conditions (same hidden HTML and title hover), twice in a row in one session: without the four occlusions, then with them.
2. Take the difference between the two:
   - 108,843 px at rest, **all inside the four occlusion rectangles**;
   - **darkening only** (max 65).
3. Apply that difference to the approved images:
   - `plate.webp` = the approved plate + the rest difference;
   - each sprite keeps its approved box and alpha mask, and its powered pixels get their own difference.
4. Re-check every rule `bake.py` asserts: lossless round trip; each sprite over the new plate gives its new powered frame to within 1 level; no powered pixel left outside a mask.

**Results** (`results/static-lite-sync.json`):

| Image | Changed px | Box | Note |
|---|---|---|---|
| `plate.webp` | 108,843, all inside the rectangles | — | Max darkening 65 |
| `on-engineering` | 19,881 | Unchanged | |
| `on-educational` | 12,216 | Unchanged | Plus **13 mask pixels** (x 783–809, y 534–555): clipped highlights the occlusion takes below 255, where Educational's powered glow now shows. A bake would add them too |
| `on-playground` | 952 | Unchanged | All on the floor at x 887–971, y 553–572, where its connection line crosses Educational's shadow. The station (x ≥ 1060) is untouched; the mask is identical |
| `on-creative` | 11,378 | Unchanged | |
| `on-experience` | 18,489 | Unchanged | |

- **Manifest:** checksums, sizes, date and a `synchronized` note. `check.mjs --write` recorded 224 sources at `56fc21c`. **`npm run static-lite:check` passes.**
- **Smoke:** it is static and Lite never lifts, so no transient frame can enter the images. The steam pixels are identical before and after.
- **Cache:** the Lite images keep their paths. `/scene/static-lite` is served `public, max-age=0` (revalidated, the repo's convention for in-place Lite images). The new shadow images are at new `/scene/v2/m15c/` paths, served `max-age=86400`, and are never overwritten.
- **Review:** `work/sheets/S1-static-lite-sync-rest.png` shows Lite before, Lite synced and Cinematic C3 for each station. Lite now shows the same floor dimming, with no seam or edge.

## 13. Final verification

| Check | Result |
|---|---|
| TypeScript | `tsc --noEmit` clean |
| Production build | `next build` (Turbopack) succeeds. Built into a separate dist dir; `tsconfig.json`, which a build with a dist dir rewrites, was restored |
| Static Lite | `npm run static-lite:check`: current (6 images, 224 sources) |
| Cinematic rest and lift | Grounding identical to approved C3 (§10) |
| Isolation, 22 cases | `results/isolation-final.json`. Production builds of `56fc21c` and this tree, both webpack, reduced motion |
| – Homepage (5), project pages (5) | **0 px**, identical DOM fingerprints |
| – Cinematic (5) | As in §6: changes only inside the occlusion rectangles, darker only (the 1920 zoomed case as noted) |
| – Lite (2), tablet, phones (5) | Identical DOM fingerprints and images. Pixels change **darker only** (0 px lighter in any channel), in the floor dimming (`results/lite-mobile-diff-direction.json`; `work/sheets/S2-mobile-412-diff.png` shows the phone view) |
| Console and hydration (`results/runtime.json`) | 0 errors and 0 exceptions on 10 pages, baseline and candidate (Cinematic, Creative hovered, Lite, tablet, phones, homepage, projects) |
| Continuous work | No running animation on any lab page once settled, desktop or mobile, in either build. The homepage's 6 infinite animations are the same in the baseline |
| Smoke | §11; reduced motion checked |

## 14. Remaining limitations and decisions

1. **Smoke:** depth-correct, but the plume is a still image. Making it read as live steam would need its own subtle motion: a design change, not a fix. Owner's decision.
2. The shadow trade-offs in §8 stand, as approved: lit strips over the gap, lighter mid-lift shadows, and the first foot rows at Creative Studio and Experience.
3. M1.4AA's `REFLECT` keeps its stacked-shape rounding (§8 item 4).
4. The Lite images now carry a targeted sync. A future full re-bake should be reviewed against them, to separate its tile-seam drift from real changes.
