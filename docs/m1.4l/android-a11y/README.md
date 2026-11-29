# M1.4Y evidence: Android accessibility validation

This folder backs [`../ANDROID-ACCESSIBILITY-VALIDATION.md`](../ANDROID-ACCESSIBILITY-VALIDATION.md).

**Conditions:**

- **Date:** 29 Nov 2026.
- **Phone:** POCO C85, Android 16, Chrome 157.0.8103.50, over USB.
- **Build:** the production build of `707f679`, served on `127.0.0.1` only and reached through `adb reverse`; one Chrome tab.
- **Not real assistive-technology use:** every result here is automated, through Chrome DevTools on the phone. The accessibility tree, the measurements, simulated keys and DevTools touch events are none of them TalkBack, a human keyboard user or a finger.
- **Device settings:** the owner changed them by hand. ADB was refused every change (§2 of the report).

**Not kept here:** screenshots, and an earlier settings dump (it contained unrelated personal device data).

| File | What it holds |
|---|---|
| `results/a11y-default.json` | **Settings:** default (font scale 1.0, animations on, no accessibility service). **Five states:** rest, Engineering, Engineering + SQLOrbit, Educational + AriMap, menu. **Per state:** Chrome's accessibility tree (compacted) and its findings, the visible interactive targets (size, hit-test, overlaps), the layout checks (clipping, the sheet's fit and Back to Lab) and the page environment. **Keyboard:** the simulated keyboard sequence. **Caveat:** the `clipped` lists in this run include the visually hidden helpers (`.sr-only`); the script excludes them now |
| `results/reduced-motion.json` | Android "Remove animations" on, with Chrome restarted. Chrome's report, the transitions applied, and the views and running animations every 50 ms for 600 ms after each selection. Project, menu, Back to Lab, browser Back and Forward |
| `results/smoke.json` | The brief's functional smoke test, console errors, project-page targets, and the landscape Cinematic/Lite controls (viewport emulation on the phone) |

| Script | Purpose |
|---|---|
| `scripts/mz-a11y.mjs` | `node mz-a11y.mjs <out.json> [label] [shots-dir]`: accessibility tree, targets, layout, simulated keyboard |
| `scripts/mz-motion.mjs` | `node mz-motion.mjs <out.json>`: reduced-motion behaviour (run after the setting is on and Chrome restarted) |
| `scripts/mz-smoke.mjs` | `node mz-smoke.mjs <out.json>`: smoke test and extra target measurements |

**Setup:** as in `../mobile-prototype/scripts/mv-device.mjs`: `adb reverse tcp:3110 tcp:3110`, `adb forward tcp:9222 localabstract:chrome_devtools_remote`, one tab on the build.
