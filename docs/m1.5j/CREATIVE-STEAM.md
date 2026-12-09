# M1.5J.7 — Creative Studio's coffee steam stays with the cup

**Status:** M1.5J.7 (below the next section) was committed as `83d665e` and **not approved**: the owner's screenshots showed the steam still changing when the station was hovered or activated. **M1.5J.7.1** replaces its approach. It is **visually approved and committed**. **M1.5J.7.5 to M1.5J.7.8** (the procedural plume, the mug layer following the rim, the floor reflection's taper and the fragment left of the rim) are **approved and committed together** (`fix: finalize Creative Studio steam and mug artwork`). M1.5J.7.2 to M1.5J.7.4's steam was rejected and is not in the repository; 7.4's stone and resting layer are, because 7.5 is drawn over them.

## M1.5J.7.8 — the fragment left of the mug's rim is cleared (committed)

**Status:** committed with M1.5J.7.5–7.7, on top of M1.5J.7.7. The steam, the floor-reflection correction, the platform and the animations are unchanged.

**What the defect was:** a small block left of the mug's outline, at x 227–236, y 800–814, between the rim's left tip and the handle's top arc. It was in the mug layer (`m15j76/fg-table.png`, made from M1.4E's `m14e/fg-table.png`).
- **It isn't the mug:** the wall's lit edge is at x 237–238, just inside the rim's tip, as x 317–320 is on the right side, where the layer ends at x 322.
- **It is baked fill:** flat brown, luma 38–55, over a floor of 23–30, with rows 806–811 near copies of each other.
- **How 7.6 made it worse:** clearing the plate's strip above it down to the rim tip's level left the block with a flat top at y 800, a small horizontal fragment beside the rim.
- **Not the steam:** hiding the steam doesn't change it.

**Correction:** `scripts/m15j78-mug-left.mjs` writes `public/scene/v2/m15j78/fg-table.png` and its crop at the same rect.
- **What changes:** M1.5J.7.6's layer, with only that block's alpha cleared. It keeps a one-pixel soft edge at x 236 (against the wall) and y 814 (against the handle).
- **Size of the change:** 135 pixels' alpha changed, in x 227–236, y 800–814. No colour changed.
- **Wiring:** `SceneV2`'s `MUG_RIM_TABLE` points to it. Lite keeps `m14e/fg-table`. Static Lite is not rebaked.
- **Isolated layer, before and after:** `docs/m1.5j/work/mug-left/gen/layer-isolated-*.png`.

**Verification** (`docs/m1.5j/work/mug-left/`; annotated comparison: `mug-left-rim-before-after.png`):
- **Only the block changed:** in all eleven captured states, the scene differs from M1.5J.7.7 only within x 227–236, y 800–814. The exceptions are animations at x > 1000, and the zoomed camera state.
- **The steam is unchanged:** the steam layer alone is identical in every state.
- **Served layers:** the page serves `m14i2/m15j78-fg-table.png`, HTTP 200.
- **Checks:** `tsc` and `next build` pass.

**Rollback:** set `MUG_RIM_TABLE` back to `/scene/v2/m15j76/fg-table.png`.

## M1.5J.7.7 — the floor reflection left of the mug tapers out (committed)

**Status:** committed with M1.5J.7.5–7.8, on top of M1.5J.7.6. The steam, the mug layer, the stone, the platform and the animations are unchanged.

**How the source was found:** each drawn element was hidden in turn, at rest and at full lift, and the change in the region left of the rim was measured (`docs/m1.5j/work/steam-left/probe.mjs`, results `probe/*-layers.json`).
- **Hiding the steam leaves the edge:** the steam is not the source.
- **Hiding Creative Studio's floor light removes it:** that layer is `m14j3/creative-floor-rest.png`, drawn by the power-front part and, at 20 %, by its standby copy.

**Root cause:** a baked edge in that floor light.
- **What the image holds:** the glossy floor's reflection of the strip's left end, a set of vertical streaks at x 185–229, y 781–809.
- **Where it ends:** its brightest streak is its last one (x 222–226). After it, the light falls from 37 to 0 within x 226–231.
- **Why it ends there:** the plate's own steam lay over the floor from there on, so none of the floor's light was recovered under it (M1.4H.3's share, split again in M1.4J.3).
- **Why it now shows:** the plate's wider steam hid that end. M1.5J.7.5's plume starts narrower (x ≈ 262 at the rim), so the reflection ended in a vertical edge immediately left of the rim.
- **Strength:** 68 → 27 luma in 5 px in every powered state (full lift, powered, selected), and 30 → 21 at rest through the standby copy.

**Correction:** `scripts/m15j77-floor-reflection.mjs` writes `public/scene/v2/m15j77/creative-floor-rest.png` and its crop at the same rect (17 KB).
- **What changes:** each row continues the reflection with the mean of its last columns (x 218–226, premultiplied), faded out by a cosine from x 227 to x 254. A pixel keeps its own light where that is brighter.
- **Size of the change:** 646 pixels in x 227–252, y 782–809. Every other byte is the source's.
- **Wiring:** `CreativeFloor` takes `lite`. Outside lite it draws this layer; lite keeps `m14j3/creative-floor-rest` (there the plate's steam still covers the end). Static Lite is not rebaked.

**Verification** (`docs/m1.5j/work/steam-left/`; comparison: `floor-reflection-before-after.png`):
- **The edge is gone:** across x 220–250, rows 783–795, powered luma now runs 62 → 57 → 54 → 51 → 46 → 42 → 37 → 34 → 32, where before it dropped from 62 to 36 within 3 px. At rest it runs 30 → 27 → 26 → 25 (before, 30 → 23).
- **Only that area changed:** in all eleven captured states, the scene differs from M1.5J.7.6 only within x 227–250, y 782–804. The exceptions are animations elsewhere, and the zoomed camera state, where the same area appears magnified and the central emblem's glow was caught at a different moment.
- **Served layers:** the page serves `m14i2/m15j77-creative-floor-rest.png`, HTTP 200.
- **Checks:** `tsc` and `next build` pass.

**Rollback:** in `CreativeV2.tsx`'s `Floor`, draw `${M14J3}/creative-floor-rest.png` in every mode.

**Not changed:** at full lift, the platform's orange light strip ends at x ≈ 230, about 30 px above the rim, with dark stone between it and the plume. The plate's steam used to cover part of that gap too. It was not touched, because it is not the edge at rim height.

## M1.5J.7.6 — the mug layer's top follows the rim (committed)

**Status:** committed with M1.5J.7.5–7.8, on top of M1.5J.7.5 (whose plume is unchanged). M1.5J.7.8 draws a layer made from this one; this one stays for rollback and as that script's input. M1.5J.7.5's patch, generator and images are backed up in `docs/m1.5j/work/steam-backup-7.5/`.

**Root cause: the mug layer covered the plume, not the plume itself.**
- **The mug layer's top is straight:** `m14e/fg-table.png`, the mug and books cut from the plate in M1.4E and drawn over the steam, goes from transparent to fully opaque in one row, along a nearly straight line at y 791–793.
- **The rim is lower and curved:** its highlight is an ellipse, at y 795 in the middle and 801–802 at the ends. A strip of the plate 2–9 px tall, its own floor and faint baked steam, therefore lay over the plume's base and ended it in a horizontal line.
- **The plume was fine:** its opacity is smooth through those rows (0.52 at y 782, 0.42 at y 792).

**Correction:** `scripts/m15j76-mug-rim.mjs` writes `public/scene/v2/m15j76/fg-table.png` and its crop, 120 KB at the same rect.
- **The same image, with only alpha changed:** in that strip only, above an ellipse fitted to the rim's highlight (69 columns, rms 0.56 px), the layer is clear, with a 1.4 px antialiased edge set 1.2 px above the highlight.
- **The left end:** at x 228–237 the strip runs on past the rim's tip, over the mug's outer wall, so there the edge stays at the tip's level.
- **Size of the change:** 331 pixels' alpha changed, in x 229–319, y 791–801. No colour changed.
- **Wiring:** `SceneV2`'s foreground uses this layer outside Lite. Lite keeps `m14e/fg-table`, because its steam is the plate's own, which the strip matches.

**Verification** (`docs/m1.5j/work/steam-rim/`; comparison: `mug-rim-before-after.png`):
- **Only the strip changed:** in all ten captured states, the rendered scene differs from M1.5J.7.5 only within x 229–319, y 791–801, apart from another station's animation at x > 1000.
- **The steam is still fixed:** the steam layer alone is identical across states. Selected differs by at most 4 levels.
- **Requests:** 102, all HTTP 200, including `m14i2/m15j76-fg-table.png`.
- **Checks:** `tsc` and `next build` pass.

**Rollback:** in `SceneV2.tsx`, drop `cinematic: MUG_RIM_TABLE` from the table entry.

## M1.5J.7.5 — a procedural plume (committed)

**Status:** committed with M1.5J.7.6–7.8. M1.5J.7.4 (below) was **visually rejected**: a horizontal cut was still visible above the cup. Its steam is not in the repository (its uncommitted patch and generator are kept locally in `docs/m1.5j/work/steam-backup-7.4-rejected/`); its stone and resting layer, `public/scene/v2/m15j74/creative-stone.png` and `creative-rest.png`, are committed, because this plume is drawn over them.

### Why M1.5J.7.4 still showed a cut

The stone's foot crosses the plume about 20 px above the cup's rim (y 779 at rest, y 772 at full lift). M1.5J.7.4's steam came from the plate's pixels, so the plume was thinner exactly there: the steam's mass per row fell from about 30 to 20 over y 764–776. As a result, the foot behind it read as a cut through the steam.

### What changed

- **The steam is generated, not extracted:** `scripts/m15j75-creative-steam.mjs` draws it from a few rising wisps, a soft haze, some soft billows, a curl at the top and vertically stretched noise. None of the plate's pixels are used.
  - **One smooth envelope:** every term varies smoothly with height, so no row of the plume differs from the one next to it.
  - **Densest over the foot:** the plume is densest just above the rim, where it crosses the foot, and it fades upward as one piece.
  - **The plate's silhouette:** the centre is at about x 280 at the rim and the plume leans right, reaching ±37 px at y 740, with the curl at the top on the right.
  - **The plate's colour:** from (196,146,120) where the steam is thin to (236,194,168) where it is dense. Opacity is at most 0.74.
- **Files:** one image, `public/scene/v2/m15j75/creative-steam.png`, served as its 9.9 KB lossless crop, `m14i2/m15j75-creative-steam.png` (103×94 at 237,711).
- **Drawing:** in `CreativeFront`, with normal blending and the same clip as before. M1.5J.7.4's steam-free stone and resting layer are unchanged.
- **Unchanged:** the mug (`m14e/fg-table`, drawn over the plume's base), the station, its lighting and Static Lite.

### Verification

Captures are in `docs/m1.5j/work/steam-synth/after/` (`npm run build`, served on :3100). The comparison is `docs/m1.5j/work/steam-synth/steam-before-after.png`: 0d736ce, M1.5J.7.4 and M1.5J.7.5, at rest and at full lift, at 1× and 4×.

| Check | Result |
|---|---|
| Steam layer alone, in rest, rest later, hover, lift start, lift mid, full lift, powered, selected, return mid and returned | Identical (0 difference). The selected-camera view differs only because the whole view zooms. |
| Outside the steam box, compared with M1.5J.7.4 | Identical, apart from other stations' animations caught at different moments (x 1060–1377, y 319–548; the connection line's light pulse at return mid) and the camera view |
| Largest row-to-row brightness jump in the plume's core (x 262–298, y 745–791) | 0d736ce: 8.8 at rest and 12.8 at full lift. M1.5J.7.4: 9.4 and 7.6. **M1.5J.7.5: 4.4 and 4.5**, and these are the stone's foot seen through the steam. |
| Image requests (rest, hover, selected) | 102, all HTTP 200, no broken images |
| `tsc --noEmit`, `next build` | Pass |

### Remaining imperfections

- At 4×, the stone's foot shows faintly through the plume's thin edges, where it continues on either side of the plume. Through the core it doesn't show. At 1× no horizontal division is visible.
- The plume is smoother and slightly more uniform than the plate's painted swirls, and a little lighter.

### Rollback

- **To 0d736ce:** run `git checkout 0d736ce -- components/lab docs/m1.4i2/crop-map.json scripts/m14i2-crop.py`.

## M1.5J.7.4 — the steam as a clean matte (steam rejected; stone and resting layer kept)

**Status:** the steam was visually rejected (see M1.5J.7.5) and is not committed. The stone and resting layer are committed with M1.5J.7.5, which draws over them; `scripts/m15j74-creative-steam.mjs --install` writes only those two. M1.5J.7.2 and M1.5J.7.3 (uncommitted, both visually rejected) are kept outside the repository's history, in `docs/m1.5j/work/steam-backup-7.2-7.3/` and `docs/m1.5j/work/steam-backup-7.3-rejected/`.

### Why the plume looked sliced

Every earlier layer was "the plate minus what lies behind it": added light (M1.5J.7.1), or a translucent copy of the plate (M1.5J.7.3). Whatever lay behind the steam in the plate came with it:
- **The stone's foot:** a dark line over a bright band of floor, which showed as a horizontal cut. When the station lifted, it stayed behind.
- **The plate's floor:** it is warmer and brighter than the scene's (about 45 against 24). It showed as a lighter slab in the plume's lower half, with straight edges against the scene's floor.

### Correction

`scripts/m15j74-creative-steam.mjs` writes three layers to `public/scene/v2/m15j74/`. M1.5J.7.1's layers stay in `m15j71/` for rollback.

- **creative-steam:** a matte, made from the plate alone. It is one steam colour (smoothly varying, as the plate's is) and its coverage, drawn with normal blending, in the foreground, the same in every state.
  - **Coverage:** what the plume adds over the plate's own background. That background is estimated in one model across the whole plume: each row comes from the plate beside the plume, along the stone's slope above the foot and along the floor below it.
  - **The foot:** its pattern (the dark line and the bright floor band) is in that estimate at one fitted strength (0.6) and row offset (+1 row). These are the values that leave the coverage smoothest across the foot. Under the plume the plate shows much less of the foot than beside it.
  - **Softening:** the coverage is softened slightly (σ 0.8 px).
  - **The mug:** behind the mug it continues straight down; beside it, below the rim, it fades out. What the plate holds there is the floor's reflection of the mug.
- **creative-stone:** M1.5J.7.1's stone under the steam, with the stone's grain throughout, not only under the ridge. It rises with the station.
- **creative-rest:** M1.5J.6's resting layer, with the steam over the left strip's stone divided out as the stone's.

Lite is unchanged: it never lifts, and it keeps the plate's own split.

### Verification

| Check | Result |
|---|---|
| Steam layer alone, 10 states with a fixed camera (rest, rest later, hover, lift start, lift mid, full lift, powered, selected, return mid, returned) | Identical to rest, apart from 3 levels in "selected" |
| Largest row-to-row brightness step across the foot, plume core (x 262–295) | Rest: 4.3 (`0d736ce`: 8.7). Full lift: 5.5 (`0d736ce`: 13.0) |
| Outside the steam box, all states | Unchanged from `0d736ce`, apart from the run-to-run animation difference in x 1060–1377, y 319–548 (also seen between two captures of the same build) |
| Image requests, rest, hover and selected | 102, all HTTP 200 |
| TypeScript, production build | Pass |
| `static-lite:check` | "may be stale": the changed sources and new images. Lite's images are unchanged; not re-baked |

Evidence (local only): `docs/m1.5j/work/steam-replace/`. The comparison sheet is `steam-previous-vs-replacement.png`.

### Remaining imperfections

- At rest the plume is a little softer than the plate's, and its colour varies less. Over the stone it is within about 9 levels of the plate on average.
- Below the stone's foot the plume lies over the scene's own floor, which is darker than the plate's. So the plume's base is darker than in the plate, as steam over that floor would be.
- At full lift, the raised stone's foot is seen through the thinner parts of the plume. It is the real edge, behind the steam.

### Rollback

To M1.5J.7.1: point `CreativeFront` and `CreativeV2` back at `M15J71`, and restore plus-lighter on the steam.

## M1.5J.7.1 — one steam layer, the same in every state

### Root cause (measured)

Synchronized captures were taken on production builds of `83d665e` and of the fix:
- the same 1672 × 941 pixel grid;
- every looping animation held at the same time;
- for transitional states, every transition held at the same time after the pointer event.

Each state was captured three ways: the scene; the scene without the steam layers; and the steam layers alone, over black.

- **The steam had no animation of its own.** Two rest captures 3 s apart are identical. Every change came from the station's state.
- **The steam was two different pictures.**
  - At rest, most of the plume is in the station's artwork (`m14f/creative.png`), which rises. M1.4E's `fg-steam` holds the rest.
  - As soon as the station left the floor (`--cl` ≈ 0.05, a few percent into the lift), the code swapped to a second split. The foreground layer changed (5,067 px, up to 154 levels), and a `steam-top` extension faded in with `--cl`.
- **The second split's stone still carried the steam.** M1.5J.7's fill was a smooth row profile plus the plate's own fine grain, `clip(whole − blur(whole), −5, 4)`, clamped to the plate (`min(whole, …)`). Both carry the steam's structure: its fine edges, and its dark gaps wherever the plate was darker than the estimate.
  - That steam-shaped texture rose 10 px with the stone.
  - The plume's crisp detail moved up while its soft body stayed, so the steam's shape changed.
  - The ghost is plain in the "no steam" captures: `work/steam-fix/evidence/03-…`, top row.
- **The left strip's resting layer** (`m15j6/creative-rest.png`) held a de-lit slice of the plume at x 243–262. It was swapped as the strip powered.
- **Not the cause:** the camera. The cup and the steam are in the same camera group and scale together. With the camera held, the selected state is identical to the hovered one.

### Correction

A new generator, `scripts/m15j71-creative-steam.mjs` (Node and sharp), writes three layers under `public/scene/v2/m15j71/`, with lossless crops in `m14i2/`:

| File | What it is | Drawn |
|---|---|---|
| `creative-stone.png` | The stone under the steam, without it. Per row, it is the stone beside the steam, lowered 3 levels: the left strip's light pool from the left side (fading out by x 285), the unlit stone from the right side. It is never brighter than the station. No structure of the steam is in it. Its top 16 rows below the ridge, which are uncovered when lifted, carry the stone's own grain, mirrored from right of the steam. | Over the station, always. It rises with it (`.cre-rise`). |
| `creative-steam.png` | Everything the plate holds over that stone: the station's share and M1.4E's. | In the foreground, always. Plus-lighter, clipped to its box. No opacity, transform or state of any kind. |
| `creative-rest.png` | M1.5J.6's resting layer, with the steam it holds divided out as the stone's is. | In place of `m15j6/creative-rest.png`. |

The plate's steam has two edges that are really the stone's. Left in place, each would stay behind as a line when the stone rises:
- **The top:** the ridge cut the plume. The steam now fades out over 6 rows below the ridge. Lifted, the plume ends there, softly. There is no extension.
- **The foot:** the plate's steam is about twice as bright over the stone as over the floor. The step sits exactly on the stone's foot line. It is bridged across the station's dark foot line, then smoothed vertically (σ 4 rows, ±9 rows).

Neither edge is put back into the stone, where it would rise. So on the floor the picture differs from the plate only there: 645 px under the ridge and 974 px across the foot, nothing elsewhere (generator report).

Wiring:
- **`CreativeLift.tsx`:**
  - `CreativeFront` draws the one steam layer;
  - the `fg-steam` ↔ `steam-lifted` cross-fade and `steam-lifted-top` are gone;
  - `M15J71` added.
- **`CreativeV2.tsx`:**
  - the stone layer, after M1.5J.7's fill (still drawn aloft, for the stone behind the books);
  - the resting layer without the steam;
  - `REST_ALOFT` removed;
  - `Frame` back to its earlier signature.
- **`SceneV2.tsx`:** passes `lite` to `CreativeFront`.
- **Lite** (never lifts) keeps its layers exactly: `fg-steam`, `m15j6/creative-rest`, no stone layer.
- **`scene-crops.ts`, `scripts/m14i2-crop.py`, `docs/m1.4i2/crop-map.json`:** the three crops, added only.

M1.5J.7's `creative-steam`, `creative-steam-top` and `creative-rest-aloft` are no longer drawn (their files and crop entries are left in place). Its `creative-fill` still is.

### Verification

Production builds: `83d665e` on :3000 and this tree on :3100, synchronized captures (`work/steam-fix/capture.mjs`, `analyze.mjs`, `fullframe.mjs`). The steam box is x 230–346, y 696–810. The steam layer alone, against rest:

| State | `83d665e` | M1.5J.7.1 |
|---|---|---|
| Rest, 3 s later | 0 px | 0 px |
| Hover (energy charging) | 0 px | 0 px |
| Lift start (`--cl` 0.003) | 0 px | 0 px |
| Mid-lift (`--cl` 0.70) | 4,983 px, max 154 | **0 px** |
| Full lift, powered, selected (camera held) | 5,067 px, max 154 | **0 px** |
| Leaving, mid-way (`--cl` 0.48) | 4,538 px, max 138 | **0 px** |
| Back at rest | 0 px | 0 px |

The scene, this tree against `83d665e`, with Playground's animated arcade screen excluded:

| Scope | Result |
|---|---|
| Outside the steam box, every state | 0 px |
| Leaving, mid-way | The stone layer's top row (82 px, row 695) |
| Selected with the camera | The zoomed steam box itself |

| Check | Result |
|---|---|
| `tsc`, production build | Pass |
| Layered Lite bake captures (rest, rest-2, each station powered) vs `83d665e`'s | 0 px, all 7 |
| Pointer: over the steam and stone, at 5 points, hover powers Creative, click selects, Escape clears | Same as `83d665e`; the new layers are `pointer-events: none` and not focusable |
| Interaction (`platform-seams/interaction-check.mjs`), keyboard (`keyboard-check.mjs`) | Identical output to `83d665e` |
| `static-lite:check` | Current (249 sources), after `check.mjs --write` on approval: source records only, no re-bake. The six Lite images are byte-identical (SHA-256) and their manifest entries are unchanged. |

Evidence (local only): `docs/m1.5j/work/steam-fix/evidence/`:
- `01-…`: the scene, before and after;
- `02-…`: the steam layer alone;
- `03-…`: the stone behind it;
- `04-…`: rest and full lift, 5×.

### Remaining imperfections

- On the floor, the plume now thins out over the 6 rows under the ridge, so a thin, slightly darker band of stone shows there. The foot step is softened, so the plume's base is a little dimmer over the stone and a little brighter just below it.
- Lifted, the stone under the plume is a smooth estimate. Under the steam it is hardly seen, but the plate's own stone grain stays in the steam layer (at most a few levels) and does not move with the stone.
- Lifted, the plume's top ends about 10 px below the raised ridge (bare stone between). This is by design: there is no extension.

### Rollback

1. In `CreativeFront`, draw `fg-steam` again (and M1.5J.7's layers, if wanted).
2. Remove the stone layer, and point the resting layer back at `M15J6`.
3. Remove the three `m15j71` crop entries.
4. Delete `public/scene/v2/m15j71/` and `public/scene/v2/m14i2/m15j71-*`, and run `node scripts/static-lite/check.mjs --write`.

---

# M1.5J.7 (superseded)

## The problem

Hovering or selecting Creative Studio made the mug's steam seem to move with the station: as the platform lifted, the upper part of the plume and its left edge rose with the stone, while the rest stayed over the mug.

## Root cause

The steam layers themselves are not in the station's transformed group. Both steam images are already in the scene's foreground (`SceneV2` → `CreativeFront`, in `[data-v2-foreground]`), which never moves. The camera moves the cup and steam together. The fault is in **what the rising layers contain**:

1. **The lifted fill (M1.4J.3, `m14j3/creative-fill.png`, `.cre-rise`).** Off the floor, the station's stone behind the steam is redrawn by this fill, and the plate's steam is replaced by `m14j3/creative-steam.png`, which stays. But `scripts/m14j3-creative.py` moved the steam into the stationary layer only partly:
   - at the top, it came in over 36 rows below the ridge;
   - at the foot, 40% stayed in the stone;
   - at the sides, it came in over 8 px.

   About **45%** of the steam over the stone stayed in the fill. By rows from the ridge down:

   | Rows | Share of steam that rose |
   |---|---|
   | 720–727 | 96% |
   | 728–735 | 74% |
   | 736–743 | 41% |
   | 768–775 (foot) | 35% |

   That part rose 10 px with the station. This is already in `54a1ffc`.
2. **The left strip's resting layer (M1.5J.6, `m15j6/creative-rest.png`, `.cre-rise`).** It is the station's own pixels with the strip's light divided out, so it also holds the steam the station holds at x 243–262 (up to 40 levels). The left strip stays at rest while the station rises (to `--cl` ≈ 0.64), and is at rest again on the way down from `--cl` ≈ 0.9. So that slice of the plume rose with the stone along a vertical seam.

## Correction

New artwork goes under a new versioned path, `public/scene/v2/m15j7/`. It is written by the M1.4J.3 generator with a new flag:

```
python scripts/m14j3-creative.py --whole-steam
```

Without the flag, the generator's output is unchanged (verified: `m14j3/` is byte-identical). The new files are:

| File | What it is |
|---|---|
| `creative-fill.png` | M1.4J.3's fill with all of the steam on the stone taken out. The steam spans x 244–327: the split comes in over 2 px at the sides, outside the steam, and over 6 px starting 4 px below the ridge. The ridge's lit lower edge stays stone; in the stationary layer it would stay behind as a bright line. The plate's own fine grain is kept in the stone. Grain copied from beside the steam was tried and rejected: it left the real stone texture in the steam layer as a ghost joint line. |
| `creative-steam.png` | The whole steam, stationary. |
| `creative-steam-top.png` | On the floor, the plume runs up into the ridge. Raised, the stone's top rows come out from under it, leaving a bare gap below the ridge. This layer continues the plume's own top rows (10 px below the ridge) up to 8 px above the ridge, thinning. It holds only what that adds to the steam, and is drawn at `--cl`, so it shows only as far as the station has risen. |
| `creative-rest-aloft.png` | M1.5J.6's resting layer at x 243–262 without the steam the station holds there. The station's pixels are scaled as the new fill has them, so the de-lighting is kept. 655 px, only where the layer is opaque. |

Wiring:
- `CreativeLift.tsx`:
  - adds `M15J7`;
  - the stationary lifted steam now uses `m15j7/creative-steam.png`;
  - a new `steam-lifted-top` layer sits beside it, in the foreground, `.cre-aloft`, at opacity `OFF_FLOOR × --cl`, clipped as the steam is.
- `CreativeV2.tsx`:
  - the fill now uses `m15j7/creative-fill.png`;
  - the left strip's two resting shares each draw `REST_ALOFT` over `REST`, `.cre-aloft`, at opacity `OFF_FLOOR`;
  - `Frame` accepts `className` and `style`.
- `scripts/m14i2-crop.py`, `scene-crops.ts` and `docs/m1.4i2/crop-map.json`: the four new crops, added only.
- `static-lite-manifest.json`:
  - Sources recorded only. Lite never lifts, so its images are unchanged.
  - `check.mjs --write` also stamped the current HEAD (`60549a4`) into its `commit` field.

On the floor, none of the new layers is drawn (`.cre-aloft` is hidden at rest, and the opacities are 0), so the resting picture, reduced motion and Static Lite are unchanged. Nothing about the station's hover, lift, power or timing changed.

## Verification

Production builds of this tree and of `60549a4`, captured one after the other on the pixel grid. Playground's arcade screen animates and is excluded; it also differs between two captures of the same build.

| Check | Result |
|---|---|
| `tsc`, production build | Pass |
| Rest, reduced motion; each station selected, with and without resting layers (12 frames) | 0 px |
| Full motion: rest; each station's return to rest; Engineering, Experience and Playground selected | 0 px |
| Full motion: Creative hovered until powered and lifted | 5,054 px, all in x 242–328, y 709–778 (the steam) |
| Full motion: Creative selected (camera moved) | 6,177 px, all in the steam |
| Other stations hovered | 0 px, apart from 1-level pixels at the arcade edge and run-to-run noise in Educational (58 px between two captures of the same build) |
| Static Lite bake captures (rest, rest-2, each station) vs the committed tree's | 0 px, all 7 |
| Served Static Lite, desktop (rest, each station hovered, each selected) | 0 px, all 11 |
| Phone (rest, each station opened) | 0 px; Creative opened: 2 px of 1 level in the header |
| `static-lite:check` | Current (243 sources) |
| Pointer, keyboard, mobile dock | Pass. The steam layers are in the foreground, outside `.cre-rise`, with `pointer-events: none`. |

Evidence (local only): `docs/m1.5j/work/layered-platforms/review-smoke/`.

## Remaining imperfections

- At full lift, the stone just under the raised ridge is a little darker than where the plume covers it: the continued top is thinner than the plume.
- The fill keeps the plate's fine grain, which includes the steam's finest detail (at most 5 levels). It rises with the stone as a faint texture.

## Rollback

In the components:
- point the fill and the lifted steam back at `M14J3`;
- remove the `steam-lifted-top` and `REST_ALOFT` layers;
- remove the four `m15j7` crop entries.

Then delete `public/scene/v2/m15j7/` and `public/scene/v2/m14i2/m15j7-*`, and run `node scripts/static-lite/check.mjs --write`. The generator flag is inert unless it is passed.
