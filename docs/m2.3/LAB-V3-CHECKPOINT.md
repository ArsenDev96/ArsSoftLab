# Lab V3 checkpoint (M2.1–M2.5)

**Status:** approved by the owner through M2.4B, including:
- the stray-dot removal;
- Educational's lighting fixes;
- the nighttime Static Lite;
- the nighttime mobile and tablet views, with M2.4B.1's panel polish. Branch `feat/lab-v3`, based on `e374fa6`. Not merged into `main` and not deployed.

## What it is

`/lab-v3` is the laboratory at night. It is an isolated prototype beside the homepage, and `/` is unchanged.
- **Reuses V2 unchanged.** It reuses V2's components and artwork without modifying them.
- **Adds V3-only layers and CSS** over that artwork.
- **Never indexed:**
  - `noindex, nofollow` in the page's robots meta;
  - an `X-Robots-Tag` header for `/lab-v3` in `next.config.ts`, on every build, the launched one included;
  - no canonical URL and no social card;
  - not in the sitemap;
  - not linked from production navigation.
- **Desktop Lite is V3's own Night Lite** (`?render=lite`, M2.4A).
- **Phones and portrait tablets get V3's own night still view** (M2.4B), built from Night Lite's images.

| Milestone | Change |
|---|---|
| M2.1, M2.2 | Night environment and per-station night lighting (ambient and glow maps) |
| M2.3 | Energy connections invisible at rest. A station lights up as its energy arrives and returns to night as the line drains |
| M2.3 hub | Hub floor colour corrected behind the A. The hub's and the hub light's overflow beyond the rim is masked |
| M2.3.3–M2.3.5 | The energy passes behind the glass rings (occlusion mask), and the rings get a front light above the energy |
| M2.3.6, M2.3.7 | The complete visible hoops are lit (arcs and lower sections). Each hoop side is one smooth path through the rim |
| A dot | V2's stray bright dot to the right of the A is covered by a 42 px patch (V3 only; V2 keeps it) |
| M2.3.9 | Educational's blurry vertical streak, from the strip to the A. The empty channel in the stone's front face is patched with the face's own stone, rest and powered, drawn through V2's strip power parts. The floor light's two reflection streaks beside the line are masked to a faint, grainy residue |
| M2.3.10 | Educational's powered connection line: its glow stroke narrowed from 7 px to 3.2 px (`NIGHT_EDU_LINE_GLOW`), so the core reads as the line. Its core, colours and animation are unchanged |
| M2.4A | Nighttime Static Lite: a plate and five station sprites captured from V3 Cinematic itself (reduced motion, animations held), drawn by V3's own Lite renderer. V2's Static Lite is untouched |
| M2.4B | Educational's line is masked by the lifted platform's own ground shadow (`eduLineShadowMask` in `night.ts`), so it no longer reads as painted on the stone |
| M2.4B mobile | The night still view, chosen by viewport, not device: for portrait and near-square screens, and for landscape phones (≤1023 × ≤500 px). It is V2's station-view pattern with Night Lite's plate and sprites, and it serves Cinematic and Lite alike. Landscape phones get the dock along the bottom and the details panel beside the station. 1024 × 768 and wider keep the scene. `viewport-fit=cover` turns on the safe-area insets. The header logo returns to `/lab-v3` |
| M2.5 | Release candidate. A first visit with no viewport hints (Safari, Firefox) and a Mac, iPad or tablet user agent gets the still view first, and a wide screen then fetches the scene once. A portrait iPad no longer downloads the scene. Project pages opened from `/lab-v3` carry `lab=v3`, and their ways back lead to `/lab-v3` at the project's station; from `/` or on direct entry they are unchanged |
| M2.4B.1 | Portrait details panel: a lighter top and a soft shade above its edge, against the A hub. Landscape panel: narrower (`min(350px, 43vw)`) and tighter, with 44 px targets kept |

## Code

| File | Role |
|---|---|
| `app/lab-v3/page.tsx` | The route: `app/page.tsx`'s page over `LabSceneV3` (or `LabSceneStaticV3` for `?render=lite`), with robots metadata |
| `lib/lab-v3-pages.ts` | Header links that stay on `/lab-v3`, and (M2.5) project links marked `lab=v3` (`labV3ProjectPages`, `fromLabV3`) |
| `components/project/ProjectDetail.tsx` | The shared project page. With `fromV3`, every way back leads to `/lab-v3`; without it, as before |
| `components/lab-v3/LabSceneV3.tsx` | The scene shell, and each station's power numbers (`--v3-<key>`, `--v3-<key>-g`) |
| `components/lab-v3/SceneV3.tsx` | Places V2's layers and V3's layers: environment, maps, floor patch, dot patch, ring front, Educational's channel patch |
| `components/lab-v3/night.ts` | Asset paths, grades, timings, masks and the generated night CSS |
| `components/lab-v3/LabSceneStaticV3.tsx` | Night Lite: V2's `LabSceneStatic` pattern over V3's own images |
| `components/lab-v3/night-lite-manifest.json` | Night Lite's checksums, sprite boxes, source commit and source fingerprints |
| `components/lab-v3/mobile-night.ts` | The still-view queries, the server's viewport rule (`stillForViewport`), V3's layout cookie (`lab-v3-layout`, path `/lab-v3`) and the mobile CSS |
| `components/lab-v3/LabRendererSwitchV3.tsx` | Chooses the still view or the scene with `NIGHT_STILL_QUERY`, keeping the selected station across switches |
| `components/lab-v3/NightStationScene.tsx`, `NightStationView.tsx` | The night still view: V2's `MobileStationView` pattern over `night-lite/mobile/` |
| `components/lab-v3/V3BrandHome.tsx` | The header logo returns to the lab on `/lab-v3`, instead of navigating to `/` |
| `next.config.ts` | The `/lab-v3` `X-Robots-Tag` header, plus `Accept-CH` and `Critical-CH` for `Sec-CH-Viewport-Width` and `-Height` (M2.4B) |

## Assets and their generators

All the generators below use Node and sharp. Each reads V2's artwork read-only. Without `--install`, each writes previews to its `docs/m2.x/work/…/gen/` folder.

| Asset (`public/scene/v3/`) | Generator (`node scripts/…`) |
|---|---|
| `m22/environment-night.webp` | `m22-night-environment.mjs --install` |
| `m22/<station>-ambient.webp`, `-glow.webp` | `m22-station-light-maps.mjs --install` |
| `m23/hub-floor.webp` | `v3-hub-floor-patch.mjs --install` (reads `m22/environment-night.webp`) |
| `m237/hub-rings-front-a.webp`, `hub-rings-occlusion-a.webp` | `v3-hub-ring-front.mjs --candidate a --install` |
| `a-dot/hub-dot-patch.webp` | `v3-hub-dot-patch.mjs --install` |
| `edu-streak/edu-channel-powered.webp`, `edu-channel-rest.webp`, `edu-floor-mask.webp` | `v3-edu-streak.mjs --install` (also reads `m22/environment-night.webp`). It is tuned by `RESIDUE`, `TAIL` and `GRAIN_K` |

**Night Lite** (`night-lite/plate.webp`, `on-<station>.webp`) is captured from a production build of V3 Cinematic, not generated from layers. `node scripts/v3-night-lite/check.mjs` reports whether it needs a re-capture; `scripts/v3-night-lite/README.md` has the steps.

**Mobile derivatives** (`night-lite/mobile/`, M2.4B) are made by `node scripts/v3-night-lite/mobile.mjs` from those six masters: lossy WebP at q90 with lossless alpha. The plate drops from 1,279 KB to 219 KB, and each sprite to 19–38 KB. The manifest's `mobile` section records each derivative's source, and `check.mjs` verifies it.

**Ring generator inputs:** `v3-hub-ring-front.mjs` also reads local captures for its no-pure-white headroom. These are `docs/m2.3/work/ring-depth/plate/` and `docs/m2.3/work/connection-depth/after/`. They aren't committed, because screenshots stay local. To regenerate elsewhere, recapture them first.

## Rollback

- **M2.1's environment:** `scripts/m21-night-environment.mjs --install` writes `public/scene/v3/m21/` again. Then point `NIGHT_ENVIRONMENT` back to it.
- **Earlier ring states:**
  - `v3-hub-ring-front.mjs --upper-only` reproduces M2.3.5's arcs only.
  - `--candidate b` writes M2.3.5's other candidate.
  - M2.3.6's version of the script is kept locally as `docs/m2.3/work/ring-junction/v3-hub-ring-front.m236.mjs`.
- **The A dot:** to bring the dot back, remove the `hub-dot-patch` line in `SceneV3.tsx`.
- **Educational's streak (M2.3.9):** remove `<EducationalChannel />` in `SceneV3.tsx` and the floor-mask rule in `night.ts`.
- **Educational's line glow (M2.3.10):** remove its rule in `night.ts`.

**Retired at this checkpoint.** These files were unused and are not committed. They are kept locally in `docs/m2.3/work/retired/`:
- `public/scene/v3/m21/`, `m233/`, `m234/`, `m235/` and `m236/`
- `scripts/v3-hub-ring-highlight.mjs` (M2.3.4) and `scripts/v3-hub-ring-occlusion.mjs` (M2.3.3)

Both scripts are superseded by `v3-hub-ring-front.mjs`.

## Verification at this checkpoint

| Check | Result |
|---|---|
| `tsc --noEmit`, `next build` | Pass |
| `npm run static-lite:check` | Current (baked at `0d736ce`); not rebaked |
| `node scripts/v3-night-lite/check.mjs` | Current: 6 images, their mobile derivatives and 280 sources, recorded at `8ff3773`. A fresh capture was byte-identical, so only the source record was refreshed; nothing was rebaked |
| Night Lite checks | 48 of 48: pixel equality with Cinematic at rest and for each station, keyboard, deep links, mode switching, mobile, indexing |
| V3 interaction checks | 75 of 75. No console errors, hydration errors or failed requests |
| `/` against earlier captures | Rest: 0 px. Powered: only the arcade's idle animation, plus 2–3 px at 1 level at its edge |
| M2.4B mobile interaction checks | 113 of 113 at 360×800, 390×844, 844×390, 932×430 and 768×1024 (also 1024×768 for Cinematic↔Lite): dock, 44 px targets, no overflow, menu/About/Let's Talk, Escape, keyboard, Back and Forward, deep links, renderer switching, reduced motion, safe areas |
| Mobile first load | Phones and the portrait tablet, both modes: 2 images, 220 KiB, 6.1 MiB decoded. Before: up to 126 images, 5.7 MB, 278 MiB decoded |
| `/` on phones and tablets | 35 of 36 captures pixel-identical. The last differs by 1 px, from the Cinematic animation |
| Launch-mode build (`NEXT_PUBLIC_SITE_ENV=production`) | `/lab-v3` is `noindex, nofollow` (meta and header) with no canonical URL, and it isn't in the sitemap. `/` is indexable as before |

The working notes, captures and review sheets for each milestone are in local, uncommitted `docs/m2.x/work/` folders. The code comments refer to them.

## Outstanding

- **Real devices.** M2.4B and M2.5 were verified in emulated Chromium only; Safari was simulated with its user agent and no client hints. On a Mac, the first visit to `/lab-v3` shows the still view for about half a second before the scene arrives. The still view has no animation.
- **Project page brand.** The header brand on a project page still links to `/`, the site's home, also for V3 visitors.
- **Performance pass** on lower-end desktops, for the added layers and masks.
- **Promotion plan.** V3 is not yet linked from or merged into the homepage.
