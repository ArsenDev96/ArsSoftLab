# M1.4U: mobile station experience, measured on a physical Android phone (28 Nov 2026)

**Scope:** investigation only, on `feat/lab-v2` at `cfe3505`. No application code, artwork, Static Lite images, desktop rendering or homepage changed; nothing committed.

**Evidence:** [`mobile-station/`](mobile-station/README.md). Screenshots and raw captures were kept outside the repository.

## Summary

- **The owner's observation is confirmed on the phone.**
  - **Educational stays on screen.** In portrait the lab shows only scene x 591–1081 of 1672 (Educational and the hub). Selecting Engineering, Playground, Creative Studio or Experience opens that station's panel over the same darkened Educational view, in Cinematic and in Lite (§4).
  - **The selected station animates where nobody can see it.** In Cinematic, selecting one of those four stations starts 18–30 animations, of which **15–27 belong to the off-screen station** (§5).
- **Cinematic's selection transitions are heavy on this phone:**
  - **frame rate:** 33–52 fps;
  - **slowest frames:** 100–300 ms;
  - **long animation frames:** up to 780 ms;
  - **GPU process:** 50–123 % of a core.
- **Lite is smooth on the same phone** (§6):
  - **frame rate:** 60 fps;
  - **slowest frame:** 33 ms;
  - **GPU process:** 28–30 %.
- **Work that continues after the transition:**
  - **Playground:** the arcade game keeps drawing off-screen (renderer about 42 %, GPU process about 61 %, against 0–1 % at rest).
  - **Engineering:** a looping shimmer keeps running off-screen (renderer about 40 %).
  - **Educational:** its looping ring shimmer is on screen but dimmed behind the panel. It holds the GPU process at 91–94 % and the frame rate at 46 fps.
- **Memory:** Cinematic's GPU process holds **407–527 MB** (300–429 MB of it graphics) against **142–148 MB** in Lite. The page downloads 94 scene files (5.1 MB) against Lite's 6 (2.6 MB).
- **A separate, shared cost:** tap to next paint is about 190–270 ms for a station selection **in both modes**, and 80–200 ms just to open the header menu. That part is not the scene; it needs its own investigation (§10).
- **Navigation works:** 29 / 29 automated checks pass on the phone (§7). Touch comfort, rotation and TalkBack remain owner checks (§12).
- **Recommendation:** in portrait station mode, replace the full scene with a lightweight station-focused renderer built from the existing Static Lite plate and sprites.
  - **Initial view:** the central lab.
  - **Selected view:** a framed view of the selected station in its approved powered state.
  - **Between views:** a short cross-fade; no camera pan and no continuous animation.
  - **Logic reused:** selection state, URL, dock and panels.

## 1. Real-device information

| Item | Value |
|---|---|
| Device | POCO C85 (Xiaomi), an entry-level phone |
| System | Android 16 |
| Chip | MediaTek MT6769 (Helio G85 class), 8 CPU cores |
| GPU | Mali-G52 MC2 (as reported by WebGL in Chrome) |
| Memory | about 5.5 GB usable (6 GB class) |
| Display | 720 × 1600 px at 320 dpi, 60 Hz; device pixel ratio 2, so **360 × 800 CSS px** |
| Page area in portrait | 360 × 691 CSS px with Chrome's toolbar shown |
| Browser | Chrome 157.0.8103.50 (stable) |
| Other browsers present | Mi Browser (not tested) |
| Temperature | 25 °C before and after the runs (battery sensor) |

No serial number, account, notification or other app data was read or recorded.

## 2. ADB connection and testing method

- **USB connection:** ADB 36.0.0; the phone was already authorised for USB debugging.
- **Port mappings, created on the computer's side only:**
  - `adb reverse tcp:3110 tcp:3110`, so the phone's `localhost:3110` reached the production server (`next start`, build of `cfe3505`) on the computer. Nothing was exposed on the network.
  - `adb forward tcp:9222 localabstract:chrome_devtools_remote`: DevTools for the phone's own Chrome.
- **Opening the page:** an Android VIEW intent. Chrome on Android cannot open tabs over DevTools. Only that tab was attached to; other tabs were never read.
- **Touch input:**
  - `adb shell input tap` is **refused** on this phone (HyperOS requires a "USB debugging (Security settings)" option, a device setting that was not changed).
  - Every interaction was therefore a **DevTools touch event** (`Input.dispatchTouchEvent`) into the phone's Chrome. That is automation inside Chrome, **not a human touch**.
- **Measurements, all taken on the phone:**

| Measure | Source |
|---|---|
| CPU | `/proc/<pid>/stat` of Chrome's renderer (the lab tab's, identified by a short busy loop), GPU process and browser process, per 3 s window, as % of one core. The browser process reads 51–69 % in every state, including idle Lite: that is mostly the DevTools connection itself, so it isn't compared |
| Frames | `requestAnimationFrame` timestamps in the page during each window: fps, longest interval, intervals over 50 / 100 ms. The probe requests frames itself, so an idle page reads 60 fps |
| Long frames | Long Animation Frames API |
| Tap latency | Event Timing (input to next paint) |
| Memory | `dumpsys meminfo` of the renderer and GPU processes |
| Animations | `document.getAnimations()` at 0.4 s after each tap and in steady state. A target counts as off-screen by its **station's position** against the visible slice of the scene: many station layers are full-frame images whose boxes always meet the viewport |
| Screenshots | DevTools page captures, plus one real `screencap` |

- **Not available without root or system changes:**
  - **GPU utilisation:** `/sys/kernel/ged` returns "permission denied".
  - **Chrome tracing:** DevTools returns only metadata on this build.
  - **Display frame timestamps:** SurfaceFlinger `--latency` reads zeros for Chrome's surface on Android 16.
  - **GPU work is therefore inferred** from the GPU process's CPU time and the frame cadence; there is no GPU-load figure.
- **Cold loads:** the tab's cache was disabled during each load (`Network.setCacheDisabled`); Chrome's cache was never cleared.
- **Runs:** two full passes (Cinematic then Lite, all five stations each) gave the same picture (`results/phone.json`). Ranges below cover both runs.

## 3. Measured mobile performance

**Load** (over USB, so download time is negligible; it shows device work):

| | Cinematic | Lite |
|---|---|---|
| Scene requests / bytes | 94 / 5,094 KB | 6 / 2,578 KB |
| First contentful paint | 300 ms | 432–448 ms |
| Scene shown (gate open) | 1,072–1,190 ms | at once (no gate) |
| DOM elements / scene images / canvases | 1,152 / 123 / 1 | 406 / 6 / 0 |
| GPU process memory (PSS), graphics part | **407–527 MB, 300–429 MB** | **142–148 MB, 51–57 MB** |
| Renderer memory (PSS) | 104–164 MB | 83–165 MB |

**At rest:** both modes are idle. With no frame probe, renderer and GPU process are at 0–1 % (Lite 0–10 %). Nothing animates in either mode.

**Selecting each station from the dock, Cinematic** (two runs). "Transition" is the 3 s after the tap; "steady" is 3 s starting 4 s after the tap.

| Station | On screen in portrait? | Transition: fps | Slowest frame | Long frames (longest) | GPU process | Animations at 0.4 s (off-screen) | Steady: what keeps running |
|---|---|---|---|---|---|---|---|
| Engineering | no | 46–51 | 200–266 ms | 4 (766–778 ms) | 65–72 % | 25–30 (22–27) | 1 looping shimmer, off-screen; renderer 38–41 % |
| Educational | yes | 33–36 | 183–200 ms | 8–10 (543–586 ms) | 118–123 % | 31 (0) | 1 looping ring shimmer, on screen; GPU process 91–94 %, **46 fps** |
| Playground | no | 47 | 266–299 ms | 4–5 (522–567 ms) | 90–93 % | 24 (16) + arcade canvas | arcade game drawing off-screen; renderer 42–43 %, GPU process 61–62 % |
| Creative Studio | no | 51–52 | 100–150 ms | 5–6 (498–514 ms) | 50–53 % | 25 (22) | nothing |
| Experience | no | 43–45 | 133–166 ms | 7–8 (381–408 ms) | 57–58 % | 18 (15) | nothing |

**The same in Lite:**

| | Transition | Steady state |
|---|---|---|
| Frame rate | **59.8 fps** for every station | 60 fps |
| Slowest frame | 33 ms | |
| Long frames | 1 (59–99 ms) | |
| GPU process | 28–30 % | 6–7 % |
| Animations | 2 (the vignette fade) | none |

**Tap to next paint, station selection:**

| Mode | Range |
|---|---|
| Cinematic | 192–248 ms (one outlier: 784 ms, Playground) |
| Lite | 192–272 ms |
| Control: opening the header menu | Cinematic 104–200 ms; Lite 80–152 ms |

## 4. Screenshots of actual station selections

Captured from the phone's Chrome; kept outside the repository.

- `cinematic-rest`, `lite-rest`:
  - the hero, then Educational on its platform with the glass globe;
  - the hub's ring and the dock at the bottom;
  - no other station visible.
- `cinematic-engineering`, `cinematic-playground`, `cinematic-creative`, `cinematic-experience`:
  - the panel sheet (heading, summary, projects, Back to Lab) above the dock;
  - **behind it, the same darkened Educational view**;
  - no trace of the selected station.
- `cinematic-educational`: the same view, with Educational correctly in place.
- `lite-*`: identical framing; the selected station's powered sprite lights off-screen.
- **A real-screen capture** (`screencap`, status bar cropped): it shows the page filling the screen down to the gesture bar, with the dock just above it.
  - **Capture artefact:** a dark strip under the dock in the DevTools captures is not on the real screen. Those captures are sized as if Chrome's toolbar were hidden; the page uses `100svh`.

## 5. Off-screen rendering findings

**Root cause:** portrait station mode is a CSS layer over the unchanged desktop scene (`MobileLab.tsx`, `globals.css` "M1.4N.2").

- **What is visible:** the stage still covers the viewport at `--su = max(100vw / 1672, 100svh / 941)`. On this phone that is height-bound, 0.734, so the 360 CSS px window shows scene x 591–1081: Educational and the hub.
- **Selection:** the dock calls the same `toggleStation` as the desktop scene. LabState then sets the station's hover and selected numbers, and every station's own CSS reacts:
  - lifts, strips, lights, charge lines and the energy surge;
  - Playground's arcade game (`ArcadeScreen`, a `requestAnimationFrame` loop that runs while its station is active and stops only when the page is hidden).
- **What station mode holds still:** only the camera (`.lab-camera { transform: none }`) and the vignette (a flat 50 % dim). Nothing stops or unmounts the off-screen station's sequence. So the work is real but invisible:
  - 15–27 animations per selection;
  - for Playground, a game redrawn every frame until the station is left.

**The full scene stays mounted and active behind the mobile UI** in Cinematic: 123 scene images, about 1,150 DOM elements and 300–430 MB of GPU memory, for a view that shows about 29 % of the scene's width.

**Does it matter?**

- **Yes during transitions.** Selecting an off-screen station costs 50–93 % of a core in the GPU process and frames of 100–300 ms, with nothing visible changing except the panel. Lite's transition for the same selection costs 28 % and stays at 60 fps.
- **Yes in steady state for Playground and Engineering,** and for Educational, whose on-screen ring animation alone holds the phone at 46 fps.
- **Not for the tap delay:** that is the same in Lite (§3), so it comes from the shared UI, not the scene.

## 6. Cinematic versus Lite on this phone

| | Cinematic | Lite (Static) |
|---|---|---|
| What a selection shows | Educational, darkened | Educational, darkened |
| Selection transition | 33–52 fps, frames up to 300 ms | 60 fps, frames up to 33 ms |
| GPU process during / after | 50–123 % / up to 94 % | 28–30 % / 6–7 % |
| Off-screen animations | 15–27 per selection; Playground's game keeps running | none |
| GPU process memory | 407–527 MB | 142–148 MB |
| Download | 5.1 MB, 94 requests | 2.6 MB, 6 requests |
| Station artwork | live layers | approved flattened plate and sprites |

**Lite already has the right cost profile;** what it lacks is showing the selected station. Neither mode solves the visual problem.

## 7. Navigation and touch-test outcomes

**Automated, DevTools touch on the phone** (`results/phone-navigation.json`): **29 / 29 pass.**

| Check | Result |
|---|---|
| Lab in station mode: dock shown, no horizontal overflow, no zoom | pass |
| Dock targets | five buttons, 63 × 56 CSS px each, each on top at its centre |
| Header controls | brand link 44 px tall; menu button 44 × 44 |
| Each station from the dock | URL, selected mark and its own panel above the dock (panel bottom 609, dock top 619) |
| The same button again | back to the lab, focus on that dock button |
| Project name → project selected → Open project | project page; no overflow or zoom there |
| Project page "Back to the lab" | the lab with the same station and project |
| Browser Back / Forward | project page / lab with the panel |
| Back to Lab | closes the panel |
| Cinematic → Lite | Static Lite, URL `render=lite` |
| Lite dock selection; Lite → Cinematic | station kept |
| Deep links: `?station=experience`, `?station=engineering&render=lite`, `?station=educational&project=arimap` | open in their state |
| Compact menu | opens with its entries; Experience opens the Experience station |

- **Panel scrolling:** at 360 × 691 no panel overflows (largest 290 of 290 px with a project selected), so internal scrolling could not be exercised.
- **Landscape:** not tested. Rotating the phone would need a device setting change.

## 8. Proposed station-focused rendering design

**Initial state** (unchanged in content):

- the central lab exactly as now (Educational, hub, environment);
- the compact header, the hero eyebrow and headline;
- the five-station dock.

**Selected state:**

- **What the scene shows:** the selected station, framed in the area between the header and the panel sheet, in its approved powered state (the Static Lite plate with that station's powered sprite).
- **Unchanged:** the panel sheet and dock, as today.
- **Transition:** a 200–250 ms cross-fade from the previous view to the new one, compositor-only opacity, so nothing is redrawn per frame.
  - No camera pan, zoom, lift, spark, energy travel, screen game or looping light.
  - Reduced motion: an instant swap.
- **Back to Lab:** a cross-fade back to the initial view.

**Framing that adapts to any viewport:**

- **Data:** each station has a focal point and a must-show box (its hotspot outline plus margin, from `results/station-hotspots.json`).
- **Fit:** the renderer scales the must-show box to fit the free area (from below the header to the sheet's top), then fills the rest of that area with the surrounding scene.
- **Why this works everywhere:** the whole plate is the source, so the context around a station is always real artwork, never padding.
- **Magnification cap** (about 1.6 CSS px per scene px): large portrait tablets show more room rather than a blurrier station.

**Previews** (candidate framings in `results/station-frames.json`, rendered at this phone's 720 device px width, kept outside the repository):

- **What each shows:** Engineering's laptop and charts, Educational's globe, Playground's arcade, Creative Studio's easel with the foreground books and mug, Experience's mountain model; each clearly the station, powered.
- **Sharpness:** each frame is about 460–660 scene px wide, so it is drawn at 1.1–1.6 × the scene's own pixels on a 360 px phone. The current portrait view already draws at 1.47 ×.

**How it fits each viewport:**

| Viewport (CSS px) | Free area above the sheet* | Fit |
|---|---|---|
| 320 × 568 (small phone) | about 320 × 230 | wide area: the must-show box limits by height; more floor and room either side |
| 360 × 691 (this phone) | 360 × 355 (259 with a project selected) | the station fills the width; with a project selected it shrinks slightly to stay above the sheet |
| 390 × 844, 430 × 932 | about 390 × 510, 430 × 590 | tall area: limits by width; window and wall above the station fill the rest |
| Portrait tablet (768 × 1024, 600 px column) | about 600 × 690 | magnification capped; more surrounding lab shown |
| Landscape phone (e.g. 800 × 360) | n/a | aspect wider than 5:4, so not station mode: unchanged desktop composition (§10) |

\* Panel heights measured on this phone: 194 px, or 240–290 px with a project selected.

## 9. Asset-strategy recommendation

| | A. Crop the approved station artwork | B. Capture each station's powered state as its own image | **C. Reuse the Static Lite plate and sprites** |
|---|---|---|---|
| Visual match | **Poor.** The station PNGs are cut-outs without the floor, strips, lights, screens, reflections and environment of the approved composition. Re-compositing them is new artwork in effect | Exact (a capture of the approved scene) | **Exact** (Lite's approved flattened frames; plate + sprite = the layered Lite scene's powered frame, pixel for pixel) |
| Station fully visible | yes | yes, within the fixed crop | **yes, with real context for any viewport** |
| Transfer | new images | 5 crops: about 1.4 MB lossless (204–418 KB each) or about 0.2 MB at WebP q85 (lossy, needs approval) | plate 1,619 KB once, then **only the selected station's sprite** (134–269 KB) |
| Decoded memory | per crop | 0.7–1.5 MB per crop | plate 6.0 MB + one sprite up to 0.9 MB; measured GPU process total in Lite: about 145 MB |
| Decoding | per image | per image | one plate, shared by both cross-fade layers |
| New pipeline | compositing work | a capture step, manifest and freshness check per crop | **none:** the existing bake, manifest and `static-lite:check` already cover these files |
| Cache invalidation | new names | new names per change | as Static Lite today (revalidated, `max-age=0`; re-baked in place) |
| Desktop / Static Lite impact | none | none | none (read-only reuse) |
| Complexity | high | medium | **low** |

**Recommendation: C.**

- **Look:** it is exact.
- **Cost:** no new artwork and no new pipeline.
- **Fit:** it gives every viewport real context around the station.
- **Loading:** the browser loads only the plate and the selected station's sprite.

**Visual decisions for the owner:**

1. **Floor:** the Lite plate has the untoned floor, while Cinematic's approved default is the toned one. Options:
   - accept the untoned floor in mobile station mode;
   - later, bake a toned plate and sprites with the same tooling (a Static Lite-style bake, needing approval).
2. **The Cinematic/Lite selector on portrait** would choose between two nearly identical views. Options:
   - hide it in station mode;
   - keep it with meaning "cross-fade on / off";
   - keep it with meaning "toned / untoned".
3. **Framing** of each station: the five candidate framings need approval, especially Experience's, which also catches Playground in the background.
4. **Initial view:** keep today's central composition, or frame the hub slightly lower to sit clear of the headline.

## 10. Expected performance impact and risks

**Expected, using Lite's measured profile on this phone as the reference, since the proposed renderer is Lite-like but simpler:**

| | Cinematic today | Expected |
|---|---|---|
| Selection transitions | 33–52 fps | about 60 fps |
| Slowest frames | up to 300 ms | about 33 ms |
| Long animation frames | up to 780 ms | ≤ 100 ms |
| GPU process during a selection | 50–123 % | about 30 % (lower without Lite's vignette fade) |
| GPU process in steady state | up to 94 % | about 7 % |
| Off-screen animations | 15–27, plus Playground's running game | **none** |
| GPU process memory | 407–527 MB | about 145 MB |
| DOM | about 1,150 elements | about 400 |
| Download (server-side choice) | 5.1 MB | about 1.8 MB (plate plus one sprite, sprites on demand) |
| Download (client-side switch) | 5.1 MB | unchanged on the first visit |

**Not expected to change:** the 190–270 ms tap-to-paint on selection, which Lite shares. Likely contributors are below; this needs a profiling pass of its own:

- React re-rendering the lab state's consumers;
- the panel's layout;
- three `backdrop-filter: blur()` surfaces (header menu, dock, sheet) on a Mali-G52.

**Risks:**

- **Choosing the renderer before hydration:**
  - **Today:** the page renders the right layout for each device from the first byte through CSS media queries, and the full scene's images start loading from `<head>` preloads.
  - **Avoiding that download on phones:** the server must choose, for example by the user agent's device type (`userAgent()` in Next.js; read the Next 16 docs first, per AGENTS.md).
  - **Correction:** the client then fixes the choice with `matchMedia("(max-aspect-ratio: 5/4)")` both ways, for tablets, landscape phones and desktop windows made narrow.
  - **The risks:** a misclassified device downloads twice, and a hydration swap must not flash.
  - **A client-only switch** is simpler and still removes the runtime cost, but not the first-visit download.
- **Desktop must stay byte-identical:** desktop user agents keep today's server output.
- **Tablet softness:** the scene is only 1,672 px wide; the magnification cap limits it.
- **Landscape phones** keep the full scene; it is fully visible there, but just as heavy.
- **Lite look in Cinematic:** a visual decision (§9).
- **Bake coupling:** later scene changes reach the mobile view only through a Static Lite re-bake. That re-bake reproduces exactly only under the controlled conditions in M1.4S.3.

## 11. Proposed implementation milestone: M1.4V, mobile station-focused renderer

1. **Renderer.** A `MobileStationScene` for portrait station mode:
   - the plate in two stacked, positioned views;
   - only the selected station's sprite;
   - the fit-box framing;
   - the opacity cross-fade.
   - Reuse `LabStateProvider` / `useLabState`, the dock, `StationPanel` and the URL handling unchanged; no second navigation system.
2. **Choice of renderer.** Server-side by device type, with client-side correction by the station-mode media query. Desktop output byte-identical; homepage untouched.
3. **Panel and framing.** The free area tracks the sheet's top (a `ResizeObserver` or a CSS variable), including when a project is selected.
4. **No new artwork, no re-bake;** the approved framings come from §9.
5. **Acceptance, measured on this phone with `mobile-station/scripts/ms-phone.mjs`:**
   - each selected station fully visible above its panel at 320, 360, 390 and 430 px widths and on a portrait tablet;
   - selection transitions at least 55 fps, no frame over 100 ms;
   - no running animation or canvas after a transition;
   - GPU process memory at most 200 MB;
   - the 29 navigation checks still pass;
   - desktop markup byte-identical; `static-lite:check` current.
6. **Separately, a small profiling milestone for tap latency:** React update cost on selection and the `backdrop-filter` surfaces, measured the same way.

## 12. Remaining owner-only checks

- **Real finger taps:** comfort of the dock (63 × 56 px buttons), the project names and Back to Lab; any mis-taps.
- **Panel scrolling with a finger** on a shorter screen, with larger text settings, or in landscape. It didn't overflow here.
- **Rotation:** portrait → landscape → portrait with a station selected.
- **Chrome's toolbar** hiding and showing while using the panel.
- **Perceived smoothness** of Cinematic against Lite, to confirm the measured difference is felt.
- **TalkBack:** not used.
- **Mi Browser:** a brief smoke check if wanted.
- **iPhone / Safari:** separate. Nothing here applies to iOS.
