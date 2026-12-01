# M1.4S.2: lossless background optimization experiment (28 Nov 2026)

**Scope:** an isolated experiment on branch `feat/lab-v2` at `028d160`, following [`FIRST-VISIT-SCENE-AUDIT.md`](FIRST-VISIT-SCENE-AUDIT.md) (candidate C).

- **Left as it was:** the original PNG, the generators and the tracked files. The prototype was temporary and has been removed.
- **Evidence:** [`background-experiment/`](background-experiment/README.md).

**Measurement conditions:** the same as M1.4S.1.

- **Machine:** home computer with an RTX 4060, idle (9–24 % background CPU).
- **Browser:** Chrome 158 headless, 1648 × 928.
- **Servers:** two production servers side by side, `next start` on localhost (HTTP/1.1), sharing the same `public/` folder:
  - **baseline:** the committed `028d160` build;
  - **experiment:** the same commit with only `V2_ENVIRONMENT` pointing at the candidate.
- **Browser state:** one warmed Chrome per cell, HTTP cache cleared and a new renderer for every trial.
- **Networks:** 50 Mbps / 20 ms and 12 Mbps / 70 ms, 7 trials per build and network, run baseline then experiment for each network.
- Synthetic results, not predictions of real traffic.

## Summary

- **A pixel-identical replacement exists.** Lossless WebP (libwebp 1.6.0 through `sharp`, effort 6) is **1,713,818 bytes**: **577,128 bytes (25.2 %) smaller** than the 2,290,946-byte PNG.
  - **Zero differing pixels**, decoded by libvips and by Chrome in three ways.
  - Same 1672 × 941 RGB, no alpha, no colour profile.
- **At 12 Mbps / 70 ms it removes the broken reveal:**
  - the gate opened by its own condition in **7 / 7** trials (baseline: 7 / 7 by the 4 s fallback);
  - the background was never incomplete when the gate opened (baseline: 7 / 7 incomplete);
  - the band check found no band in 5 / 5 trials (baseline: band caught in 2 / 5, background incomplete at opening in 5 / 5).
- **Timing at 12 Mbps:** the complete scene first appears **429 ms earlier** (4.56 → 4.13 s). It is fully faded in **225 ms earlier** (4.56 → 4.33 s).
  - That second figure is below the 300 ms criterion. The gate's 240 ms fade now starts after the background has arrived, instead of overlapping its last 0.3 s as the fallback did.
- **Timing at 50 Mbps:** the scene appears about 0.1 s earlier (gate −107 ms, fully shown −99 ms), with no regression.
- **Thin margin:** normal openings at 12 Mbps land at 3.99–4.15 s, against a fallback at about 4.20–4.23 s, so about 50–240 ms to spare. A slightly slower connection would bring the fallback back, though with far less of the background missing.
- **Cost 1, provenance:** the candidate loses the image's **C2PA content credentials**. They are valid on the original (its hard binding matches), and no available tool can carry them to a derivative. That needs owner approval.
- **Cost 2, compatibility:** WebP needs Safari 14 or later (macOS 11 or later). The scene has no PNG fallback, so an older Safari would show the scene without its background.
- **Recommendation: revise, not adopt yet.** Technically sound and visually exact, but adoption waits on three owner decisions (§12).

## 1. Original asset

| Property | Value |
|---|---|
| Path | `public/scene/v2/environment/lab-background.png` |
| SHA-256 | `a51718f6b118dc796715c2b73174ffb1c7dd7fce517af3863a52a11163d1c4fe` (unchanged at the end of the experiment) |
| Size | 2,290,946 bytes |
| Dimensions | 1672 × 941 |
| Pixel format | PNG colour type 2 (RGB), 8 bits per channel, not interlaced |
| Alpha | none (3 channels, fully opaque) |
| Colour metadata | none: no `gAMA`, `iCCP`, `sRGB` or `cHRM` chunk. Browsers treat it as sRGB |
| Chunks | `IHDR`, `caBX` (23,654 bytes, C2PA), one `IDAT` (2,267,223 bytes), `IEND` |
| Runtime reference | `V2_ENVIRONMENT` in `components/lab/scene-v2-data.ts`, drawn by `SceneV2` as the plate's first `<img data-gate>` |
| Generator inputs | `scripts/m14e-extract.py`, `m14f-extract.py`, `m14h1-engineering.py`, `m14h2-educational.py`, `m14h3-creative.py`, `m14h4-experience.py`; also `v2-fit.py`, which writes the constant |
| Static Lite | Watched as artwork (every file under `public/scene/v2`). Drawn by the layered Lite scene that the bake captures (`/lab-v2?render=lite&lite=layered`). `scene-v2-data.ts` is a watched code source |

## 2. C2PA provenance findings

The tool is `scripts/bg-c2pa.mjs`, which decodes the JUMBF and CBOR structures and recomputes the hash; output in `results/c2pa.txt`. No C2PA validator (such as `c2patool`) is installed, and none was installed.

**What the manifest records:**

| Field | Value |
|---|---|
| Claim generator | "OpenAI Media Service API" (c2pa-rs 0.79.2, spec 2.2.0), `dc:title` `image.png` |
| Actions | `c2pa.created` by ChatGPT (`gpt-image`), source type `trainedAlgorithmicMedia`, 2026-11-22 08:51:31 UTC; `c2pa.converted`; `c2pa.watermarked.unbound` |
| Signer certificate | "OpenAI Media Service", OpenAI OpCo, LLC, issued by SSL.com C2PA ICA R1; RFC 3161 timestamp from the OpenAI TSA |
| Hard binding | `c2pa.hash.data`, SHA-256 over the whole file except bytes 33–23,698 (the `caBX` chunk) |

**Verified here:** the recomputed data hash **matches** the hash in the signed claim, so the repository file is byte-for-byte what was signed.

**Not verified:** the COSE signature, the certificate chain, revocation and the timestamp, because no validator is available.

**What a derivative can keep:**

- **Every re-encode changes the bound bytes.** That includes an optimised PNG: its `IDAT` data differs.
- **Copying the `caBX` chunk would not preserve the credentials.** It would fail validation, and presenting it as valid would be misleading. It was not done.
- **Re-issuing credentials** would mean signing a new manifest with a C2PA signing identity that the project controls, listing the original as an ingredient. No such identity or tool is available, so it is out of scope.
- **The pixels themselves are kept.** The claim records an unbound watermark, and a pixel-identical derivative carries whatever watermark is in the pixels unchanged. Whether a provenance service can recover the manifest from it is unverified; it should not be relied on.

| Candidate | C2PA |
|---|---|
| Original PNG (unchanged, still in the repository) | Present; hard binding matches |
| Every candidate below | **None:** `sharp` strips metadata; the WebP holds a single `VP8L` chunk, and neither it nor the AVIF has any `c2pa` or `jumb` data |

## 3. Candidates and encoding settings

Encoder: `sharp` 0.35.5, already installed with `next`, built with libvips 8.18.7, libwebp 1.6.0, libpng 1.6.58, zlib-ng 2.3.3 and aom 3.15.1. Script: `scripts/bg-encode.mjs`. Files were written to a scratch folder outside `public/` and are not kept.

| Candidate | Format | Settings | Encode time |
|---|---|---|---|
| `png-c9-adaptive` | PNG | `compressionLevel 9, adaptiveFiltering, effort 10, palette false` | 1.9 s |
| `png-c9-nofilter` | PNG | `compressionLevel 9, no adaptive filtering, palette false` | 0.2 s |
| `webp-lossless-e4` | WebP (VP8L) | `lossless, nearLossless false, exact, quality 100, effort 4` | 2.0 s |
| **`webp-lossless-e6`** | **WebP (VP8L)** | **`lossless, nearLossless false, exact, quality 100, effort 6`** | 19.4 s |
| `avif-lossless-e9` | AVIF | `lossless, effort 9, 4:4:4` | 12.7 s |

All settings are lossless: no quantisation, palette, near-lossless, resizing or colour conversion.

## 4. File sizes

| Candidate | Bytes | Saved | Saved % | Meets 200 KB? | Approaches 450 KB? |
|---|---|---|---|---|---|
| Original PNG | 2,290,946 | — | — | — | — |
| `png-c9-adaptive` | 2,187,717 | 103,229 | 4.5 % | no | no |
| `png-c9-nofilter` | 3,423,315 | −1,132,369 | −49.4 % | no | no |
| `webp-lossless-e4` | 1,751,252 | 539,694 | 23.6 % | yes | yes |
| **`webp-lossless-e6`** | **1,713,818** | **577,128** | **25.2 %** | yes | **yes** |
| `avif-lossless-e9` | 1,931,826 | 359,120 | 15.7 % | yes | no |

`webp-lossless-e6` was prototyped: the smallest valid file, and the only format with broad support among the large savers. AVIF is both larger and slower to decode (§6).

## 5. Pixel verification

Script `scripts/bg-verify.mjs`; output `results/pixel-verification.json`.

**Two decoders, every pixel compared:**

- **libvips:** each file decoded to RGBA and compared byte for byte with the original.
- **Chrome 158:** each file decoded three ways and read back from a canvas:
  - `createImageBitmap` with default colour handling;
  - `createImageBitmap` with `colorSpaceConversion: "none"`;
  - as an `<img>` element.

| Candidate | Size | libvips: differing pixels | Chrome default | Chrome no conversion | Chrome `<img>` |
|---|---|---|---|---|---|
| `png-c9-adaptive` | 1672 × 941 | **0** | **0** | **0** | **0** |
| `png-c9-nofilter` | 1672 × 941 | **0** | **0** | **0** | **0** |
| `webp-lossless-e4` | 1672 × 941 | **0** | **0** | **0** | **0** |
| `webp-lossless-e6` | 1672 × 941 | **0** | **0** | **0** | **0** |
| `avif-lossless-e9` | 1672 × 941 | **0** | **0** | **0** | **0** |

**Other properties:**

- **Same image data:** same dimensions, no alpha introduced (every alpha value 255), no resampling or cropping.
- **No colour-profile change.** Neither the original nor the candidates carry a colour profile or gamma chunk, so the browser treats every file as sRGB. The default and no-conversion decodes agree.
- **One harmless addition:** the optimised PNG gains a `pHYs` (72 dpi) chunk, which doesn't affect rendering.

**In the running page:** captured at the same states on both builds, the scene is pixel-identical apart from the known capture noise (§9).

## 6. Browser decode results

**Isolated decode in Chrome** (`createImageBitmap` of the whole file, warm):

| File | Decode time |
|---|---|
| PNG | 14 ms |
| WebP (lossless) | 32–33 ms |
| AVIF (lossless) | 74 ms |

**In the page**, the `decode()` that the gate waits for resolves after the last byte:

| Build | 50 / 20 | 12 / 70 |
|---|---|---|
| PNG | 13 ms | 5 ms |
| WebP | 36 ms | 37 ms |

- **Why the WebP is slower here:** the PNG is decoded progressively while it downloads, the WebP mostly once it has arrived.
- **What it costs:** about 25–30 ms against a 538 ms earlier download at 12 Mbps. It stays within the < 50 ms limit set in M1.4S.1.

## 7. Controlled baseline measurements

The baseline reproduces M1.4S.1 (`results/baseline.json`). Medians at 12 Mbps / 70 ms, M1.4S.1 first:

| Measure | M1.4S.1 | This run |
|---|---|---|
| FCP | 332 ms | 320 ms |
| Gate opened | 4224 ms, fallback 7 / 7 | 4218 ms, fallback 7 / 7 |
| Background complete | 4537 ms | 4551 ms |
| Complete resting scene | 4542 ms | 4556 ms |

At 50 Mbps / 20 ms the gate opened at 1351 ms (M1.4S.1: 1361 ms).

## 8. Experimental performance measurements

Median [min–max] and IQR in ms from navigation start, 7 trials per cell. Script: `scripts/bg-analyze.mjs`; full table in `results/analysis.md`.

**12 Mbps / 70 ms**

| Measure | Baseline (PNG) | Experiment (WebP) | Change |
|---|---|---|---|
| First contentful paint | 320 [316–336] | 320 [300–352] | 0 |
| Background download complete | 4551 [4443–4689] | 4013 [3951–4115] | **−538** |
| Background `decode()` resolved | 4556 [4449–4705] | 4052 [3988–4152] | −504 |
| Gate opened | 4218 [4202–4233] (fallback) | 4074 [3989–4152] (condition) | −144 |
| Scene first visible (opacity > 0) | 4284 [4274–4300] | 4127 [4053–4234] | −157 |
| All gate files decoded / resting files ready | 4556 [4449–4705] | 4074 [3989–4152] | −482 |
| Gate fade complete | 4507 [4482–4515] | 4331 [4257–4434] | −176 |
| **Complete resting scene first visible** | 4556 [4449–4705] | 4127 [4053–4234] | **−429** |
| **Complete resting scene fully shown** (M1.4S.1 step 6) | 4556 [4503–4705] | 4331 [4257–4434] | **−225** |
| Last scene request finished | 4551 [4443–4689] | 4174 [4118–4254] | −377 |
| Gate opened by the fallback | **7 / 7** | **0 / 7** | |
| Background incomplete when the gate opened | 7 / 7 | 0 / 7 | |
| Scene bytes transferred | 5,659 KB | 5,096 KB | −563 KB |
| Scene requests / console errors | 94 / 0 | 94 / 0 | |

**50 Mbps / 20 ms**

| Measure | Baseline | Experiment | Change |
|---|---|---|---|
| First contentful paint | 188 [180–212] | 196 [172–252] | +8 (noise; IQR 8) |
| Background download complete | 1338 | 1108 | −230 |
| Gate opened (condition, both) | 1351 [1324–1495] | 1244 [1172–1324] | −107 |
| Complete resting scene fully shown | 1605 [1577–1752] | 1506 [1435–1585] | −99 |
| Fallback | 0 / 7 | 0 / 7 | |
| Scene requests / console errors | 94 / 0 | 94 / 0 | |

**Why 12 Mbps gains less than predicted:** the gain in "fully shown" (−225 ms) is smaller than the gain in the background's arrival (−538 ms). In the baseline the fallback opens the gate early, so the 240 ms fade runs while the background is still arriving. In the experiment the gate waits for the complete background and then fades. M1.4S.1's per-100 KB estimate holds for the download (−538 ms for 577 KB, about 93 ms per 100 KB), but the fade now follows it instead of overlapping.

## 9. Loading-gate and incomplete-scene findings

**Band check** (`scripts/bg-reveal.mjs`, 5 trials per build at 12 / 70; `results/reveal-*.json`). It compares a screenshot taken 270 ms after the gate opens with one taken after everything has arrived.

| Build | Gate opened | Background received at opening | `<img>` complete at opening | Band visible after the fade |
|---|---|---|---|---|
| Baseline | 4.20–4.24 s | 1.76–2.00 MB of 2.29 (77–87 %) | 0 / 5 | **2 / 5**: the bottom 201–212 rows, from row 716–727. In the other 3 the background finished within the 270 ms |
| Experiment | 3.96–4.14 s | 1.71 of 1.71 MB (100 %) | 5 / 5 | **0 / 5** |

Together with the 7-trial run, that makes 12 of 12 normal openings with a complete background for the experiment, and 12 of 12 incomplete fallback openings for the baseline.

**Visual regression** (`results/visual.txt`, the M1.4P resting captures and layout fingerprints):

| Comparison | Result |
|---|---|
| Baseline vs experiment, 10 resting cases (`/` at 1648 and 1920 and with Experience; Cinematic at 1648 and 1920 and with Experience; Lite at rest and with Experience; mobile 390 × 844 at rest and with Experience) | Fingerprints identical in 10 / 10. Pixels identical (max delta 0) in 9 / 10. Cinematic + Experience differs by 7,630 px, max 47 |
| Baseline vs baseline (noise check) | Exactly the same Cinematic + Experience difference: 7,630 px, max 47 |
| Station hover states (reduced motion, frozen), baseline vs experiment | **max delta 0** for all five stations |

**Functional checks on the experimental build** (`results/regression-smoke.txt`), no console errors:

- the M1.4P navigation suite: **65 / 65**. It covers Cinematic and Lite stations, deep links, Back / Forward, homepage isolation, the mobile dock, the landscape-phone menu and console checks;
- AriMap project navigation: **22 / 22**.

**Other checks:**

- **Cache-header scope:** the WebP under `/scene/v2/` received `Cache-Control: public, max-age=86400`, as `image/webp`.
- **Homepage and Lite:** neither references the background on either build.

## 10. Static Lite impact

**Output while the prototype was in place** (`results/static-lite-prototype.txt`):

```
Lite's static images may be stale:
  source changed: components/lab/scene-v2-data.ts
  new source: public/scene/v2/environment/lab-background.m14s2-lossless.webp
```

**Why each line appears:**

- **`source changed`:** `scene-v2-data.ts` is reachable from `SceneV2.tsx`, one of the check's entry modules, so changing the constant changes its hash.
- **`new source`:** every file under `public/scene/v2` is watched as artwork.

**Would a re-bake change anything?**

- The bake captures `/lab-v2?render=lite&lite=layered`, which draws `V2_ENVIRONMENT`. The decoded pixels are identical, so a re-bake **should** produce identical Lite images.
- That wasn't verified: no re-bake was done, as instructed.
- Adopting would mean re-baking, comparing the result pixel for pixel with the current Lite images, and only then re-recording the manifest.

**Effect on the Lite page itself:** none. It loads only its own six baked WebP files, which didn't change.

**After clean-up:** the constant is restored and the prototype file removed. `npm run static-lite:check` reports current (6 images, 196 sources, baked at `63fb64f`), and `npm run typecheck` passes.

## 11. Browser compatibility risks

**Lossless WebP support:**

| Browser | Supported |
|---|---|
| Chrome / Edge | since 2014 / 2018 |
| Firefox | 65 and later (2019) |
| Safari | 14 and later, on macOS 11 (Big Sur) or later and iOS 14 or later |

**Where it would break:**

- The background is a plain `<img src>` with no format fallback. An older Safari, such as Safari 13 or Safari on macOS 10.15 and earlier, couldn't decode it.
- The gate treats a failed load as done and opens, so those visitors would see the scene **without its background**.
- Avoiding that would need a `<picture>` element with a PNG fallback, or server content negotiation. Both are code or deployment changes beyond this experiment.

**Measured here:** only Chrome. Firefox and Safari draw the scene's crops from full-frame fallbacks (M1.4S.1 §8), but the background itself is the same `<img>` in every browser.

## 12. Recommendation: revise (not adopt yet)

**What succeeded:**

- the original PNG is unchanged;
- no generator changed;
- the candidate used a new URL;
- decoded browser pixels match exactly;
- there's no visual, layout or hover-state regression and no new loading error;
- the gate opens normally at 12 Mbps (7 / 7 and 5 / 5);
- the incomplete-background band is gone.

**What is open:**

1. **The timing criterion (8) depends on the definition.** The complete scene *first appears* 429 ms earlier, but is *fully faded in* only 225 ms earlier, below the required 300 ms. Either accept "first appears" as the measure, or accept a 225 ms gain. Reaching 300 ms on "fully shown" would need changes outside this experiment's scope (the fade or the loading order).
2. **Provenance.** The delivered image would carry no C2PA credentials, while the original PNG keeps them in the repository. Choose one:
   - accept serving an uncredentialed but pixel-identical derivative;
   - re-issue credentials for the derivative with a signing identity the project controls (new tooling);
   - keep serving the credentialed PNG.
3. **Legacy Safari.** Choose one:
   - accept that Safari before 14 or macOS before 11 shows the scene without its background;
   - add a PNG fallback through `<picture>` (a small code change to `SceneV2`);
   - keep the PNG.

**If all three are approved, adoption is small:**

- **Code and files:** publish the WebP at a permanent new name, for example `public/scene/v2/environment/lab-background.webp`, and change the one constant. The PNG stays for the generators.
- **Static Lite:** re-bake, compare pixel for pixel, then re-record the manifest.
- **Verification:**
  - the Git invalidation check shows one `A` and no `M`;
  - the 7-trial measurement is repeated on the final build.

**Margin caveat:** the 12 Mbps gain holds with only about 50–240 ms to spare before the fallback. On slower connections the fallback would fire again, but the background would be much closer to complete.

**AVIF and optimised PNG:** both rejected. AVIF saves less (359 KB) and decodes in 74 ms; the optimised PNG saves only 103 KB, below the 200 KB threshold.

## 13. Files changed and untracked artifacts

**Tracked files:** none changed (`git diff` empty).

**Temporary prototype (all removed):**

- the experimental WebP (`public/scene/v2/environment/lab-background.m14s2-lossless.webp`);
- the one-line `V2_ENVIRONMENT` change, restored from backup;
- `tsconfig.json` and `next-env.d.ts`, restored after the separate build;
- the experimental build folder (`.visual-m14s2-exp`, Git-ignored), deleted.

**Original checks after clean-up:**

- the background's SHA-256, size and modification time are unchanged;
- `git diff 028d160 -- scripts/` is empty: no generator changed.

**Not kept:** the candidate images, screenshots, heatmaps, builds and browser profiles. They stayed in a scratch folder outside the repository.

**Untracked in the repository:**

- `docs/m1.4l/BACKGROUND-OPTIMIZATION-EXPERIMENT.md` (this report);
- `docs/m1.4l/background-experiment/` (results and scripts);
- `docs/m1.4l/FIRST-VISIT-SCENE-AUDIT.md` and `docs/m1.4l/first-visit/` (M1.4S.1, unchanged by this experiment).

Nothing is committed or pushed.
