# M1.4W evidence: mobile tap-to-paint investigation

This folder backs [`../MOBILE-TAP-LATENCY-AUDIT.md`](../MOBILE-TAP-LATENCY-AUDIT.md).

**Conditions:**

- **Date:** 29 Nov 2026.
- **Phone:** POCO C85, Android 16, Chrome 157.0.8103.50, over USB. No device setting was changed.
- **Build:** the production build of `3aa5c96`, served by `next start` on the computer and reached through `adb reverse`.
- **One tab:** `localhost:3110/lab-v2`.
- **Interaction:** DevTools touch events into the phone's Chrome. That is automation, not a human finger.

**Not kept here:** raw traces. They were saved only in a temporary directory: tens of MB each, with process and thread details.

## Results (`results/`)

| File | What it holds |
|---|---|
| `tap-breakdown.json` | Twenty conditions, ten taps each. **Conditions:** interaction types, then experiments applied only through DevTools, each verified in the page before its taps and after removal. **Per tap, from the page:** Event Timing, the first DOM mutation, the cross-fade's start and end, and scene-image requests. **Per tap, from Chrome's trace:** the `EventLatency` stages of the `GESTURE_TAP`. **Per condition:** medians, p10 and p90. **Also:** inventories of the elements carrying `backdrop-filter`, `filter` and `box-shadow` |
| `gpu-detail.json` | A heavier trace (`viz`, `gpu`, `cc`) over five or three taps per condition: what runs in the GPU process during the first frame's draw window, and the renderer's raster and image-decode tasks before the frame's submission. The tracing inflates its timings, so only their composition is used |

## Scripts (`scripts/`)

Run them with Node 22 from this folder. Setup as in `../mobile-prototype/scripts/mv-device.mjs`:

- `adb reverse tcp:3110 tcp:3110`;
- `adb forward tcp:9222 localabstract:chrome_devtools_remote`;
- **exactly one** tab open on the build.

| File | Purpose |
|---|---|
| `mw-tap.mjs` | `node mw-tap.mjs <out.json> [trace-dir]`: the twenty conditions. `MW_TRIALS` sets the taps per condition (default 10) |
| `mw-gpu-detail.mjs` | `node mw-gpu-detail.mjs <out.json> [trace-dir]`: the draw-window composition |
| `mw-finger.mjs` | `node mw-finger.mjs <out.json> [count] [seconds]`: a passive recorder for human finger taps; nothing is injected. It refuses to start while more than one tab is open on port 3110. **Not yet used successfully** (report §2.3) |
