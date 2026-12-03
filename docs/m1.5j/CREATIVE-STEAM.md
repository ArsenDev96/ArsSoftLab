# M1.5J.7 — Creative Studio's coffee steam stays with the cup

**Status:** committed on `feat/lab-v2` (on top of `60549a4`) as a **review checkpoint**. Not yet visually approved.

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
