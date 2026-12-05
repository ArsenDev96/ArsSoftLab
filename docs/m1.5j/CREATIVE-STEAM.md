# M1.5J.7 — Creative Studio's coffee steam stays with the cup

**Status:** M1.5J.7 (below the next section) was committed as `83d665e` and **not approved**: the owner's screenshots showed the steam still changing when the station was hovered or activated. **M1.5J.7.1** replaces its approach. It is **visually approved and committed**.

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
