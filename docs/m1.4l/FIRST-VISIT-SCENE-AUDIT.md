# M1.4S.1: Cinematic first-visit scene delivery audit (28 Nov 2026)

**Scope:** investigation only, on branch `feat/lab-v2` at `028d160`. No application code, image, cache policy, animation or Static Lite asset changed.

**Evidence:** [`first-visit/`](first-visit/README.md). It builds on [`SCENE-DELIVERY-AUDIT.md`](SCENE-DELIVERY-AUDIT.md), [`SCENE-CACHE-PROTOTYPE.md`](SCENE-CACHE-PROTOTYPE.md) and [`FIRST-PAINT-INVESTIGATION.md`](FIRST-PAINT-INVESTIGATION.md).

**Measurement conditions:**

- **Machine:** home computer with an RTX 4060, idle (17–22 % background CPU, no other benchmark running).
- **Browser:** Chrome 158 headless, 1648 × 928.
- **Server:** the production build of `028d160` served by `next start` on localhost (HTTP/1.1). The production-only cache rule is in place, but a first visit doesn't use it, since the HTTP cache is cleared.
- **Browser state:** one Chrome per network profile, warmed by one unthrottled visit (GPU pipelines). Before each trial the tab goes to another site (new renderer) and the HTTP cache is cleared. So trials differ only in the network: no browser start-up or cold-GPU cost is included.
- **Networks:** DevTools emulation at 50 Mbps / 20 ms and 12 Mbps / 70 ms, 7 trials each.
- These are synthetic results, not predictions of real traffic.

## Summary

- **The bottleneck is a single file competing for bandwidth.** `lab-background.png` (2.24 MB, 49 % of the resting scene's bytes) is the last resting-scene file to arrive in 14 of 14 trials.
  - It is requested first (at about 0.1 s) and Chrome raises it to High priority.
  - But it shares the link with every other scene file: 94 files, 5.66 MB, all requested within the first 0.25 s. So it finishes when the whole scene download does.
- **At 12 Mbps / 70 ms the 4 s fallback opens the gate before the scene is complete in 7 of 7 trials.**
  - The gate opens at 4.22 s, with about 81 % of the background received.
  - For about 0.3 s, the bottom fifth of the scene shows a light band with the foreground props floating over it.
  - The resting scene is complete at 4.54 s.
  - Before that, from 0.33 s (first contentful paint), the visitor sees only the header, headline and station labels on a dark page.
- **At 50 Mbps / 20 ms there's no fallback.** The gate opens when its files are ready (1.36 s), and the scene is fully shown at 1.63 s.
- **Narrowing the gate to the files visible at rest (B) gains nothing on its own.** The background is the last file in either set, so "resting files ready" and "all gate files ready" are the same instant.
- **Ideal download ordering (A) gains nothing visible on its own either.** Measured by emulation, holding the 27 files not visible at rest (1.09 MB) until the background is in:
  - the resting files are ready 0.74 s earlier at 12 Mbps (3.80 s) and 0.26 s earlier at 50 Mbps (1.08 s);
  - but the unchanged gate still waits for the deferred interaction files, so it still falls back at 12 Mbps.
- **A and B together** would reveal a complete scene at about 3.8 s at 12 Mbps, just ahead of the fallback.
  - The cost is a new deferred-loading path for 27 files drawn three different ways, and interaction lighting arriving about 0.5 s later.
- **Attribute-only prioritization (`fetchpriority`) can't do it.** Only 4 of the 27 non-resting files (153 KB) are `<img>` elements; the rest are SVG `<image>` crops and CSS masks. So it is capped at about 0.1 s.
- **Recommended next experiment:** measure whether a **lossless** re-encode of the background, served from a new URL, saves enough bytes. Every 100 KB removed from it moves the complete resting scene about 70–80 ms earlier at 12 Mbps. About 0.45 MB (≈ 20 %) would avoid the incomplete fallback reveal at 12 Mbps. The size reduction is untested; establishing it is the experiment.

## 1. Scene gate dependency map

**Components that control readiness:**

| Piece | Where | Role |
|---|---|---|
| `LabSceneV2` | `components/lab/LabScene.tsx` | Renders, inside the camera: the `plate` layer (`SceneV2`) and the `lights` layer (`ChargeLines`), both with class `lab-plate-gate`. Then `<PlateGate svgImages />`, then the `fx` and `stations` layers |
| `.lab-plate-gate` | `app/globals.css` | `opacity: 0; transition: opacity 240ms ease` |
| `PlateGate` | `components/lab/PlateGate.tsx` | An inline script, run while the HTML is parsed |
| `SceneImage` | `components/lab/SceneImage.tsx` | Draws crops as SVG `<image href=crop data-full=full-frame>` where `object-view-box` is supported (Chromium), else `<img>` |

**What the `PlateGate` script does:**

1. It collects `img[data-gate], image[data-gate]` under its parent (the camera) that the parser has already created. That means the plate and lights layers; `fx` and `stations` come after it.
2. For an SVG `<image>`, it creates `new Image()` with the crop's `href` (Chromium) or `data-full` (elsewhere).
3. It waits for each file's `load` (or `error`), then for `decode()`.
4. When all are decoded, it appends `<style>.lab-plate-gate{opacity:1}</style>`.
5. A **4,000 ms** timer started when the script runs appends the same style regardless. The script runs at about 0.22 s, so the fallback fires at about 4.22 s.
6. Without scripts, a `<noscript>` style opens the gate at once.
7. After a client-side navigation, the same condition runs from a `useEffect`.

**How images are loaded:**

- **No lazy loading.** No `fetchpriority` either, apart from Static Lite's own plate.
- **React preloads.** React's server renderer emits `<link rel="preload" as="image">` for every eager `<img>`: 14 scene files here. SVG `<image>` elements get no preload.
- **Discovery:** every scene file is discovered within 94–252 ms. `<img>` and SVG files come at about 0.1 s; files referenced by CSS (`mask-image`, `background-image`) at about 0.24 s, once the stylesheet applies.

**Dependency chain (Cinematic, first visit):**

```
HTML (81 KB gzip) ─┬─ CSS (11 KB, render-blocking) ── FCP (0.21 s / 0.33 s)
                   ├─ 14 image preloads + 52 <img>/<image> + 27 CSS images: all requested by 0.25 s,
                   │    sharing 6 HTTP/1.1 connections and the link with ~0.23 MB of JS
                   └─ PlateGate script (≈0.22 s): waits for 66 files' load + decode()  ──┐
                                                    4 s timer from ≈0.22 s ────────────────┤
                                                    first of the two ─► style ─► 240 ms fade
```

## 2. Asset criticality classification

**Method** (`results/classification.json`, `results/css-classes.json`):

- Every element drawing a `/scene/` file was probed in the real page.
- **Visibility:** the product of its own and all its ancestors' computed opacity (0 for `display: none` or `visibility: hidden`), and its on-screen area.
- **States:** at rest; while each station is hovered (a real mouse move, sampled every 100 ms through the 0.1–0.9 s energy animation); and with each station selected.
- **Mask caveat:** a CSS mask file counts as visible when the element it masks is. That over-counts a little: a visible element can still draw nothing at rest. For example, the charge-route masks keep their lines dark until powered.

| Class (desktop) | Files | Size | Awaited by the gate | Examples |
|---|---|---|---|---|
| **Visible at rest**, drawn by `<img>` / `<image>` | 47 | 4.07 MB | all 47 | `lab-background.png` 2.24 MB, `stations/playground.png` 630 KB, `m14f/experience.png` 182 KB, `m14f/creative.png` 140 KB, 34 `m14i2` crops |
| **Visible at rest**, CSS masks and backgrounds | 20 | 0.49 MB | no | `m14g/floor-mask.png`, `m14h4/experience-reveal.png`, the 15 charge-route masks (`activation/lines/*`, `m14e1/playground-route-*`) |
| **Only while a station is hovered or selected** | 10 | 0.33 MB | all 10 | `m14f1/engineering.png` 90 KB, `m14i2/m14f1-educational.png` 129 KB, the playground `*-lit` crops, `creative-light`, `experience-light` |
| **Only during the hover animation** (0.1–0.9 s after hover) | 9 | 0.12 MB | all 9 | the four `*-strip-light` crops, `educational-flare`, `creative-highlights`, `creative-warm` |
| **Interaction only**, CSS | 7 | 0.62 MB | no | `m14h4/experience-light.png` 216 KB, `m14h3/creative-glints.png`, the educational and creative crests |
| **Interaction only**, outside the gate | 1 | 20 KB | no | `activation/core.png` (the energy surge) |

**What that means for the gate's scope:**

- The gate awaits **66 files, 4.52 MB**:
  - **47 visible at rest (4.07 MB)**, which justify the wait: without them the scene would build up piece by piece;
  - **19 not visible at rest (0.45 MB)**, which the resting scene doesn't need.
- Some interaction files must be decoded before the first hover, so that hovering doesn't flash. That's a readiness requirement, not a reason for the resting scene to wait for them.

**Mobile** (390 × 844): the same 94 files are downloaded, but the phone framing crops the scene. Only **27** of the 47 desktop resting files are on screen at rest, including the background.

## 3. Network waterfall findings

**Full detail:** per file in `results/analysis.md` (medians of 7 trials); per trial in `results/waterfall.json`.

- **Everything is requested at once.** All 94 scene files are requested within 0.25 s of navigation, alongside 0.23 MB of JS, CSS and font. Nothing is deferred.
- **The link is saturated until the scene is done.** Total scene bytes are 5.66 MB. The effective throughput is **1.27 MB/s** at 12 Mbps (85 % of the 1.5 MB/s link) and **4.27 MB/s** at 50 Mbps.
- **The background finishes last because it is largest, not because it starts late:**

  | Network | Requested | Finished | Last scene request finished |
  |---|---|---|---|
  | 12 / 70 | 0.10 s | **4.54 s** | 4.54 s |
  | 50 / 20 | 0.06 s | 1.35 s | 1.35 s |

  - Small files finish early; the background keeps sharing the link to the end.
- **Decoding isn't a factor.** The background's `decode()` resolves 5–14 ms after its last byte; the gate's other files decode within 1–3 ms of arrival.
- **Before the resting scene is ready** (median per trial), 4.56 MB of resting-scene files and **1.10 MB of files not needed at rest** have arrived. Those 1.10 MB are what the background competes with that the resting scene doesn't need.
- **JavaScript is slowed too.** At 12 Mbps the last JS chunk arrives at about 2.4–2.6 s, because the chunks share the link with the scene images. In the defer emulation (§5) it arrives at 1.85 s. Hydration, and so station interactivity, is still well ahead of the scene reveal in every case.

## 4. Fetch-priority evidence

Chrome's initial → final priorities, from DevTools `requestWillBeSent` and `resourceChangedPriority`. Every trial was identical; shown for 12 / 70:

| Class | Initiator | Priority | Files | Size |
|---|---|---|---|---|
| Resting | `<link rel=preload>` (React) | Low → **High** | 11 | 3.45 MB (incl. background, playground) |
| Resting | `<img>` / SVG `<image>` | Low (2 Medium) | 36 | 0.65 MB |
| Resting | CSS | Low → **High** | 20 | 0.48 MB |
| Interaction | `<link rel=preload>` | Low → High (3), Low (1) | 4 | 0.15 MB |
| Interaction | SVG `<image>` | Low | 16 | 0.32 MB |
| Interaction | CSS | Low → High (5), Low (2) | 7 | 0.61 MB |

**What the priorities show:**

- **High doesn't mean "needed at rest".** Chrome raises an image to High when it's in the viewport. 39 files end up High, including 8 interaction files: hidden layers are still "in the viewport". Meanwhile 34 resting crops stay Low.
- **On HTTP/1.1 with everything requested at once, priority mostly decides queue order** across the 6 connections; the bandwidth is still shared. The background is already the first and highest-priority request, yet it still finishes last.
- **Attribute-only prioritization (A) can reach only 4 of the 27 non-resting files.** `fetchpriority="low"`, which also stops React's preload, works only on `<img>`: `m14f1/engineering.png`, `m14g1/creative-light.png`, `m14f/experience-light.png` and `activation/core.png`, 153 KB in all. SVG `<image>` and CSS images have no such attribute.
  - **Upper bound:** about 0.12 s at 12 Mbps, and that only if the gate stopped waiting for those files too.

## 5. First-visit timing measurements

Median [min–max] and IQR in ms from navigation start, 7 trials each:

| Milestone | 50 Mbps / 20 ms | 12 Mbps / 70 ms |
|---|---|---|
| 1. Navigation start | 0 | 0 |
| 2. First contentful paint | 212 [184–276] IQR 30 | 332 [316–348] IQR 10 |
| 3. Resting-scene files ready (all 67 arrived; the 47 awaited ones also decoded) | 1361 [1333–1441] IQR 81 | 4542 [4501–4710] IQR 106 |
| Gate opened (style inserted) | 1361 [1333–1441] IQR 80, by its condition | **4224** [4215–4243] IQR 8, **by the fallback** (7 / 7) |
| 4. Scene first visible (gate opacity > 0) | 1433 [1392–1508] IQR 71 | 4296 [4276–4409] IQR 25 |
| 5. All 66 gate files decoded | 1361 [1333–1441] IQR 81 | 4542 [4501–4710] IQR 106 |
| 6. Complete resting scene shown (gate faded in and every resting file ready) | 1633 [1592–1708] IQR 70 | **4542** [4501–4710] IQR 113 |
| 7. Last scene request finished, including interaction files | 1347 [1317–1426] IQR 80 | 4537 [4498–4687] IQR 103 |

**Reading:**

- **The reveal comes about a second after the first paint at 50 Mbps, and about four seconds after it at 12 Mbps.**
- **At 12 Mbps** the gate opens 0.32 s before the scene is complete, so step 6 is set by the background, not the fade.
- **At 50 Mbps** step 7 comes before step 3, because the last decode happens after the last byte. The gate opens on its own condition there.

**Emulated candidates** (`results/waterfall-control.json`, `results/waterfall-defer.json`). These are DevTools request interception only; no app change.

- **control:** every scene request passes through interception and is released at once. Its results equal the baseline within noise, so interception itself doesn't distort the numbers.
- **defer:** the 27 files not visible at rest (`results/sets.json`) are held until the background has finished. This is the best ordering any implementation of A could achieve.

| Milestone | 50 / 20 control | 50 / 20 defer | 12 / 70 control | 12 / 70 defer |
|---|---|---|---|---|
| Resting-scene files ready | 1337 | **1080** (−257) | 4531 | **3795** (−736) |
| Gate opened, gate unchanged (A alone) | 1337 | 1322 | 4243 fallback 7/7 | 4220 fallback 7/7 |
| All gate files decoded | 1337 | 1322 | 4531 | 4517 |
| Last non-resting file finished (interaction readiness) | 1305 | 1376 | 4184 | 4717 (+533) |
| Last JS chunk finished | 195 | 181 | 2363 | 1852 (−511) |

**What it shows:**

- **A alone** doesn't move the gate: it also waits for the deferred files.
- **A + B:** a gate waiting only for resting files would open at about **3.80 s** at 12 Mbps (before the 4.22 s fallback, so complete) and **1.08 s** at 50 Mbps. Both are then followed by the 240 ms fade.

## 6. Fallback behaviour

Measured on 3 extra trials at 12 / 70 (`results/fallback.json`; screenshots inspected, not kept).

**At the moment the fallback opens the gate (4.21–4.25 s):**

- **Background:** 1.83–1.89 MB of its 2.29 MB had arrived (about 81 %), and the `<img>` was not `complete`.
- **Every other resting file was ready:** in 7 of 7 waterfall trials the background was the only file still missing.

**What appears:**

- **The defect:** the gate fades in over the partly decoded background.
  - In 2 of 3 trials the screenshot taken after the fade shows the viewport's bottom ~19 % (from row 744 or 759 down to row 928) differing strongly from the finished scene.
  - There the scene layers are composited without background rows: a **light beige band**, with the books, the mug and the Experience platform floating over it.
  - In the third trial the background happened to finish before that screenshot.
- **Duration:** the band lasts until the background completes, about 0.3 s later (4.54 s).
- **Before the gate opens** (0.33–4.2 s), the visitor sees the dark page (`rgb(7, 8, 10)`) with the header, headline, station labels and chips over empty space.

**Is the waiting scope justified?**

- **Justified:** waiting for the resting files. A partial reveal is visibly broken, as the fallback shows.
- **Not justified:** waiting for the 19 interaction files. But today it costs nothing, because the background dominates.
- **The 4 s fallback** is a reasonable safety net. It only misfires because the critical download takes longer than 4 s at 12 Mbps.

## 7. Ranked improvement candidates

| Rank | Candidate | Expected first-visit benefit | Confidence | Regression risk | Complexity |
|---|---|---|---|---|---|
| **1** | **C: lossless background reduction**, served from a new URL | About 70–80 ms per 100 KB saved at 12 Mbps, ~23 ms at 50 Mbps. Saving ≥ 0.45 MB (≈ 20 %) removes the incomplete fallback reveal at 12 Mbps | High for the mechanism (bytes on the critical path, linear: deferring 1.10 MB saved 0.74 s); **unknown for the size saving**, which is the experiment | Low: pixel identity can be proven, one file and one constant change | Low |
| 2 | **A + B together:** defer non-resting files, gate on resting files only | Measured upper bound −0.74 s (12 Mbps), −0.26 s (50 Mbps); JS −0.5 s at 12 Mbps | High for the bound; the share a real implementation achieves is unknown | Medium–high: interaction lighting arrives ~0.5 s later | High: 27 files drawn three ways (4 `<img>`, 15 SVG crops, 8 CSS masks) need a new deferred path, and the gate's selector changes |
| 3 | A alone: `fetchpriority` attributes | ≤ 0.12 s at 12 Mbps, and none while the gate still awaits those files | High (bounded by §4) | Low | Low |
| 4 | B alone: gate on resting files only | **0** (measured: steps 3 and 5 are the same instant) | High | Low–medium | Low |
| — | D: current behaviour | Baseline: 4.54 s complete at 12 Mbps, with a 0.3 s partial reveal; 1.63 s at 50 Mbps | — | — | — |

**About C:**

- **The image:** a non-interlaced 8-bit RGB PNG, 1672 × 941, with one 2.27 MB `IDAT` and no colour-profile chunks (`gAMA`, `iCCP` and `sRGB` are absent). So a lossless re-encode carries no colour-management change.
- **It also carries a 23 KB `caBX` chunk** (a C2PA content-credentials manifest). A re-encode would normally drop it. Whether to keep that provenance is the owner's decision; its bytes are negligible either way.
- **Typical savings, unverified here:** lossless WebP usually beats PNG by a wide margin on photographic content, and PNG re-optimization by little. Every format change keeps the original PNG for the six asset generators that read it (`scripts/m14*.py`, `v2-fit.py`). Under the cache policy (`SCENE-CACHE-PROTOTYPE.md` §6), the new file needs a new URL and `V2_ENVIRONMENT` in `scene-v2-data.ts` must point to it.
- **C doesn't change the gate or any component,** and it also shortens the total first-visit download (benefiting mobile, where the same file is fetched).

**Why not A + B first:**

- **Implementation cost:** its gain is real but needs a loading architecture the scene doesn't have today. That means a deferred `src` or `href` for SVG crops and CSS masks, a changed gate selector, and a first-hover readiness rule.
- **Risk to the approved scene:** it touches about ten approved scene components and their Static Lite fingerprints.
- **Pop-in risk:** a visitor hovering a station within about 0.5 s of the reveal could see the hover animation without its lit layers.
- **Keep it in reserve** in case C saves too little.

## 8. Risks and limitations

**Per candidate:**

| | C (background) | A + B | A alone | B alone |
|---|---|---|---|---|
| Visual fidelity | Identical if lossless (verifiable to max delta 0) | Identical at rest | Identical | Identical |
| Pop-in | None new; removes the fallback band if the saving is large enough | Lit layers may be missing on an early first hover | None | None |
| Station interaction readiness | Unchanged or earlier (less contention) | Interaction files about 0.5 s later | Unchanged | Unchanged |
| Mobile | Same benefit (same file, at rest on mobile too) | Benefit; cropped framing means even fewer files are needed at rest | Minimal | None |
| Animation consistency | Unchanged | Hover sequence depends on deferred files having arrived | Unchanged | Unchanged |
| Static Lite fingerprints | A new file under `public/scene/v2` and a changed watched source → `static-lite:check` fails until re-recorded. The bake output should be pixel-identical, which can be confirmed by re-baking and comparing | Several watched components change → re-bake and re-record | One or two watched components | `PlateGate` change → re-record |
| Homepage | None: it uses no `/scene/v2` file | None | None | None |
| Complexity | One file, one constant | High | Low | Low |
| Effect on the approved 2.5D scene | None if pixel-identical | Changes how layers load; needs a careful review | None | None |

**Limitations:**

- **Measurement conditions:** one machine, Chrome only, headless, emulated networks, HTTP/1.1 on localhost.
  - A real host with HTTP/2 or HTTP/3 shares bandwidth differently and honours priorities more. The background would still be the largest file on the critical path, but A's real benefit could differ from the H1 emulation.
- **Firefox and Safari** draw crops from the 51 full-frame `data-full` files (1.35 MB more, not measured). That makes the download larger and the background's share smaller.
- **Lossless saving:** C's saving is unmeasured. The 20 % threshold is derived from the measured throughput, not tested.
- **Mask over-count:** the "visible at rest" class over-counts CSS mask files (see §2). This affects how A + B is sized, not the conclusions.
- **Probe size:** the fallback-band evidence comes from 3 trials (2 showing the band) plus the 7 / 7 waterfall trials in which the background was the only missing file.

## 9. Recommended next experiment (M1.4S.2)

**Lossless background reduction, measured before anything changes in the app.**

1. **Offline encode trial,** in a scratch copy, not in `public/`:
   - **Candidates:** lossless WebP at the highest effort, and PNG re-optimization.
   - **For each:** file size; decoded pixels compared with the PNG (must be identical, max delta 0); decode time in Chrome; whether the C2PA manifest is kept.
   - **Stop here** if no candidate saves at least about 0.2 MB.
2. **If worthwhile, a prototype:**
   - publish the file under a new URL (for example `public/scene/v2/environment/lab-background.webp`);
   - point `V2_ENVIRONMENT` at it, and keep the PNG for the generators;
   - nothing else changes.
3. **Measure:** this audit's harness (`fv-measure.mjs`, baseline mode), 7 trials at both networks, against the same build without the change.
4. **Verify:**
   - the A/B visual captures (`scene-cache/scripts/sc-capture.mjs`);
   - `static-lite:check` (expected to report the new source and the changed constant), with a re-bake compared pixel for pixel before re-recording;
   - the Git invalidation check (`SCENE-CACHE-PROTOTYPE.md` §6): one `A`, no `M`.

**If C alone doesn't clear the 12 Mbps fallback,** the next candidate is the A + B design, scoped and reviewed separately.

## 10. Acceptance criteria (for M1.4S.2)

1. **Pixel identity:** the new background decodes to exactly the PNG's pixels (max channel delta 0, same 1672 × 941).
2. **Size:** at least 0.2 MB smaller to prototype at all; at least 0.45 MB (≈ 20 %) for the fallback criterion below.
3. **First visit, 12 Mbps / 70 ms** (7 trials):
   - the complete resting scene (step 6) is at least 0.3 s earlier at the median;
   - the gate opens by its condition, not the fallback, in at least 6 / 7 trials;
   - no trial shows the partial-background band.
4. **First visit, 50 Mbps / 20 ms:** no regression in any step; FCP unchanged within noise.
5. **Decode:** the background's `decode()` lag after its last byte stays under 50 ms.
6. **Repeat visits:** unchanged (the new URL is under `/scene/v2`, covered by the one-day rule).
7. **Visual:** the 10 resting A/B cases match (fingerprints identical, pixels within the known capture noise). Station interactions are unchanged.
8. **Static Lite:** the re-bake is pixel-identical before the manifest is re-recorded; the Lite page itself is unchanged.
9. **Policy:** the Git invalidation check shows the new file as `A` and no `M` under `public/scene/v2`.
10. **Build:** `typecheck`, `static-lite:check` (after re-recording) and `build` pass; no console errors.
