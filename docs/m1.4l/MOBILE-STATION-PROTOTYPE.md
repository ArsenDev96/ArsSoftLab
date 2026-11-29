# M1.4V: lightweight mobile station renderer (28–29 Nov 2026)

**Branch:** `feat/lab-v2`, on top of `cfe3505`. Committed as `feat: add lightweight mobile station views` after the final verification (§13). Not merged into `main`.

**Status: final.**

- **Visual approval:** the owner approved the resting lab and **all five station framings**, including the refined Experience framing (§12). No further visual refinement is requested.
- **Experience trade-off, accepted:** on taller phones (390 × 844, 430 × 932) and large tablets, the side of Playground's cabinet still shows at the top left. The owner accepted this rather than cropping the Experience platform (§12.2).
- **Final verification (§13):** typecheck, the Static Lite check and the production build pass. On the final production build:
  - 40 / 40 functional checks pass (headless, phone viewport);
  - desktop, the homepage and the project pages are unchanged;
  - the downloads are as recorded.
- **The phone was not connected for the final verification.** The recorded phone results (§5, §12.4) were measured on exactly this code (§13.2).
- **Still owed:** a test with a real finger, the iOS checks and the accessibility checks (§10, §13.7). Every phone interaction so far was a DevTools touch event, not a finger.

**What it is:** on `/lab-v2` in station mode (portrait and near-square screens, the dock's own media query), a station-focused view built only from the approved Static Lite images replaces the full scene:

- **No station selected:** the resting lab, as today.
- **A station selected:** that station, framed between the header and its panel.
- **Transition:** one 220 ms cross-fade between views, then nothing moves.

It answers [`MOBILE-STATION-EXPERIENCE-AUDIT.md`](MOBILE-STATION-EXPERIENCE-AUDIT.md), which found Educational always in view and the selected station animating off screen.

**Result on the phone** (POCO C85, Android 16, Chrome 157), against the baseline build in the same tab:

| Target | Result |
|---|---|
| At least 55 fps during station changes | **Pass:** 59.5–60.1 fps (Cinematic: 26–51) |
| No frame over 100 ms | **Pass:** slowest 33 ms (Cinematic: 116–748 ms) |
| No continuous animation after the cross-fade | **Pass:** 0 running animations, 0 canvases (Cinematic: the arcade loop and the shimmers) |
| GPU-process memory at most 200 MB | **Pass:** 162–164 MB after all five stations (Cinematic: 468–477 MB) |
| Every selected station clearly visible | **Pass, by measurement:** each station's box is fully on screen and above its panel. Visual approval is the owner's |

**Also:**

- **Downloads:** a phone's first visit downloads 1.86 MB instead of 5.4 MB.
- **Functional checks:** 40 of 40 pass on the phone, with no console errors.
- **Desktop and homepage:** unchanged (§8).
- **Static Lite:** `npm run static-lite:check` still reports "current".

**Not fixed, and not expected to be:** the ~200 ms from tap to the next paint. It is the same in all three renderers, and it is a separate issue (§5.4).

## 1. Implemented rendering architecture

```
app/lab-v2/page.tsx (server)
  guessStationMode()  cookie "lab-layout" → Sec-CH-UA-Mobile → user agent's device type → desktop
  <LabStateProvider>                                  unchanged: selection, URL, history
    <LabRendererSwitch serverStationMode scene station>   client: mounts exactly one of
        scene    = <LabScene v2 …> or <LabSceneStatic>    the approved desktop renderers, unchanged
                   (left out of the response when the server guesses station mode)
        station  = <MobileStationScene>                   server: reads the sprite boxes from the manifest
                     └ <MobileStationView>                client: the views and the cross-fade
    <LabHero> (StationPanel sheets), <LabStationDock>, … unchanged
```

**Which renderer mounts.** `LabRendererSwitch` reads the station-mode media query, `(max-aspect-ratio: 5/4)` (MobileLab's `STATION_MODE_QUERY`, the dock's own rule), through `useSyncExternalStore`.

- **During hydration** it uses the server's guess. After that the media query decides.
- **It keeps deciding** when the screen turns or a window is resized.
- **It mounts only one renderer.** The other doesn't exist, so neither do its images, animations or frame loops.
- **It writes a functional cookie** recording this browser's own answer:
  - `lab-layout=station|scene`;
  - path `/lab-v2`;
  - one year;
  - `SameSite=Lax`.

**How the server guesses** (`guessStationMode`, chosen by the owner for this milestone):

1. **The cookie,** when there is one. It is the browser's own media-query result.
2. **A first visit:** the `Sec-CH-UA-Mobile` client hint. Chromium sends it by default; Android Chrome sends `?1`, while tablets and desktops send `?0`.
3. **Where the hint isn't sent:** Next's `userAgent()` device type, `mobile` only.
4. **Otherwise** desktop, which keeps today's output.

**Correction both ways:**

- **Server guessed the scene, browser is in station mode:** an iPad, or a narrow desktop window, on a first visit. The station view mounts after hydration.
- **Server guessed station mode, browser isn't:** a landscape phone's first visit, or turning to landscape later.
  - The switch writes the cookie and calls `router.refresh()`. The server re-renders with the scene; lab state and URL are kept.
  - The station view shows in the meantime.

**The station view** (`MobileStationView`):

- **Views:** each view is a full-size layer holding the plate and, for a station, that station's sprite.
- **Framing:** placed by CSS (§6).
- **A change of view:** a new view is added at opacity 0. It waits for its images to decode, for at most 400 ms, then fades in over 220 ms (`ease`). The views under it are then removed.
  - So two views exist only during a fade; three only briefly when stations are switched faster than the fade.
  - With reduced motion there is no fade, only the swap.
- **The shade:** a static radial gradient around the station, painted once with the view.
- **The bottom fade:** a static fade where the plate ends behind the sheet.
- **Nothing else moves:** no camera, lift, energy, spark, screen game or looping light, and no timers or frame loops after the fade.

**Reused unchanged:**

- `LabStateProvider`: selection, URL, `pushState`, Back and Forward;
- the dock, `StationPanel` and the compact header and menu;
- the focus handling and the announcements.

There is no second navigation system.

**The Cinematic/Lite selector** is hidden in station mode by CSS (`.lab-compact-mode`, under the same media query). The preference stays in the URL (`render=lite`) and returns with the selector outside station mode. Both preferences show the same station view.

## 2. Exact files changed

| File | Change |
|---|---|
| `app/lab-v2/page.tsx` | `guessStationMode()` (cookies, headers, `userAgent`). The scene element is built once and rendered through `LabRendererSwitch`. The bake's development-only layered source (`?render=lite&lite=layered`) still renders the scene directly. +31 / −1 lines |
| `app/globals.css` | A new section at the end, "M1.4V mobile station view": the `.lab-mv*` classes (framing, cross-fade, shade, reduced motion) and one rule hiding `.lab-compact-header .lab-compact-mode` in station mode. No existing rule changed. +116 lines (one added in §12) |
| `components/lab/LabRendererSwitch.tsx` | **New.** Client: mounts one renderer; the cookie; the refresh when the scene is needed and missing |
| `components/lab/MobileStationScene.tsx` | **New.** Server: the sprite boxes from `static-lite-manifest.json`, so the manifest itself isn't shipped to the browser |
| `components/lab/MobileStationView.tsx` | **New.** Client: the views, the framings (`STATION_FRAMES`), the fit checks, the cross-fade and the sprite warm-up |
| `components/lab/lab-layout.ts` | **New.** The cookie's name and values, shared by server and client |

**Not changed:**

- the homepage (`app/page.tsx`), `SiteHeader`, `LabHero`, `StationPanel`, `LabState`, `MobileLab` and `RenderModeSelector`;
- `LabScene` and `LabSceneStatic`, and every file the Static Lite check watches;
- the six Static Lite images and their manifest;
- `next.config.ts` (caching), `data/`, the project pages and `package.json`.

**Checks:**

- `npm run typecheck`: pass.
- `npm run static-lite:check`: "current (6 images, 197 sources, baked at 028d160)", the same as at `cfe3505`.

## 3. How the full Cinematic renderer is excluded from portrait mode

- **Not rendered on the server when it isn't wanted.** When the server guesses station mode, `page.tsx` passes `scene={null}`.
  - Neither the scene's server components nor its `preload()` calls run.
  - The response references none of its artwork. A phone's first-visit HTML is **60 KB with one `/scene/` reference (the plate)**, instead of 699 KB with 146 Cinematic references and 14 image preloads (`results/markup-and-fallback.txt`).
- **Not mounted on the client in station mode.** Whatever the server sent, the switch renders the station view in station mode. On the phone after load (`results/phone-ab.json`):

  | Mounted on the phone | Cinematic | Prototype |
  |---|---|---|
  | DOM elements | 1,152 | 315 |
  | Scene images | 125 | 1 |
  | Canvases | 1 | 0 |
  | `.lab-camera` | yes | no |

- **Nothing left running.** Selecting any station leaves 0 running animations within 3 s (the only ones are the 220 ms fade, and the panel's and the dock's own UI transitions), and 0 in the steady state. The baseline:
  - **Cinematic:** 18–54 animations at 400 ms, 16–46 of them in the scene. Engineering's and Educational's infinite shimmers, and Playground's arcade loop (renderer 40–43 %, GPU process 57–60 % of a core while it runs off screen), keep running.
- **The fallback path.** When the server guessed the scene and the browser is in station mode, the scene's HTML is hydrated once and then replaced.
  - Its images are already requested by then: a 768 × 1024 desktop-user-agent window downloaded 95 files on its first visit.
  - The cookie then makes every later visit request only the plate (1 file).
  - This applies to a first visit on an iPad (Safari sends a desktop user agent and no hint) and to narrow desktop windows.

## 4. Image-loading behaviour

**Which images, from where.**

- **The same URLs as Static Lite:** `/scene/static-lite/plate.webp` and `on-<station>.webp`. Nothing is copied, re-encoded or re-baked.
- **One cache entry:** desktop Lite and the station view share each file.
- **Caching:** unchanged, Next's default for these files (revalidated; they are re-baked in place).

**What loads when** (measured on the phone, first visit, cache disabled for the load):

| | Baseline Cinematic | Baseline Lite | **Prototype** |
|---|---|---|---|
| Requests on load | 108–110 | 20 | **15** |
| Transferred on load | 5,405–5,415 KB | 2,825 KB | **1,864 KB** |
| Images on load | 94 files, 5,094 KB | 6 files, 2,578 KB | **1 file, 1,619 KB** (the plate) |
| First contentful paint | 304 ms | 340–392 ms | 340–404 ms |
| Largest contentful paint | 720–736 ms | 340–392 ms | 340–404 ms |
| Scene shown | 970–1,005 ms (gate) | 168–222 ms (plate loaded) | 145–209 ms (plate loaded) |

The prototype with the Lite preference (`?render=lite`) loads exactly the same 15 requests and 1,864 KB.

**Sprites on demand.**

- **When:** a station's sprite loads only when that station is first selected: 134, 143, 167, 245 and 269 KB, about 958 KB for all five.
- **Warm-up:** a press on a dock button (`pointerdown`) starts its sprite a little before the click selects it.
- **One request per file:** the warm-up and the view's `<img>` share the request. A development-server check saw 6 scene requests for the plate plus five stations, each once.
- **Cold network:** the new view waits for its sprite's decode for at most 400 ms, then fades in anyway. On a slow network a first selection could show the station unlit until its sprite arrives.

**Memory** (settled: the tab on `about:blank` for 10 s before each load, order rotated, three rounds, `results/memory.json`):

| GPU process (PSS / graphics, MB) | Idle | After load | After five stations |
|---|---|---|---|
| Baseline Cinematic | 103–105 / 18 | 406–407 / 306–307 | **468–477** / 356–359 |
| Baseline Lite | 103–109 / 17–18 | 132–135 / 45 | **150–157** / 58–61 |
| **Prototype** | 103–106 / 17–18 | 132–135 / 45 | **162–164** / 67–72 |

- **Renderer process after the stations:** Cinematic 136–146 MB, Lite 86–90 MB, prototype 79–89 MB.
- **Why measured this way:** the GPU process is shared, and it frees memory on its own schedule. Measured straight after Cinematic, as in the A/B's first run, the prototype and Lite both read about 280 MB.

## 5. Mobile performance before and after

All on the phone (`results/phone-ab.json`): two runs of all five stations per renderer, alternating, with the method of M1.4U.

- **CPU:** from `/proc`, as % of one core.
- **Frames:** from `requestAnimationFrame` in the page.
- **Long frames:** from Long Animation Frames.
- **Windows:** a 3 s transition window after the tap, then a 3 s steady window.

### 5.1 Station changes

| Transition (10 per renderer) | Cinematic | Lite | **Prototype** |
|---|---|---|---|
| Frame rate | 26.1–51.0 fps | 59.8–60.1 fps | **59.5–60.1 fps** |
| Slowest frame | 116–748 ms | 17–33 ms | **17–33 ms** |
| Frames over 100 ms | 1–4 per selection | 0 | **0** |
| Longest animation frame (LoAF) | 341–796 ms | 58–96 ms | **0–98 ms** |
| GPU process | 51–119 % | 27–30 % | **28–29 %** |
| Renderer | 23–40 % | 21–29 % | **20–25 %** |
| Animations at 400 ms (in the scene) | 18–54 (16–46) | 2 (0) | **2 (0)** |

| Steady, after the transition | Cinematic | Lite | **Prototype** |
|---|---|---|---|
| Running animations | 0–1 (an infinite shimmer) | 0 | **0** |
| Frame rate | 45–60 fps (Educational 45–46) | 60 fps | **60 fps** |
| GPU process | 4–95 % (Educational 93–95, Playground 57–60) | 6–7 % | **6–7 %** |
| Renderer | 12–43 % (Playground 40–43, Engineering 37–40) | 18–20 % | **17–23 %** |

- **Long frames:** the prototype's 0–98 ms frames are the selection's own frame; none blocked input (blocking time 0).
- **The probe's own cost:** the steady renderer figures include the frame probe, about 17–19 %. Without it, idle reads 0–7 %.

### 5.2 Main-thread activity

From the tap breakdown (`results/tap-latency.json`, ten selections each, medians):

| Click handlers (React's update included) | Long animation frames at the tap |
|---|---|
| Cinematic **98 ms** | Cinematic: in 10 of 10 taps |
| Lite 20 ms | Lite: none |
| **Prototype 24 ms** | **Prototype: none** |

Cinematic's 98 ms is almost all forced style and layout (89–92 ms) inside a document `click` listener. That is the size of its scene's DOM, not new work.

### 5.3 Metrics the phone can't give directly

- **GPU load.** SurfaceFlinger's latency reports zeros, the GPU utilisation counters are permission-denied, and DevTools tracing returns metadata only (as in M1.4U). GPU work is read instead from the GPU process's CPU time and from frame pacing in the page.
- **Display frames.** "Frame rate" is the main thread's `requestAnimationFrame` cadence, not the panel's presented frames.
- **Memory** is `dumpsys meminfo` PSS. It includes memory shared with other processes in proportion.

### 5.4 Tap responsiveness (a separate issue, not fixed)

Time from the click's timestamp to the next paint (Event Timing; DevTools touch, not a finger; medians of ten):

| | Cinematic | Lite | **Prototype** |
|---|---|---|---|
| To the next paint | 216 ms | 216 ms | **200 ms** |
| From the first event (pointerdown) | 240 ms | 235 ms | 226 ms |
| Input delay (event queued → handlers) | 29 ms | 26 ms | 29 ms |
| Handlers, including React's commit | 98 ms | 20 ms | 24 ms |
| After the handlers, until the paint | 89 ms | 166 ms | 153 ms |
| Of which in a long main-thread frame | 3 ms (rendering in the LoAF) | none | none |

**Two probes** (`results/tap-probe.json`, prototype):

- **The device's floor:** a tap whose only effect is one 12 × 12 px colour change takes **64 ms** to the next paint (input 19, handlers 1, the rest 49).
- **Without the backdrop blurs:** with `backdrop-filter` turned off on the dock, sheet and menu (a test stylesheet), a selection takes **184 ms** instead of **200 ms**.

**What this shows:**

- **Not the renderer.** The renderer removed most of Cinematic's script time but not the latency.
- **Off the main thread.** After the prototype's 24 ms of handlers, the main thread is free (no long frame). Its next view is even shown 86 ms after the click. Yet the first frame reaches the screen about 150 ms after the handlers.
- **About 135 ms above the floor,** of which the blurs explain about 16 ms. The rest is compositing, rasterising and presenting that first frame's changes:
  - the dock button's state;
  - the sheet becoming visible;
  - the hero heading starting to fade.
- **Not measurable here:** the time from the finger (or DevTools) to the renderer, which is before the page's clock starts.

**Reproduce:** `scripts/mv-tap.mjs` and `scripts/mv-tap-probe.mjs`.

**Proposed separate milestone:** profile the first frame's GPU cost of a selection on this phone (layer count, the sheet's and dock's blur and shadows, and the UI transitions starting together), then try targeted reductions against the 64 ms floor.

## 6. Five station-framing decisions (for owner approval)

**How a framing works.** Each station has a **box**, in scene px: its platform and everything on it, with a margin. The box is fitted into the free area:

- **Top:** below the compact header and the "Inside my lab" eyebrow.
- **Bottom:** the top of the station's sheet, measured when the station is selected.
- **Scale:** at most 1.5 CSS px per scene px. The plate always covers the width and the height down to just below the sheet's top edge.

Below that, behind the sheet and the dock, the plate may end; it fades into the page colour. A vertical anchor (`ay`) places the box: 0.5 is centred, lower sits nearer the header.

**When a project is chosen** and the taller sheet would cover the station, the view cross-fades once to a refitted framing. This happened for Engineering with SQLOrbit (moved up 48 px), not for Experience with Koreez. Otherwise the framing stays.

| Station | Box (x, y, w, h) | `ay` | On the phone (360 × 691): station on screen; sheet top 415 | Scale (CSS px per scene px; today's view: 0.734) |
|---|---|---|---|---|
| Engineering | 206, 326, 408, 240 | 0.5 | 146–357 | 0.88 |
| Educational | 656, 258, 358, 252 | 0.5 | 125–378 | 1.01 |
| Playground | 1046, 302, 346, 266 | 0.5 | 113–390 | 1.04 |
| Creative Studio | 80, 528, 446, 264 | 0.5 | 145–358 | 0.81 |
| Experience (as first built) | 1192, 504, 474, 288 | 0.2 | 110–328 | 0.76 |
| **Experience (refined, §12)** | 1200, 510, 466, 282 | 0, plus `top` 8 and `underlap` 0 | 82–300 | 0.77 |

**Owner review (M1.4V final):** the first four framings and the resting lab are **approved as built**. Experience was refined in §12, and the refined framing is **approved**.

**What each shows:**

- **Engineering:** the laptop with its code, the charts and the platform's light strip, with the server rack behind. Creative Studio's canvas shows unlit at the lower left.
- **Educational:** the floating island in its glass sphere and its platform. The A hub's rim shows below.
- **Playground:** the arcade cabinet, its sign, the gamepad and the platform.
- **Creative Studio:** the easel, brushes, photographs and the platform. The books and mug in the foreground, and Engineering's laptop, unlit, above it.
- **Experience:** the mountain model, its lit path and the holographic screen. As first built, part of Playground's cabinet and its purple-lit platform showed at the top left, behind the eyebrow; the owner flagged it. §12 has the refinement and its limits.

**Every size checked keeps the whole box above the sheet,** for all five stations with and without a project chosen: 320 × 568, 360 × 560 (short), 360 × 691 (the phone), 390 × 844, 430 × 932, 768 × 1024 and 1024 × 1366 (`results/markup-and-fallback.txt`, item 6).

**Decisions for the owner:**

1. **The five framings above.** Each is one entry in `STATION_FRAMES` in `components/lab/MobileStationView.tsx`. **Decided:** all five approved, Experience in its refined form (§12).
2. **Experience on taller phones:** accept the remaining fragment of Playground's cabinet, or crop the Experience platform's left end (§12.2). **Decided:** the fragment is accepted; the platform is not cropped.
3. **The floor:** in station mode both preferences show the Static Lite plate, which has the untoned floor (Cinematic's approved default is the toned one). A toned plate would need a re-bake, which this milestone excluded. **As built:** the approved views use the untoned plate. No re-bake was made or requested.
4. **The shade** around the station: a darkening of up to 42 % at the edges. **Kept as built.**
5. **The cross-fade:** 220 ms; reduced motion has none. **Kept as built.**

## 7. Functional regression results

**On the phone** (`results/phone-navigation.json`): **40 of 40 automated checks pass.**

- **Touches:** DevTools touch events, not a finger.
- **Landscape:** Chrome's viewport emulation on the phone, 800 × 360. A physical rotation would have meant changing the locked rotation setting.

| Area | Checks |
|---|---|
| First visit | The station view from the first response; no Cinematic scene or canvas; selector hidden; dock 44 × 44 and on top; header controls 44 px; no overflow or zoom |
| Each of the five stations from the dock | Selected state, URL, its panel above the dock; the view shows that station lit, fully above its panel, one view left. Tapping again: back to the lab, the resting view, focus on its dock button |
| Panel and project | The panel fits (no overflow at this size). The project selects; the station stays above the taller panel. Open project goes to the project page, with no overflow. "Back to the lab" restores station, project and view. Browser Back, then Forward. Back to Lab gives the resting view |
| Render preference | A deep link with `render=lite` gives the station view, keeps `render=lite` and hides the selector. The dock still selects with the preference kept |
| Landscape and back | Landscape gives Static Lite from the kept preference, with the selector shown and the station kept. Switching to Cinematic there keeps the station. Back in portrait: the station view, station kept, Cinematic unmounted, selector hidden |
| Deep links | `?station=experience`; `?station=engineering&render=lite`; `?station=educational&project=arimap` |
| Menu | Opens with its entries; Experience opens that station and its view |
| Console | No errors, warnings or uncaught exceptions during the whole run |

**On the development server** (headless Chrome, 360 × 691 with an Android user agent):

- **Cross-fade:** two views during it, one after.
- **Rapid switching:** three stations within 120 ms settle to one view.
- **Project deselected:** no refit.
- **Rotation:** landscape brings Cinematic back through the refresh; portrait returns the station view.

## 8. Desktop and homepage isolation evidence

**Server markup** (curl, desktop user agent; inline scripts removed and `/_next/static` names normalised): **byte-identical** to `cfe3505` for:

- `/` and `/?station=educational&project=arimap`;
- `/lab-v2`, `?render=lite`, `?station=playground&project=aziz` and `?station=engineering&render=lite`;
- `/lab-v2/projects/sqlorbit` and `/lab-v2/projects/arimap?render=lite`.

**Response headers** are identical: the same `Cache-Control` and `Vary`, and no `Set-Cookie`.

**After hydration** (`results/desktop-isolation.json`): headless Chrome with reduced motion. For each case:

- a layout fingerprint: every element's box, display, visibility, opacity, transform and background;
- the images, preloads and canvases;
- a screenshot compared pixel for pixel.

| Case | Renderer | Fingerprint | Pixels |
|---|---|---|---|
| `/lab-v2` Cinematic, 1648 × 928 at rest and with Engineering + SQLOrbit; 1366 × 768; 1920 × 945 with Playground | cinematic | Same 1,086–1,094 elements. 3 rows differ only in the server's port inside a CSS URL (`localhost:3111` against `:3110`) | 0 |
| `/lab-v2` Lite, 1648 × 928 at rest and with Playground + AZIZ | lite | identical | 0 |
| 1024 × 768 (compact header, landscape) | cinematic | identical apart from the same 3 port rows | 0 |
| 844 × 390 Lite (landscape phone size) | lite | identical | 0 |
| `/` at 1648 × 928 (at rest; AriMap selected) and 390 × 844 | homepage | identical | 0 |
| `/lab-v2/projects/sqlorbit` | project page | identical | 0 |

**Noise:** one run reported 27,698 px at 1366 × 768 Cinematic. A re-run gave 0 px against the prototype and 0 px between two baseline captures (`results/markup-and-fallback.txt`, item 5). It was the time-based Cinematic light caught at a different moment.

**What does change on desktop:**

- **The cookie:** `lab-layout=scene` is now written on `/lab-v2`.
- **The React payload:** it carries the switch's client reference.
- **Near-square windows** (aspect 5:4 or narrower), which were already in station mode: they now get the station view instead of the full scene.

## 9. Screenshot locations

All are in `docs/m1.4l/work/captures/mobile-prototype/`. They are not committed: Git ignores `docs/**/*.png`.

| Files | Shows |
|---|---|
| `phone-01-rest.png` | **Physical phone**, 720 × 1494 device px: the resting lab. The last 112 rows, below the dock, are capture padding, not page (§12.3) |
| `phone-02-engineering.png` … `phone-06-experience.png` | Each station selected (Engineering, Educational, Playground, Creative Studio, Experience) |
| `phone-02-engineering-project.png`, `phone-06-experience-project.png` | With SQLOrbit (refitted) and Koreez chosen |
| `phone-08-short-360x560-creative-project.png`, `phone-09-short-360x560-engineering-project.png` | A short viewport (viewport emulation on the phone) with a panel and a project open |
| `prototype-*.png`, `baseline-cinematic-*.png`, `baseline-lite-*.png` | The A/B's first run on the phone: the same six states in each renderer, for side-by-side comparison |
| `tablet-768x1024-rest.png`, `-experience.png`, `-creative.png` | Portrait tablet, DPR 2 (headless Chrome) |
| `tablet-1024x1366-playground-dpr1.png` | Large portrait tablet at DPR 1. A DPR 2 capture, 2048 × 2732, stalled headless Chrome |
| `desktop-1648x928-cinematic.png`, `desktop-1648x928-lite-engineering.png` | Desktop regression reference, unchanged |
| `refine/` | The Experience refinement (§12.5) |

All are actual output of the build; there are no mockups or generated imagery.

## 10. Remaining device and accessibility tests

**Owner-only:**

- **A real finger:** tap comfort on the dock, the project names and Back to Lab. Whether the cross-fade feels right, and whether the station change reads as "this station" at arm's length.
- **A physical rotation** to landscape and back. This needs the rotation lock released; tested here only by viewport emulation.
- **A first visit in landscape on a phone.** The server guesses station mode from the mobile hint, then refreshes for the scene. Not measured on the phone.
- **Panel scrolling** with large text (Android font scale) or on a shorter phone. No panel overflowed at the sizes tested.
- **Chrome's toolbar** showing and hiding. The page doesn't scroll, and a DevTools swipe didn't hide the toolbar (§12.3). A finger check is still owed.
- **A slow network:** a first selection's sprite, and the 400 ms cap on waiting for it.

**Not tested:**

- **TalkBack.** The image's alternative text names the selected station; the resting plate keeps its description; older views are `aria-hidden` during a fade.
- **Mi Browser**, **Firefox for Android** (no `Sec-CH-UA-Mobile`, so the user-agent fallback) and **iPhone Safari** (the user-agent fallback).
- **iPad.** Its first visit takes the fallback path (§3) and downloads the Cinematic set once.

**Separate issue:** the ~200 ms tap-to-paint (§5.4).

**Owner's decision:** whether the functional `lab-layout` cookie needs a mention in a privacy note. It holds only `station` or `scene`.

## 11. Recommendation

**GO, and committed (§13).** The owner approved the resting lab and all five framings. A finger test on this phone and the iOS and accessibility checks remain (§10, §13.7).

**Why:**

- **Every target is met on the physical phone:**
  - selections at 59.5–60.1 fps;
  - the slowest frame 33 ms;
  - no animation after the fade;
  - GPU-process memory 162–164 MB;
  - each station on screen and above its panel.
- **It costs less than Lite** on the first visit: 1.86 MB against 2.8 MB.
- **It removes all of Cinematic's off-screen work.**
- **Desktop, the homepage and Static Lite are unchanged.**

**Settled:** the refined Experience framing and its remaining fragment on taller phones are accepted (§12.2). The views use the untoned floor as built (§6).

**Before merging into `main`:**

- run the finger, rotation and large-text checks (§10);
- schedule the tap-latency profiling separately (§5.4).

## 12. Final framing refinement (M1.4V, after owner review)

**Owner review:** the resting lab and the Engineering, Educational, Playground and Creative Studio framings are **approved as built**, and they are unchanged here: all four boxes are identical to the pixel at all six sizes (`results/framing-refinement.json`). Only Experience needed work: a purple fragment of Playground's arcade cabinet showed at the top left.

### 12.1 What changed

Experience only, in `components/lab/MobileStationView.tsx` (`STATION_FRAMES.experience`), plus one CSS variable:

| | Before | After |
|---|---|---|
| Box (x, y, w, h) | 1192, 504, 474, 288 | **1200, 510, 466, 282**: tight to the platform, its lit path and the holographic screen |
| `ay` | 0.2 | **0**: at the top of the free area |
| Top of the free area | 28 px below the header (clear of the "Inside my lab" eyebrow) | **8 px** below the header (`top`, new and optional). The holographic screen is centre-right, clear of the eyebrow at the left |
| How far the plate must reach under the sheet's top edge | 24 px | **0** (`underlap`, new and optional; CSS `--mv-underlap`, default 24 px) |

**Why `underlap`:**

- **The binding limit is the artwork's bottom edge.** Experience stands near it: below its box there are only about 150 scene px of floor. The plate must still reach the sheet, so the view can't rise further.
- **Reaching exactly to the sheet's edge** lets Experience sit 24 px higher on the phone.
- **It looks the same.** The plate's last 64 px already fade to the page colour, so the sheet's edge reads as before.

**Unchanged:** the four approved framings, the 220 ms cross-fade, the renderer, the Static Lite images and manifest, the dock, the header, the panels, the state, the URLs and every desktop path.

### 12.2 Result, and the trade-off on taller phones

Purple pixels of Playground's cabinet in open view (below the 60 px header and above the dock), CSS px², selecting Experience from the dock. Headless Chrome, Android user agent; `results/framing-refinement.json`, before measured on the same build with the old values:

| Viewport | Before | After | Experience's scale (CSS px per scene px) | Experience box on screen; sheet top |
|---|---|---|---|---|
| 320 × 568 | 687 | **10** | 0.635 → 0.687 | 0–320 × 68–262; 271 |
| 360 × 691 (the phone) | 1,413 | **488** (−65 %) | 0.759 → 0.773 | 0–360 × 82–300; 415 |
| 390 × 844 | 2,239 | 1,995 (−11 %) | 0.823 → 0.837 | 0–390 × 207–443; 568 |
| 430 × 932 | 2,719 | 2,620 (−4 %) | 0.907 → 0.923 | 0–430 × 258–519; 656 |
| 768 × 1024 | 4,324 | **1,901** (−56 %) | 1.5 | 60–759 × 102–525; 748 |
| 1024 × 1366 | 13,548 | 13,118 (−3 %) | 1.5 | 316–1015 × 444–867; 1,090 |

**What it does:**

- **Experience is never smaller.** Its whole box still fits, with and without Koreez chosen, at all six sizes.
- **No blank region.**
- **No Experience artwork is cropped.**

**On the phone,** what remains is mostly the gamepad and a faint purple glow, now behind the header and the eyebrow.

**The trade-off on taller screens (390 × 844, 430 × 932, 1024 × 1366):**

- **What still shows:** the cabinet's side at the top left.
- **Why:**
  - **The artwork's bottom edge** holds the view down, so the region above Experience, where the cabinet stands, must be on screen.
  - **Moving right:** impossible; the view already ends at the artwork's right edge.
  - **Zooming in** to push the cabinet out at 430 px would need about 1.13 CSS px per scene px. That crops the platform's left end, about 90 scene px of its rock and lit rim.
  - **Raising the view further** would leave a blank strip above the sheet.
- **Both remedies are excluded** by the brief, so the refinement stops here.
- **Owner's decision (M1.4V final):** the fragment is **accepted** as the Experience background trade-off. The Experience platform is not cropped further.

### 12.3 The dark area below the dock: a capture artifact

**Finding:** not a layout gap; no CSS was changed (`results/viewport-band.json`, `scripts/mv-viewport.mjs`, on the phone):

- **The page fills the viewport exactly.** On the POCO C85 the page, Chrome's layout viewport, its visual viewport and the content all measure 360 × 691 CSS px; `<main>` runs 0–691; the dock's bottom is at 683, the designed 8 px margin.
- **Chrome pads the capture.** `Page.captureScreenshot` on Android captures the *large* viewport: 360 × 747 CSS px (`100lvh` = 747, as if Chrome's 56 px toolbar were hidden). The extra 56 CSS px (112 device rows) are a single colour, `rgb(7 8 10)`, the page's own background.
- **A capture clipped to the visual viewport** is exactly 720 × 1382 device px, with no band.
- **It never appears on screen.** The page can't scroll (`scrollHeight` 691), and a DevTools swipe up and down left the toolbar in place and `innerHeight` at 691. So the toolbar doesn't hide, and no gap opens.
- **The baseline shows the same.** Its Cinematic and Lite captures (`cfe3505`) are 720 × 1494 too; the emulated 360 × 560 captures, where no toolbar is involved, are exactly 1,120 rows.

The refinement's phone captures are clipped to the visual viewport. `phone-refined-rest-default-capture.png` keeps one default capture to show the padding.

### 12.4 Targeted verification

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run static-lite:check` | "current (6 images, 197 sources, baked at 028d160)" |
| Framings, six sizes × five stations, with and without a project (`results/framing-refinement.json`) | All 60 fit. The four approved framings are identical to before |
| Phone, functional (`results/phone-navigation-refine.json`) | **40 / 40**, no console errors. Experience from the dock, a deep link and the menu shows its refined view |
| Phone, Experience changes (`results/refine-phone.json`, `refine-phone-3s.json`; 3 s windows as in §5) | **56.7–59.8 fps.** After every change: 0 running animations, 0 canvases, no Cinematic scene, one view. The box is above its panel, with Koreez too (sheet top 349). The dock stays at 619–683 |
| Phone, a control with the unchanged stations (`results/switch-control.json`) | **58.2–59.5 fps** for every switch. The longest frame was 50–83 ms for the unchanged stations, Experience included, so this session's frame pacing, not the refinement |
| Desktop and homepage (`results/desktop-isolation-refine.json`, `markup-and-fallback.txt` item 7) | The desktop `/lab-v2` markup is identical to `cfe3505`. 12 cases against the saved baseline captures: 0 px, apart from the 1366 × 768 Cinematic case's two-state light timing, which this build also reproduced exactly |

**Frame pacing on the phone was rougher in this session than in §5** (that run's slowest frame was 33 ms):

- **Among about 20 Experience changes,** one frame of 116 ms, on a direct Playground → Experience switch, and single frames of 50–100 ms.
- **The control** shows the same 50–83 ms frames on stations this pass didn't touch. The device's state differed between the sessions.
- **Frame rate** stayed above the 55 fps target in every 3 s window.

### 12.5 Visual evidence

In `docs/m1.4l/work/captures/mobile-prototype/refine/`, not committed:

| File | Shows |
|---|---|
| `phone-refined-experience.png`, `phone-refined-experience-koreez.png` | **The POCO C85:** Experience refined, and with Koreez chosen (clipped to the viewport) |
| `phone-reference-playground.png` | The POCO C85: Playground, unchanged |
| `phone-refined-rest.png`, `phone-refined-rest-default-capture.png` | The POCO C85: the resting lab, clipped, and the default capture with its 56 px padding |
| `framing-experience-320x568.png` … `framing-experience-1024x1366.png` | Experience at 320, 360, 390, 430 px, 768 × 1024 and 1024 × 1366 (headless) |
| `framing-playground-*.png` | Playground at the same sizes, unchanged |
| `before-experience-*-original.png` | The original Experience framing at 320, 360, 390, 430, 768 and 1024 px, for comparison |

The approval run's `phone-06-experience.png` (§9) is the original framing on the phone.

### 12.6 Still to validate

Unchanged from §10:

- a real finger on the dock, the project names and Back to Lab;
- a physical rotation;
- large text;
- the toolbar with a finger;
- TalkBack;
- iPhone Safari and iPad;
- Mi Browser and Firefox for Android;
- the tap-latency issue (§5.4), separately.

## 13. Final verification (M1.4V final, 29 Nov 2026)

**Scope:** the approved implementation, unchanged. No application code, CSS, scene image or Static Lite asset was changed in this pass. Only the evidence scripts and these documents were added to.

**Method:**

- **Two production builds, side by side:**
  - **baseline:** `cfe3505`, rebuilt from Git in a temporary directory, on port 3111;
  - **final:** the working tree, on port 3110.
- **Headless Chrome on the computer.**
- **Evidence:** in `mobile-prototype/results/final/`.

### 13.1 Required checks

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run static-lite:check` | "current (6 images, 197 sources, baked at 028d160)", unchanged |
| `npm run build` | pass. The route table is identical to `cfe3505`'s (`/`, `/lab-v2` and `/lab-v2/projects/[slug]` dynamic, as before) |

### 13.2 Physical Android

- **Not connected for this pass:**
  - ADB listed no device;
  - Windows showed no Android device on USB.
  - So no phone test was run in the final verification.
- **The recorded phone results cover exactly this code:**
  - **Last application change:** `MobileStationView.tsx` and `globals.css` were last changed at 01:10 on 29 Nov; the other application files earlier.
  - **The refinement's phone runs came after it:** `refine-phone*.json`, `switch-control.json` and `phone-navigation-refine.json`, recorded 01:22–01:26 on the build of that code.
  - **Nothing in the application changed since.**

**Recorded results on the POCO C85, carried forward:**

| Check | Result | Source |
|---|---|---|
| Functional checks (DevTools touch, not a finger) | **40 / 40**, no console errors | `phone-navigation-refine.json` |
| Station changes, 3 s windows | **56.7–59.8 fps** for Experience; **58.2–59.5 fps** for the control switches; 0 running animations and 0 canvases after every change | `refine-phone-3s.json`, `switch-control.json` |
| A/B of all five stations | **59.5–60.1 fps**, slowest frame 33 ms | `phone-ab.json` (§5) |
| GPU-process memory after all five stations | **162–164 MB**, within the 200 MB target | `memory.json` (§4) |

**Why the memory figure still applies:** it was measured before the Experience refinement. The refinement changed only Experience's framing numbers and one CSS variable: the same images, the same views, the same DOM.

### 13.3 Rendering isolation and image loading

`results/final/assets.json` and `results/final/markup.txt`.

**Phone viewport:** headless Chrome at 360 × 691, DPR 2, with an Android user agent and `Sec-CH-UA-Mobile: ?1`.

| Check | Result |
|---|---|
| A phone's first-visit HTML | **60,417 bytes, one `/scene/` reference** (the plate), no image preloads. Baseline: 699,063 bytes, 146 references, 14 preloads. Identical to the recorded figures |
| First load (cache disabled) | Station renderer from the first response. No Cinematic scene, 0 canvases, 1 view, selector hidden. **1,865 KB, of which the plate is 1,619 KB, the only scene image** |
| With the Lite preference | The same: 1,865 KB, the plate only |
| Each station selected (dock `pointerdown`, then click) | Exactly one new request each, that station's sprite: 168, 143, 134, 245 and 269 KB |
| Running animations after each selection | 100 ms: 2 views, 8 animations (the 220 ms fade and the panel's and dock's UI transitions). **1 s and 3 s: 1 view, 0 running animations, 0 canvases** |
| Emulated landscape (800 × 360), then portrait | **Landscape:** Cinematic comes back through the refresh; selector shown; cookie `scene`. **Portrait:** the station view again; Cinematic unmounted; cookie `station` |
| Desktop 1648 × 928 | **Cinematic:** 110 requests, 5,410 KB, 1 canvas. **Static Lite:** 22 requests, 2,830 KB. The scene renderer in both, as before |
| Console | No errors, warnings or uncaught exceptions in any case |

**One more request:** headless Chrome makes one more request on the phone-sized first load than the phone did (16 against 15). It isn't a scene image; the scene images are identical.

### 13.4 Functional checks on the final build

`results/final/navigation-headless.json`.

**How they ran:**

- **The same `mv-nav.mjs` as on the phone,** through `MV_HEADLESS=1`. It is a headless stand-in for the phone in `mv-device.mjs`: the phone's portrait viewport, touch, and the Android user agent.
- **Not a device test,** and its timings aren't used.

**Results:**

- **40 / 40 pass,** with no console errors. They cover:
  - the initial lab;
  - all five station views and their selected states;
  - the project panels;
  - opening a project page and "Back to the lab";
  - browser Back and Forward;
  - the three deep links;
  - the hidden selector and the kept `render=lite` preference;
  - emulated landscape and back;
  - the menu;
  - no overflow or zoom.
- **The geometry matches the phone's recorded run** to the pixel: sheet top 415, dock top 619, and the same station boxes (Engineering 146–357, Experience 82–300; with SQLOrbit 98–309).

**Framings:** `results/final/framing.json`, `mv-framing.mjs`.

- **All 60 fit:** six sizes × five stations, with and without a project.
- **Unchanged:** every box, sheet position and scale is identical to §12.2, as are Experience's purple-pixel counts (10, 488, 1,995, 2,620, 1,901 and 13,118 CSS px²).

### 13.5 Performance regression check

- **Not re-run on the phone,** which wasn't connected. The phone figures in §13.2 were measured on this code.
- **Transfer size:** no regression. 1,865 KB against the recorded 1,864 KB; the same plate and the same five sprites.
- **No sustained animation after the cross-fade:** 0 running animations 1 s and 3 s after every selection (§13.3).
- **Frame rate and GPU-process memory:** the recorded phone results stand (§13.2). Headless timings on the computer say nothing about the phone, so none are reported.
- **Isolated long frames:** §12.4's single 50–116 ms frames reproduced on stations the refinement didn't touch, and against a control in the same session. They aren't treated as a regression.

### 13.6 Desktop and homepage isolation

| Check | Result |
|---|---|
| Response headers of `/lab-v2` (desktop) | Identical; no `Set-Cookie` |
| Server markup, eight desktop paths (§8's method) | **Byte-identical** to `cfe3505` for `/` and `/?station=educational&project=arimap`, four `/lab-v2` variants and two project pages |
| After hydration, 12 cases (`mv-desktop.mjs`, `results/final/desktop-isolation.json`) | Identical element counts, images, preloads and canvases in every case. The fingerprints differ only in the three known port rows in Cinematic (§8). Pixels: 10 of 12 cases at 0 px |
| The two cases that differed in that pass | **Cases:** `lab-cinematic-1648` at rest (41,024 px, max channel delta 66) and `lab-cinematic-1920` (2 px, delta 1). **Re-captured** three rounds each (`mv-desktop-noise.mjs`, `results/final/desktop-noise.json`): baseline against baseline, final against final, and baseline against final. **0 px in all 24 comparisons.** It was the time-based Cinematic light, as in §8 and §12.4 |
| Project-detail page | Identical (fingerprint and pixels) |
| Homepage at 1648 × 928 (at rest and with AriMap), 390 × 844 | Identical (fingerprint and pixels); no cookie written |
| Static Lite source fingerprints | Current (§13.1) |
| Horizontal overflow | **None new.** Desktop fingerprints are identical. The phone-viewport checks find no overflow on the lab or the project page |

### 13.7 Cookie-based renderer selection: limitations

**How the server chooses** (§1): the `lab-layout` cookie when present; on a first visit, `Sec-CH-UA-Mobile`; where that isn't sent, the user agent's device type; otherwise the scene. After hydration the media query always decides, so what is *shown* is always right. Only what the first response *references* depends on the guess.

**Where the guess is wrong, and what it costs:**

| Situation | What happens |
|---|---|
| **Portrait tablet, first visit.** iPad Safari sends a desktop user agent and no hint; Android tablets send `?0` | The server renders the scene. It is hydrated, then replaced by the station view, and its images are already requested: **95 scene files, about 7.0 MB**, at 768 × 1024 (`results/final/assets.json`). The cookie then makes the next visit **15 requests, 1,864 KB** |
| **Narrow or near-square desktop window, first visit** (aspect 5:4 or narrower) | The same as a tablet |
| **Phone in landscape on its first visit** | The server guesses station mode from `?1`. The client writes the cookie and refreshes for the scene: one extra server round trip, with the station view shown meanwhile. Not measured on the phone |
| **The orientation or window shape changes between visits** | The cookie holds the last answer, so the next first response follows it. A phone last left in landscape gets the scene's markup on its next portrait visit, then the station view. A desktop window resized across 5:4 flips the same way |
| **Cookies blocked or cleared** | Every visit is a first visit, decided by the hint or the user agent |
| **Browsers without the hint** (Firefox, Safari) | The user agent's device type: phones are `mobile`; tablets and desktops aren't |

**Not done, by design:** no user-agent-specific layout or redesign. The user agent only chooses which renderer the first response references.

**Owner's decision, still open:** whether the functional cookie needs a mention in a privacy note. It holds only `station` or `scene`.

### 13.8 Outstanding

**Physical manual testing, with a finger.** No phone check so far has used a finger: every phone interaction in M1.4T–M1.4V was a DevTools touch event. Still owed:

- the dock, the project names and Back to Lab: comfort, any mis-taps;
- whether the cross-fade feels right at arm's length;
- a physical rotation (rotation lock released) and a first visit in landscape;
- panel scrolling with large text (Android font scale);
- Chrome's toolbar showing and hiding;
- a slow network: a first selection's sprite and the 400 ms wait.

**Accessibility:**

- **TalkBack:** not used (the owner's decision), so no screen-reader result is claimed.
- **Large text:** not tested.
- **Reduced motion:** the swap without the fade is implemented (§1) but wasn't checked on the phone.

**iOS:** iPhone Safari and iPad (its first visit takes the fallback path, §13.7) are untested. So are Mi Browser and Firefox for Android.

**Separate issue: ~200 ms from tap to the next paint** on the POCO C85.

- **Measured:** the prototype 200 ms, Cinematic and Lite 216 ms; the device's floor for a trivial change is 64 ms.
- **Not the renderer,** and not fixed here (§5.4).
- **Proposed** as its own milestone: profile the first frame's compositing and raster cost of a selection (layers, the sheet's and dock's blur and shadows, the UI transitions starting together), then try targeted reductions.
