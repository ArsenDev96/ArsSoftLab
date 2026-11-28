# M1.4S.2 evidence: lossless background optimization experiment

This folder backs [`../BACKGROUND-OPTIMIZATION-EXPERIMENT.md`](../BACKGROUND-OPTIMIZATION-EXPERIMENT.md).

**Conditions:**

- Collected on 28 Nov 2026 on an idle machine: home computer with an RTX 4060, Chrome 158 headless.
- Two production servers (`next start`, HTTP/1.1, localhost) sharing one `public/` folder:
  - the `028d160` build (baseline);
  - an experimental build of the same commit with only `V2_ENVIRONMENT` changed.
- The experimental file, constant and build were temporary and have been removed.

**Not kept:** candidate images, screenshots, heatmaps, builds, browser profiles.

## Results (`results/`)

| File | What it holds |
|---|---|
| `c2pa.txt` | The original PNG's C2PA manifest (claim generator, actions) and the hard-binding check. Also confirms the optimised PNG candidate has no manifest |
| `candidates.json` | Each candidate: encoder settings, bytes, savings, dimensions, channels, alpha, ICC, SHA-256, encode time. Also the `sharp` and library versions |
| `pixel-verification.json` | Differing-pixel counts for every candidate: libvips, and Chrome (default colour, no colour conversion, `<img>`). Also Chrome decode times |
| `baseline.json`, `experiment.json` | First visits, 7 trials per network, in the compact form of `../first-visit/scripts/fv-measure.mjs` (baseline mode) |
| `analysis.md` | Milestone tables for baseline vs experiment (`scripts/bg-analyze.mjs`) |
| `reveal-baseline.json`, `reveal-experiment.json` | 5 trials each at 12 / 70. For each: background bytes received when the gate opened, whether the image was complete, and the screenshot difference between just after the fade and after completion |
| `visual.txt` | The 10-case resting A/B (with a baseline-vs-baseline noise pair), and the five station hover states |
| `regression-smoke.txt` | The M1.4P navigation suite (65 / 65) and AriMap project navigation (22 / 22) against the experimental build |
| `static-lite-prototype.txt` | `npm run static-lite:check` output while the prototype was in place |

## Scripts (`scripts/`)

Run them from this folder with Node 22. They reuse `../first-paint/scripts/cdp2.mjs`, `../first-visit/scripts/` and `../scene-cache/scripts/`.

| File | Purpose |
|---|---|
| `bg-c2pa.mjs` | `node bg-c2pa.mjs <file.png> …`. Decodes the C2PA manifest and recomputes the `c2pa.hash.data` binding. It does not verify signatures or certificates |
| `bg-encode.mjs` | `node bg-encode.mjs <source.png> <out-dir>`. The lossless candidates, written outside `public/` |
| `bg-verify.mjs` | `node bg-verify.mjs <original.png> <candidates-dir> <out.json>`. Pixel identity in libvips and Chrome (files served from a local HTTP server on port 3106) |
| `bg-analyze.mjs` | `node bg-analyze.mjs <baseline.json> <experiment.json>`. A trial counts as a fallback when the gate opened before every awaited file had decoded |
| `bg-reveal.mjs` | `node bg-reveal.mjs <url> 5 <out.json> <background-path> [shots-dir]` (from M1.4S.1's `fv-fallback.mjs`). In Git Bash, set `MSYS_NO_PATHCONV=1` so the path argument isn't rewritten |
| `bg-hover.mjs` | `node bg-hover.mjs <baseline-url> <experiment-url> <shots-dir>`. Station hover-state A/B |

The measurements themselves used `../first-visit/scripts/fv-measure.mjs <url> 7 <out.json> <net> baseline`, once per build and network.
