# M1.4W: mobile tap-to-paint investigation (29 Nov 2026)

**Branch:** `feat/lab-v2` at `3aa5c96`. Measurement and diagnosis only.

- **Not changed by this audit:** application code, artwork, Static Lite and the desktop.
- **Evidence:** [`mobile-tap/`](mobile-tap/README.md).
- **Follow-up:** M1.4X acted on candidate 1. One CSS rule cuts lab → station from **200 to 176 ms** (−24 ms) on this phone, with no visible change; it is committed (§11).

**Question:** why a station selection on the POCO C85 takes about 200 ms from the tap to the screen's first update, and whether a small, safe improvement is available.

**Answer, in short:**

- **The delay is real and stable:** 200 ms median (p10–p90 192–216) for lab → station, unchanged from M1.4V.
- **About 40 % is JavaScript work:**
  - input dispatch, about 20 ms;
  - the click handlers, including React's commit;
  - waiting for the frame;
  - style and layout.
- **About 60 % comes after the main thread is done:**
  - **GPU work:** about 67 ms;
  - **display:** about 37 ms, from Android's frame latch and scan-out.
- **Most of the GPU time is rasterizing the UI that changes:**
  - the sheet coming into view;
  - the dock button's new state;
  - the glows around them.
- **It is driven by the UI's effects:**
  - the backdrop blurs;
  - the box shadows;
  - the `drop-shadow` filters.
- **Turning all effects off for a test cuts the first paint to 144 ms.** That is the largest single lever, but it changes the approved look.
- **No effect on the first paint:** the 220 ms cross-fade, reduced motion, the scene image and image loading. They only change when the station picture itself appears or finishes fading in.

## 1. Physical-device environment

| Item | Value |
|---|---|
| Device | POCO C85, Android 16. Panel 720 × 1600 px at 320 dpi; Chrome's viewport 360 × 691 CSS px, DPR 2 |
| Browser | Chrome 157.0.8103.50, the same build as M1.4U and M1.4V |
| Connection | USB. Chrome's DevTools through `adb forward` (port 9222); the computer's production server through `adb reverse` (port 3110) |
| Build | The production build of `3aa5c96` (`npm run build`, `next start`), unchanged |
| Power and temperature | USB powered, battery 85 %, 18.0 °C at the start |
| Device settings | None changed. "Stay awake while charging" was already on. ADB input injection stays blocked by HyperOS's security option, which was left as it is. The owner unlocked the phone |
| Page | One tab on `localhost:3110/lab-v2`: the mobile station view (portrait) with the default preference |
| Recorded | No serial number, account or other app data. The full raw traces are not kept (§2.4) |

## 2. Measurement methodology

### 2.1 Input types: what was and wasn't measured

| Input | Used | What it covers |
|---|---|---|
| **Automated physical-device input:** DevTools `Input.dispatchTouchEvent` into the phone's Chrome | **Every number in §3–§6** | The real phone, browser, GPU and display. The touch enters at Chrome's browser process, so the Android input pipeline before Chrome is skipped: the touch panel, `InputDispatcher` and Chrome's Java UI thread. The finger's hold time is also absent: touchStart and touchEnd arrive about 25 ms apart |
| **Human finger** | **Not measured** (§2.3) | Would add the hold time (the selection happens on release) and the Android input pipeline |

### 2.2 Two independent records per tap

**In the page** (`mw-tap.mjs`):

- **Event Timing:** `pointerdown`, `pointerup` and `click`, each with its timestamp, handler start, handler end and duration to the next paint (rounded to 8 ms).
- **The first DOM mutation** after the click: React's commit.
- **The station view's opacity `transitionstart` and `transitionend`:** the 220 ms cross-fade.
- **Resource Timing** for scene images.
- **Running animations** 100 ms after the tap.
- **Long animation frames.** None occurred in any condition.

**In Chrome's own trace:**

- **Where:** over the browser target, which covers the browser, renderer, GPU and display.
- **Categories:** only `benchmark`, `input` and `blink.user_timing`, to keep the overhead low.
- **What:** for the `GESTURE_TAP` (the gesture that dispatches `click`), Chrome's `EventLatency` breakdown from the event's generation to the frame's presentation.
- **Matching:** a `performance.mark` before each measured tap finds it in the trace.

**The two records agree:**

| Check | Result |
|---|---|
| Trace total against Event Timing's next paint | Within 1–4 ms in every condition: lab → station 198.5 against 200 ms; small control 65.0 against 64 |
| Tracing's own cost | None: 200 ms untraced against 200 ms traced (lab → station) |
| Drift | None: 200 ms at the start of the session, 200 ms at the end |

**Heavier traces inflate the delay.** A first probe with many categories showed a 267 ms wait before the tap reached Chrome's browser main thread. It didn't reproduce with the light categories: input is about 20 ms in every condition. It was tracing overhead. So the heavier trace (`mw-gpu-detail.mjs`, §6.3) is used only for *what* runs in the GPU draw window, not for its length.

**Trials:** ten taps per condition, cycling through the five stations twice. Medians with p10–p90.

### 2.3 Finger session: not completed

- **The recorder:** `mw-finger.mjs` passively records finger taps (Event Timing, plus the trace's `EventLatency` from the touch's hardware timestamp).
- **What went wrong:** the owner tapped, but only one tap reached the recorded tab. Chrome had a second tab open on the same server, from the M1.4T manual test, and the taps most likely went there.
- **Decision:** at the owner's choice the session wasn't repeated. The single sample is discarded.
- **Safeguard added:** the recorder now refuses to start while more than one tab is open on the build.
- **Status:** finger timing remains **outstanding**.

### 2.4 What the phone can't give, and what isn't kept

**Not available:**

- **GPU utilisation counters** are permission-denied.
- **Photon time:** the trace ends at Chrome's presentation feedback (the display's swap and presentation timestamp). Display scan-out after that, and the time until light changes, need a high-speed camera.

**Not kept:** raw traces (tens of MB each, with process and thread details) stay in a temporary directory. Only per-tap summaries are kept.

## 3. Timing breakdown (lab → station, cached overlay)

**Medians of ten taps,** `results/tap-breakdown.json`, condition `labToStation`. Times are ms from the touch's generation, which for DevTools input is when the browser created the event.

| # | Stage | Source | Median | Where it runs |
|---|---|---|---|---|
| 1 | **Input dispatch:** event generated → renderer main thread | trace: `GenerationToBrowserMain` … `RendererCompositorToMain` | **20.3** (12–14 of it is DevTools → browser main) | browser and renderer, IPC |
| 2–3 | **Event handlers:** start and completion | Event Timing: input delay 27.8, handlers **26.2** | | renderer main thread (JS) |
| 4–5 | **Station state update and React commit** | First DOM mutation **52.5 ms** after the click's timestamp, inside the click's dispatch: React 19 flushes discrete updates synchronously | (inside 2–3) | renderer main thread (JS) |
| 2–5 | **All main-thread input processing** | trace: `RendererMainProcessing` | **35.4** | renderer main thread |
| 6 | **Wait for the frame, then style, layout, paint recording and commit** | trace: main finished → commit | **25.1** | renderer main thread, then compositor |
| 7a | **Raster for activation, activation** | trace: commit → activation | **3.5** | renderer compositor and raster workers |
| 7b | **Activation → frame submitted** | trace | **9.4** | renderer compositor |
| 7c | **Submitted → display compositor starts drawing** | trace | **4.2** | Viz |
| 7d | **Draw → swap start** | trace: `StartDrawToSwapStart` | **67.0** (p10–p90 58.7–70.3) | **GPU process** (§6.3) |
| 7e | **Swap → presentation:** buffer ready, Android latch, swap end, presentation | trace | **37.2** | SurfaceFlinger and the display |
| 8 | **First visible response:** frame presented | trace total **198.5**; Event Timing **200** (192–216) | | |
| 8b | **The station picture starts to fade in** | the view's opacity `transitionstart` | **126 ms** after the click | |
| 9 | **The cross-fade completes** | `transitionend` | **361 ms** after the click | |

**JavaScript against rendering:**

- **JavaScript and the main thread** (1–6): about **81 ms**. Of that, the app's own handlers and React commit are about **26 ms**.
- **Rendering, compositing, GPU and display** (7a–7e): about **121 ms**.

**What "first visible response" means here:**

- **What it shows:** the frame that first shows anything of the selection: the dock button's selected state and the sheet beginning to appear.
- **What it doesn't:** the station picture itself. That appears only when the cross-fade starts (126 ms) and is complete at 361 ms.
- **Keep the two apart:** the full transition (~360 ms) isn't the input latency (~200 ms).

## 4. Cached against uncached overlays

**First selection after a reload** (`reload-*`): one selection per fresh load, ten loads each.

| Condition | Sprite request | First paint | GPU draw | Fade start → end |
|---|---|---|---|---|
| In the same tab, already shown (`labToStation`) | none, or a 300-byte revalidation (`304`) | **200** (192–216) | 67.0 | 126 → 361 |
| After reload, HTTP-cached | 300-byte revalidation | **248** (232–248) | 113.3 | 119 → 445 |
| After reload, uncached | full download, 134–269 KB | **236** (232–248) | 102.3 | 119 → 435 |
| After reload, all five sprites preloaded and decoded first | none | **236** (216–248) | 95.8 | 101 → 354 |

**What this shows:**

- **The first selection after a page load is about 40 ms slower** (236–248 against 200), whatever the sprite's state.
  - **Where:** in the GPU draw (96–113 ms against 67).
  - **Why** (detail trace, §6.3): the first use of new GPU tile buffers (`SharedImageStub::OnCreateSharedImage`, 19–32 ms) and first image decodes (`GpuImageDecodeCache::DecodeImage`, 16–22 ms).
  - It is a first-draw cost, not image loading.
- **Image loading affects only the picture's arrival:**
  - **Fade completion:** an uncached or revalidated sprite delays it by about 80 ms against a preloaded one (435–445 against 354).
  - **First response:** unchanged.
  - **Why so little here:** over this USB link a download or revalidation takes 15–30 ms.
- **Revalidation of "cached" sprites:** the server sends `/scene/` with revalidation (unchanged since M1.4V). So even a sprite already shown in this tab is often revalidated (`304`) when its view is re-created. On a mobile network each one would be a full round trip before the fade, capped by the view's 400 ms wait.

## 5. Input-type comparison

**Ten taps each,** `labToStation` method. GPU draw = `StartDrawToSwapStart`.

| Interaction | First paint (p10–p90) | Input | Main | → commit | GPU draw | Swap → presentation |
|---|---|---|---|---|---|---|
| Lab → station (cached) | **200** (192–216) | 20.3 | 35.4 | 25.1 | 67.0 | 37.2 |
| Station → station (cached) | **192** (184–216) | 17.5 | 26.6 | 28.3 | 65.2 | 38.5 |
| Back to Lab (sheet's button) | **172** (160–184) | 15.3 | 35.1 | 22.3 | 40.3 | 37.1 |
| Open a project (first project name) | **152** (136–160) | 16.9 | 27.6 | 24.6 | 23.2 | 36.6 |
| Switch project in the same station | **148** (128–160) | 13.8 | 21.9 | 20.3 | 23.4 | 37.5 |
| Open the header menu | **112** (112–144) | 14.9 | 14.1 | 4.0 | 41.3 | 34.9 |
| Small control: a 12 × 12 px colour change (test listener, not in the app) | **64** (64–80) | 14.3 | 7.3 | 3.3 | 5.0 | 33.1 |
| First selection after reload, uncached | **236** (232–248) | 24.6 | 35.8 | 21.0 | 102.3 | 39.0 |

**It is the whole mobile interface, not the scene renderer:**

- **Every interaction pays the same fixed part:** about 15–20 ms of input and about 35 ms of swap → presentation. With the small control's few milliseconds of work, that gives the device's floor of **~65 ms**.
- **Above the floor,** the cost grows with how much blurred, shadowed or filtered UI changes in the first frame. The GPU draw tracks it:
  - **5 ms:** the small control;
  - **23 ms:** a project name;
  - **40 ms:** Back to Lab, or the menu (its own 14 px backdrop blur);
  - **65–67 ms:** a station selection, where the sheet appears and the dock button changes.
- **Hiding the whole scene image changes nothing** (§6.1). M1.4V found the same ~200 ms in Cinematic and Lite.

## 6. Contributors

### 6.1 Controlled experiments

**Method:** lab → station, cached, ten taps each. Every experiment was applied through DevTools only (an injected stylesheet or emulated media). It was **verified in the page before its taps** and verified removed afterwards.

**Baseline counts:**

- **Effects:** 7 elements with `backdrop-filter`, 6 with `filter`, 27 with `box-shadow`.
- **Transitions:** 40 elements with transitions.
- **The cross-fade:** 0.22 s.

| Experiment | Verified | First paint | Change | GPU draw | Fade |
|---|---|---|---|---|---|
| As built (start / end of session) | n/a | **200 / 200** | n/a | 67.0 / 62.0 | 126 → 361 |
| Reduced motion (emulated `prefers-reduced-motion: reduce`) | media matches; the view's transition 0 s; 17 transitions left | 196 | −4 (noise) | 67.3 | none |
| No cross-fade (`.lab-mv-view` transition none) | view transition 0 s | 200 | 0 | 62.0 | none |
| No transitions or animations anywhere | 0 elements with transitions | 184 | **−16** | 56.1 | none |
| No backdrop blur | 0 elements with `backdrop-filter` | 184 | **−16** | 46.6 | 119 → 361 |
| No `filter` (the `drop-shadow` glows) | 0 elements with `filter` | 176 | **−24** | 51.5 | 111 → 356 |
| No box or text shadows | 0 elements with `box-shadow` | 184 | **−16** | 44.5 | 119 → 353 |
| **No effects:** blur, filters and shadows | 0 / 0 / 0 | **144** (136–152) | **−56** | **13.9** | 103 → 336 |
| Scene image hidden (`.lab-mv` visibility hidden) | visibility hidden | 196 | −4 (noise) | 62.5 | 129 → 346 |
| Preloaded overlays | §4 | first paint unchanged | 0 | n/a | completes ~80 ms sooner than uncached |

**Reading the table:**

- **Variability:** a change under about 10 ms is within it (the p10–p90 spread is 16–24 ms, and Event Timing rounds to 8 ms).
- **The three effect families each cost 16–24 ms,** and together 56 ms. The no-effects range (136–152) doesn't overlap the baseline's (192–216).
- **Removing transitions** saves about 16 ms. Most of it is on the main thread: main finished → commit falls from 25 to 6 ms, so starting about 40 CSS transitions in the same frame costs style work.

### 6.2 Contributors in the brief

| Contributor | Finding |
|---|---|
| **The 220 ms cross-fade** | **No effect on the first response** (200 → 200 without it; reduced motion 196). It starts after the first frame (126 ms) and only decides when the picture finishes arriving. Shortening it would not make the tap feel faster |
| **Large background-image composition** | **No effect on the first response:** hiding the scene leaves it at 196. The new view is added at opacity 0 and fades in later |
| **CSS filters and backdrop blur** | **The main lever.** Blurs −16, `drop-shadow` filters −24, shadows −16; all together −56 ms. Each must be rasterized on the GPU when the UI that carries it changes |
| **React update scheduling** | Small. The handlers including React's synchronous commit take ~26 ms; all main-thread processing ~35 ms. No long frames. A narrower state update might save 10–15 ms (not tested) |
| **Image decoding** | Not on the first frame in the same tab. After a reload, first decodes (16–22 ms) and new GPU buffers (19–32 ms) add ~40 ms to the first selection (§4) |
| **Browser input handling** | ~15–20 ms for DevTools input, the same for every interaction. A finger's path through Android before Chrome is not measured (§2.3) |
| **Layer promotion and compositing** | The detail trace (§6.3) shows the time is raster of changed content, not compositing many layers: the display compositor's own drawing is 10–17 ms. The sheet appears as newly painted content; tile buffers are newly allocated after a reload |
| **Android Chrome's frame scheduling** | ~35 ms from swap to presentation in every condition, even for the trivial control: Android's buffer latch and the display (about two 60 Hz frames). Part of the ~65 ms floor; not influenced by the page |

### 6.3 What the GPU draw time is

`results/gpu-detail.json`: a heavier trace over five taps. Times are inflated, so only proportions are used.

**As built:** within the draw window (54–67 ms in this trace):

- **The GPU process's main thread** (`CrGpuMain`) is busy almost the whole time finishing the renderer's GPU raster: `RendererRasterWorker` → `RasterDecoderImpl::DoEndRasterCHROMIUM::Flush`, 35–48 ms.
- **The display compositor's own drawing** (`SkiaOutputSurfaceImplOnGpu::FinishPaintRenderPass`) takes **10–17 ms**.
- **So the frame waits mostly for rasterization** of the newly painted UI (the sheet's text, shadows and blur, the dock's states, the glows), not for compositing.

**Without effects:** the raster flush falls to **~7–8 ms** and the draw window to 11–20 ms.

**After a reload,** also:

- `SharedImageStub::OnCreateSharedImage` (19–32 ms): new tile buffers;
- `GpuImageDecodeCache::DecodeImage` (16–22 ms).

**Where the effects are** (`tap-breakdown.json`, `effectsEngineeringSelected`): on screen when Engineering is selected.

| Element | Size (CSS px) | Effects |
|---|---|---|
| The sheet (`.lab-station-info`) | 340 × 194 | `backdrop-filter: blur(12px)`, and inset plus outer box shadows |
| The dock bar (`.lab-dock-list`) | 340 × 64 | `backdrop-filter: blur(12px)`, box shadows |
| The selected dock button | 63 × 56 | an inset ring box shadow. Its `box-shadow` and `background` have a 220 ms transition, which repaints rather than composites |
| The selection mark | 18 × 3 | a glow box shadow |
| The five dock icons (SVG) | ~20–24 px each | stacked `drop-shadow` filters |
| The hero heading | 82 × 39 | a `drop-shadow` filter; it fades out on selection |

## 7. Ranked improvement candidates

**None is applied.** Each needs its own milestone and the owner's visual approval on the device.

| Rank | Candidate | Evidence | Expected effect on the first paint | Visual risk |
|---|---|---|---|---|
| 1 | **Find which elements' effects cost the most**, then give those a cheaper equivalent with the same look. Examples: a pre-rendered (static image) shadow or glow instead of a live `drop-shadow` or large `box-shadow`; a blur radius that reads the same at this size. Limited to station mode | Effect families: −16 to −24 ms each, −56 ms together (§6.1). Per-element attribution isn't measured yet | Likely 20–40 ms, at most ~56 | **Medium:** the glass and glow are part of the approved look; must be visually equivalent |
| 2 | **Don't start the dock button's `box-shadow` and `background` transition on selection** (e.g. fade a pseudo-element's opacity instead) | Transitions off: −16 ms, most on the main thread; repainted transitions also cost GPU raster in the following frames | ~5–15 ms | **Low to medium:** same end state; the easing must match |
| 3 | **Cheaper first selection after a load**, e.g. show the sheet's layers once, invisibly, after load so their tile buffers and decodes exist | +40 ms on the first selection after reload (§4) | ~30–40 ms, first selection only | **Low** visually; **costs** GPU memory and adds complexity. Not tested |
| 4 | **Narrower React update on selection** | Handlers ~26 ms, main processing ~35 ms | ~10 ms (unmeasured) | **None** visually; touches shared state code, which also serves desktop. Regression risk |
| 5 | **Long-lived caching for the Static Lite images** (versioned names, then `immutable`) | Revalidations on re-selection (§4) | **None on the first paint.** On real networks, an earlier picture | **None** visually; it touches the bake's in-place naming and `next.config`. Separate, and arguably a delivery change |

**Not recommended:**

- **Shortening or removing the cross-fade, or reduced-motion defaults:** no effect on the first response (§6.1).
- **Changing the scene image or the renderer:** no effect.
- **Preloading all sprites:** no first-paint effect; only an earlier fade completion when uncached, at a cost of ~960 KB upfront.

## 8. Risks to the approved visuals

- **The effects are the look.** The sheet's and dock's frosted glass, the warm glow of the selection mark and icons, and the heading's glow were approved as part of M1.4V.
  - Any of candidates 1–2 must be checked side by side on the phone.
  - Only an equivalent result is acceptable, not a "close enough" one.
- **Shared CSS.** The dock, sheet and header CSS lives in `app/globals.css`.
  - The dock and sheet render only in station mode; the header menu also renders in landscape.
  - A change must be scoped to station mode, with desktop and homepage isolation re-run as in M1.4V §13.
- **GPU memory.** Candidate 3 keeps more layers resident; the M1.4V target was ≤ 200 MB (162–164 MB measured).
- **Regression in state code.** Candidate 4 touches `LabState`, used by every renderer.
- **The measured gain is device-specific.** Faster GPUs will show less. The floor (~65 ms) won't move.

## 9. Recommended next action

**A small, measurement-led follow-up is justified, not an immediate change.**

**Why it's worth doing:**

- **It is measurable.** Removing the effects moves the first paint from 200 ms to 144 ms, and the p10–p90 ranges don't overlap.
- **It is targeted.** The cost sits in a few UI elements, not in the approved renderer.

**Proposed M1.4X:**

1. **Per-element attribution** (test-only, as here, ten taps each): the sheet's blur, the sheet's shadows, the dock's blur, the dock icons' `drop-shadow`, the selection mark's glow, the dock button's transition, the heading's filter. Then rank by milliseconds per element.
2. **Prototype visually equivalent versions** of the top one or two, scoped to station mode. Judged by the owner on the phone, side by side.
3. **Adopt only if both hold:** the first paint improves by at least ~20 ms (outside the p10–p90 noise), and the owner can't tell the visuals apart.
4. **Re-measure with a finger** (`mw-finger.mjs`, one tab only), and re-run the M1.4V isolation checks.

**Stop if** the top elements can't be made cheaper without a visible difference. The remaining ~200 ms is then the cost of the approved look on this GPU.

## 10. Remaining uncertainties

- **Human finger:** not measured (§2.3). A real tap adds:
  - the hold before release, typically 60–120 ms (the selection happens on release, not on press);
  - Android's own input path, before Chrome sees the event.
  The dock button's `:active` state shows during the hold. Whether that reads as an earlier response is untested.
- **DevTools input path:** its ~12–14 ms from generation to Chrome's browser main thread is not the same as a finger's path.
- **Photon latency:** after Chrome's presentation timestamp, the display's own scan-out and response aren't measured (no high-speed camera).
- **Per-element costs:** only effect families were isolated. Their individual savings (16 + 24 + 16) add up to about the combined 56 ms, so they look roughly independent; per-element shares are unknown.
- **Network:** USB `adb reverse` to the computer. On a mobile network, revalidations and first downloads delay the picture's fade more than here (up to the 400 ms wait). They don't delay the first response.
- **Device state:** one session at 18 °C on USB power. The start and end controls matched (200 / 200), but other thermal states or a battery-powered phone may differ.
- **Other devices:** one phone and GPU. The proportions, not the milliseconds, are what should carry over.
- **Trace interpretation:** the stage names are Chrome's (`EventLatency`, version 157).
  - **Light trace:** its totals match Event Timing within a few milliseconds.
  - **Heavier detail trace:** inflated; used only for proportions.

## 11. Follow-up: M1.4X (29 Nov 2026)

**What M1.4X did:** it ran §9's proposal: per-element attribution, then visually equivalent alternatives, each measured on the POCO C85 against fresh baselines in the same session. Full record: [`MOBILE-UI-RENDERING-EXPERIMENT.md`](MOBILE-UI-RENDERING-EXPERIMENT.md).

**Where the cost was:**

- **Not in the sheet's effects.** The sheet is still invisible in the first frame.
- **In the dock.** The selected button repaints, and its icons' two `drop-shadow` glows are re-rasterized with it.

**Adopted:** `.lab-dock-icon { will-change: opacity }`, in station mode only. It puts each icon on its own layer, so its glows are rasterized once.

| Measure | Result |
|---|---|
| First response, lab → station | **200 → 176 ms (−24 ms,** pooled median, automated touches) |
| Other interactions that change the dock | **−20 to −32 ms** |
| Header menu, project selection | unchanged |
| Repeated on the final build | +28 ms with the rule undone |
| Visual | **0 px difference** in four device-captured states |
| Memory | about **+6 MB** of GPU-process graphics memory (151–152 MB PSS, within the 200 MB target) |
| Smoothness | the station transition is smoother (longest frame 33 ms against 50 ms) |

**Touch testing:**

- **Timings:** every number above comes from **automated DevTools touch events**.
- **Finger check:** the owner checked the change **with a real finger** and reported it passed. That is a manual pass/fail check, not a timing measurement.
- **Human-finger latency** remains unmeasured (§2.3).

**Rejected:**

- a transform layer (it changed the icons' edges);
- the ring as a pseudo-element (slower);
- removing the dock blur (−16 ms, under the 20 ms threshold).

The rest of the ~176 ms is M1.4W's floor and the remaining dock and sheet rendering. M1.4X made no other optimization.
