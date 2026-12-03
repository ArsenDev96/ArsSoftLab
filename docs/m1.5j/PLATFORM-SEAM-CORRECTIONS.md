# M1.5J — Stone platform seams: resting-state corrections

**Date:** 2 December 2026
**Branch:** `feat/lab-v2`, starting from `30a0836`
**Status:** **visually rejected (3 December 2026).**
- **History:** the corrections were approved from before/after images and committed in `6fcb950`. On later review, the owner rejected the resulting platform-front design.
- **What's needed:** a layered rest/powered solution (see `docs/m1.5j/HANDOFF.md`), not further patching.
- **Superseded (approved and committed, 3 December 2026):** the layered resting fronts (M1.5J.5, M1.5J.6, M1.5J.6.1) replace the artwork and wiring described here on `feat/lab-v2`; the covers, rest-end overlays and `scripts/m15j-platform-seams.mjs` are deleted. `PowerPart`'s `outer` and `splice.mjs` are kept. See `docs/m1.5j/LAYERED-PLATFORMS.md`.
- **Kept as history:** this document describes the rejected treatment. §8's rollback applies only to the tree as it was at `6fcb950`.

**Scope:**
- **Changed:** the resting (unpowered) state of three platform fronts only.
- **Unchanged:** the powered state, geometry, silhouettes, lift distances, animation timing and every other station.
- **Static Lite:** updated by a targeted splice, not a full re-bake.

## 1. Root causes

The owner marked three spots:
- **Educational:** a box over the front strip, x ≈ 738–949, y ≈ 436–505.
- **Engineering:** two arrows, at x ≈ 340 and x ≈ 470.
- **Playground:** two arrows, at x ≈ 1129 and x ≈ 1263.

Coordinates are scene px at the 1672 × 941 reference size. All three spots sit on the same feature: each platform's amber light strip and the stone round it, at rest. Two defects combine there, and both show only at rest.

- **D1: a flat unpowered cover.** At rest, the lit tube is hidden by an "unpowered strip" overlay. On Educational (`m14ab/educational-strip-off.png`) and Playground (`m14e1/playground-strip-off.png`) it was a smooth, uniform fill with blunt square ends, and it read as a pasted bar.
  - **Grain** (RMS of luma minus its 7-px horizontal mean), inside the band against the stone beside it:
    - Educational: 0.36 against 1.5–3.7;
    - Playground: 1.10 against 5.4–6.7.
  - **Playground's band** was also about three times thicker than the tube, and painted over the joint between the two stone courses.
- **D2: a light pool with straight ends.** The tube's warm light on the stone is baked into the station artwork, and it stays when the tube is off. Its ends were near-vertical lines, on the same column on every row.
  - **Example:** Educational's lower-course right end, at x 920.7, varies by only 1.26 px across 20 rows, and its edge is 4.6 px wide.
  - **Effect:** powered, the lit tube explains the light; at rest nothing does, and the pool reads as a rectangle of differently coloured stone.
  - **Where:** this is the whole of Engineering's seam. Its slot was already re-textured in M1.4AC.

**Static Lite and mobile:** `plate.webp` was baked from the same layers at rest, so it carried both defects. The mobile station views draw only Static Lite's images, so they showed them too.

**Ruled out as seams, and kept:**
- Engineering's edge at x 337 is the ivy stem.
- Educational's upper-left edge at x 729.6 is a real block joint.
- Educational's central vertical channel (x ≈ 834–842), the recess of the removed energy line, was kept on the owner's instruction.

## 2. Approved visual changes

- **Educational:**
  - **Cover:** the flat grey bar is now a dark, textured recess with tapered ends. Corner pieces and the channel's lines are unchanged.
  - **Light pool:** on the lower course, the light crosses the slab joints and falls off round the dark tube, instead of stopping in vertical lines. The central channel is untouched.
- **Engineering:** only the light pool's two ends changed. They now curve round the tube's ends instead of standing vertical. The M1.4AC slot, the ivy, the laptop, the silhouette and the joints are unchanged.
- **Playground:** the thick band is now a thin recessed fixture inside the course joint, and the joint runs through it. The light on both courses fades across the block joints instead of ending in lines.

**Decisions applied:**
- the warm light stays at rest; only its abrupt vertical ends change;
- the powered state is not modified;
- no geometry, silhouette, lift or timing change;
- no full Static Lite re-bake.

## 3. Assets and correction masks

### 3.1 New artwork

These are new paths. The approved files stay in place for rollback: `m14ab/educational-strip-off.png`, `m14ac/engineering-strip-off.png` and `m14e1/playground-strip-off.png`.

| File (`public/scene/v2/`) | Bytes | SHA-256 | What |
|---|---|---|---|
| `m15j/educational-strip-off.png` | 15,880 | `7be04705d7c8bda7…` | The approved cover, with its front strip re-made as a recess |
| `m15j/educational-rest-ends.png` | 9,504 | `70336a7d74e29b29…` | The light pool's two lower-course ends, at rest |
| `m15j/engineering-rest-ends.png` | 13,286 | `aa884d02c6bd2d7b…` | The light pool's two ends on the face, at rest |
| `m15j/playground-strip-off.png` | 82,654 | `e2189a007b4bf78e…` | The approved overlay, re-made in the band and at the pool's ends; byte-equal elsewhere |
| `m14i2/m15j-educational-strip-off.png` | 8,768 | `8949f4b4a43d7090…` | Crop, as `scripts/m14i2-crop.py` makes them (alpha bounds plus 2 px) |
| `m14i2/m15j-educational-rest-ends.png` | 2,841 | `1c43c5045373bead…` | Crop |
| `m14i2/m15j-engineering-rest-ends.png` | 6,095 | `a068c65895130ac3…` | Crop |

**Layer format:** each new layer is a full-frame RGBA image. It is transparent outside its correction mask, so the layer's alpha *is* the Cinematic mask.

### 3.2 Correction masks

The three platforms' masks:

- **Educational:**
  - **A, cover:** 2,743 px in x 743–931, y 446–467 (strip parts 0–1, above the channel).
  - **B, glow ends:** 1,517 px in x 735–766 and 906–942, y 470–496 (lower course).
- **Engineering:**
  - **A, cover:** none.
  - **B, glow ends:** 2,191 px in x 338–374 and 451–497, y 510–556, round the M1.4AC slot.
- **Playground:** made in station px (the station image is 2.57× the scene).
  - **A, cover:** 10,571 px in the approved footprint, inside x 1112–1254, y 503–546.
  - **B, glow ends:** 14,511 px in x 1110–1146 and 1232–1268, y 504–546.

**Guarantees, on every mask:**
- **Stays on stone:** inside the station's opaque pixels eroded by 3 px. It never touches a silhouette, a platform edge, the floor, a reflection, a contact shadow or an energy connection.
- **Stays off detail:** off the ivy, and off every other part of the approved overlays.
- **Wider on the dark side:** several ends lie on a real slab or block joint (Educational x 920; Playground x 1128.5 and 1243.4), so the light needs room to cross the joint and fade.

**Static Lite masks** (scene px; the layer alphas, plus an allowance for Playground's scaling):

| Station | Masked px | Bounds (x0, y0 – x1, y1) |
|---|---|---|
| Educational | 4,913 | 734, 449 – 943, 493 |
| Engineering | 2,611 | 337, 509 – 498, 548 |
| Playground | 5,251 | 1107, 501 – 1271, 545 |

Of those 12,775 masked plate px, 9,336 actually changed. The mask PNGs and every capture stay in the uncommitted work folder, `docs/m1.5j/work/platform-seams/`.

### 3.3 How the layers are drawn

| File | Change |
|---|---|
| `components/lab/PlatformPower.tsx` | `PowerPart` takes an optional `outer` box (below) |
| `components/lab/EducationalV2.tsx` | The cover's path is now `m15j/`. Two rest-end layers: `PowerPart` for strip parts 0 and 1, `side="dim"`, `outer` = each end's box, class `edu-rise` |
| `components/lab/EngineeringV2.tsx` | Two rest-end layers: strip part 1, `side="dim"`, class `eng-rise` |
| `components/lab/SceneV2.tsx` | `PG_STRIP_OFF` is now `m15j/`: the same element and the same `1 − --pgl` fade |
| `components/lab/scene-crops.ts`, `scripts/m14i2-crop.py` | The three new crop entries and sources |

**`outer`:**
- **What it does:** draws a dim part in a box larger than the strip part, unclipped. The part's own power front stays exactly where it is in the part's box: `frontShift()` re-expresses the gradient position in `outer`. Beyond the part's ends, the layer is wholly unpowered at `--pw` 0 and wholly gone at `--pw` 1.
- **Existing callers:** when `outer` is absent, the mask string, the box and `clipPath` are character-for-character what they were.

**Generator:** `scripts/m15j-platform-seams.mjs` (Node and sharp).
- **Inputs:** the approved layers, and two captures of `30a0836` made at 1672 × 941 with the stage moved onto the pixel grid.
- **Why the grid:** the stage is centred with `translate(-50%)` on an odd height, so at that size the browser draws everything 0.5 px low.
- **Output:** the generator writes candidates, and `--install` copies them into place with their crops.
- **What's committed:** its inputs are working captures and are not committed, so the installed files are the record.

**Glow ends (B):**
- every masked pixel is multiplied by a smooth per-channel gain;
- that gain moves the existing light along the row through a monotone warp;
- the warp leaves texture, cracks and joints as they were;
- the gain is 1 at the mask's edge.

**Cover (A):**
- light is interpolated from the stone just above and below the band;
- the stone's own luma grain is carried into it;
- the LED's footprint is darkened by 42–45 % as a recess, with ends tapered over 5 px;
- on Playground, the measured joint cross-section is carried through the band;
- the edges feather over 2 px into today's resting pixels.

## 4. Static Lite synchronization

`scripts/static-lite/splice.mjs` updates the existing images in place, instead of re-baking them:

- **`plate.webp`:** plate + (after − before) inside the masks, where after and before are matching Cinematic captures at rest, without and with the change. The change is zero outside the masks (checked), and zero at their edges by construction. Everything else is the current plate, decoded, unchanged.
- **`on-educational.webp`, `on-engineering.webp`, `on-playground.webp`:** inside each station's own mask, alpha is set to 255. Their RGB already held the powered frame there, so each station's powered frame is exactly what it was.
- **`on-creative.webp`, `on-experience.webp`:** not touched, and byte-identical.
- **Manifest:** `components/lab/static-lite-manifest.json` has the new asset hashes and sizes, and a `source.spliced` note. Its sources were then refreshed with `node scripts/static-lite/check.mjs --write`.

**Why not a fresh capture:** re-capturing an unchanged scene drifts:
- raster-tile seams: 10,767 px in M1.5C;
- Playground's scaled station resamples into a different state from one load to the next.

Copying a fresh capture into the masks would bring 5,000–22,000 px per sprite box of drift, up to 55 levels, and could leave an outline.

**WebP encoding:**
- **Lossless:** all four images are lossless WebP (sharp, effort 6; the sprites with `exact`, so RGB under alpha 0 is kept). Decoded, every pixel outside the intended changes is identical to the previous image.
- **Larger files:** they come from sharp's libwebp settings rather than the original Pillow encoder. No pixel differs because of the encoder.

| File | Bytes before → after |
|---|---|
| `plate.webp` | 1,654,620 → 1,677,680 |
| `on-educational.webp` | 145,806 → 148,890 |
| `on-engineering.webp` | 171,516 → 182,162 |
| `on-playground.webp` | 136,916 → 145,906 |

## 5. Verification

All on production builds (`next build` / `next start`), Chrome over CDP, against captures of the `30a0836` build.

| Check | Result |
|---|---|
| `tsc --noEmit` | Pass |
| `next build` | Pass |
| `npm run static-lite:check` | Pass: current, 6 images, 231 sources |
| Cinematic 1672 × 941, rest, reduced motion | 9,336 px changed, all inside the masks; **0 outside** |
| Cinematic 1672 × 941, rest, full motion | 9,336 px changed inside the masks. Outside them, **18 px of 1 level**, in one row (scene y 545, x 402–429, Engineering's face between its two rest-end boxes). This is deterministic and invisible (§7) |
| Cinematic 1366 × 768, rest | 7,007 px changed inside the masks; 0 outside, in matching Playground states |
| Return to rest after each hover | Equal to the corrected rest |
| Selected (deep link; the camera zooms) | The selected station is unchanged. The other stations show their corrected rest. See §6 and §7 |
| Fade timing | 206 samples, 19 of them mid-transition. Each rest-end layer had exactly its strip part's `--pw` and opacity throughout. Playground's correction is the cover element itself |
| Static Lite files, decoded against `HEAD` | Plate: 9,336 px changed, all inside the masks, 0 outside. Sprites: RGB 0 changed; alpha changed only inside their own mask (1,988 / 2,566 / 3,156 px), 0 outside; powered frame 0 px changed. Creative and Experience byte-identical |
| Static Lite desktop, every state | Rest: changes only in the masks. Each station powered or selected: 0 on it; 0 outside the masks |
| Mobile 390 × 844, resting view | Only Educational's front changes (2,974 px) |
| Mobile, a station opened | At most 4 (Educational), 13 (Engineering) and 10 (Playground) levels; resampling, §7 |
| Floor shadows, energy connections | Outside every mask, so covered by the results above |

**Component safety** (`PowerPart` with `outer`):

| Property | Finding |
|---|---|
| Existing callers | Mask, box and clip strings are identical when `outer` is absent |
| Pointer events | Each new layer computes `pointer-events: none`, as does Playground's cover. Hit-testing at the six corrected spots returns the same station hotspot with and without the new layers |
| Hover, click, Escape | Over each corrected front, hover powers the station, a click selects it and Escape clears it |
| Keyboard | None of the 80 tab stops is inside a power layer. Enter on each station title selects it; Escape clears it |
| Mobile | Each dock button opens its station |
| Stacking | Same parent as the station's existing dim covers, `z-index: auto`, `position: absolute`, the same rise class. They are drawn right after the covers they extend |
| Transforms | `edu-rise` and `eng-rise` are a plain `translateY`, so the new boxes' transform origins don't matter. No layout or transform change elsewhere |
| Clipping of raised platforms | The rest-end layers are transparent at `--pw` 1, and they rise with the station. Nothing is clipped |

## 6. Powered-state preservation

- **Cinematic, full motion, each station hovered until fully powered and lifted:** 0 px changed on that station's own masks, for each of the three. Outside every mask: 18, 3 and 18 px of at most 1 level (the same row as at rest).
  - **Why:** all new layers are `side="dim"` parts with their strip part's own power front, or, on Playground, the existing cover element.
  - **So:** they are fully gone whenever the part is powered.
- **Static Lite:** each station's sprite over the new plate gives exactly the old powered frame, both in the files and in the desktop renderer captures.
- **Selected, desktop:** the selected station itself is 0 px changed.

## 7. Known limitations

- **Educational's recess** is darker than the approved grey bar. It reads as a recess in the course joint. It is one parameter (`slotDark`) if a lighter one is wanted.
- **Engineering's change is deliberately small.** Its pool ends were already soft.
- **Playground, two straight-measuring ends:** its lower-right and upper-left ends still measure as one column, because a real block joint lies there and was kept by design. By eye, the light now crosses both joints and fades.
- **Grain in the recess** improved, but stays below the stone's because the recess is dark:
  - Playground: 1.12 → 3.03, against 5.5–6.6;
  - Educational: 0.36 → 0.77, against 1.4–2.9.
- **Playground, mirrored grain:** in the LED's own 7–8 station rows, the grain is mirrored. At scene scale it is a 3-px dark line.
- **Compositing side effect (full motion only):** the two Engineering rest-end layers are masked elements, which changes how Chrome composites that group.
  - **At rest, 1:1:** 18 px in one row differ by 1 level.
  - **Camera zoomed onto Educational or Playground:** Engineering's resting strip differs by at most 10 levels (1,300–1,450 px, nearly all 1–2 levels).
  - **Where it doesn't happen:** with Engineering itself selected, or with reduced motion, it is 0.
  - **Visibility:** invisible, but it is outside the masks.
- **Mobile and scaled Lite, a station opened:** its corrected pixels now come from its sprite rather than the plate. Both hold the same approved values but are resampled separately, so they differ by 4–13 levels. At 1672 desktop Lite this is 0.
- **Playground capture states:** the station resamples into one of several states from one page load to the next. This predates M1.5J. Comparisons use matching states.
- **Animated details** (Educational's orbit shimmer, the arcade screen) differ between any two captures and are left out of the counts.
- **`docs/m1.4i2/crop-map.json`** was not regenerated, because Python isn't installed. The three new crops follow the same rule; `m14i2-crop.py --check` would want it regenerated.
- **Manifest `source.commit`** reads `30a0836`, the HEAD the assets and sources were recorded against, as `check.mjs --write` writes it.

## 8. Rollback

**Everything:** `git revert <this commit>`. The approved overlays are tracked and still in place, so the revert restores the previous scene and Static Lite exactly.

**Partial, by hand:**
1. **Cinematic:**
   - In `EducationalV2.tsx`, point the cover back to `M14AB` and remove the `REST_ENDS` layers.
   - In `EngineeringV2.tsx`, remove the `REST_ENDS` layers.
   - In `SceneV2.tsx`, set `PG_STRIP_OFF` back to `/scene/v2/m14e1/playground-strip-off.png`.
   - `PowerPart`'s `outer` can stay, because it changes nothing unused.
2. **Static Lite:** `git checkout 30a0836 -- public/scene/static-lite components/lab/static-lite-manifest.json`, then `node scripts/static-lite/check.mjs --write`.
3. **New files:** `public/scene/v2/m15j/`, the three `m14i2/m15j-*` crops, their `scene-crops.ts` and `m14i2-crop.py` entries, and the two scripts can be deleted, or left unreferenced.
