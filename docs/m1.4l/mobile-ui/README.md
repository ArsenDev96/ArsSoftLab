# M1.4X evidence: mobile UI rendering-cost experiment

This folder backs [`../MOBILE-UI-RENDERING-EXPERIMENT.md`](../MOBILE-UI-RENDERING-EXPERIMENT.md).

**Conditions:**

- **Date:** 29 Nov 2026.
- **Phone:** POCO C85, Android 16, Chrome 157.0.8103.50, over USB. No device setting was changed.
- **Chrome:** the phone's other two tabs were closed with the owner's permission. One tab only.
- **Method:** M1.4W's, the same per-tap records. In the page: Event Timing. In Chrome's own trace: `EventLatency` from a light trace.
- **Interaction:** DevTools touch events, which are automation, not a finger.
- **Experiments:** applied only as stylesheets injected through DevTools, and verified in the page before each block.
- **Source change:** one, added after the experiments. Candidate A in `app/globals.css`, verified with the build and adopted after the owner's finger check (report §11).
- **Finger check:** a manual pass/fail check. It produced no timing data; every timing here comes from automated touches.

**Not kept here:** screenshots and raw traces (local only).

## Results (`results/`)

| File | What it holds |
|---|---|
| `attribution.json` | Eleven single-effect removals (diagnostic), each between fresh baselines; 7 baselines; 10 taps per block; lab → station |
| `candidates.json` | Candidates A, A′, B and C, each twice, between fresh baselines |
| `repeat.json` | A and A′ twice more each |
| `i-labToEngineering.json`, `i-engineeringToPlayground.json`, `i-backToLab.json`, `i-headerMenu.json`, `i-projectSelect.json` | A and A′ on the brief's other interactions, between fresh baselines |
| `smooth.json` | `MX_FRAMES=1`: `requestAnimationFrame` intervals for 700 ms after the tap (transition smoothness), baseline against A and A′ |
| `memory.json` | GPU-process PSS and graphics after five stations: baseline, A and A′; three rotated rounds, settled |
| `visual.json` | Device captures of four states compared pixel for pixel by region: baseline against a second baseline, A, A′ and C |
| `built.json` | After A was applied in the source: the build against A undone by an injected rule, three times |
| `visual-built.json` | The same states: the build against A undone |
| `navigation-phone.json` | M1.4V's 40 functional checks on the phone, on the build with A. The menu's contact address is redacted |
| `markup.txt`, `desktop-isolation.json` | M1.4V's desktop and homepage isolation: the build with A (port 3110) against the unchanged `3aa5c96` (port 3111) |
| `desktop-noise-1024.txt` | The one desktop case that differed, re-captured (one round completed) |
| **Final verification** (report §11.3): `final.json` | One pair on the final build (plan `final`): the build, the rule undone, the build |
| `visual-final.json` | Four states, the final build against the rule undone |
| `navigation-final.json` | The 40 functional checks on the phone, final build |
| `markup-final.txt`, `desktop-isolation-final.json` | Desktop and homepage isolation, final build against `3aa5c96` |

## Scripts (`scripts/`)

**Setup:** as in `../mobile-prototype/scripts/mv-device.mjs`, with exactly one tab open on the build.

| File | Purpose |
|---|---|
| `mx-lib.mjs` | M1.4W's tap measurement as a library: tracing, per-tap records, the interactions, stats, memory |
| `mx-plans.mjs` | The test stylesheets and their in-page verification: attribution, candidates and the checks after the change |
| `mx-cost.mjs` | `node mx-cost.mjs <plan> <out.json>`: blocks of taps in the order B X X B …, each X compared with its neighbouring baselines. `MX_TRIALS` sets taps per block (default 10); `MX_FRAMES=1` adds frame intervals |
| `mx-visual.mjs` | `node mx-visual.mjs <plan> <out.json> <shots-dir>`: the device captures and their region diffs |
| `mx-memory.mjs` | `node mx-memory.mjs <out.json> [rounds]`: settled GPU-process memory |
