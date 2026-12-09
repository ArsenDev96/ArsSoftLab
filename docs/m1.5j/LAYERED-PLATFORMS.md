# M1.5J.5 / M1.5J.6 / M1.5J.6.1 — Layered platform fronts (natural stone at rest, light on activation)

**Status:** visually approved by the owner for all five stations (3 December 2026), and committed on `feat/lab-v2` as one commit ("fix: separate resting stone from platform activation lighting"). Not merged into `main`, not deployed.
**Replaces:** the M1.5J.2 resting fronts (`6fcb950`, visually rejected; see `PLATFORM-SEAM-CORRECTIONS.md`).
**Stations:** M1.5J.5: Educational, Engineering, Playground (§1–9). M1.5J.6: Creative Studio and Experience (§10).

## 1. Why the M1.5J.2 fronts were wrong

Each platform's station artwork is the **powered** state. The tube is lit, and its light is painted onto the stone around it (the "light pool"). Educational's pool covers both courses; Engineering's whole face is lit orange; Playground's pool covers both courses, and its second strip (the right-hand end) has a pool of its own.

At rest, the approved covers only hid the tube itself:
- Educational: a flat grey bar.
- Engineering: a dark slot.
- Playground: a grey band, plus a grey wedge and a small grey patch at the right-hand end.

The pool stayed lit around each of them. M1.5J.2 re-textured those covers and reshaped the pool's ends. That patched the symptom: an unlit tube still sat inside a lit pool. **The light itself had to go at rest.**

## 2. What it is now

Two layers per front, moved between by the existing power sequence:

| Layer | What it is | Where it comes from |
|---|---|---|
| Resting stone | The front's own pixels with the tube's light divided out. The tube is rebuilt as the stone and course joint it sits in. | `scripts/m15j5-layered-platforms.mjs` → `public/scene/v2/m15j5/<station>-rest.png` |
| Powered light | The approved station artwork, unchanged, under the resting layer | as before |

How the resting layer is uncovered:
- **Educational and Engineering:** each strip part's existing `--pw` front, with the same delays and durations.
- **Playground:** the same whole-overlay cross-fade as before (`1 - --pgl`).

Powered, the resting layer is fully transparent, so the powered look is the approved artwork pixel for pixel.

**Activation (Educational, Engineering).** Each resting box is drawn in three shares of the same image (`bandShapes` in `PlatformPower.tsx`):
- **The tube's rows** keep the part's own 10 px front, so the tube lights exactly as before.
- **The stone above and below** gets a front widened by 24 px each way (`PowerPart`'s `soften`), narrowing to the part's own front as the run ends. The pool brightens softly around the tube's tip instead of appearing as a column with the tube's vertical edge.

The shares overlap by 1.5 px. At rest they are pixel-identical to a single layer (0 px difference measured).

**Reduced motion and Lite.** Masks are off, and every share cross-fades together, as before.

## 3. The resting stone (generator)

`node scripts/m15j5-layered-platforms.mjs [station ...] [--install]`. Node and sharp only; candidates are written to `docs/m1.5j/work/layered-platforms/candidates/`.

All of this runs in log RGB, per station, inside a box around the pool.

1. **Unlit target T.** A membrane (SOR) carries the unlit stone beyond the box's fixed sides across the box.
2. **Splitting light from texture.** `log I - T` is the light plus the stone's own texture. It is converted to brightness and two tints:
   - **Brightness:** the light is fitted as a separable `a(v)·e(u)` in the tube's frame. `e(u)` is median-smoothed, so block joints, the channel and cracks remain texture. What is left is smoothed and removed only where it is brighter than T.
   - **Tint:** only the warm part is removed, never made cooler than the stone's own or the target's. The globe's cyan stays.
3. **The band.** Where the tube saturated the stone, nothing can be recovered, so the band is rebuilt from:
   - the de-lit stone above and below it;
   - the course joint's measured sub-pixel profile;
   - grain taken from de-lit stone a band's height away, at a drifting offset, so it neither mirrors nor repeats.
4. **Playground's right-hand end** (strip part 1) is a second region:
   - Its box's top follows the lower course's edge (`boxTop`).
   - Its band is rebuilt down to the silhouette, since there is no stone below it (`bandToEdge`).
   - The grey patch on the bevel above it is carried across from the bevel's own pixels along its slope (`bevel`).

Outside the boxes, each layer is the approved cover, unchanged.

| Station | Installed (`public/scene/v2/m15j5/`) | Served | Station pixels changed |
|---|---|---|---|
| Educational | `educational-rest.png`, 33,102 B | crop `m14i2/m15j5-educational-rest.png`, 22,936 B | 10,438 scene px |
| Engineering | `engineering-rest.png`, 27,039 B | crop `m14i2/m15j5-engineering-rest.png`, 17,493 B | 6,465 scene px |
| Playground | `playground-rest.png`, 139,311 B | itself (drawn in the station's own pixels, as the approved overlay) | 52,392 station px (8,454 scene px) |

New artwork lives under a new versioned path. Files under `/scene/v2` are cached for a day and never replaced in place. `m15j5` has never been deployed.

## 4. Relationship to `6fcb950` (not reverted wholesale)

**Kept:**
- `PowerPart`'s `outer` box and `frontShift`, which the resting layers use.
- `scripts/static-lite/splice.mjs`, which gains `--tolerance` and `--feather`.

**Replaced:**
- the `m15j` artwork and its crops;
- `scripts/m15j-platform-seams.mjs`;
- the rest-end layers;
- the wiring in `EducationalV2`, `EngineeringV2` and `SceneV2`.

These files remain in git history at `6fcb950`.

## 5. Files

| File | Change |
|---|---|
| `components/lab/EducationalV2.tsx` | One resting image (`m15j5/educational-rest.png`). Front parts 0 and 1 are drawn in `REST_BOXES`, three shares each. Side parts 2 and 3 are as before. |
| `components/lab/EngineeringV2.tsx` | One resting image. Part 1 is drawn in its box in three shares; part 0 is as before. The `m14ac` cover and the rest-end constants are removed. |
| `components/lab/SceneV2.tsx` | `PG_STRIP_OFF` → `m15j5/playground-rest.png` |
| `components/lab/PlatformPower.tsx` | `PowerPart`: optional `soften` and `shape`. New `bandShapes`. Existing callers are unchanged. |
| `components/lab/scene-crops.ts`, `scripts/m14i2-crop.py` | `m15j5` crops instead of `m15j` |
| `scripts/m15j5-layered-platforms.mjs` | New: the generator |
| `scripts/static-lite/splice.mjs` | `--tolerance`, `--feather` |
| `public/scene/v2/m15j5/*`, `public/scene/v2/m14i2/m15j5-*` | New artwork |
| `public/scene/static-lite/{plate,on-educational,on-engineering,on-playground}.webp`, `static-lite-manifest.json` | Targeted splice (below) |
| `public/scene/v2/m15j/*`, `m14i2/m15j-*`, `scripts/m15j-platform-seams.mjs` | Deleted (M1.5J.2) |

## 6. Static Lite (targeted, no re-bake)

The splice starts from the `30a0836` Static Lite files:

```
node scripts/static-lite/splice.mjs --before docs/m1.5j/work/platform-seams/captures/grid-rest-2.png \
  --after docs/m1.5j/work/layered-platforms/captures/grid-rest.png --captures <bake.mjs captures> --feather 3 \
  --mask educational=<masks>/lite-educational.png --mask engineering=… --mask playground=… --tolerance 4
node scripts/static-lite/check.mjs --write
```

**Masks.** The Cinematic rest difference against `30a0836`, dilated by 1 px: Educational 10,943 px, Engineering 6,847 px, Playground 9,089 px. Every pixel outside the masks is unchanged.

**Why `--feather`.** M1.5J.2 added the measured change, `after - before`, to the plate. That change is measured on the pixel grid, but the plate is half a pixel lower. Here the change replaces whole areas, and the shifted change left ghost lines of the old slots, up to 41 levels.

**What `--feather` does:**
- Inside the masks, it takes the layered Lite scene's own render, captured by `bake.mjs` from a development server.
- It blends into the measured change over the masks' outer 3 px, so there is no outline.

**Result:**
- Inside the masks, the plate matches the layered render at a mean of 0.2–0.4 levels. The untouched stone around the masks differs from a fresh render by 0.5–1.6 levels.
- The sprites take their masked pixels as opaque, so every powered frame is unchanged: 0 px difference inside the powered station.

| File | 30a0836 | 54a1ffc (M1.5J.2) | M1.5J.5 |
|---|---|---|---|
| `plate.webp` | 1,654,620 | 1,677,680 | 1,675,108 |
| `on-educational.webp` | 145,806 | 148,890 | 147,868 |
| `on-engineering.webp` | 171,516 | 182,162 | 182,054 |
| `on-playground.webp` | 136,916 | 145,906 | 145,584 |

`npm run static-lite:check` reports current.

## 7. Verification (local production build)

| Check | Result |
|---|---|
| `tsc --noEmit`, `next build` | pass |
| Rest, pixel grid, against `30a0836` | Changes only in the boxes: Educational 10,438 px, Engineering 6,465 px, Playground 8,454 px. Creative and Experience: 0. |
| Three shares against one layer, at rest | 0 px |
| Powered (deep link, reduced motion), resting layers removed against present, in the selected station | 0 px for all three |
| Powered, against `54a1ffc`, in the station | Educational 0 px; Engineering 0 px; Playground 0 px in a same-phase run. Playground has an ambient cycle, so captures taken at different times differ station-wide by up to about 60 levels in either build. |
| Hovered powered, against `54a1ffc` | Educational: 9 px at 1 level. Engineering: 0 px. |
| Return to rest, against first rest | Same as `54a1ffc`: at most 3 levels at Educational's base shadow, in both builds |
| Static Lite powered, in the station | 0 px for all three |
| Pointer: hits over every front, hover, click, Escape | All reach the station. The new layers are `pointer-events: none`, never hit, and not tabbable. |
| Keyboard: 80 focus stops | None in the new layers. Enter selects and Escape clears, for all three. |
| Mobile dock (390 × 844, touch) | Opens all three |

**Image requests (cold load):**

| View | Requests | Bytes |
|---|---|---|
| Desktop Cinematic | 104 → 102 | +73.6 KB, mostly Playground's layer, 83 → 140 KB |
| Static Lite | 6 → 6 | +0.7 KB |
| Portrait phone | 1 → 1 | +2.1 KB |
| Landscape phone (loads Cinematic, VQA-05) | 105 → 103 | +75.7 KB |

Evidence is local only, under `docs/m1.5j/work/layered-platforms/review/`:
- 01–03: the fronts at 1:1 and 3×;
- 04–06: activation filmstrips;
- 07: Educational's six states;
- 08–09: the full lab at rest, and powered;
- 10–11: Static Lite;
- 12–13: phones;
- 14: 1366 × 768;
- 15: Static Lite plate against the layered render;
- 16: request logs;
- 17: splice report.

## 8. Known limitations

- **Estimated stone.** The resting stone is an estimate where the tube saturated the stone:
  - Playground's rebuilt band keeps a faint tint;
  - a small warm fleck remains where Playground's right-hand block joint meets the bevel.

  Both are visible only at 3× or more.
- **Unchanged areas outside the boxes:**
  - Engineering's lower-left foot stays warm; that is the scene's ambient light.
  - The side and corner strip pieces keep their approved thin unlit fixture line at the foot: Educational parts 2 and 3, Engineering part 0.
- **Playground's layer** is a full-frame 1672 × 941 PNG of 139 KB, like the approved overlay it replaces (that one was 83 KB at `54a1ffc`). Cropping it would need a placement change in `SceneV2`.
- **Activation timing is unchanged.** Educational's and Engineering's pools follow their parts' fronts, softened. Playground's appears with its existing cross-fade, which has no moving edge.
- **Landscape phones** still load the Cinematic scene. That is VQA-05 and was not changed here.

## 9. Rollback

**Everything (M1.5J.5, M1.5J.6 and M1.5J.6.1 together):** `git revert` the commit named in the status line. That restores `54a1ffc`'s scene and Static Lite, that is the M1.5J.2 fronts.

**M1.5J.5 only, by hand:** Restore the `54a1ffc` versions of the files in §5 and remove `public/scene/v2/m15j5/` and `public/scene/v2/m14i2/m15j5-*`. Nothing outside those files depends on M1.5J.5.

## 10. M1.5J.6 — Creative Studio and Experience

Educational, Engineering and Playground are unchanged from M1.5J.5 (verified below).

### 10.1 Root cause

Both stations were never touched by M1.5J.2 or M1.5J.5 and still used the original cover approach. That approach hides only the tube, so the stone around it stays lit by the tube.

- **Creative Studio** (`m14aa/creative-strip-off.png`, `m14j3/creative-fill-off.png`):
  - The cover darkened the tube line on both fronts.
  - The tube's pool stayed in the stone above it: the warm face of the right-hand front (part 0) and the left-hand front (part 2).
  - Across the floor gap, the aloft fill-off kept a warm patch at x ≈ 168–186.
- **Experience** (`m14ac/experience-strip-off.png`):
  - The cover replaced the tube with a flat amber-brown slab: the front (part 0) and the right-hand piece (part 3).
  - It stayed warm along its whole length and ran into the curved corner rim at x ≈ 1196–1216.
  - At rest this read as an inserted panel with a square end, inside a pool that was still lit.

### 10.2 What changed

The architecture is the same as §2, with the same per-part `--pw` fronts, delays and durations:
- Each strip part draws one resting image in its `REST_BOXES` box.
- Each box is drawn in two shares:
  - **above** (soften 24): the stone above the tube;
  - **band** (the part's own front): from the tube's top line, `BAND_TOP`, down past the silhouette.

  There is no stone below the tube on these platforms, so the "below" share is not drawn.
- Creative's aloft fill-off draws the new fill layer, with its opacity logic unchanged.

| Asset | Replaces | Size |
|---|---|---|
| `public/scene/v2/m15j6/creative-rest.png` → crop `m14i2/m15j6-creative-rest.png` (x 174, y 680, 330 × 102) | `m14aa/creative-strip-off.png` | 34,747 B → 25,417 B served |
| `public/scene/v2/m15j6/creative-fill-rest.png` → crop `m14i2/m15j6-creative-fill-rest.png` (x 166, y 742, 21 × 39) | `m14j3/creative-fill-off.png` (as drawn) | 6,813 B → 578 B served |
| `public/scene/v2/m15j6/experience-rest.png` → crop `m14i2/m15j6-experience-rest.png` (x 1199, y 713, 466 × 74) | `m14ac/experience-strip-off.png` | 40,403 B → 30,289 B served |

The old files stay in place, as is the convention: they are unreferenced, the old commits still use them, and they are never replaced in place.

Resting boxes (scene px):

| Station | Part | Box |
|---|---|---|
| Creative | 0 | 366, 674, 147 × 101 |
| Creative | 2 | 176, 704, 87 × 77 |
| Experience | 0 | 1188, 708, 247 × 78 |
| Experience | 3 | 1562, 717, 107 × 68 |

Station pixels changed: Creative 7,986 (plus 194 in the aloft fill); Experience 10,250.

### 10.3 The generator

`node scripts/m15j6-layered-platforms.mjs [creative|experience ...] [--install]`. Node and sharp only.

**Input.** A pixel-grid capture of the lit scene with these two stations' covers and the foreground hidden (local work folder).

**Unlit target and light removal.** In log RGB:
- The light is modelled as `a(d)·e(x)`, where `d` is the height above the silhouette's sub-pixel bottom edge.
- It is removed against an unlit membrane that is held fixed at the stone above the pool and at the unlit sides.

**The tube band (`d ≤ H`)** is where the tube saturated the stone. It is rebuilt from the platform's own unlit foot:
- Creative: x 300–382 (part 0) and x 236–269 (part 2), relative to the stone above.
- Experience: x 1436–1496 (part 0) and x 1522–1568 (part 3), absolute. M1.5J.6.1 changed part 0 (§11).

Source columns drift with cross-fades so they never repeat. Above the foot's own height, the band continues as the stone above. At antialiased edges it is composited over the floor.

**Output.** The crops are written by the generator itself with the same algorithm as `scripts/m14i2-crop.py`: the smallest alpha > 0 rectangle, a 2 px guard, lossless. Python is not available on this machine; `m14i2-crop.py` lists the new sources for when it is.

### 10.4 Files

| File | Change |
|---|---|
| `components/lab/CreativeV2.tsx` | `REST`, `REST_FILL`, `REST_BOXES`, `BAND_TOP`, two shares per part. The fill-off clip is now `{166, 742, 21, 39}`. Falls back to the m14aa cover for a part without a box. |
| `components/lab/ExperienceV2.tsx` | The same pattern; falls back to the m14ac cover. |
| `components/lab/PlatformPower.tsx` | New export `polyline()` (the band's top line). Additive: existing callers are unchanged. |
| `components/lab/scene-crops.ts`, `scripts/m14i2-crop.py` | Three m15j6 crops |
| `scripts/m15j6-layered-platforms.mjs` | New: the generator |
| `public/scene/v2/m15j6/*`, `public/scene/v2/m14i2/m15j6-*` | New artwork |
| `public/scene/static-lite/{plate,on-creative,on-experience}.webp`, `static-lite-manifest.json` | Targeted splice (§10.5) |

### 10.5 Static Lite (targeted, no re-bake)

The splice started from the M1.5J.5 Lite files and used the supported workflow:

```
node scripts/static-lite/bake.mjs --captures <dir>          # layered Lite scene from the dev server, captures only
node scripts/static-lite/splice.mjs --before <M1.5J.5 grid rest> --after <M1.5J.6 grid rest> --captures <dir> \
  --feather 3 --mask creative=<mask> --mask experience=<mask> --tolerance 8
node scripts/static-lite/check.mjs --write
```

**Masks.** The Cinematic rest difference (18,467 px), dilated by 4 px: Creative 11,274 px, Experience 14,521 px.
- A 1 px dilation put the feather ring on the silhouette edge. There the half-pixel-shifted measured change left a doubled dark contour along both feet, up to 45 levels from the layered render.
- With 4 px, the ring lies on unchanged floor and stone. The change area then comes entirely from the layered render, which matches the plate to at most 8 levels.

**`--tolerance 8`.** Six transparent sprite pixels on the feet differed from the plate's colour by 5–8 levels: Creative 2, Experience 4. They take the plate's colour, which is the colour the powered frame showed there, so the powered frame is unchanged.

**Result:**
- Plate pixels changed: 20,852, all inside the masks (0 outside).
- Sprites opaque in their masks: Creative 7,475 px, Experience 8,881 px.
- The splice's own check: each powered frame is exactly what it was.
- `on-educational`, `on-engineering` and `on-playground` are byte-identical to M1.5J.5.
- `npm run static-lite:check` reports current.

| File | M1.5J.5 | M1.5J.6 |
|---|---|---|
| `plate.webp` | 1,675,108 | 1,674,874 |
| `on-creative.webp` | 250,862 | 267,028 |
| `on-experience.webp` | 275,390 | 288,742 |

### 10.6 Verification (local production builds: this tree, and `54a1ffc` as the baseline)

| Check | Result |
|---|---|
| `tsc --noEmit`, `next build` | pass |
| Production rest (pixel grid) against the generator's capture | equal; the only difference is the dev-only Next indicator |
| Rest, pixel grid, M1.5J.5 → M1.5J.6 | 18,467 px changed, all on Creative's and Experience's fronts. Educational, Engineering and Playground: 0 px |
| Full-motion states (rest; each of the five hovered until powered; return), against M1.5J.5's captures | Educational and Engineering 0 px in every state. Playground differs by 1–3 levels (max 30) in its scaled station; this is the capture-to-capture resampling drift noted in `splice.mjs`, and the pixel-grid run shows 0 px. Creative and Experience: their own fronts, plus 258 px of 1–9 levels along the new layers' edges (half-pixel resampling) |
| Powered (selected, pixel grid): this station's resting layers hidden vs present | Creative 0 px, Experience 0 px |
| Powered (selected), every resting layer hidden, this tree vs `54a1ffc` | 0 px for both (the station artwork is untouched) |
| Powered (hovered, full motion), inside the station, against `54a1ffc` | Creative 0 px, Experience 0 px |
| Activation filmstrips (5% speed) | Light appears only as each part's `--pw` rises: part 0, then the second part. It drains back the same way, and back at rest equals rest (≤ 0.01 mean level). Before `--pw` rises, Creative's right front brightens by ≤ 2.9 mean levels; `54a1ffc` does the same to within 0.1 (the existing energy arrival). No rectangular or square-ended glow is visible in any frame |
| Pointer | Hits on both fronts, both Creative fronts, the aloft fill, and every other station's front all reach their station, with and without the new layers. Hover, click and Escape all pass. The new layers are `pointer-events: none` and `tabIndex -1` |
| Keyboard | 100 focus stops, none in a resting layer. Enter selects and Escape clears, for all five |
| Mobile dock (390 × 844, touch) | Opens all five |
| Static Lite (desktop) | Rest: only these two fronts change. Hovered and selected: the powered station is unchanged; only the other station's resting front changes |

**Image requests (cold load), against `54a1ffc`:**

| View | Requests | Bytes |
|---|---|---|
| Desktop Cinematic | 104 → 102 (as M1.5J.5) | +113.8 KB in total; M1.5J.6 adds the three crops (57.2 KB) and drops the two covers |
| Static Lite | 6 → 6 | +25.3 KB |
| Portrait phone | 1 → 1 | −2.8 KB |

**Portrait phone.** The resting view contains neither platform, so it is unchanged (0 px). Station views show neighbours at rest with the new stone, for example Creative below Engineering. An opened Creative or Experience view draws the Lite plate and sprite scaled. The sprite is now opaque across the fronts, so they are resampled from the sprite rather than the plate: a mean of 2.6–3.5 levels (max 44) against the old render, and not distinguishable at 4×. That is inherent to Lite's plate-plus-sprite design; it already applies to every opaque sprite area, including M1.5J.5's three stations.

Evidence is local only, under `docs/m1.5j/work/layered-platforms/review-remaining/`:
- 01/02: before | new | powered (both builds); 01b/02b: rejected intermediate candidates;
- 03: native 1:1;
- 04a–d: enlarged fronts;
- 05a/b: activation filmstrips;
- 06: the full lab at rest;
- 07a–c: Static Lite and phone;
- 08: Playground's M1.5J.5 activation filmstrip;
- 09: splice report.

### 10.7 Known limitations

- ~~**Experience's resting foot is near black.**~~ Corrected in M1.5J.6.1 (§11).
- A warm 6 × 10 px patch remains on Experience's curved corner rim (x ≈ 1206–1214).
- 3 Experience station pixels just outside the boxes keep the powered colour; they cannot be seen at 1:1.
- **Creative's left strip end** (x 231–240) has a 1–2 px step in the silhouette.
- **Creative's aloft fill** has a faint 2 px warm line at x ≈ 175.
- Creative's floor-edge standby glow (`FLOOR_STANDBY`) and the floor ring's dashed standby line are approved design and are unchanged.
- **Mobile resampling.** On phones, an opened Creative or Experience view resamples its fronts from the sprite (above).

### 10.8 Rollback

1. Restore the M1.5J.5 versions of the §10.4 files: `CreativeV2.tsx` and `ExperienceV2.tsx` are as in `54a1ffc`. For `PlatformPower.tsx`, remove `polyline`.
2. Remove the m15j6 entries in `scene-crops.ts` and `m14i2-crop.py`.
3. Restore the M1.5J.5 Lite files and manifest. A copy is kept in the local work folder: `remaining/lite-backup-m15j5/`.
4. Remove `public/scene/v2/m15j6/` and `public/scene/v2/m14i2/m15j6-*`.

## 11. M1.5J.6.1 — Experience's resting foot

The owner approved M1.5J.6's Creative Studio, but Experience's front foot (part 0) read as an inserted near-black 3–9 px band. Only that foot changed. Creative Studio, Experience's right front (part 3), the other three stations, the component code, the crops' geometry and every powered frame are unchanged.

### 11.1 Where the darkness came from

- **Not alpha compositing, and not the plate.** The resting layer is opaque (alpha 255) on every pixel of the foot, and the rendered rest frame equals the layer exactly there.
- **The reconstructed band itself.** The foot was copied from the platform's own unlit foot (x 1436–1496) at that foot's own absolute brightness (`relative: 0`). There, a groove of 1–9 levels sits under stone of about 25, so it reads as a natural shadow. Under the front's brightly lit blocks (de-lit stone of 45–80), the same groove became a near-black stripe. The source's cool tint made it read as a separate material.

### 11.2 Correction (generator only)

`scripts/m15j6-layered-platforms.mjs` gains four optional foot settings: `depth`, `cap`, `shade` and `grain`. `tintOwn` now also accepts knots. Only Experience's part 0 uses them:

| Setting | Value (x 1398 and before) | Effect |
|---|---|---|
| `relative` | lum 1, tint 0.85; `tintOwn` 0 | The foot is carried relative to the stone above it, in that stone's warm tint, not the source's cool one |
| `depth` | 0.6 | The groove keeps its shape at 0.6 of its depth: still a recess, no longer black |
| `cap` | −0.15 (log), soft | The lip is never brighter than the stone above, so there is no lit rim |
| `shade` | 0.75 (log) at the floor, 0 at the foot's height | A contact shadow toward the floor |
| `grain` | 0.6 | The stone's texture just above the band is carried down into it, so cracks and grain continue |

All of these ease back to the natural foot between x 1398 and x 1430, where the stone above is as dark as the source's: depth 1, no cap, no shade, own tint, no grain. The groove therefore runs on into the unchanged foot beyond x 1434 without a step.

Rejected candidates are in the evidence:
- **Lifted with its own tint:** a grey inserted strip.
- **Warm without contact shade:** a bright orange lip.
- **Shaded without grain:** a flat, smooth ledge.

### 11.3 Measurements

| What | Result |
|---|---|
| `experience-rest.png` (full frame) | 3,292 px changed, all in x 1201–1426, y 720–784. Alpha unchanged. Same crop rectangle (1199, 713, 466 × 74), so `scene-crops.ts` and `m14i2-crop.py` are unchanged |
| Foot rows (d 0–9, x 1210–1426), mean brightness | 23 → 31, against the stone above at 58. Darkest pixel 0 → 3 |
| Creative generator output | Byte-identical (`creative-rest.png`, `creative-fill-rest.png`) |
| Rest, pixel grid, M1.5J.6 → M1.5J.6.1 (production) | 3,292 px, the same pixels as the asset. 0 px anywhere else |

### 11.4 Static Lite (targeted, no re-bake)

Started from the M1.5J.6 Lite files, using the same workflow as §10.5:
- `before` and `after`: fresh pixel-grid captures from one development server, with the M1.5J.6 asset swapped in for `before`. `before` equals M1.5J.6's own capture (0 px).
- Mask: the rest difference dilated by 4 px (5,698 px, Experience only).
- Splice settings: `--feather 3 --tolerance 8`. `check.mjs --write` was then run, and the manifest's `spliced` note was rewritten to keep all three entries.

**Result:**
- Plate: 3,517 px changed, all inside the mask (0 outside). Within the mask, the plate is within 3 levels of the layered Lite render.
- `on-experience.webp` is byte-identical: its sprite was already opaque on the foot. The other four sprites are untouched.
- `npm run static-lite:check` reports current.
- `plate.webp`: 1,674,874 → 1,674,446 bytes.

### 11.5 Verification (production build of this tree)

| Check | Result |
|---|---|
| `tsc --noEmit`, `next build` | Pass |
| Experience selected: its own resting layers present vs hidden | 0 px |
| Experience selected, against M1.5J.6 | 0 px (whole frame) |
| Every resting layer hidden, against M1.5J.6 and `54a1ffc` | 0 px for both |
| Full-motion states, A/B on one server (M1.5J.6 asset vs new) | Rest, return after each of the five, and hovering the other four: only Experience's foot (3,499 px). Experience hovered until powered, and selected: 0 px. Other stations' selected views: only Experience's foot, displaced by their camera. Beyond that, only Playground's animated arcade screen and a few pixels near Educational, which also differ between two captures of the same build |
| Static Lite (desktop), A/B | Rest, and the other four hovered or selected: only the foot (3,517 px). Experience hovered or selected: 0 px |
| Portrait phone, A/B | Rest view, opened Creative, Educational, Engineering and Experience: 0 px (one 1-level pixel on Engineering). Opened Playground: Experience's foot under its translucent panel and at the right edge (4,607 px, mean 1.3 levels) |
| Pointer | Every front (Experience's two included) reaches its own station. Hover, click and Escape pass |
| Keyboard | 100 focus stops, none in a resting layer. Enter selects and Escape clears for all five |
| Mobile dock | Opens all five |

Evidence (local only): `docs/m1.5j/work/layered-platforms/review-final/`:
- 01: the foot at 1:1;
- 02 and 02b: the foot at 3×, with and without the foreground;
- 03 and 03b: its left corner and its right end at 5×;
- 04a and 04b: the full lab at rest, before and after;
- 05: Static Lite;
- 06: the phone;
- 07: the rejected candidates;
- 08: the splice report.

Work files are in `docs/m1.5j/work/layered-platforms/final/`; the M1.5J.6 asset and Lite backups are in `final/backup-m15j6/`.

### 11.6 Remaining imperfections

- A thin darker line remains where the groove was: the recess, now shallow and warm. At 3× it reads as a joint along the base.
- At the left corner (x ≈ 1196), a 1 px dark line remains on the silhouette's edge. It was there in M1.5J.6 too (03).
- §10.7's other items are unchanged: Experience's corner-rim patch, Creative's step and fill line, and mobile resampling.

### 11.7 Rollback

Copy `final/backup-m15j6/` back into place:
- `experience-rest.png` to `public/scene/v2/m15j6/`;
- `m14i2-m15j6-experience-rest.png` to `public/scene/v2/m14i2/m15j6-experience-rest.png`;
- `plate.webp` and `on-experience.webp` to `public/scene/static-lite/`;
- `static-lite-manifest.json` to `components/lab/`.

Then revert part 0's `foot` in the generator to `{ src: [1436, 1496], h: 9, relative: 0, scale: 1 }`. The new options are inert without it.
