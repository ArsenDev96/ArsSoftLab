# M1.4U evidence: mobile station experience on a physical Android phone

This folder backs [`../MOBILE-STATION-EXPERIENCE-AUDIT.md`](../MOBILE-STATION-EXPERIENCE-AUDIT.md).

**Conditions:**

- Collected on 28 Nov 2026.
- **Phone:** POCO C85 (Android 16, Chrome 157), connected over USB.
- **Server:** the production build of `cfe3505`, served by `next start` on the computer and reached through `adb reverse`.
- **Interaction:** DevTools touch events into the phone's Chrome. That is automation, not human touch.

**Not kept:** screenshots, screen captures and preview crops; no traces were possible.

## Results (`results/`)

| File | What it holds |
|---|---|
| `phone.json` | Two full passes, Cinematic then Lite. For each:<ul><li>cold load (scene requests and bytes, FCP, gate);</li><li>memory of the renderer and GPU processes;</li><li>idle CPU with and without the frame probe;</li><li>for each of the five stations tapped in the dock: transition and steady-state windows (CPU of renderer, GPU and browser processes; rAF frame cadence; long animation frames; animations at 0.4 s and in steady state, with whether each station is on screen); tap-to-paint; what is in view.</li></ul> |
| `phone-navigation.json` | 29 automated navigation checks on the phone. The menu's contact address is redacted |
| `station-hotspots.json` | Each station's hotspot outline box in scene px (read at scene scale 1) |
| `station-frames.json` | The candidate portrait framings used for the previews and size estimates |

## Scripts (`scripts/`)

Run them with Node 22 from this folder after the setup in `ms-device.mjs` (port mappings and opening the tab).

| File | Purpose |
|---|---|
| `ms-device.mjs` | DevTools client for the phone's Chrome (attaches only to the `localhost:3110` tab), ADB helpers |
| `ms-phone.mjs` | `node ms-phone.mjs <out.json> [shots-dir] [runs]`. The performance passes |
| `ms-nav.mjs` | `node ms-nav.mjs <out.json>`. The navigation checks |
