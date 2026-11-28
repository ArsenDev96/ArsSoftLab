# M1.4S.3 interleaved A/B, 12 Mbps / 70 ms, under load (a game using about 1.2 CPU cores and the GPU)

Three rounds; in each, baseline then the M1.4S.2 configuration then adoption, each with 3 first visits (fv-measure.mjs) and 3 reveal probes (bg-reveal.mjs; ad-reveal.mjs for adoption). Pooled by scripts/ad-ab.mjs.

| Measure (12 Mbps / 70 ms, median [min–max]) | Baseline (PNG, 028d160) | M1.4S.2 configuration (plain <img>, WebP) | Adoption (<picture>, WebP + PNG fallback) |
|---|---|---|---|
| First-visit trials | 9 | 9 | 9 |
| First contentful paint (ms) | 340 [308–360] | 352 [332–504] | 348 [308–524] |
| Background request sent (ms) | 102 [85–109] | 100 [88–115] | 102 [88–191] |
| Background request position among scene requests | 2 [2–2] | 2 [2–3] | 2 [2–5] |
| Background download complete (ms) | 4612 [4444–6728] | 4150 [3944–4366] | 4072 [3951–4674] |
| Gate opened (ms) | 4222 [4203–4233] | 4193 [3986–4241] | 4113 [4046–4232] |
| Complete resting scene first visible (ms) | 4616 [4448–6746] | 4267 [4064–4376] | 4248 [4121–4724] |
| Complete resting scene fully shown (ms) | 4616 [4474–6746] | 4467 [4264–4535] | 4448 [4322–4724] |
| Gate opened by the 4 s fallback | 9/9 | 2/9 | 2/9 |
| Background not decoded when the gate opened | 9/9 | 2/9 | 2/9 |
| Any resting file not ready when the gate opened | 9/9 | 2/9 | 2/9 |
| Background requests per visit | 1 | 1 | 1 |
| Reveal-probe trials | 9 | 9 | 9 |
| Reveal probe: gate opened (ms) | 4225 [4199–4239] | 4236 [4034–4258] | 4223 [4034–4327] |
| Reveal probe: % of background received at opening | 74 [46–79] | 95 [89–100] | 98 [60–100] |
| Reveal probe: background complete at opening | 0/9 | 4/9 | 4/9 |
| Reveal probe: visible incomplete band | 9/9 | 1/9 | 2/9 |
