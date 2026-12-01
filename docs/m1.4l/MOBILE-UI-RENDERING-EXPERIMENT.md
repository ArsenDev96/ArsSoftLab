# M1.4X: mobile UI rendering-cost experiment (29 Nov 2026)

**Branch:** `feat/lab-v2`, on top of `3aa5c96`.

**Status: adopted.**

- **Commit:** candidate A is committed as `perf: reduce mobile dock tap latency`, after two steps (§11):
  - **the owner's own finger check** on the POCO C85 (passed);
  - **a focused final verification** (passed).
- **The experiment itself:** every other candidate was tested only as an injected stylesheet and never applied to the source.
- **Follows:** [`MOBILE-TAP-LATENCY-AUDIT.md`](MOBILE-TAP-LATENCY-AUDIT.md) (M1.4W), which found the first frame after a station tap dominated by GPU raster of the changed UI.
- **Evidence:** [`mobile-ui/`](mobile-ui/README.md).

**Result:**

- **One candidate qualifies: A,** which puts each dock icon on its own compositing layer (`will-change: opacity`, station mode only).
- **On the POCO C85,** it cuts the tap-to-first-response by **24 ms** (lab → station, pooled median 200 → 176 ms) and by **20–32 ms** on every interaction that changes the dock.
- **It is repeatable:** in 6 of 8 lab → station blocks, against fresh baselines in the same session, including all three checks of the built change.
- **It is pixel-identical** in every captured state.
- **No interaction got slower,** and the station transition is smoother.
- **Its cost:** about 6 MB of GPU memory.
- **Recommendation: adopt A.** Done, after the owner's finger check passed and the final verification passed (§11). The final build reproduced the gain: +28 ms with the rule undone.

**Everything else was rejected:**

- **A′** (the same with `transform`) saves more but changes the icons' edges.
- **B** (the ring drawn by a pseudo-element) was slower.
- **C** (no dock blur) saved under 20 ms.

## 1. Baseline results

**Setup:**

- **Device:** POCO C85, Android 16, Chrome 157.0.8103.50, USB; production build of `3aa5c96`.
- **Chrome:** one tab. The two other tabs were closed with the owner's permission. No device setting was changed.
- **Device state:** USB power, battery 90 %, 23.0 °C.
- **Input:** DevTools touch events: automated, not a finger.
- **Method:** M1.4W's: Event Timing in the page (to the next paint, 8 ms steps) and Chrome's `EventLatency` stages from a light trace. Ten taps per block.
- **Fresh baselines in the same session:** every experiment's block sits between two of them.

| Interaction (fresh baselines, this session) | Median first response | Min–max | M1.4W |
|---|---|---|---|
| Lab → station (80 taps, 8 blocks) | **200 ms** | 160–232 | 200 |
| Lab → Engineering | 188 | 168–208 | n/a |
| Engineering → Playground | 192 | 160–248 | 192 (station → station) |
| Back to Lab | 176 | 152–200 | 172 |
| Header menu | 124 | 96–136 | 112 |
| Project selection | 144 | 136–168 | 152 |

**Stability:** the 7 baseline blocks of the attribution run had medians of 192–204 ms.

**Where lab → station's time goes** (medians of those blocks):

| Stage | Time |
|---|---|
| Input | about 20 ms |
| Main-thread processing | 29–33 ms |
| To commit | 19–26 ms |
| **GPU draw** | **59–72 ms** |
| Presentation | 32–39 ms |

## 2. Expensive UI elements identified

**Method:**

- **What each test did:** one effect removed at a time by an injected stylesheet. Each removal was verified in the page before its taps counted.
- **These are diagnostics, never candidates.**
- **Comparison:** each against the mean of the baseline blocks on either side (`results/attribution.json`).

| Effect removed (diagnostic) | Δ first response | Δ GPU draw | Δ main thread |
|---|---|---|---|
| **Dock icons' glow** (two stacked `drop-shadow` filters on each of the five SVG icons) | **−24 ms** | −23.5 | +0.4 |
| **Dock button's transitions** (`background-color`, `color`, `box-shadow`, 220 ms) | **−20** | −19.4 | −0.8 |
| **Dock backdrop blur** (`blur(12px)`) | **−20** | −15.5 | −2.5 |
| Sheet outer shadow (`0 18px 40px`) | −10 | −7.7 | −1.3 |
| Sheet backdrop blur (`blur(12px)`) | −6 | −9.2 | +0.5 |
| Heading glow (`drop-shadow`) | −4 | −3.7 | −1.0 |
| Dock icons' opacity transition | −4 | +2.3 | +0.7 |
| Heading fade | −2 | −4.9 | +2.6 |
| Dock outer shadow | 0 | −7.4 | +3.4 |
| Selection mark's glow | 0 | −4.4 | +1.1 |
| Sheet accent rule's glow ("panel accent lighting") | +4 | −3.9 | +0.8 |

**Reading:** a change under about ±10 ms is within block-to-block variation.

**What this shows:**

- **The cost is in the dock, not the sheet the eye goes to.**
  - **The sheet is invisible in the first frame:** its fade-in waits 260 ms (`opacity 300ms … 260ms`), so its blur and shadows barely matter.
  - **The selected dock button repaints instead:** its background, ring and colour are animated paint properties.
  - **Its icons' glows are re-rasterized with it,** inside the dock's blurred surface.
- **Main-thread work is unaffected by any of them:** changes of ±4 ms.
- **The three large figures overlap.** They are the same repaint seen from three sides: the icons' glow, the transitions that cause the repaint, and the blurred surface it sits in. So they don't add up.

## 3. Candidate alternatives

**Rules:**

- **Each candidate keeps every approved effect.** Nothing is removed outright except C, which tests whether the dock's blur is visible at all.
- **Scope:** each is limited to station mode (`max-aspect-ratio: 5/4`, the dock's own media query).
- **Applied for measurement** as an injected stylesheet, verified in the page.

| | Candidate | Idea |
|---|---|---|
| **A** | `.lab-dock-icon { will-change: opacity }` | Each icon, with its glows, on its own layer, so the button's repaint under it doesn't re-rasterize the glows. The icon's own opacity change (0.68 → 1) becomes a compositor change |
| A′ | `.lab-dock-icon { will-change: transform }` | The same with a transform layer |
| B | The selected button's amber ring drawn by a `::before` that fades by opacity, instead of a `box-shadow` transition | Avoid repainting the ring each frame; same end state, still a 220 ms ease |
| C | No dock backdrop blur | The dock surface is 86–92 % opaque over the plate's dark lower edge, so the blur may be invisible |

## 4. Measurements for each candidate

### 4.1 Lab → station

**Pooled:** all same-session blocks (`candidates.json`, `repeat.json`). The confidence interval is a bootstrap of the difference of medians (8 ms resolution).

| Candidate | Blocks | Δ per block | Pooled median (min–max) | Δ pooled | 95 % interval |
|---|---|---|---|---|---|
| Baseline | 8 | n/a | **200** (160–232) | n/a | n/a |
| **A** | 4 | −28, −16, −20, −22 | **176** (152–200) | **−24** | −24 to −16 |
| A′ | 4 | −36, −28, −24, −34 | 168 (144–216) | −32 | −32 to −24 |
| B | 2 | +16, +14 | 216 (200–264) | +16 | +4 to +20 |
| C | 2 | −16, −18 | 184 (152–216) | −16 | −24 to −12 |

**Stage changes** (per block, against neighbours):

| Candidate | GPU draw | Main thread | Presentation |
|---|---|---|---|
| **A** | −22.5 to −28.4 ms | −0.7 to +2.9 ms | unchanged |
| A′ | −22.8 to −29.1 ms | n/a | unchanged |
| B | **+14 to +18 ms**: the pseudo-element layer and the remaining colour transition cost more than they save | n/a | n/a |
| C | −9 to −16 ms | n/a | n/a |

### 4.2 The brief's interactions

Each between fresh baselines (`i-*.json`). Medians, with min–max:

| Interaction | Baseline | **A** | Δ A (95 % interval) | A′ | Δ A′ |
|---|---|---|---|---|---|
| Lab → Engineering | 188 (168–208) | **168** (152–216) | **−20** (−36 to −4) | 168 (144–200) | −20 |
| Engineering → Playground | 192 (160–248) | **160** (152–176) | **−32** (−40 to −16) | 176 (160–184) | −16 |
| Back to Lab | 176 (152–200) | **144** (128–160) | **−32** (−40 to −20) | 152 (144–176) | −24 |
| Header menu | 124 (96–136) | 120 (112–128) | −4 (−12 to +12) | 128 (96–152) | +4 |
| Project selection | 144 (136–168) | 152 (112–168) | +8 (−8 to +16) | 140 (128–176) | −4 |

**Where A helps:** on every interaction that changes the dock's selected button. The header menu and project selection don't touch the dock, and they are unchanged within noise.

### 4.3 After applying A in the source

**The check:** the built page (A included) against the same page with A undone by an injected `will-change: auto` (`built.json`). Three paired blocks.

| | Built, with A | A undone | Difference |
|---|---|---|---|
| Median first response | **168–180 ms** | **200 ms** | **+26, +26, +32 ms** |
| GPU draw | 37–40 ms | 63–66 ms | n/a |

### 4.4 Smoothness, memory, main thread

**Station transition smoothness** (`smooth.json`):

- **The probe:** `requestAnimationFrame` intervals for 700 ms after the tap. It is run only in its own blocks, because it alters scheduling.

| | Longest frame interval (median) | Frames over 34 ms per tap | Fade ends |
|---|---|---|---|
| Baseline | **50 ms** | 1 | 352 / 363 ms |
| A | **33 ms** | 0 | 358 ms |
| A′ | **33 ms** | 0 | 354 ms |

**GPU-process memory** after all five stations (`memory.json`; settled, three rotated rounds):

| | PSS | Graphics |
|---|---|---|
| Baseline | 138–146 MB | 55–56 MB |
| A | 151–152 MB | 61–62 MB |
| A′ | 148–150 MB | 59–61 MB |

- **A adds about 6 MB of graphics memory** for its five layers.
- **That stays well within M1.4V's 200 MB target.**

**Main thread:** unchanged for every candidate (±5 ms). No long animation frame was added.

## 5. Visual comparison findings

**Method** (`visual.json`, `visual-built.json`):

- **Device captures on the POCO C85,** clipped to the visual viewport (720 × 1382 px).
- **Four states:** the resting lab, Engineering selected, Engineering with SQLOrbit, and the menu open.
- **Comparison:** pixel for pixel by region (sheet, dock, selected button, header, menu, whole screen), counting pixels whose largest channel differs by more than 8 and by more than 24 of 255.
- **Capture noise:** a repeated baseline capture differs by **0 px** everywhere, so any difference is real.

| Candidate | Dock | Selected button | Sheet, header, menu, scene | Verdict |
|---|---|---|---|---|
| **A** | **0 px** | **0 px** | **0 px** | **Identical** in all four states |
| **A, as built** (against A undone) | **0 px** | **0 px** | **0 px** | **Identical** in all four states |
| A′ | 2,900–3,100 px over 8; 1,370–1,400 over 24; max 144 | 390–550 over 8 | 0 px | **Not identical:** every icon's stroke edges differ (an outline-shaped difference: antialiasing or sub-pixel position on the transform layer). Not visible side by side at normal size, but a real change to approved artwork rendering |
| C | 19–42 px over 8; 0–1 over 24; max 27 | 0–3 over 8 | 0 px | Nearly identical; a faint change in the dock's surface where the scene shows through |

**Checked by eye on the built capture:**

- **The selected station is clearly shown:** the lit station, its sheet, the amber ring, mark, label and glowing icon on its dock button.
- **The transition** is the same 220 ms cross-fade (unchanged CSS). Its frame pacing improved (§4.4).
- **Readability** is unchanged: same pixels.

## 6. Functional checks

On the build with A applied (working tree), on the phone.

| Check | Result |
|---|---|
| The brief's focused set: lab → Engineering, Engineering → Playground, Back to Lab, header menu, project selection | All exercised in §4.2–§4.3 (ten taps each, several blocks). Every tap produced its interaction (its click, its commit, its next paint); no console errors |
| M1.4V's functional suite on the phone (`mv-nav.mjs`, `navigation-phone.json`) | **40 / 40 pass,** no console errors or warnings: dock selections and their views, panels, project selection, project page and back, browser Back and Forward, deep links, the Lite preference, emulated landscape and back, the menu, focus returning to the dock button |
| Accessibility | No markup, ARIA, focus or motion change (`will-change` only). The reduced-motion behaviour is unchanged |
| `npm run typecheck` | pass |
| `npm run static-lite:check` | "current (6 images, 197 sources, baked at 028d160)" |
| `npm run build` | pass |
| Desktop and homepage (`markup.txt`, `desktop-isolation.json`; the build with A against an unchanged `3aa5c96` build) | Desktop server markup **identical** on all eight paths; response headers identical; the phone's first-visit response identical. After hydration: 11 of 12 cases **0 px**. The twelfth is noise, below |
| The twelfth case: `lab-landscape-compact-1024x768`, Cinematic | **What it showed:** 28,036 px in one pass, with the fingerprint identical apart from the three known port rows (M1.4V §8). **Re-captured** (`desktop-noise-1024.txt`): round 1 gave **0 px** in all four comparisons (baseline against baseline, A against A, and baseline against A twice). Rounds 2 and 3 stalled in headless Chrome on the computer and were stopped, so only one round exists. **It can't come from A anyway:** 1024 × 768 is wider than 5:4, so the rule doesn't apply there. It is the time-based Cinematic light seen in M1.4V §8 and §13.6 |

## 7. Recommended change

**Adopt A: one rule in `app/globals.css`, scoped to station mode.** It is already in the working tree, uncommitted.

```css
/* M1.4X: each icon (with its two drop-shadow glows) on its own compositing layer, so the selected button's repaint
   under it doesn't re-rasterize the glows; the icon's opacity change becomes a compositor change. Same pixels;
   ~20-30 ms less from tap to first paint on the POCO C85 (docs/m1.4l/MOBILE-UI-RENDERING-EXPERIMENT.md). */
@media (max-aspect-ratio: 5/4) {
  .lab-dock-icon {
    will-change: opacity;
  }
}
```

**Against the acceptance criteria:**

| # | Criterion | Result |
|---|---|---|
| 1 | Median improves by ≥ 20 ms | **Met:** lab → station −24 ms (pooled, 40 against 80 taps); with A built, +26 to +32 ms when undone. Lab → Engineering −20, Engineering → Playground −32, Back to Lab −32 |
| 2 | Repeatable | **Met:** 6 of 8 lab → station blocks at 20 ms or better against their neighbours: injected −28, −20, −22, and built +26, +26, +32 when undone. The two others were −16: one injected block, and the frame-probe block, whose rAF loop alters scheduling |
| 3 | Appearance unchanged | **Met:** 0 px difference in every captured state, injected and built |
| 4 | Selected station clearly shown | **Met:** same pixels; checked on the device capture |
| 5 | Transitions smooth | **Met,** and better: longest frame interval 33 ms against 50 ms; fade timing unchanged |
| 6 | No navigation or accessibility regression | **Met:** 40 / 40 on the phone; no markup, ARIA or focus change |
| 7 | Desktop and homepage unchanged | **Met:** markup identical; after hydration identical apart from the known Cinematic timing noise. The rule only applies in station mode |
| 8 | Static Lite current | **Met** |

**Before committing:** the owner looks at the dock on the phone, selecting a few stations, to confirm by eye what the captures show. **Done:** passed (§11.1).

**What it changes, honestly stated:**

- **About 24 ms,** roughly an eighth of the delay. A station tap's first response drops from ~200 ms to ~176 ms on this phone.
- **What remains:** M1.4W's floor (~65 ms), the display pipeline (~35 ms), and the rest of the dock's and sheet's rendering.

## 8. Rejected alternatives

| Alternative | Why rejected |
|---|---|
| **A′:** `will-change: transform` on the icons | Larger gain (−32 ms pooled) but **not pixel-identical:** the icons' stroke edges change on every state (up to 144 / 255 at the edges). A gives most of the gain with no change |
| **B:** the ring as an opacity-faded pseudo-element | **Slower,** +14 to +16 ms in both blocks |
| **C:** no dock backdrop blur in station mode | −16 to −18 ms, **under the 20 ms threshold,** and it removes an approved effect (nearly invisible, but measurable) |
| **Combining A with C** (or with any removal) | Not done: the brief excludes combining unverified changes to reach a number. C fails on its own |
| **Sheet blur or shadow removal; changes to the heading glow, mark glow, sheet accent or dock shadow** | Measured as diagnostics: −10 ms or less each (§2), so a cheaper equivalent couldn't reach 20 ms |
| **Shorter cross-fade, reduced motion** | Excluded by the brief, and M1.4W showed no effect on the first response |

## 9. Remaining limitations

- **Automated touches only.** A human finger's timing is still unmeasured (M1.4W §2.3). The gain is in the GPU stage, which a finger tap shares, so it should carry over, but that isn't shown.
- **One phone, one session.**
  - **What it covers:** the gain is GPU raster on this phone's GPU.
  - **Elsewhere:** faster GPUs will gain less; iOS Safari and other Android browsers are untested.
  - **The layers:** `will-change` keeps five small layers resident on every device in station mode, about 6 MB here.
- **Resolution.** Event Timing reports in 8 ms steps, so the confidence intervals are coarse. The trace's totals agree within a few milliseconds.
- **Scope.** The gain applies to interactions that change the dock (station selection, switching, Back to Lab), not the menu or project selection.
- **A′'s edge differences** weren't traced to their exact cause (pixel snapping on the transform layer is likely). Irrelevant, since A is chosen.
- **The owner's review on the phone** was done by finger and passed (§11.1). It is a manual pass/fail check: it recorded no timings.

## 10. Working-tree status (at the end of the experiment)

Superseded by §11.4: the change and these documents are now committed.

**Code change, applied and uncommitted:**

| File | Change |
|---|---|
| `app/globals.css` | +8 lines: the rule in §7, after `.lab-dock-icon` |

**Documentation:**

| Path | Status |
|---|---|
| `docs/m1.4l/MOBILE-UI-RENDERING-EXPERIMENT.md` and `docs/m1.4l/mobile-ui/` | new (this experiment) |
| `docs/m1.4l/MOBILE-TAP-LATENCY-AUDIT.md` and `docs/m1.4l/mobile-tap/` | untracked: M1.4W's audit and evidence, preserved unchanged |

**Not changed:** artwork, scene assets, Static Lite, the cross-fade, the homepage, desktop styles, dependencies.

**Nothing committed or pushed.** To revert the experiment, remove the 8 lines from `app/globals.css`.

**Not kept:** screenshots and raw traces (local only).

## 11. Finalization (M1.4X final, 29 Nov 2026)

### 11.1 Owner finger check: passed

**What was tested:** the final build with candidate A, on the POCO C85, one Chrome tab on the build. The owner checked by hand, **with a real finger**:

1. each of the five stations selected;
2. the selected dock icon stays sharp (no blur or shift);
3. the correct project panel opens;
4. Back to Lab responds reliably;
5. no overlapping or missed taps;
6. no visible layout or animation deterioration.

**Result:** the owner reported **all six passed.**

**This is not timing data:**

- The finger check is a manual **pass/fail** judgement. It recorded no timings.
- **Every millisecond in this report comes from automated DevTools touch events,** which skip Android's own input path before Chrome.
- Human-finger *timing* is still unmeasured (M1.4W §2.3).

### 11.2 The rule's scope, confirmed

**What applies it:**

- **The media query:** `(max-aspect-ratio: 5/4)`, identical to `STATION_MODE_QUERY`, the dock's own station-mode query (`components/lab/MobileLab.tsx`).
- **The selector:** `.lab-dock-icon`, which exists in one place only: the five `aria-hidden` icon spans in the dock's buttons (`MobileLab.tsx`).
- **Where the dock renders:** only on `/lab-v2` (`app/lab-v2/page.tsx`). It isn't on the homepage or the project pages.

**What it is not:**

- not the dock as a whole, the buttons, labels, mark or sheet;
- not any other page;
- not `will-change: transform` (A′, rejected: it changed the icons' edges).

### 11.3 Final verification

On the final working tree, a fresh production build. The unchanged `3aa5c96` build served on port 3111 for comparison.

| Check | Result |
|---|---|
| `tsc --noEmit` | exit 0 |
| `npm run static-lite:check` | "current (6 images, 197 sources, baked at 028d160)" |
| `npm run build` | pass; route table unchanged |
| Rule in the served CSS | `@media (max-aspect-ratio:5/4){.lab-dock-icon{will-change:opacity}}`; on the phone, all five icons compute `will-change: opacity` |
| **Phone: station changes** (lab → Engineering → Playground → Back to Lab, DevTools touch) | Each selects correctly: the URL and its sheet. **3 s after each:** the station renderer, one view, 0 canvases, **0 running animations**. **No console errors or warnings** |
| **Phone: performance, one pair** (`final.json`) | Final build **172 / 164 ms** (median, 10 taps each) against the rule undone **196 ms** in between: **+28 ms** without it. GPU draw ~40 ms with the rule against ~70 ms without |
| **Phone: appearance** (`visual-final.json`) | Four states (rest, Engineering, Engineering with SQLOrbit, menu): **0 px** difference against the rule undone, in every region. Repeat capture 0 px (no capture noise) |
| **Phone: functional** (`navigation-final.json`, M1.4V's `mv-nav.mjs`) | **40 / 40,** no console errors, warnings or uncaught exceptions. That covers hydration |
| Desktop and homepage markup (`markup-final.txt`) | **Identical** to `3aa5c96` on all eight paths (`/`, `/?station=…`, four `/lab-v2` variants, two project pages); response headers identical; the phone's first-visit response identical |
| After hydration (`desktop-isolation-final.json`) | **12 / 12 cases at 0 px:** Cinematic, Lite, landscape, homepage and project page; same images, preloads and canvases |
| Cache rules | Identical headers in both builds. **Pages:** `private, no-cache, no-store`. **`/scene/static-lite/*`:** `public, max-age=0`. **`/_next/static/*`:** `public, max-age=31536000, immutable`. `next.config.ts` unchanged |

### 11.4 Committed

| Path | Content |
|---|---|
| `app/globals.css` | The rule (+8 lines) |
| `docs/m1.4l/MOBILE-UI-RENDERING-EXPERIMENT.md` and `docs/m1.4l/mobile-ui/` | This report, its scripts and compact results |
| `docs/m1.4l/MOBILE-TAP-LATENCY-AUDIT.md` and `docs/m1.4l/mobile-tap/` | M1.4W's audit, its scripts and compact results |

**Not committed:** screenshots, raw traces and browser profiles (local only).

### 11.5 Still to validate

- **iOS:** iPhone Safari and iPad are untested. `will-change` is honoured by WebKit, but neither the gain nor the appearance has been measured there.
- **Accessibility:**
  - **TalkBack:** not used, so no screen-reader result is claimed.
  - **Android large text:** not tested.
  - **Reduced motion:** not tested on the phone.
  - **What the rule touches:** no markup, ARIA, focus or motion; it adds no new risk there.
- **Human-finger timing:** unmeasured (§11.1).
- **Other Android devices and browsers:** untested. Faster GPUs will gain less; the ~6 MB of layers is paid everywhere in station mode.
