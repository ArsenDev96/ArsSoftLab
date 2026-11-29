# M1.4Z evidence: Android accessibility fixes

This folder backs [`../ANDROID-ACCESSIBILITY-FIXES.md`](../ANDROID-ACCESSIBILITY-FIXES.md).

**Conditions:**

- **Phone:** POCO C85, Android 16, Chrome 157, over USB. The builds were served on `127.0.0.1` only and reached through `adb reverse`, with one Chrome tab.
- **Automation:** phone results come from Chrome DevTools: DevTools touch events, measurements and the accessibility tree. None of that is a finger, TalkBack or a human keyboard user. The owner's finger tests are recorded in the report only.
- **Emulated landscape:** Chrome's device-metrics emulation on the phone. `landscape-phone-rotated.json` is the phone physically turned, with auto-rotate switched on by the owner and off again afterwards.
- **Not kept here:** screenshots.

| File | What it holds |
|---|---|
| `results/project-targets-before-headless.json` | The baseline build (707f679): every touch target on the five project pages, measured by hit testing. Headless, 360 × 691 |
| `results/project-targets-phone.json` | The changed build on the phone: the same measurement, with each `::before` touch area's computed size |
| `results/project-nav-phone.json` | The ways back on each page, tapped 19 px from their centre, with where each tap landed |
| `results/landscape-phone-emulated.json` | Landscape at 844 × 390, 740 × 360, 667 × 375 and 800 × 290, in Cinematic and Lite. Contents:<ul><li>targets at rest;</li><li>for each station: dock touch, state, URL, sheet box and fit, overlaps, sheet targets, a project, Back to Lab, focus;</li><li>browser Back and Forward.</li></ul> |
| `results/landscape-phone-rotated.json` | The same, on the physically rotated phone (763 × 251) |
| `results/portrait-a11y-phone.json` | Portrait regression: `../android-a11y/scripts/mz-a11y.mjs` (M1.4Y) re-run on the changed build |
| `results/isolation.json` | Baseline build against changed build: fingerprints and pixels for desktop, homepage, tablet, portrait phone and project pages |

| Script | Purpose |
|---|---|
| `scripts/mf-lib.mjs` | Shared in-page code: touch targets by hit testing (0.25 px steps), lab state |
| `scripts/mf-projects.mjs` | `node mf-projects.mjs <origin> <out.json> [shots-dir]`: project-page targets (`MV_HEADLESS=1` for headless) |
| `scripts/mf-project-nav.mjs` | `node mf-project-nav.mjs <origin> <out.json>`: the ways back, tapped on their touch-area edges |
| `scripts/mf-landscape.mjs` | `node mf-landscape.mjs <origin> <out.json> [shots-dir] [WxH … \| device]`: the landscape dock and sheet |
| `scripts/mf-isolation.mjs` | `node mf-isolation.mjs <out.json> [shots-dir]`: baseline (:3111) against changed build (:3110). `ISO_PROTO=base` measures run-to-run noise; `ISO_ONLY=` limits the cases |

**Setup:** as in `../mobile-prototype/scripts/mv-device.mjs`:

- `adb reverse tcp:3110 tcp:3110`;
- `adb forward tcp:9222 localabstract:chrome_devtools_remote`;
- one tab on the build.
