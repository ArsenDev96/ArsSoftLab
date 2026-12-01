# M1.4AC: Natural stone platform refinement (Engineering and Experience)

**Status:** installed and verified, 30 Nov 2026 (§10). The owner approved candidate **D** as reviewed:
- Engineering: slot darkness **0.28**, relative to the stone around it;
- Experience: slot darkness **0.18**, with the **edge cover** (354 alpha px);
- the powered states unchanged.

§1–9 are the review-stage record; §10 is the installation.

**Branch:** `feat/lab-v2`, starting from `1d01578`.

**Scope:** the desktop Cinematic lab (`/lab-v2`) and Static Lite, unpowered state of two stations:
- Engineering's front strip;
- Experience's lower front edge.

## Summary

| | Engineering: the dark strip | Experience: the dark lower outline |
|---|---|---|
| **Where it comes from** | The unpowered-strip overlay (M1.4AB, `m14ab/engineering-strip-off.png`) | The unpowered-strip overlay (M1.4AA, `m14aa/experience-strip-off.png`), plus an alpha-edge leak at runtime |
| **Root cause** | The slot was the old painted band's flat grey tone × 0.5, with no stone grain in it, on the LED's ruled footprint: a near-black bar. The grain step also darkened the rows beside the tube and the overlay's own rim | M1.4AA's 45 % slot lies on the platform's lowest 4–6 rows, so it is drawn as the silhouette's outline. Directly under it, about a quarter of the station's **lit** LED row shows through the overlay's antialiased bottom edge: a light 1 px rim. Dark band plus light rim reads as a cut or gap |
| **Not the cause** | Baked lighting, shadows, masking, alpha, runtime compositing | The baked artwork, the contact shadow on the floor, masking, the floor-light layers |
| **Correction (candidate D)** | The slot is redrawn as the stone's own tone, 28 % darker, carrying the stone's grain. The old band's rim and valley are replaced by the surrounding stone. Alpha is unchanged | The same method at 18 %. The overlay also covers the station's partial bottom row whole, plus the one floor row under the LED, with exactly what is drawn there at rest (354 alpha px) |
| **Powered state** | Identical (0 px) | Identical (0 px) |

## 1. Investigation

### How the two edges are drawn

Each station's unpowered strip is an overlay (`strip-off`) inside `PowerPart`, above the station artwork. It is masked to the unpowered side of the power front and rides the station's lift. When powered, it is gone and the lit artwork shows.

The overlays are served from their `m14i2` crops (`SceneImage`); none has a filter, blur or transform at rest.

Captures:
- headless Chrome, 1672 × 941, DPR 1, every animation paused at the same time;
- served by the development server of this checkout;
- candidates served by request interception (`OVERRIDES`), so nothing under `public/` changed.

### What each defect is made of

**Layer probe** (`ac-layers.mjs`: the same frame with single layers hidden). At Experience's edge, x 1300, at rest:

| Row | What it is | Shown | Floor-edge layer hidden | Floor layer hidden | Station hidden |
|---|---|---|---|---|---|
| 766–770 | M1.4AA's slot (platform's lowest rows) | 34–48 | same | same | same |
| 771 (first floor row) | Light rim | **93.4** | 92.5 | 92.5 | **59.7** |
| 772–775 | Floor | 38–57 | 35–52 | 35–49 | same |

The rim belongs to the **station layer**, though the station's PNG is transparent in that row.

**Why the station shows in a transparent row:**
- At this size the whole scene is resampled 0.5 px vertically. Fitted against a 0.5 px shift (mean error in levels, unshifted in brackets): the environment plate 0.24 (2.35), Experience's overlay 0.02 (0.24), Engineering's overlay 0.14 (0.57). The station's footprint on screen likewise runs one row past its alpha. Every element box is a whole pixel (`ac-rects.mjs`), so this is compositing, not a misplaced layer; any scaling at other viewport sizes does the same.
- So the station's last row and the overlay's last row each cover half of the floor's first row.
- The overlay therefore hides only half of the station's half: 25 % of the lit LED (luminance ≈ 200) comes through.
- Arithmetic: 0.5 × overlay (48) + 0.25 × lit LED (201) + 0.25 × floor (80) ≈ 94; measured 93.4.

**Rim before M1.4AA:** it was there too (99.8). The band above it was a mid-tone (≈ 62), so it read as a soft highlight. M1.4AA's dark slot (≈ 34) directly above made the pair an outline.

**Engineering, column x 400:**

| Version | Slot core (rows 533–536) | Stone around it | Note |
|---|---|---|---|
| Original M1.4H.1 band | 63–67 | ≈ 70 | Smooth, greyish |
| Current (M1.4AB, 0.50) | 32–48 | 63–70 | Rows 537–538 also pulled down (48.6, 50.9 against 62.0, 57.2 before) |

The current slot is 45 % of the stone around it. M1.4AB's grain step used a 2-D local mean normalised over the overlay's own pixels only. Next to the bright tube, and at the overlay's top and bottom edges, that mean is one-sided, which produced:
- a dark halo beside the slot;
- a faint darker rim around the whole overlay: a step of 10.4 levels across its edge, against 6.0 between the rows just inside.

### Assets involved

| Role | Engineering | Experience |
|---|---|---|
| Served now (untouched) | `m14ab/engineering-strip-off.png` (`56b93d86…`), crop `m14i2/m14ab-engineering-strip-off.png` (`9660194b…`) | `m14aa/experience-strip-off.png` (`09712f26…`), crop `m14i2/m14aa-experience-strip-off.png` (`48645d3b…`) |
| Input: the original overlay (its alpha and unpowered tone) | `m14h1/engineering-strip-off.png` | `m14h4/experience-strip-off.png` |
| Station artwork (read only) | `m14f1/engineering.png` | `m14f/experience.png` |
| Crop rectangle (unchanged) | 352, 512, 247 × 42 | 1198, 715, 448 × 71 |

## 2. The candidate method

The generator is [`scripts/m14ac-stone-refine.py`](../../scripts/m14ac-stone-refine.py). It reuses M1.4AA's helpers and writes only to the ignored work folder.

It keeps what the earlier overlays decided:
- where they cover (alpha unchanged, except Experience's optional edge cover);
- the approved unpowered tone away from the strip.

Inside the overlay it changes three things:

1. **Tone.**
   - Away from the strip: the original overlay's tone, unblurred (it is already smooth).
   - Over the tube and 3 px around it: the stone's tone from beyond, interpolated across.
   - This removes the old painted band's grey bar, its lighter rim and the darker valley beside it.
2. **Grain.** The lit artwork's own texture, with the strip's light taken out first:
   - Measured along the strip, the LED and its glow are close to separable: a profile across it times an extent along it, ends included. For Experience the coordinates follow its curved lowest edge.
   - A rank-3 fit of the log luminance over the overlay's box removes them. The remainder's band-pass (σ 3 px) is the grain.
   - Nothing is averaged across the bright tube, so there is no halo and no one-sided mean at the overlay's edge.
   - In the tube's own rows (the LED, no stone), the grain of the stone rows beside them, mirrored about the tube's edge (same column, 1–6 px away).
   - Exponent: Engineering 1.0, Experience 0.8, so the fine detail matches the stone beside each overlay at rest.
3. **Slot.** `tone × grain × (1 − darken × slot)`:
   - `slot` is the lit tube's footprint (same luminance bands as M1.4AA/AB), with a 0.5 px Gaussian edge.
   - `darken` is now relative to the surrounding stone.
   - The slot carries the stone's grain, so its boundary is textured, not ruled.
   - The tube's geometry, length and ends are unchanged.

**Experience's edge cover** (`-edge`):
- Where the station's lowest row carries the lit LED (lit luminance × coverage ≥ 60), the overlay covers that partial row whole and the one floor row below it.
- Its colour there is solved to show exactly what is drawn at rest: the background through the station's coverage. So nothing visible is added at integer alignment, and the lit row can't leak when the scene is resampled.
- Alpha changes: 99 partial-row pixels raised to 255 and 255 new pixels, all in x 1201–1639, y 735–784.
- These pixels show the same thing at rest whichever other station is powered (Engineering, Playground, Creative Studio, Educational: 0 px change), so the cover never hides another station's light.

Nothing is blurred, sharpened, painted or cloned from elsewhere in the scene. No light is added.

## 3. Candidate parameters and measures

Measured in file space at rest: the overlay over its station and the environment, without the runtime resample. Record: `stone-platform-refinement/results/candidates.json`.

### Engineering (2,749 overlay px, 369 tube px; alpha identical, 0 px changed outside it)

| | Original M1.4H.1 | Current 0.50 | r20 | **r28** | r35 |
|---|---|---|---|---|---|
| Slot luminance | 65.5 | 36.5 | 54.4 | **49.2** | 44.6 |
| Slot ÷ stone around it | 1.04 (no slot, flat grey) | 0.60 | 0.79 | **0.71** | 0.65 |
| Rows beside the slot ÷ stone around | 0.99 | 0.94 (dark halo) | 0.97 | **0.96** | 0.96 |
| Fine detail (overlay, excluding slot) | 2.37 | 1.84 | 3.02 | **3.11** | 3.20 |
| Fine detail of the stone beside the overlay | 3.22 | | | | |
| Edge step across the overlay boundary (inside variation) | 4.9 (8.9) | 10.4 (6.0) | 8.0 (10.0) | **8.1 (10.0)** | 8.3 (10.0) |

### Experience (3,684 overlay px, 775 tube px; alpha identical except `-edge`, 0 px changed outside it)

| | Original M1.4H.4 | Current 0.45 | r10 | **r18 (+ edge)** | r25 |
|---|---|---|---|---|---|
| Slot luminance | 61.7 | 38.6 | 66.8 | **61.2** | 56.4 |
| Slot ÷ stone around it | 0.91 (smeared band) | 0.64 | 1.02 (no slot) | **0.94** | 0.87 |
| Fine detail (overlay, excluding slot) | 3.71 | 3.14 | 5.31 | **5.35** | 5.39 |
| Fine detail of the stone beside the overlay | 5.00 | | | | |
| Mean overlay luminance | 64.9 | 56.3 | 65.5 | **64.2** | 63.1 |

"Fine detail" is the mean absolute 1 px high-pass of luminance.

**Choice of darkness:** M1.4AB's darkness was taken from the old band's grey tone, so its 0.50 is about 0.40 in these terms (0.60 of the stone). The brief's range of about 0.20–0.35 was tried for Engineering. Experience's slot is its silhouette, so it was tried lower, 0.10–0.25.

## 4. Visual comparisons

All in `docs/m1.4l/work/m14ac/` (ignored by Git, like earlier milestones' review images).

Every tile is the same scene rectangle of a 1672 × 941 capture, with every animation paused at the same time. Framing and lighting are identical across rows.

**Rows:**
- original (pre-repair overlays `m14h1` / `m14h4`);
- current `1d01578`;
- candidates A (r20 / r10), B (r28 / r18), C (r35 / r25), D (r28 / r18 + edge, recommended).

| Sheet (`review/`) | Shows |
|---|---|
| `N1-both-platforms-native.png` | **Normal viewing size, 1:1:** both platforms at rest, original / current / D |
| `E1-engineering-3x.png` | Engineering at rest and powered, 3×, all rows |
| `E2-engineering-native.png` | The same at 1:1 |
| `E3-engineering-slot-6x.png` | The slot, 6× |
| `X1-experience-3x.png` | Experience at rest and powered, 3×, all rows |
| `X2-experience-native.png` | The same at 1:1 |
| `X3-experience-edge-6x.png` | The lower edge, 6×: the rim is visible in A–C and gone in D |
| `P-experience-power-on.png`, `P-engineering-power-on.png` | Power-on, current against D, at 560–1200 ms |
| `F1-full-scene.png` | The whole lab at rest: original, current, D |

**Raw captures** (`scene/`):
- `{orig,cur,cA,cB,cC,cD}-{rest,hover-engineering,hover-experience}.png`;
- `cur-hover-{playground,creative,educational}.png`;
- power-on frames in `scrub/`.

**Candidate files** (`candidates/<name>/`): `<station>-strip-off.png` (full frame) and `m14ac-<station>-strip-off.png` (crop).

**At normal viewing size:**
- **Current:** Engineering shows a black bar, and Experience a hard dark-and-light outline under the whole front.
- **D:** Engineering's strip is a faint, textured groove: still legible as the unlit LED channel, no longer a cut. Experience's base sits on the floor with no line between them. The lip keeps its warm stone texture.
- **A:** almost loses Engineering's strip and Experience's slot.
- **C:** starts to show Engineering's slot as a line again.
- **B:** like D, except for Experience's thin light rim.

## 5. Pixel preservation

**Asset integrity** (`results/validation.json`). Every candidate:
- is RGBA at 1672 × 941, the original's size, with no colour-profile, gamma or transparency chunk;
- has a crop at the same rectangle and size as the served crop, equal to its full frame's region;
- is fully transparent outside the crop;
- changes 0 RGB values where it is transparent.

Alpha is bit-identical in all but `experience-r18-edge` (354 px, §2).

**Browser frames** (`results/scene-diff.json`): current against each set.
- **Footprints:** each overlay's alpha, grown 1 px for the resample.
- **Changes inside them:** Engineering 2,620 px; Experience 3,940–3,944 px (D: 4,213).

| Pair | Rest | Engineering powered | Experience powered |
|---|---|---|---|
| Current against original, A, B, C, D | 0 px outside the two footprints | 0 px outside; **0 px in Engineering** | 0 px outside; **0 px in Experience** |

- A first run of C had 84 px of 2-level noise at the ceiling (y 21–56) in all three frames. A re-run gave 0; it was the capture, not the overlay.
- The powered station is pixel-identical to current in every set. Only the other, unpowered station differs.

## 6. Powered states and animation

- **Powered:** 0 px difference for the powered station in all four sets (§5). The golden strips, their floor light and reflections are untouched.
- **Power-on** (`ab-scrub.mjs`, current against D, 0–1200 ms; `results/validation.json`):
  - Ahead of the front, the two differ only in the unpowered overlay. The front sweeps the new overlay and the edge cover exactly as it swept the old one, with no seam or flash (`P-*-power-on.png`).
  - From 1200 ms (Experience) and 1000 ms (Engineering), the station is pixel-identical.
  - Outside the footprints: 0 px, except 5 px at 1 level at 400 ms near Engineering's moving charge front (x 820–871, y 569–600). This is compositing noise of the moving front, as M1.4AB recorded.
- **Unchanged:** no code changed, so timings, the lift, the camera, framing, navigation, the mobile renderer, the homepage and project pages are unchanged by construction.
  - `git status`: only `scripts/m14ac-stone-refine.py` and `docs/m1.4l/stone-platform-refinement/` are new.
  - The production files' hashes equal M1.4AB's record.

## 7. Static Lite

- **Not re-baked, by instruction.** `npm run static-lite:check`: current (6 images, 210 sources, baked at `dc36d2a`).
- Static Lite (desktop Lite and every mobile scene) is baked from Cinematic. **Until re-baked, it keeps the current defects:**
  - Engineering's dark slot;
  - Experience's outline, including the rim, since it was captured with the same resample.
- **On installation:**
  - The new overlays live at new paths (M1.4R).
  - `check.mjs` watches every file under `public/scene/v2`, so it will report stale until the re-bake.
- **Expected changes:**
  - `plate.webp`: both stations' unpowered strips.
  - `on-engineering.webp` and `on-experience.webp`: rewritten, because a sprite holds what differs from rest. Their powered pixels don't change.
  - Every sprite box should be unchanged.
- Then run `check.mjs --write`.

## 8. Recommendation and owner decisions

**Recommended: candidate D.**
- `engineering-r28`;
- `experience-r18-edge`.

| Decision | Options | Recommended |
|---|---|---|
| 1. Engineering slot darkness | r20 (very faint) / **r28** / r35 (reads as a line) | **r28** |
| 2. Experience slot darkness | r10 (no slot) / **r18** / r25 | **r18** |
| 3. Experience edge cover (354 alpha px along the base) | include / leave | **Include**: without it a light 1 px rim stays under the base (`X3`) |

After approval, under M1.4R:
1. Install at new paths:
   - `public/scene/v2/m14ac/engineering-strip-off.png`, `m14ac/experience-strip-off.png`;
   - crops `m14i2/m14ac-engineering-strip-off.png`, `m14i2/m14ac-experience-strip-off.png`, at the rectangles above.
2. Update the references in `EngineeringV2.tsx` (`M14AB`) and `ExperienceV2.tsx` (`M14AA`), and the two `scene-crops.ts` / crop-map entries.
3. Re-bake Static Lite, then `check.mjs --write`.
4. Verify Cinematic against these candidates (0 px expected).

**Not changed, as asked:**
- Educational and its hub connection and rings;
- Creative Studio and Playground;
- positions, camera, timing, navigation, the mobile renderer and other pages.

## 9. Tests and evidence

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npm run static-lite:check` | exit 0 (current; not re-baked) |
| Candidate integrity | §5, `results/validation.json` |
| Scene isolation, 18 frames | §5, `results/scene-diff.json` |
| Power-on, 20 frames | §6 |
| Production build, long visual suites, isolation suite | Not run: no code or production file changed. Run after installation |

**To keep in Git** (new, uncommitted):
- `scripts/m14ac-stone-refine.py`, the generator;
- `stone-platform-refinement/scripts/`:
  - `ac-layers.mjs` (layer probe);
  - `ac-rects.mjs` (layout boxes);
  - `ac-diff.py`, `ac-validate.py`, `ac-sheets.py`, `ac-preview.py`;
- `stone-platform-refinement/results/`: `candidates.json`, `scene-diff.json`, `validation.json`.

**Reused:** M1.4AA's `aa-shoot.mjs` and M1.4AB's `ab-scrub.mjs`.

**Note:** `%TEMP%` holds 577 `arssoftlab-visual-*` Chrome profiles from earlier milestones (the known `cdp.mjs` issue). This task removed the ones it left (11 in all) and didn't touch the rest.

## 10. Final installation and verification (30 Nov 2026)

**Approved:** candidate D, with no further adjustment.

| Repair | Final parameters |
|---|---|
| Engineering | Slot darkness 0.28 against the surrounding stone; grain exponent 1.0; slot luminance band 160–230; alpha unchanged |
| Experience | Slot darkness 0.18; grain exponent 0.8; slot luminance band 165–235, within 6 rows of the platform's lowest edge; edge cover on |
| Both | Tone fill 3 px around the tube (σ 3); grain rank 3, band-pass σ 3; slot edge σ 0.5 |

**Root causes:** as reviewed (§1).
- **Engineering:** M1.4AB's flat, grain-free 0.50 slot, plus its one-sided grain mean.
- **Experience:** M1.4AA's 45 % slot on the silhouette's lowest rows, plus a light 1 px rim. The station's lit LED row showed through the overlay's antialiased bottom edge when the scene is resampled.

### Installed files

The full frames are candidate D, byte for byte, with hashes checked against the review record before copying.

| Path (`public/scene/v2/`) | SHA-256 | Bytes |
|---|---|---|
| `m14ac/engineering-strip-off.png` | `92ba985719be8d225544e7e69e67874e7c8898673ac87cd7bc15eba893d4d141` | 12,162 |
| `m14ac/experience-strip-off.png` | `3af8c223c311181e31ad0809d9b41ec8705ac2fb2b5a8f4ae00914fa921fd1f6` | 16,920 |
| `m14i2/m14ac-engineering-strip-off.png` (crop 352, 512, 247 × 42) | `03ddd1e1b52cb47dbbb99f5b398d8be0aac315ac828ffce67ad5a573dcb3f403` | 5,154 |
| `m14i2/m14ac-experience-strip-off.png` (crop 1198, 715, 448 × **72**) | `310f33430aaefbe8fbf1ff49da3c016933c99a7650bad3c7d4e4901ed9d8a3a1` | 9,562 |

**Experience's crop has one more row than at review:**
- The edge cover reaches row 784. `m14i2-crop.py` keeps 2 transparent guard rows, so the crop is 72 rows, not the 71 the review served.
- Its first 71 rows equal the reviewed crop exactly; the extra row is fully transparent.
- Drawn, it is pixel-identical to the review (0 px in every state, below).
- Engineering's crop is the reviewed file, byte for byte.

**Kept:** the files these replace stay at their paths, unchanged:
- `m14ab/engineering-strip-off.png`, `m14aa/experience-strip-off.png`;
- their crops;
- the M1.4H originals.

**References:**
- `EngineeringV2.tsx` and `ExperienceV2.tsx` now use `M14AC`.
- `m14i2-crop.py` lists the new sources; its run reports 56 crops, all lossless. It rewrote only the new Experience crop and changed two map entries in `scene-crops.ts` and `docs/m1.4i2/crop-map.json`.

**Generators:**
- `scripts/m14ac-stone-refine.py` now makes its crops as `m14i2-crop.py` does.
- `scripts/m14aa-strip-off.py`'s crop lookup falls back to the same rule for a superseded path. This also serves `m14ab-scene-cleanup.py`, which imports it.
- Re-run after installation, all three reproduce every installed file byte for byte:
  - M1.4AA's two overlays and crops;
  - M1.4AB's Engineering overlay, crop and Educational station;
  - M1.4AC's four files.
- Their tracked reports are unchanged.

### Edge cover

Experience's overlay covers more than before at the base:
- the station's partial bottom row whole (99 px raised to full alpha);
- one floor row under the lit LED (255 new px).

All of it lies in x 1201–1639, y 735–784.

Its colour there is exactly what the scene draws at rest, so it hides only the lit row's leak:
- With Engineering, Educational, Playground or Creative Studio powered, those pixels show the same as at rest (0 px change), so it never hides another station's light.
- When Experience powers on, the front removes it with the rest of the overlay. From 1200 ms the powered frame equals the old one.

### Static Lite: targeted sync

The supported pipeline could not reproduce the committed images today:
- `bake.mjs` → `bake.py` was run on the **unchanged** `1d01578` scene, both on the running development server and on a fresh one (`next dev`, in a temporary worktree).
- Both differed from M1.4AB's committed bake of the same scene, made a few hours earlier:
  - raster drift over the whole frame: mean 0.28 levels, 21,531 px over 2 levels (12,531 of them in Playground's box), 65 px over 32 on 256 px tile seams;
  - the Educational, Playground and Creative Studio sprites rewritten;
  - Playground's box 502 → 503 px wide and Creative Studio's 325 → 328 px tall.
- Chrome (158.0.8127.88) had not changed.

A full re-bake would therefore have changed every station. **The owner chose a targeted sync**, `scripts/m14ac-lite-sync.py`:
- **Captures:** two sets taken minutes apart by the supported `bake.mjs`, from the same server: the scene at `1d01578`, and the scene with these overlays. The difference between them is the M1.4AC change; the day's drift is in both and cancels.
- **Plate:** the committed plate plus that difference, only inside the two overlays' footprints. Every version of the overlays is included, grown by 1 px for the resample: 8,165 px.
- **Sprites:**
  - Each is rebuilt in its committed box from the committed powered frame plus the same difference. A sprite's RGB holds that frame for the whole box.
  - Each station's own footprint is held at 0, since its powered state does not change. Measured delta there: 0 px for both stations.
  - Then `bake.py`'s rules apply: alpha where the frame differs from the new plate, the round trip exact inside the box, and anything outside it within the 1-level noise rule.
  - A sprite whose pixels come out unchanged keeps its committed file.
- **Then** `check.mjs --write`.

| File | Result | SHA-256 (first 16) | Bytes | Box |
|---|---|---|---|---|
| `plate.webp` | 6,833 px changed, all inside the footprints (Cinematic: 2,620 + 4,213) | `e1f8bae1ce6306e4` | 1,657,662 | |
| `on-engineering.webp` | Rewritten; powered frame identical (0 px) | `36f7c0502193e9f4` | 171,446 | 238, 390, 546 × 281 (unchanged) |
| `on-experience.webp` | Rewritten; powered frame identical (0 px) | `26ef499efa0a70d6` | 275,384 | 958, 567, 714 × 330 (unchanged) |
| `on-educational.webp` | **Byte-identical** | `555ba169b1da2773` | 145,880 | unchanged |
| `on-playground.webp` | **Byte-identical** | `bf9410d80850d48d` | 137,088 | unchanged |
| `on-creative.webp` | **Byte-identical** | `463f03e476260b33` | 250,758 | unchanged |

- **Noise:** the two capture sets also differed on 1,995 px outside the footprints, by up to 10 levels, in Playground. That is run-to-run noise, not M1.4AC, and it was left out.
- **Freshness:** `npm run static-lite:check`: current (6 images, 214 sources, baked at `1d01578`).
- **Record:** `results/static-lite-sync.json`.

**Note for the next re-bake:** whoever next runs `bake.py` in full should expect the drift above in every station, and review it as artwork.

### Visual verification

**Method:**
- Production builds of this tree (`:3110`) and of `1d01578` (`:3111`, a temporary worktree).
- Headless Chrome, 1672 × 941, every animation paused at the same time.
- "Candidate D" means the baseline build with the reviewed files served by interception.
- Records: `results/final-diff.json`, `results/final-power-on.json`.

| Comparison | Rest | Engineering powered | Experience powered | Educational, Playground, Creative Studio powered |
|---|---|---|---|---|
| Final against candidate D (Cinematic) | **0 px** | **0 px** | **0 px** | 0 / 0 / 0 px |
| Final against `1d01578` (Cinematic) | 2,620 + 4,213 px in the footprints, **0 elsewhere** | 0 in Engineering's; 4,213 in Experience's (at rest); 0 elsewhere | 0 in Experience's; 2,620 in Engineering's (at rest); 2 px elsewhere at 1 level | the two footprints only |
| Final against `1d01578` (Static Lite) | the footprints only, 0 elsewhere | 0 in Engineering's | 0 in Experience's | the footprints only |

- **Educational powered:** the first final capture differed from candidate D by 67 px at 1 level (x 685–1116, y 487–512). The final build differs from itself by the same 67 px between two runs, and the re-run equals candidate D exactly. It is the known 1-level reflection noise (M1.4AA).
- **Lite and Cinematic:** Lite changes the same 6,833 px as Cinematic, to within the capture drift (mean 0.2 levels). The whole-frame Lite-vs-Cinematic difference is the baseline's within 9 px in every state, so Lite's resting and powered alignment is unchanged.
- **Power-on**, final against candidate D, 0–1200 ms, for both stations: 0 px outside Playground's time-based arcade box (x 940–1438, y 267–613), and 0 inside the footprints. The one exception is 133 px at 1 level on the energy line near the hub at 0 ms. No seam, flash or leak.
- **Errors:** 0 console errors and 0 exceptions in every capture (Cinematic and Lite, all six states). No hydration error.

### Isolation (`results/isolation.json`, M1.4Z's 22 cases, `:3111` against `:3110`)

- **Project pages (5):** identical, 0 px and 0 fingerprint rows.
- **Homepage (5):**
  - three identical, and one 1 px at 1 level;
  - `home-1648` differed on its first run (858k px, max 37: the time-based Cinematic light), and its re-run is identical (`results/isolation-rerun.json`).
- **Mobile and tablet** (portrait 360 / 412, tablet 768 × 1024, landscape phone 844 × 390), Lite at 1648:
  - fingerprints identical;
  - pixels differ only where those views show the two repaired strips (14–7,266 px).
- **Desktop Cinematic (1648, 1366, 1920, 1024 × 768):** 5 fingerprint rows each, all explained (`ac-fp-rows.mjs`):
  - 3 rows are background-image URLs that differ only in the server's port;
  - 2 are Experience's crop `<image>`, now one row taller (71 at this scale, was 70).
  - The `<image>` `href`s, not part of this fingerprint, name the new crops.
- **1024 × 768:** 31,577 px on the first run, then 4,041 on a re-run. The baseline differs from itself by 28,036 px in this case (`results/isolation-base-noise.json`): it is run-to-run noise.

### Cache safety (M1.4R)

- `git diff --name-status 1d01578 -- public/scene/v2`: additions only. Nothing under `/scene/v2` is replaced in place.
- On the final production build, with every station powered in turn (`results/assets-production.json`):
  - 94 distinct `/scene/` requests, none repeated, none failed;
  - no request for any superseded overlay or crop (`m14ab`, `m14aa`, `m14h1`, `m14h4` strip-off);
  - the new crops answer 200 with `public, max-age=86400`.
- Static Lite's images answer `public, max-age=0` (revalidated), so their in-place update is safe, as in M1.4AA/AB.

### Build and checks

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `next build` | success |
| `npm run static-lite:check` | exit 0, current |
| `python scripts/m14i2-crop.py --check` | 56 images, all lossless |
| ESLint | not configured in this repository |

### Evidence kept in Git

- **Scripts:**
  - `scripts/m14ac-stone-refine.py`, `scripts/m14ac-lite-sync.py`;
  - `stone-platform-refinement/scripts/`: `ac-layers.mjs`, `ac-rects.mjs`, `ac-fp-rows.mjs`, `ac-requests.mjs`, `ac-diff.py`, `ac-validate.py`, `ac-sheets.py`, `ac-preview.py`.
- **Results:** `stone-platform-refinement/results/*.json`.

Screenshots and review sheets stay in the ignored `docs/m1.4l/work/m14ac/`; they are not committed.
