# M1.4V evidence: mobile station prototype

This folder backs [`../MOBILE-STATION-PROTOTYPE.md`](../MOBILE-STATION-PROTOTYPE.md).

**Conditions:**

- Collected on 28–29 Nov 2026.
- **Phone:** POCO C85 (Android 16, Chrome 157.0.8103.50), over USB. No device setting was changed.
- **Builds:** two production builds served side by side by `next start` on the computer, reached from the phone through `adb reverse`:
  - **baseline:** `cfe3505` on port 3111;
  - **prototype:** the working tree on port 3110.
- **One tab:** both builds were measured in the same tab, alternating.
- **Interaction:** DevTools touch events into the phone's Chrome. That is automation, not a human finger.

**Not kept here:** screenshots. They are in `../work/captures/mobile-prototype/`, which Git ignores.

## Results (`results/`)

| File | What it holds |
|---|---|
| `phone-ab.json` | Two runs, alternating baseline Cinematic, baseline Lite and the prototype. For each:<ul><li>first-visit load: requests, KB, FCP, LCP, scene ready;</li><li>mounted DOM, images and canvases;</li><li>for each of the five stations, a transition window and a steady window: CPU of renderer, GPU and browser processes, rAF frames, long animation frames, running animations;</li><li>the prototype's framing on screen.</li></ul>Also a Lite-preference load of the prototype |
| `memory.json` | GPU-process and renderer memory over three rounds. Before each load the tab sits on `about:blank` for 10 s, and the order rotates |
| `tap-latency.json` | Ten dock selections per renderer, broken down with Event Timing, LoAF, a MutationObserver on the selection and rAF |
| `tap-probe.json` | The device's input-to-paint floor for a trivial change, and selections with the backdrop blurs turned off by a test stylesheet |
| `phone-navigation.json` | 40 functional checks on the phone. The menu's contact address is redacted |
| `desktop-isolation.json` | Twelve desktop, homepage and project-page cases, baseline against prototype after hydration: layout fingerprint and pixels |
| `markup-and-fallback.txt` | Seven checks:<ul><li>response headers;</li><li>server markup of eight desktop paths;</li><li>a phone's first-visit response;</li><li>the fallback path for a portrait screen without a mobile hint;</li><li>the desktop noise re-run;</li><li>the framing fit at seven sizes;</li><li>the refinement's desktop isolation</li></ul> |

**Final refinement** (report §12, 29 Nov 2026; prototype build only, against the `cfe3505` captures saved above):

| File | What it holds |
|---|---|
| `framing-refinement.json` | Six sizes × five stations, with and without a project: the station box, whether it fits, the scale. For Experience, the purple pixels of Playground's cabinet in view |
| `viewport-band.json` | The dark band below the dock in phone captures: the page's and Chrome's viewport sizes, the padded capture and its colour, a clipped capture, and a swipe test |
| `refine-phone.json`, `refine-phone-3s.json` | Experience changes on the phone in 1.5 s and 3 s windows: frames, long frames, running animations, the box against the sheet, console errors |
| `switch-control.json` | Frame pacing on the phone for direct switches among the unchanged stations and the lab → station path (3 s windows) |
| `phone-navigation-refine.json` | The 40 functional checks again on the refined build |
| `desktop-isolation-refine.json` | Twelve desktop, homepage and project-page captures of the refined build against the saved baseline captures |

**Final verification** (report §13, 29 Nov 2026): the production builds side by side, `cfe3505` rebuilt from Git on port 3111 and the final working tree on port 3110, in headless Chrome on the computer. **The phone was not connected,** so nothing in `results/final/` is a device measurement:

| File | What it holds |
|---|---|
| `final/navigation-headless.json` | The 40 functional checks of `mv-nav.mjs`, run through `MV_HEADLESS=1`: the phone's portrait viewport, emulated. The menu's contact address is redacted |
| `final/assets.json` | **Phone viewport:** first-visit downloads (cache disabled); each station's sprite request; views and running animations 100 ms, 1 s and 3 s after each selection; emulated landscape and back. **Also:** the Lite preference, the fallback path (768 × 1024, desktop user agent, first and second visit), and desktop Cinematic and Lite |
| `final/markup.txt` | Response headers, the server markup of eight desktop paths against `cfe3505`, and a phone's first-visit response |
| `final/desktop-isolation.json` | `mv-desktop.mjs`: twelve desktop, homepage and project-page cases against `cfe3505` |
| `final/desktop-noise.json` | The two Cinematic cases that differed there, captured again in three rounds: baseline against baseline, final against final, baseline against final |
| `final/framing.json` | `mv-framing.mjs`: the five framings at six sizes, with and without a project |

## Scripts (`scripts/`)

Run them with Node 22 from this folder, after the setup described in `mv-device.mjs`: port mappings, and opening one tab.

| File | Purpose |
|---|---|
| `mv-device.mjs` | DevTools client for the phone's Chrome. It attaches only to a `localhost:3110` or `localhost:3111` tab. It deletes only the `lab-layout` cookie for localhost. Also ADB helpers. With `MV_HEADLESS=1`, the phone scripts run instead in headless Chrome emulating the phone's portrait viewport: layout, state and console only, not a device test |
| `mv-phone.mjs` | `node mv-phone.mjs <out.json> [shots-dir] [runs]`: the A/B performance passes |
| `mv-memory.mjs` | `node mv-memory.mjs <out.json> [rounds]`: settled memory |
| `mv-tap.mjs` | `node mv-tap.mjs <out.json> [rounds]`: tap-to-paint breakdown |
| `mv-tap-probe.mjs` | `node mv-tap-probe.mjs <out.json>`: the floor and blur probes |
| `mv-nav.mjs` | `node mv-nav.mjs <out.json>`: the functional checks |
| `mv-shots.mjs` | `node mv-shots.mjs <dir>`: approval screenshots (phone and headless) |
| `mv-desktop.mjs` | `node mv-desktop.mjs <out.json> [shots-dir]`: desktop and homepage isolation (headless Chrome on the computer) |
| `mv-framing.mjs` | `node mv-framing.mjs <out.json> [shots-dir]`: the five framings at six sizes (headless Chrome on the computer) |
| `mv-viewport.mjs` | `node mv-viewport.mjs <out.json>`: the viewport and capture sizes on the phone |
| `mv-refine-phone.mjs` | `node mv-refine-phone.mjs <out.json> <shots-dir> [window-ms]`: focused Experience checks and clipped screenshots on the phone |
| `mv-switch-control.mjs` | `node mv-switch-control.mjs <out.json>`: the frame-pacing control on the phone |
| `mv-assets.mjs` | `node mv-assets.mjs <out.json>`: downloads, running animations, landscape, the fallback path and desktop renderers (headless Chrome on the computer) |
| `mv-markup.mjs` | `node mv-markup.mjs`: response headers and server markup against `cfe3505`, printed |
| `mv-desktop-noise.mjs` | `node mv-desktop-noise.mjs <out.json>`: repeated captures of the two time-sensitive Cinematic cases |
