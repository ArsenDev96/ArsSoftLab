# M1.4S.1 evidence: Cinematic first-visit scene delivery

This folder backs [`../FIRST-VISIT-SCENE-AUDIT.md`](../FIRST-VISIT-SCENE-AUDIT.md).

**Conditions:**

- Collected on 28 Nov 2026 on an idle machine: home computer with an RTX 4060, Chrome 158 headless, 1648 × 928.
- Production build of `028d160` served by `next start` (HTTP/1.1, localhost).
- One Chrome per network profile, warmed by one unthrottled visit. HTTP cache cleared and a new renderer for every trial.
- DevTools network emulation at 50 Mbps / 20 ms and 12 Mbps / 70 ms.

**Not kept:** screenshots, traces, browser profiles, builds, server logs.

## Results (`results/`)

| File | What it holds |
|---|---|
| `classification.json` | Every `<img>` / `<image>` drawing a `/scene/` file (desktop and mobile). For each: whether the gate awaits it, its layer, its effective opacity and on-screen area at rest, with each station hovered (desktop) and with each station selected |
| `css-classes.json` | The 27 files drawn through CSS (backgrounds and masks): visible at rest, and which stations' hover shows them |
| `sets.json` | The 27 files not visible at rest, used by the `defer` emulation |
| `waterfall.json` | Baseline first visits, 7 trials per network. For each scene file:<ul><li>discovery, request sent, first byte and end (Resource Timing);</li><li>size;</li><li>Chrome's initial and final priority;</li><li>initiator;</li><li>load event, and `decode()` time where the gate decodes it.</li></ul>Per trial: FCP, gate timings, console errors (none), and the non-scene resources |
| `waterfall-control.json`, `waterfall-defer.json` | The same with DevTools request interception: released at once (`control`), or the non-resting files held until the background has finished (`defer`, a test-only emulation of ideal ordering) |
| `analysis.md`, `analysis-control.md`, `analysis-defer.md` | Milestone tables (median [min–max] IQR), what was missing when the gate opened, and the per-file median waterfall |
| `fallback.json` | 3 trials at 12 / 70. For each: how much of the background had arrived when the fallback opened the gate, and the screenshot difference between just after the fade and after completion |

## Scripts (`scripts/`)

Run them from this folder with Node 22 against a production server (`npm run build`, then `npm run start`). They use the launcher in `../../first-paint/scripts/cdp2.mjs`.

| File | Purpose |
|---|---|
| `fv-classify.mjs` | `node fv-classify.mjs <url> ../results/classification.json`. Element visibility at rest, on hover and when selected |
| `fv-css.mjs` | `node fv-css.mjs <url> ../results/css-classes.json`. CSS-drawn files |
| `fv-table.mjs` | The per-file classes from `classification.json` (also a module used by the scripts below). `node fv-table.mjs ../results/classification.json [desktop\|mobile]` |
| `fv-sets.mjs` | `node fv-sets.mjs ../results/classification.json ../results/css-classes.json ../results/sets.json` |
| `fv-measure.mjs` | `node fv-measure.mjs <url> 7 <out.json> 50-20,12-70 [baseline\|control\|defer]` |
| `fv-compact.mjs` | The compact result form that `fv-measure.mjs` writes. It can also be run on older output |
| `fv-analyze.mjs` | `node fv-analyze.mjs <waterfall.json> ../results/classification.json ../results/css-classes.json` |
| `fv-fallback.mjs` | `node fv-fallback.mjs <url> 3 ../results/fallback.json [shots-dir]`. Screenshots are written only to a directory you give |
