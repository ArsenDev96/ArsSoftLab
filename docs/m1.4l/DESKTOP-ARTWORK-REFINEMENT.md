# M1.4AA: Desktop scene refinement (Cinematic lab)

**Status:** final. On 30 Nov 2026 the owner approved the before/after screenshots. The repairs are installed, and Static Lite is re-baked and current (§11). Sections 1–10 record the review stage as it was presented. Where the final state differs, §11 says so.

**Approved parameters:**

- Educational's beam and spark are occluded by the stone's foot;
- the Educational reflection: strength 0.3, length 22 px;
- the unpowered slot: Creative Studio 55%, Experience 45%;
- Educational's carved groove is kept;
- Creative Studio's faint 1 px bottom warm line is kept.

**Scope:** `/lab-v2`, desktop Cinematic, and Static Lite (desktop Lite and the portrait station view). Base: `c6a5980` on `feat/lab-v2`.

**Labels used throughout:** every comparison is headless Chrome on the computer, at the scene's native size (1672 × 941, DPR 1). Animations are paused at the same moment in both builds.

- **before:** the production build of `c6a5980`;
- **after (review stage):** the working tree, with the candidate overlays served in place of the production files by request interception. Nothing on disk under `public/` changed;
- **final:** the production build with the files installed (§11).

## Summary

| Defect | Root cause | Where | Correction | Kind |
|---|---|---|---|---|
| 1. Educational's connection crosses the front of its stone | Not baked: by design (M1.4J.2), the vector line runs up a carved channel in the stone's face to the strip, and it is drawn in the lights layer, above the whole plate. The travelling spark is seen through the old plate's route masks, which run up the face too | `EducationalLift.tsx` (`EducationalLine`), `ChargeLine.tsx`, `EnergySurge.tsx`; scene y 461.5–496.75 at x ≈ 838.6 | The stone's foot hides the line and the spark (a mask at the stone's own bottom edge, rising with its lift). The route, its length and every timing are unchanged | Code (layering) |
| 2. Educational looks set on the floor rather than standing on it | It stands in the window's sheen. Its contact shadow is thin, and the bright floor came back 4–6 px below its foot | Floor x 683–996, y 486–519 | A plinth reflection: a warm, darker band under the foot, strongest at the contact and gone about 22 px down. It drops with the lift | Code (new vector layer) |
| 3. Creative Studio's and Experience's lower edges look smeared | Not the stone, and not runtime rendering. Their unpowered-strip overlays (`strip-off`, M1.4H.3 / M1.4H.4) were derived from the M1.3K darkened plate, where the LED strips and their glow had been painted over in flat bands. At rest those flat bands replace each platform's lowest edge (the LED tube) and the masonry the glow lies on | `m14h3/creative-strip-off.png`, `m14h4/experience-strip-off.png` (and their `m14i2` crops) | New overlays: the same alpha, the approved unpowered tone. Along the tube, a dark unpowered slot; elsewhere, the station's own masonry grain restored | Image (installed, §11) |

**Change map:** in every state captured (rest; Educational, Creative Studio or Experience hovered), **0 pixels differ outside the three repair regions** (`desktop-artwork-refinement/results/scene-diff.json`). When Creative Studio or Experience is powered, its region is identical to before. So the overlays change the unpowered state only.

## 1. Inspection

**How the desktop Cinematic lab is drawn** (`LabSceneV2` in `LabScene.tsx`), back to front:

1. **plate** (`SceneV2`):
   - the environment (`environment/lab-background.webp`);
   - floor light and reflections (plus-lighter);
   - each station's floor layers;
   - contact shadows and the stations' `*Ground` layers;
   - the stations, back to front: the recovered `m14f` / `m14f1` artwork plus their activation layers (`EducationalV2`, `CreativeV2`, `ExperienceV2`, …);
   - the foreground (books, mug, steam, plant).
2. **lights** (`ChargeLines variant="v2"`): the five connections, drawn as SVG strokes over the plate.
3. **fx** (`EnergySurge`): the travelling spark (route-masked), the arrival burst and the core flash.
4. **stations:** the HTML labels and hotspots.

Full-frame layers are served from their lossless crops (`m14i2`, `scene-crops.ts`, `SceneImage`). There is no CSS filter, blur, scaling or transform on any of the layers involved at rest. The lifts (`.edu-rise`, `.cre-rise`, `.exp-rise`) are translations only, and only while hovered.

**What is baked and what is runtime:**

| Defect | Baked in an image? | Runtime? |
|---|---|---|
| 1 | The stone has a carved groove from the strip to the foot and a grey socket under the strip (`m14f1/educational.png`, `m14h2/educational-body.png`), dark and unlit: no light is baked in it | The visible beam is entirely the vector line (lights layer) and the spark (fx layer), both above the plate |
| 2 | The floor's sheen is the environment's own | No layer gave the plinth a reflection |
| 3 | Yes, in the derived overlays only. `m14f/creative.png` and `m14f/experience.png` are sharp (row 1 and 2 of the inspection panels). The flat bands come from `docs/m1.3k/package/01-source/environment-lines-removed.png` through `scripts/m14h3-creative.py` / `m14h4-experience.py` | No |

So defects 1 and 2 are corrected by layering and need no image change. Defect 3 needs new overlay images: changing the stacking order cannot fix a flat band baked into an overlay.

## 2. Educational: the connection runs beneath the platform

**Stone foot:** measured in both stone layers, flat across the line's width: rows up to 495 are opaque, row 496 is 75% covered, and row 497 is clear. The edge is at y = 496.75.

**Change:**

- **`EducationalLift.tsx`:**
  - `EDU_FOOT_EDGE = { from: 496.5, to: 497 }`: a 0.5 px ramp that reproduces row 496's coverage;
  - `eduFootMask(top, lifts)`: a vertical mask that is clear above the foot and opaque below it. With `lifts`, the edge rises with the stone (`- 10 * var(--dl)`, the lift's own number).
- **`ChargeLine.tsx`:** Educational's line SVG (resting and charged windows) is masked with `eduFootMask(box.y, true)`. `EducationalLine`'s path and dash length are untouched.
- **`EnergySurge.tsx`:**
  - Educational's spark passes (wide, halo, core, spark) in the v2 scene keep their route mask, intersected with `eduFootMask(ENERGY_BOX.y, false)` (`mask-composite: intersect`). This applies at rest, because the spark arrives before the station rises.
  - The arrival burst, which blooms in the strip, is not a pass and still shows.

**Result:**

| State | Before | After |
|---|---|---|
| At rest | The amber line climbs the stone's face from the foot (y 496) to the strip (y 461.5) | The line ends at the stone's foot, cut by the stone's own silhouette, with no halo on the face. Above the foot only the artwork's carved groove and socket remain |
| Charged, station raised 10 px | The line climbs the raised face to the strip | The line runs on into the 10 px gap under the raised stone and stops at its bottom edge |
| Spark, 300–480 ms | A bright streak travels up the face | The spark travels the floor and disappears under the foot |
| Arrival, 410 ms onward | The burst in the strip, then the strips light outwards | The same |

**Timing:** read from the browser's own animations in both builds. They are identical:

- spark travel 410 ms;
- head and tail fades 590 ms and 670 ms;
- arrival burst at 410 ms, lasting 180 ms.

The line's charge windows and drain are unchanged, because the route and its length are unchanged.

## 3. Educational: grounding

**Measured on the current frame:** mean floor luminance at increasing distances below the foot, over x 700–980, excluding the line's own column.

| Offset below foot (px) | +1 | +2 | +4 | +6 | +9 | +13 | +18 | +25 | +35 |
|---|---|---|---|---|---|---|---|---|---|
| Before, at rest | 50.9 | 68.5 | 88.6 | 98.5 | 95.9 | 115.2 | 121.2 | 119.2 | 121.7 |
| **After, at rest** | **41.9** | **52.2** | **70.7** | **81.6** | **83.3** | **105.3** | **116.0** | 119.2 | 121.7 |
| Before, raised | 80.9 | 81.7 | 92.2 | 100.2 | 96.3 | 117.0 | 123.9 | 123.9 | 128.8 |
| **After, raised** | **71.3** | **71.3** | **79.6** | **85.7** | **81.2** | **102.9** | **114.4** | 119.3 | 128.8 |

**Why it looked set on the floor:** Educational's contact ratio right at the foot was already similar to the other stations' (about 0.45 of the open floor at +1 px). But it stands in the brightest floor of the room, under the window, and the sheen was back to about 80% within 6 px. On a polished floor, the floor just in front of a plinth reflects the plinth, not the window.

**Change (`EducationalLift.tsx`, `EducationalGround`):** a new SVG layer, `data-v2-ground="educational-reflection"`, in the plate under the stone.

- **Shape:** the stone's measured foot ellipse (cx 839.5, cy 486.3, rx 156.5, ry 10.3), drawn 13 times, moved down 0 to 22 px and narrowed by 1.1 px per px moved. Each copy has a small part of the total opacity (0.3, colour rgb 16 10 6, warm). The stone covers the rest of every ellipse.
- **Result:** a band that follows the plinth's curve and is strongest at the contact. It fades over about 22 px and thins out at the sides instead of ending in an edge. Floor texture and the warm and blue reflections stay visible: the open floor beyond about 25 px is unchanged.
- **Raised:** it drops with the lift (a reflection of a point h above the floor lies h below it) and weakens by up to 35%. The existing lift shadow is unchanged.
- **Cost:** no blur filter (as `SHADOW` already notes, a blur would be redrawn on every frame of the lift), 14 SVG elements.

## 4. Creative Studio and Experience: the lower edges

**What the smear is:**

- **Experience:** the flat band covers the plinth's lip, the LED tube and its base, about 10–12 px tall from x 1205 to 1410. In the lit artwork, the same area is an amber lip over a thin, crisp, bright tube that forms the platform's very bottom edge.
- **Creative Studio:** grey-tan bars replace the two tube segments (left about x 180–236, y 775–779; right about x 382–430, y 764–768). The right patch also flattens the glowing masonry on the slab's curved corner (about x 470–505, y 720–770).

At rest, with the bright line gone and nothing defined in its place, each platform's lowest edge fades into the floor.

**Candidate** (`scripts/m14aa-strip-off.py`, `--method repair`):

- **Kept from the approved overlay:** its alpha (bit-identical) and its unpowered tone.
- **Along the tube:** the tube's own footprint in the lit artwork is the approved unlit colour darkened into an unpowered slot. The footprint is the lit luminance band, limited to the rows next to the platform's lowest opaque pixel so that glow higher on the stone is not taken for tube. Creative Studio: luminance 80–170, darkened up to 55%, within 5 rows. Experience: luminance 165–235, darkened up to 45%, within 6 rows.
- **Elsewhere in the overlay:** the approved tone at low frequency, carrying the station's own fine grain: `G(unlit) · (I / G(I))^0.9`, with a Gaussian of σ 2 px normalised over the overlay's own pixels.
- **The overlay colour:** solved, as M1.4H.4 did, so the station shows the result over the same background.

Nothing is painted, sharpened or invented, and no pixel outside the overlay's alpha changes.

**Variants tried and rejected** (all still selectable with `--method`):

| Method | What it did | Why rejected |
|---|---|---|
| `tone` (texture only) | Kept the overlay's tone and took the grain from the artwork everywhere | Experience: no visible change (its lip is a smooth surface in the artwork, and the tube is glow). Kept as the "elsewhere" half of `repair`, where it restores Creative Studio's corner |
| `structure` | The lit artwork with its glow compressed | Still a smooth band (the glow is the only structure there), and brighter than today (mean luminance 65 → 73) |
| `slot` (slot only) | The dark slot alone | Right for both tubes, but Creative Studio's corner stayed flat; an early threshold also darkened the corner's glow into a blob. The row limit fixed that |

**Overlay files:** the reviewed candidates, installed byte for byte (§11). SHA-256 prefixes; the originals stay in Git history at `c6a5980`.

| Production file | Before (`c6a5980`) | Installed |
|---|---|---|
| `public/scene/v2/m14h3/creative-strip-off.png` | `e2ca52a40865dd93…` | `84884cc83d2a01ea…` |
| `public/scene/v2/m14i2/m14h3-creative-strip-off.png` (crop at 178, 721, 326 × 61) | `b74cf88e312e2d5f…` | `b06673413647178f…` |
| `public/scene/v2/m14h4/experience-strip-off.png` | `0bcaf5a7eee2924a…` | `09712f260ffbe1da…` |
| `public/scene/v2/m14i2/m14h4-experience-strip-off.png` (crop at 1198, 715, 448 × 71) | `5018e87483b149d7…` | `48645d3b37e12c56…` |

**Changed pixels:** Creative Studio 2,573 of the overlay's 2,628; Experience 3,659 of 3,684. Alpha is identical in both (`results/strip-off-candidates.json`). Mean luminance inside the overlays: Creative Studio 67.6 → 57.3, Experience 64.9 → 56.3.

## 5. Asset integrity

- **Originals:** kept in Git history (`c6a5980`); at the review stage `public/` was untouched.
- **Alignment:** each new overlay has the original's exact size, placement and alpha. Each crop sits at the rectangle `scene-crops.ts` already uses, and is exactly its full frame's region there (checked before installing).
- **Dependent layers:**
  - Both overlays are drawn inside `PowerPart` (the power fronts reveal the lit strip over them) and ride the stations' lifts (`.cre-rise`, `.exp-rise`). Neither changes: the hovered captures show the powered state identical to before.
  - Not touched: `creative-strip-light`, `experience-strip-light`, the standby overlays, `m14j3` / `m14j4` fill and spill layers, the floor layers, and the homepage's plate scene.
- **Installed (§11):** the reviewed full frames and crops were copied byte for byte. `scripts/m14i2-crop.py` was not run, so no other crop was rewritten.

## 6. Static Lite

*Review stage.* `npm run static-lite:check` reported the scene **stale**: `ChargeLine.tsx`, `EducationalLift.tsx` and `EnergySurge.tsx` changed, and all three are watched sources. Installing the overlays added four watched artwork files. Re-baked after approval: see §11.

**At the review stage:**

- desktop Lite (`?render=lite`) and the portrait station view showed the baked images, so they were unchanged (isolation, §7);
- desktop Cinematic showed the corrections.

**What a re-bake changes:**

| Baked image | Box | Changes |
|---|---|---|
| `plate.webp` | full frame | Yes: all three corrections at rest |
| `on-educational.webp` | 663, 269, 351 × 311 | Yes: the line's end and the reflection |
| `on-engineering.webp` | 238, 390, 546 × 281 | Yes: the reflection's left part (x 683–784) |
| `on-playground.webp` | 887, 371, 502 × 229 | Yes: the reflection's right part (x 887–996) |
| `on-creative.webp`, `on-experience.webp` | 51, 549, 675 × 325 and 958, 567, 714 × 330 | Their powered frames don't change (the overlays are hidden when powered). But a sprite holds the pixels where the powered frame differs from rest, and rest changed in the repair region, so the files are rewritten; drawn over the new plate they give the same powered frames (§11) |

The portrait station view crops these baked images, so after a re-bake it also shows the corrections.

## 7. Tests performed (review stage)

The final verification is in §11.

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `next build` (production) | success |
| `npm run static-lite:check` | stale, as expected (§6); not re-baked at that stage |
| Desktop Cinematic, rest and Educational / Creative Studio / Experience hovered (`results/scene-diff.json`) | 0 differing pixels outside the three repair regions in every state. Creative Studio and Experience powered: their regions identical to before. 0 console errors |
| Educational's energy transfer | Frames at 300, 380, 420, 450, 480, 520, 600 and 900 ms in both builds (review image 1b). Animation delays and durations identical |
| Desktop layout alignment (`results/desktop-layout.json`; 1648 × 928 at rest and with Educational selected, 1366 × 768, 1920 × 945 with Experience selected) | The only change is the 14 inserted reflection elements. All other 1,086 elements identical; the only exceptions are 3 background-image URLs that differ in the server's port alone (as in M1.4Z) |
| Isolation, `c6a5980` against the candidate code (`results/isolation-code.json`, `mf-isolation.mjs`, 22 cases) | Pixel- and fingerprint-identical: desktop Lite (rest and selected), tablet portrait, portrait phone (rest and selected, 360 and 412), landscape phone 844 × 390, the homepage (1648, 1366, 390 × 844, 844 × 390; rest and selected) and the project pages. Differs: desktop Cinematic (4,424–8,573 px, the Educational corrections; the candidate overlays are not in this run) |
| Mobile navigation, camera, framing, animation timing | Not touched (no file of theirs changed) |

**Not run:** the historical visual and performance suites, by instruction.

## 8. Evidence

**Review images** (the ones the owner approved): in `docs/m1.4l/work/m14aa/review/`, outside tracked production assets and ignored by Git. Each pair has the same size, state and camera:

| File | Shows |
|---|---|
| `1-educational-connection.png` | The line's end at rest and raised, 4× |
| `1b-educational-spark-300-900ms.png` | The energy transfer, 8 frames, before above and after below |
| `2-educational-grounding.png` | The platform and its floor at rest and raised, 3× |
| `3-creative-edge.png`, `3b-…-zoom.png`, `3c-…-native.png` | Creative Studio's lower edge at 2×, 4× and native size (with the powered state) |
| `4-experience-edge.png`, `4b-…-zoom.png`, `4c-…-native.png` | The same for Experience |
| `5-desktop-before-rest-1672x941.png`, `5-desktop-after-rest-1672x941.png` | The whole desktop lab |
| `5b-desktop-changed-pixels.png` | Every differing pixel, in magenta |

**Final images** (§11): in `docs/m1.4l/work/m14aa/final/`, also ignored by Git:

| File | Shows |
|---|---|
| `1-lab-rest-1672x941.png` | The whole lab at rest, final production build |
| `2-educational-rest-powered.png` | Educational's beam at rest and powered (raised) |
| `3-educational-rise.png` | The energy transfer and rise, at 300–1,300 ms |
| `3b-educational-descent.png` | The descent, its transition at 0–100% |
| `4-creative-rest-powered.png`, `5-experience-rest-powered.png` | Each at rest and powered |
| `6-static-lite-rest-1672x941.png`, `6b-static-lite-hover-*.png` | Static Lite after the re-bake: at rest, and with Educational, Creative Studio and Experience powered |

**Tracked:**

- `desktop-artwork-refinement/results/`:
  - the review-stage JSON above (`scene-diff`, `desktop-layout`, `isolation-code`, `strip-off-candidates`);
  - `final-verification.json` and `isolation-final.json` (§11);
- `desktop-artwork-refinement/scripts/`:
  - `aa-shoot.mjs`: captures (with `OVERRIDES`, candidate files served by interception; with `LAB_QUERY`, the Lite scene);
  - `aa-spark.mjs`: the energy-transfer frames and the animation timings;
  - `aa-lift-rise.mjs`, `aa-lift-descent.mjs`: Educational's rise and descent;
  - `aa-layout.mjs`: the layout sequence comparison;
- `scripts/m14aa-strip-off.py`: the overlay generator.

## 9. Remaining trade-offs

- **Educational's carved groove stays:** the stone's groove and grey socket under the strip were painted for the line. With the line beneath the platform they read as carved stone detail. Removing them would mean repairing `m14f1/educational.png`, `m14h2/educational-body.png` and their crops; not done, because the brief asks to preserve the platform's shape and texture.
- **The spark's mask sits at the resting edge:** if the pointer comes back while Educational is still lowering (within the 420 ms of its return), the spark can disappear up to 10 px early for that moment. The resting and charged line follow the lift exactly.
- **Creative Studio's base edge:** its overlay covers the base row at the station's own partial coverage (alpha = coverage). Keeping the alpha identical leaves a faint 1 px warm line along that row, as there was before. M1.4H.4 removed the same line on Experience by doubling the overlay's alpha there. Doing that for Creative Studio would change its coverage. **Kept, by the owner's decision.**
- **The unpowered look is a little darker at both feet:** mean luminance inside the overlays falls by 8–10. That is the slot; the lip and stone keep the approved tone.
- **1-level compositing noise:** after Playground, Creative Studio or Experience has been powered, Chrome can draw 61 pixels under Educational's foot 1 level (out of 255) differently. Invisible. Static Lite's bake allows it (§11).

## 10. Owner approval required

*As put to the owner at the review stage. All of it was approved on 30 Nov 2026, with the parameters at the top of this report.*

1. **Educational line and grounding (code, in the working tree):** approve, or ask for changes. For example:
   - the reflection's strength (0.3) and length (22 px);
   - keeping the spark visible on the face.
2. **Creative Studio and Experience overlays (candidate images):** approve the candidates, or ask for changes. For example:
   - the slot's darkness (Creative Studio 55%, Experience 45%);
   - option: Creative Studio's base-row alpha (§9).
3. **After approval:**
   1. Install the overlays (§5).
   2. Re-bake Static Lite and review its six images.
   3. Run `npm run static-lite:check -- --write`.
   4. Commit.

## 11. Final installation and verification (30 Nov 2026)

### Installed

- **Code:** `EducationalLift.tsx`, `ChargeLine.tsx` and `EnergySurge.tsx`, exactly as reviewed.
- **Overlays:** the four reviewed files, byte for byte (§4 table). No other station's artwork or scene file changed.
- **Static Lite:** the six images and the manifest, re-baked (below).
- **Tooling:**
  - `scripts/static-lite/bake.py`: its noise rule (below);
  - `docs/m1.4l/android-a11y-fixes/scripts/mf-isolation.mjs`: closes Chrome through `cdp.mjs`'s `close()` instead of sending `Browser.close` itself. Before, each run left 45 temporary Chrome profiles behind (`%TEMP%/arssoftlab-visual-*`); together with this milestone's capture scripts they filled the C: drive (about 8 GB, deleted with the owner's agreement).
  - **Still open:** `close()` deletes the profile straight after killing Chrome, and on Windows Chrome can still hold it for a moment, so some profiles still remain (112 more over this milestone's verification). A retry in `scripts/visual/cdp.mjs` would fix it; that shared tool is not changed here. Until then: `Remove-Item -Recurse -Force $env:TEMP\arssoftlab-visual-*` after long runs.

### Static Lite re-bake

**Pipeline:** the supported one, `bake.mjs` → `bake.py` → `check.mjs --write`. Captured from the development server already running for this checkout, on port 3000. The manifest records commit `c6a5980`, the parent of this commit, as previous bakes did.

**The noise rule** (`bake.py`, `NOISE = 1`). `bake.py` required the resting frame to be identical before and after powering every station, and took each sprite's box from every pixel that differs from rest. The approved reflection breaks both. After Playground, Creative Studio or Experience has been powered (with the screenshot the bake takes mid-hover), Chrome draws 61 pixels under Educational's foot (x 818–835, y 497–502) 1 level differently: the 13 faint ellipses rasterise slightly differently once those stations' layers have been composited. It is repeatable, invisible, and gone without the reflection.

Rendering it differently, so that the scene is bit-stable, would move the approved pixels. These were tried, none both stable and pixel-identical:

- a different paint order;
- `isolation`;
- an SVG image;
- a whole-pixel box;
- `will-change`;
- a bitmap, which was stable, but drifted up to 7–11 levels.

So, with the owner's agreement, `bake.py` treats differences of at most 1 level as compositing noise:

- **the rest check** allows them;
- **a sprite's box** is the extent of the changes connected to its station's own, those larger than 1 level grown through the changed pixels around them. Its glows' faint edges are in it; a speck of noise elsewhere is not;
- **inside the box** every change is kept, exactly as before;
- **anything larger** still fails.

**Result:** every sprite box is identical to `c6a5980`'s. The noise left out is the 61 pixels in each of `on-playground`, `on-creative` and `on-experience`, and nothing else.

| Image | Box | SHA-256 before (`c6a5980`) | SHA-256 now | Bytes |
|---|---|---|---|---|
| `plate.webp` | 1672 × 941 | `4d254bd48d83b780…` | `5eacee61c0639c0a…` | 1,657,162 |
| `on-engineering.webp` | 238, 390, 546 × 281 | `dc3cb9435c757f47…` | `9984b7823af700bc…` | 171,286 |
| `on-educational.webp` | 663, 269, 351 × 311 | `98296db40cea081b…` | `cd0975d59d039876…` | 145,898 |
| `on-playground.webp` | 887, 371, 502 × 229 | `fa5c40c3cdef92aa…` | `bf9410d80850d48d…` | 137,088 |
| `on-creative.webp` | 51, 549, 675 × 325 | `1e837ea71dfe5275…` | `463f03e476260b33…` | 250,758 |
| `on-experience.webp` | 958, 567, 714 × 330 | `2c5030f2173bfa81…` | `131240db6a6815fe…` | 275,238 |

Every sprite drawn over the new plate reproduces its captured powered frame exactly inside its box (`bake.py`'s round trip). `npm run static-lite:check`: "Lite's static images are current (6 images, 197 sources, baked at c6a5980)".

### Verification

All on the final production build, against `c6a5980`'s, in headless Chrome (`results/final-verification.json`).

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `next build` (production) | success; it carries the new manifest |
| `npm run static-lite:check` | exit 0, current |
| Desktop Cinematic against the approved candidate screenshots: rest; Educational, Creative Studio and Experience powered | **0 pixels differ in each.** The installed files reproduce the approved review exactly. 0 console errors |
| Desktop Static Lite: rest and each of the five stations powered | Differs from `c6a5980` only inside the three repair regions. **0 pixels elsewhere** in every state: Engineering and Playground are unchanged apart from the shared repair regions. 0 console errors |
| Educational's energy transfer, rise and descent (`aa-spark`, `aa-lift-rise`, `aa-lift-descent`) | Timings identical to `c6a5980`. Rising (`--dl` 0 → 1) and lowering (1 → 0, 420 ms), the connection stays joined to the stone's foot in every frame, with no gap, seam or bright joint |
| Homepage and project pages (`isolation-final.json`) | 10 of 10 pixel- and fingerprint-identical. A first `home-1648` run showed 37 px at 1 level; two re-runs showed 0: the Cinematic light's run-to-run noise, as in M1.4Z |
| Mobile portrait, tablet and landscape phone (`isolation-final.json`) | Fingerprints identical. Pixels differ only where the views show the repairs: the Educational line and band (portrait at rest, tablet); Creative Studio's repaired edge blurred through the station sheet (Engineering selected, 2,298 px); Experience's edge under its sheet (199 px, at most 5 levels); the landscape phone's Lite scene |
| Asset dimensions, alignment, file names, transparency | The overlays keep their sizes, crops and alpha; the Static Lite images keep their names, sizes and boxes. Every sprite's round trip is exact inside its box. No broken masks |

**Not run:** the long historical visual and performance suites, by instruction.

### Remaining limitations

- The trade-offs in §9, as approved.
- **The bake's noise rule:** a change of exactly 1 level that is connected to nothing larger would be left out of a sprite. None of the stations has one today: every box matches `c6a5980`'s, and only the 61 noise pixels were left out.
