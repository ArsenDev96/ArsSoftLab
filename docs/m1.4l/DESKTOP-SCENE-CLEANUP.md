# M1.4AB: Desktop scene depth, masking and stone restoration

**Status:** installed and verified, 30 Nov 2026 (§12). The owner approved all four repairs as reviewed:
- the hub connection extension;
- the 118-pixel hub ring repair;
- Educational's front-centre stone, at grain 0.9;
- Engineering's unpowered strip, at slot darkness 0.50.

Every installed image lives at a new path, M1.4AA's in-place replacements included, and Static Lite is re-baked. §1–11 are the review-stage record; §12 is the final installation.

**Branch:** `feat/lab-v2`, starting from `dc36d2a`.
**Scope:** the desktop laboratory (`/lab-v2`), Cinematic and Static Lite. The homepage and project pages are unchanged.

**What this milestone covers:**
- The Educational connection runs on through the hub's glass rings to the A (code).
- The hub's ring light is whole where the line crosses it.
- Educational's front-centre stone has its masonry back.
- Engineering's unpowered strip is a crisp dark slot in textured stone.

## 1. Root causes

### Hub: the line stops at the ring

The traced route (`charge-routes.ts`) starts at the dome's outer ring (y 533). The A's apex is about 20 px lower, at y 552.

- Engineering's and Playground's routes start on the platform at y 563.
- Under the glass there is nothing opaque: `m14e/hub.png` is clear above y 552 across the line's column, and `m14e/hub-light.png` holds only added light (the rings).
- So the floor under the dome showed no line, and the connection seemed to stop at the ring.
- The approved plate ends its painted line at the same ring, so the gap was inherited, not introduced.

Cause: **route geometry** (the line was never drawn there). It was not masking, z-index or the hub art.

### Hub, related: a hole in the ring light

`m14e/hub-light.png` has a hole at x 835–842, rows 526–544.

- M1.4E cut it where the approved plate's painted line covered the rings.
- Rows 533–544 are exactly zero. On screen, the inner ring's two brightest rows lose 40–60 levels there.
- Before this milestone the line ended at that spot, so the hole read as the line plugging into the ring.
- With the line running through, it reads as a break in the glass ring.

Cause: **extraction artefact** in the hub's light layer.

### Educational: the soft patch

Baked into the source artwork, in two steps:

1. **M1.3K** (`docs/m1.3k/package/01-source/environment-lines-removed.png`) removed the painted connection by filling a hard-edged box (x 826–850, y 462–496):
   - flat tone on both flanks;
   - a grey channel down the middle (the groove);
   - under the strip, a warm smear left from the line's glow;
   - a bright cap where the line met the strip (x 836–840, y 460–461).
2. **M1.4F.1** (`scripts/m14f1-extract.py`, `line_box`) excluded exactly that box from the lit plate. As a result:
   - `m14f1/educational.png` and `m14h2/educational-body.png` equal the line-removed plate there, pixel for pixel.
   - The strip-off overlay has a hole over the box's top.

The effect is wrong in both states:
- **At rest**, the box's top is brighter than the stone beside it (the left-over glow), and the cap reads as a light.
- **Powered**, the box's top is darker than the strip glow beside it.
- **Below row 470**, the flanks are smooth, and the left flank is darker than the face around it (mean luminance 63.7 against 66.0).

It is not an overlay, blur filter or scaling problem.

### Engineering: the painted band

Cause: **the unpowered-strip overlay** `m14h1/engineering-strip-off.png`. The stone itself is fine: `m14f1/engineering.png` matches the approved plate within 4 levels on average.

- M1.4H.1 took the overlay from the M1.3K darkened plate, where the strips were painted over.
- Over the tube (rows 532–536) it is a flat grey-brown band (≈ 77, 55, 36).
- Around the tube it is a grain-free gradient: fine detail 2.27, against 5.17 in the lit artwork.

This is the defect M1.4AA repaired on Creative Studio and Experience.

## 2. Source files and assets involved

| Defect | Code | Assets (production, untouched) |
|---|---|---|
| Hub | `components/lab/EducationalLift.tsx`, `ChargeLine.tsx`, `EnergySurge.tsx` | `m14e/hub.png` (read for the A's edge) |
| Ring hole (optional) | none | `m14e/hub-light.png` (served whole, no crop) |
| Educational | none | `m14f1/educational.png`, `m14h2/educational-body.png`, `m14h2/educational-strip-off.png`, and their `m14i2/` crops |
| Engineering | none | `m14h1/engineering-strip-off.png` and `m14i2/m14h1-engineering-strip-off.png` |

## 3. Exact repair boundaries (scene px, inclusive)

- **Hub line:** x 838.65 (the route's own column), from y 533 down to 556.5.
  - It is drawn behind the A and hidden from y 552–552.5 down, at the A's apex. The A is opaque from row 552 at x 835–841.
  - On screen the change stays within x 832–846, y 524–556.
- **Ring hole:** x 835–842, rows 526–544 of `hub-light.png`. 118 px change.
- **Educational station and body:** the box x 826–850, y 462–496.
  - The groove (x 834–842) is unchanged from row 471 down. Rows 462–470 are its lit residue, refilled.
  - 641 px change; alpha is identical.
- **Educational overlay:** rows 462–470 of the same box, plus the cap (x 836–840, y 460–461). 235 px change.
  - These are the only rows the strip parts' clip polygons show, since they end at y 471.
- **Engineering overlay:** only pixels it already covers (alpha unchanged to the bit). 2,749 px; 0 change outside its alpha.

## 4. Proposed changes

### Hub (code, in the working tree)

The line is now one path that starts behind the A and runs up the route's column to the stone's foot:
- `EducationalLine` prepends a 23.5 px run (`EDU_HUB_RUN`).
- `eduFootMask(…, hub)` adds the A's apex edge to the existing foot mask, as one gradient.

The charge stays continuous:
- Educational's first charge part may sit up to 23.5 px before the route's start: `segmentOffset(…, pre)`, carried on its windows as `data-charge-pre`.
- At rest, its front sits past the run (`chargeRestU`: −30 instead of −20), so the run is unpowered at rest like the rest of the line.
- The charge position is the same function of time as before, `uAt`. The spark already starts 26 px inside the A, so the front follows it out of the A from the first frame.
- On leave, the charge drains back into the A. The drain duration keeps its old formula.
- Every other line, and the homepage's plate scene, keep `pre = 0`, so their behaviour is unchanged.

The hub art is not redrawn, moved or reshaped. The line is not drawn above the A, and the M1.4AA occlusion at the stone's foot is unchanged.

### Ring hole (optional asset)

Each row of the hole becomes a straight blend between the ring light just outside it (x 834 and 843), kept wherever the layer already has more. The line then reads as passing behind the glass.

### Educational (asset candidate)

Flanks (x 826–833 and 843–850):
- **Tone:** per row, a straight blend across the box between the face's mean colour just outside it on each side (12 px), in the state each layer shows.
- **Grain:** the approved lit plate's own pixels at the same place, over their local mean. That is the masonry under the line's glow, at that exact spot: nothing is cloned, painted or sharpened.

Layers:
- The station and body carry the powered version (the strip's glow continues under the strip).
- The overlay carries the resting version for rows 462–470 and the cap.
- Below row 470 one version serves both states. The lit and darkened plates beside the box differ by under 10 levels there, and the overlay is never shown.

Groove:
- Kept as it is from row 471 down.
- Its top takes its own tone from rows 471–478. Powered, it also takes the strip's light, as the face beside it does, so it is not a dark notch under the lit strip.

### Engineering (asset candidate)

M1.4AA's approved `repair` method, reused unchanged:
- the overlay's alpha and tone are kept;
- the station's grain returns around the tube;
- the tube's own footprint in the lit artwork becomes a slot.

The one adaptation: Engineering's tube is in the face, not the platform's lowest edge, so its footprint is the lit luminance band alone (160–230). There is no "lowest rows" limit.

The generator is `scripts/m14ab-scene-cleanup.py`, which imports M1.4AA's helpers. It reads production files and writes only to the ignored work folder.

## 5. Candidate parameters (recommended in bold)

| Candidate | Parameter | Options reviewed | Effect |
|---|---|---|---|
| Engineering | slot darkness | 0.35 / **0.50** / 0.65 | Tube 45.2 / **36.5** / 27.6 mean luminance, against 64.5 around it (70 / **57** / 43 %) |
| Engineering | grain exponent | **0.9** (M1.4AA's) | Fine detail 2.27 → 2.78 |
| Educational | grain exponent | **0.9** (1.0 also generated) | Flank fine detail 2.67 against 2.96 on the face beside; mean luminance 66.4 against 66.0 (was 63.7) |
| Hub run | end / A edge | **556.5 / 552–552.5** | Joins the A's apex. Measured from `hub.png` |
| Ring hole | | **include** / leave | 118 px of `hub-light.png` |

On the slot darkness:
- **0.50** reads clearly as an unpowered recess without becoming a black stripe.
- **0.35** looks greyer.
- **0.65** starts to read as a cut line.

M1.4AA used 0.55 (Creative Studio) and 0.45 (Experience).

## 6. Before / after results

Method:
- Full frames (1672 × 941, DPR 1), every animation paused at a fixed time.
- Baseline `dc36d2a` production build against this tree's production build.
- The candidate images are served by request interception, so `public/` is untouched.
- Record: `desktop-scene-cleanup/results/scene-diff.json`.

| State | Hub | Educational | Engineering | Elsewhere |
|---|---|---|---|---|
| rest | 182 | 673 | 2,613 | **0** |
| Engineering powered | 182 | 674 | 0 | **0** |
| Educational powered | 211 | 665 | 2,613 | **0** |
| Playground / Creative Studio / Experience powered | 182 | 673 | 2,613 | **0** |

With the code change alone (no new images), only the hub region changes (118–170 px).

Review sheets (ignored by Git, `docs/m1.4l/work/m14ab/review/`):
- `A1-hub-sequence.png`: rest, charging 60 / 120 / 300 ms, arrival 410 ms, powered and lifted, drain 25 / 75 %, returned
- `A2-hub-closeup-8x.png`: the ring crossings and the apex
- `B1-educational-face.png` (4×) and `B2-educational-native.png` (1:1): rest and powered
- `C1-engineering-strip.png` (3×), `C2-engineering-native.png` (1:1) and `C3-engineering-darkness.png` (the three slot options)
- `C4-engineering-power-front.png`: the power front crossing the strip
- `D1-full-scene.png`: the whole lab, rest and Educational powered
- `E-audit-*.png`: each station at rest and powered (§10)

## 7. Animation and masking verification

Educational's charge (`ab-hub-sequence.mjs`; records in `results/hub-sequence-*.json`):

- **Timing:** every surge and charge animation has the same delay and duration on both builds.

  | Animation | Delay (ms) | Duration (ms) |
  |---|---|---|
  | Spark | 0 | 410 |
  | Head | 0 | 590 |
  | Tail | 0 | 670 |
  | Charge windows | 0 | 410 |
  | Power ramp | 0 | 750 |
  | Burst | 410 | 180 |
  | Drain | 380 | 608 |

- **Charge front:** identical from 200 ms on. Before that, the candidate's front is under the dome (60 ms: 24 px before the route start; 120 ms: 8 px), where the baseline has no line.
- **Drain:** passes the same positions, then continues into the A. The returned frame equals rest on both builds.
- **Masking:** the run is hidden from the A's apex down at every frame. The M1.4AA foot occlusion is unchanged, including when lifted (`--dl` 1, 10 px) and on the way back down.
- **Engineering:** the power front crosses the repaired slot exactly as it crossed the old band. Frames at 0–600 ms differ only in the slot region; 700 and 800 ms show the front passing; at 1000 ms powered, there is 0 difference.

## 8. Unrelated-pixel preservation

- **Desktop scene:** 0 pixels differ outside the three regions, in all six states (§6).
- **Isolation** (`results/isolation.json`, the 22 cases of M1.4Z's `mf-isolation.mjs`):
  - Identical, with 0 pixels and 0 fingerprint rows: homepage (5 cases), project pages (5), Lite (2), landscape phone, tablet and every portrait case.
  - Desktop Cinematic: 70–217 px, all in a 4–7 px column at the hub for each viewport, plus 6–11 element rows. Those rows are all Educational's charge windows, now at their new rest position (`results/layout.json`).
  - "Preloads" differ in every case. They name the build's own chunk files, so they always differ between two builds.
- **Checks:** TypeScript passes, and the production build succeeds. ESLint was not run: the repository has no ESLint configuration and no lint script.

## 9. Static Lite dependencies

`npm run static-lite:check` reports **stale (exit 1)** on `ChargeLine.tsx`, `EducationalLift.tsx` and `EnergySurge.tsx`. This is expected and pending; it is not a pass.

- Static Lite (desktop Lite and every mobile scene) is fully baked: a plate and five sprites, with no live line. It keeps the old look, consistently, until it is re-baked after approval.
- No double line or mismatch can appear meanwhile.
- The re-bake should run on the installed images, with the 1-level noise rule from M1.4AA (`bake.py`) as it is.
- **Expect:** the plate changes at the hub column, Educational's box and Engineering's slot; the Educational and Engineering sprites change inside their boxes.

## 10. Trade-offs and audit findings

- **Educational's flanks are slightly less detailed than the face beside them** (2.67 against 2.96). The grain is the plate's own, read through the line's glow. Raising the exponent to 1.0 adds noise without matching better.
- **The groove now stands out a little more.** The flanks around it carry texture and the face's true tone instead of a darker, smooth fill. It is the same groove, pixel for pixel, from row 471 down.
- **Without the ring candidate,** the inner glass ring shows a short break where the line crosses it. With it, 118 hub-light pixels change, which goes against the brief's "do not redraw the hub". Hence an owner decision.
- **Audit, not repaired (recommended as one follow-up):**
  - **Educational's top strip band** at rest is the same flat grey that M1.3K painted (`E-audit-educational.png`).
  - **Playground's front strip** at rest is a muted, fairly flat tan band (`E-audit-playground.png`). It is milder.
  - Both would take the method used for Engineering here.
  - Creative Studio and Experience (after M1.4AA) and Engineering's right-hand block showed no defect: no contaminated edges, broken lines, wrong occlusion or unnatural contact shadows.
- **Cache rule finding (from M1.4AA):** M1.4R's accepted rule (`SCENE-CACHE-PROTOTYPE.md`) forbids replacing `public/scene/v2` files in place, because production serves them with a one-day cache. `dc36d2a` replaced four overlays in place. Before that commit is deployed, either republish them under new paths or record that visitors may see the old overlays for up to a day.

## 11. Owner decisions required

1. **The hub line (code):** approve as is. *Recommended.*
2. **The ring-hole fill** (`hub-rings`, 118 px of `hub-light.png`): *recommended*, because without it the line visibly breaks the inner ring.
3. **Engineering slot darkness:** **0.50** *recommended* (0.35 and 0.65 are in `C3-engineering-darkness.png`).
4. **The Educational candidate** at grain 0.9: *recommended*.
5. **Installation**, per M1.4R: under new paths (for example `public/scene/v2/m14ab/` and matching `m14i2` crops), with references updated, then the Static Lite re-bake and `check.mjs --write`.
6. **Follow-up:** whether Educational's top band and Playground's front strip get the same repair.
7. **M1.4AA's in-place replacements:** republish, or accept the one-day staleness when deploying.

Candidates (ignored by Git, `docs/m1.4l/work/m14ab/candidates/`):
- `engineering-d35/`, `engineering-d50/`, `engineering-d65/`: each holds the full frame and its `m14i2` crop.
- `educational-k90/`: station, body and overlay, each with its crop.
- `hub-rings/hub-light.png`

Evidence kept in Git:
- `desktop-scene-cleanup/results/`: candidate report, scene diff, hub-sequence timings, isolation, layout.
- `desktop-scene-cleanup/scripts/`: `ab-hub-sequence.mjs`, `ab-scrub.mjs`, `ab-layout.mjs`, `ab-diff.py`, `ab-sheets.py`, `ab-assets.mjs`. M1.4AA's `aa-shoot.mjs` was reused.

## 12. Final installation and verification

The owner approved all four repairs as reviewed:

| Repair | Final parameters |
|---|---|
| Hub line | Code as reviewed: run to y 556.5, hidden from the A's apex (552–552.5) down, `pre` 23.5 px |
| Hub ring | The 118-pixel fill of `hub-light.png` |
| Educational stone | Grain exponent 0.9 |
| Engineering strip | Slot darkness 0.50 (grain 0.9, slot luminance 160–230) |

No further visual adjustment was made. Educational's groove, upper strip and Playground's strip are unchanged.

### Installed files

Every file is byte for byte the reviewed candidate. `scripts/m14ab-scene-cleanup.py` reproduces each one exactly.

| Path (`public/scene/v2/`) | SHA-256 | Bytes |
|---|---|---|
| `m14ab/educational.png` | `9b37f32dfbdeb274378fc9507d46fdddc86de524c478d1fe4a757ac033ed9331` | 146,426 |
| `m14ab/educational-body.png` | `80bff8327c52bde75b0354aa4c223f906e051eefc943acfa5a9fd32676a47841` | 117,594 |
| `m14ab/educational-strip-off.png` | `19182f516dd9672d4534c15f6e213b2399a01a4cae2078361e1aecf4de8eb370` | 14,499 |
| `m14ab/engineering-strip-off.png` | `56b93d86eb2c1eaa7a1fe04353d74b9f2f9c33bb5dfbdc65390aae169a6f9a4d` | 11,436 |
| `m14ab/hub-light.png` | `3b19f7279f379f365e701a264f325ee88a3769ccbd35491bbf62de5137a79095` | 30,345 |
| `m14i2/m14ab-educational.png` | `3b8a0eeb9f3051fbbbf3dbaf3f908c58f8db4b2665b2815002f678d7b4099fd2` | 132,400 |
| `m14i2/m14ab-educational-body.png` | `097b4295d339bf863a25877bf6a119ff64c43fc5c0b68959d5c412a4046cf793` | 102,909 |
| `m14i2/m14ab-educational-strip-off.png` | `4fc295abba05d7929919b62672b1d6eb860d9ac2797cfc3d1ebe9a21e80aa527` | 7,266 |
| `m14i2/m14ab-engineering-strip-off.png` | `9660194b088ab81120c039a4e8d05d249766211f6dac194922988ed631f99566` | 4,580 |
| `m14aa/creative-strip-off.png` (M1.4AA, moved) | `84884cc83d2a01ea9619ecb8d3cbd8de05ff7f96d43d95fca7d6cde75782f61d` | 13,130 |
| `m14aa/experience-strip-off.png` (M1.4AA, moved) | `09712f260ffbe1dab136bc503d10fa0ee28540e8d09bcf4f1448cdee679781b8` | 15,343 |
| `m14i2/m14aa-creative-strip-off.png` (M1.4AA, moved) | `b06673413647178fd288dd92785625a50d8792900f2e368fae9c0835abcfe61a` | 6,187 |
| `m14i2/m14aa-experience-strip-off.png` (M1.4AA, moved) | `48645d3b37e12c56242a53fa1d48905a46b6208a443d993c2947fe1df23ec5c6` | 8,262 |

Validation before installation:
- Every candidate is RGBA, at its original's dimensions, with no colour-profile, gamma or transparency chunk.
- Alpha changes only where reviewed: Educational's overlay rows and cap (226 px) and the ring hole (97 px).
- Each crop changes exactly the pixels its full frame does.
- Every file predates the approved captures.

The originals these repairs replace keep their pixels at their old paths:

| Original | Short SHA-256 |
|---|---|
| `m14f1/educational.png` | `f012251c…` |
| `m14h2/educational-body.png` | `016a14bb…` |
| `m14h2/educational-strip-off.png` | `663ef83a…` |
| `m14h1/engineering-strip-off.png` | `286aab1e…` |
| `m14e/hub-light.png` | `82910fa1…` |

### Cache-safe migration

Files under `/scene/v2/` are served with `public, max-age=86400` in production and must never be replaced in place (M1.4R, `SCENE-CACHE-PROTOTYPE.md`). The policy itself is unchanged.

Changed artwork moves to new paths:
- **This milestone's repairs:** `m14ab/`.
- **M1.4AA's two overlays:** `m14aa/`.
- **Crops:** new names in `m14i2/`.
- **References updated:** `EducationalV2`, `EngineeringV2`, `SceneV2`, `CreativeV2`, `ExperienceV2`.
- **Crop map:** `scene-crops.ts` and `docs/m1.4i2/crop-map.json` were regenerated by `m14i2-crop.py` with the new sources. It reports 56 crops lossless, rewrote no existing crop, and changed six map entries, all with their rectangles unchanged.

M1.4AA's in-place replacements are undone:
- Its four overlay files are back at `m14h3/`, `m14h4/` and their crops, byte-identical to `c6a5980`.
- Those files are also the input of `scripts/m14aa-strip-off.py`, which again reproduces the adopted overlays exactly.
- Both generator scripts now find their crops under the new paths.

Measured on the final production build (`results/assets-production.json`):
- The lab, with every station powered, makes 94 distinct `/scene/` requests: none twice, none failed, and none for a superseded path.
- The six moved full frames are never requested at all: the page loads their crops, as it did before.
- Every new path answers 200 with `public, max-age=86400`.
- Static Lite's images answer `public, max-age=0`: they are revalidated, so their in-place re-bake is safe.

What a returning visitor can hold:
- **A cached old overlay:** now unused, so it can't mix with new code.
- **New code:** fetches the new paths fresh.

**Note for M1.4R's pre-deployment check** (`git diff --name-status <base>..HEAD -- public/scene/v2`):
- **Against `c6a5980` or earlier:** only additions.
- **Against `dc36d2a`:** the four restored files show as `M`. Nothing references them any more, so a cached copy is never shown.

### Static Lite re-bake

Re-baked with `bake.mjs` and `bake.py` (the 1-level noise rule unchanged), then `check.mjs --write`.

| File | SHA-256 (first 16) | Bytes | Box |
|---|---|---|---|
| `plate.webp` | `0b5613f435e24493` | 1,657,360 | |
| `on-engineering.webp` | `36fd5b8844c38d12` | 171,296 | 238,390 546×281 |
| `on-educational.webp` | `555ba169b1da2773` | 145,880 | 663,269 351×311 |
| `on-playground.webp` | `bf9410d80850d48d` (unchanged) | 137,088 | 887,371 502×229 |
| `on-creative.webp` | `463f03e476260b33` (unchanged) | 250,758 | 51,549 675×325 |
| `on-experience.webp` | `131240db6a6815fe` (unchanged) | 275,238 | 958,567 714×330 |

- All five boxes are identical to `dc36d2a`'s.
- Playground's, Creative Studio's and Experience's sprites are byte-identical, so M1.4AA's repairs are intact.
- **Noise left out, all at 1 level:**
  - rest against rest-2: 64 px in M1.4AA's reflection patch (x 818–835, y 497–502);
  - Creative Studio and Experience: the same 64 px;
  - Engineering: 3 px where the hub run joins the old route start (x 838–839, y 532–533).
- `npm run static-lite:check`: current (6 images, 210 sources).

### Visual regression (`results/final-verification.json`)

- **Cinematic, final against the approved candidates:** 0 px in all six states (rest and each station powered).
- **Hub sequence:** 0 px in the arrival, lifted and powered frames, the whole drain and the return.
  - The charge front's position and every animation's delay and duration are identical.
  - Charging frames at 60–300 ms differ by at most 3 levels (40–448 px) in the moving front's column and the known noise patch. That is deterministic in this build and unaffected by request interception: compositing of the moving front, not artwork.
- **Engineering power-on, 0–1000 ms:** 0 px.
- **Static Lite against the baseline:** the same three regions change, by the same counts as Cinematic (182 / 673 / 2,613 px), and nothing else. Engineering's powered sprite adds 408 px of 1-level noise inside its own box.
- **Lite against Cinematic:** the whole-frame difference is the baseline's within 21 px in every state.
- **Isolation (22 cases):**
  - Homepage and project pages: identical.
  - Lab and mobile renderers: changed only on the repaired features.
  - Fingerprints: 0 rows in Lite and every mobile case; 12 in desktop Cinematic (the charge windows and the moved image paths).

Final sheets, ignored by Git, are in `docs/m1.4l/work/m14ab/review/F1–F6`: hub sequence, rings, Educational, Engineering, full scene, Static Lite.

### Build and checks

- TypeScript: exit 0.
- `next build`: success.
- `static-lite:check`: exit 0.
- `m14i2-crop.py --check`: lossless.
- ESLint: not configured in this repository.

### Remaining deferred defects

- **Educational's top strip band** at rest: the flat grey M1.3K paint.
- **Playground's front strip** at rest: a muted, fairly flat band.
- `scripts/visual/cdp.mjs` can leave its temporary Chrome profile behind on Windows. This milestone doesn't change it; this task removed every profile its runs left.
