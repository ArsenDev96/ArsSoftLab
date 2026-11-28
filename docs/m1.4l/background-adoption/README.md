# M1.4S.3 evidence: lossless background adoption

This folder backs [`../BACKGROUND-OPTIMIZATION-ADOPTION.md`](../BACKGROUND-OPTIMIZATION-ADOPTION.md).

**Conditions:**

- Collected on 28 Nov 2026 on the home computer (RTX 4060), Chrome 158 headless.
- Production servers (`next start`, HTTP/1.1, localhost), all serving the same `public/` folder:
  - the `028d160` build (baseline, PNG);
  - the adoption build (the working tree: `<picture>`, WebP with PNG fallback);
  - for the interleaved A/B only, a temporary rebuild of M1.4S.2's configuration (plain `<img>` pointing at the WebP). Its source edits were reverted right after the build and checked by hash.
- Static Lite captures came from the development server already running for this project (`next dev`, port 3000).
- **Load:** the first measurement set (`baseline.json`, `adoption.json`) ran on an idle machine. A game started at 20:50 and kept about 1.2 CPU cores and the GPU busy for everything after it: `adoption-replicate.json`, the reveal probes and the interleaved A/B. That is why the A/B runs all three builds, alternating, under the same load.

**Not kept:** captures, candidate bake images, screenshots, builds, browser profiles.

## Results (`results/`)

| File | What it holds |
|---|---|
| `asset.json` | The production WebP: encoder settings and library versions, bytes, SHA-256, dimensions, channels, alpha, ICC/EXIF/XMP, RIFF chunk list, decoded-RGBA comparison with the PNG, and the hash comparison with M1.4S.2's candidate |
| `pixel-verification.json` | Pixel identity of the file as placed in `public/`: libvips, and Chrome (default colour, no colour conversion, `<img>`), with decode times. The PNG row is a self-check |
| `c2pa-check.txt` | The original PNG's C2PA manifest and its hard-binding check, after the change; the WebP's chunk list (no manifest) |
| `static-lite-comparison.json` | Every Static Lite capture compared with the six approved images: the PNG controls (GPU and software compositing, with and without the warm-up pass) and the WebP runs |
| `static-lite-check-before.txt`, `static-lite-check-after.txt` | `npm run static-lite:check` before and after `check.mjs --write` |
| `production-markup.txt` | The served `/lab-v2` markup on both builds: the image preloads in `<head>`, the environment markup, and the response headers of both background files and a Static Lite file |
| `baseline.json`, `adoption.json` | First visits, 7 trials per build at 12 / 70 and 50 / 20, idle machine (`fv-measure.mjs`, baseline mode) |
| `adoption-replicate.json` | 7 more adoption trials at 12 / 70, under load |
| `analysis.md` | `bg-analyze.mjs` tables for the two sets above |
| `reveal-adoption.json`, `reveal-adoption-2.json`, `reveal-baseline-now.json` | Reveal probes at 12 / 70, 5 trials each, under load |
| `ab/` | The interleaved A/B: three rounds × three builds × (3 first visits + 3 reveal probes) at 12 / 70, under load; `ab.md` pools them |
| `compat.json` | `ad-compat.mjs`: supported, simulated-unsupported and client-navigation cases |
| `visual.txt`, `regression.txt` | Resting and hover A/B against the baseline, navigation and project-page suites, mobile dock |
| `final/` | M1.4S.4's focused checks on the final `npm run build`:<ul><li>`production.txt`: headers, served PNG hash, markup;</li><li>`compat.json`: as above;</li><li>`visual.txt`: resting and hover checks against M1.4S.3's baseline captures;</li><li>`regression.txt`: the navigation and project-page suites;</li><li>`static-lite.json`: one `sl-capture.mjs` / `sl-compare.mjs` run.</li></ul> |

## Scripts (`scripts/`)

Run them from this folder with Node 22. They reuse `../first-paint/scripts/cdp2.mjs`, `../first-visit/scripts/`, `../background-experiment/scripts/` and `../../../scripts/visual/cdp.mjs`.

| File | Purpose |
|---|---|
| `ad-produce.mjs` | `node ad-produce.mjs <original.png> <out.webp> <out.json> [<reference.webp>]`. Encodes the WebP with M1.4S.2's setting and checks it with libvips |
| `sl-capture.mjs` | `node sl-capture.mjs <captures-dir> [--gpu] [--no-warmup]`. The layered Lite scene captured like `scripts/static-lite/bake.mjs`, software-composited and with a warm-up pass (reasons in the file). Needs `next dev` |
| `sl-compare.mjs` | `node sl-compare.mjs <captures-dir> [candidates-dir]`. `bake.py`'s pixel computation in Node, compared with the six approved images. Writes nothing to `public/` or the manifest |
| `ad-reveal.mjs` | `../background-experiment/scripts/bg-reveal.mjs` adapted to the `<picture>` markup (it follows `currentSrc`). In Git Bash, set `MSYS_NO_PATHCONV=1` |
| `ad-ab.mjs` | `node ad-ab.mjs <dir>`. Pools the interleaved A/B |
| `ad-compat.mjs` | `node ad-compat.mjs <base-url> <out.json> [shots-dir]`. Which file is fetched and shown, gate timing, errors; the unsupported-format case rewrites the WebP `type` in the served HTML |
