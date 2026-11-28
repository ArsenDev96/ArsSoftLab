
## 50 Mbps / 20 ms (baseline n = 7, experiment n = 7)

| Measure | Baseline (PNG) | Experiment (lossless WebP) | Median change |
|---|---|---|---|
| First contentful paint | 188 [180–212] IQR 8 | 196 [172–252] IQR 8 | +8 |
| Background download complete | 1338 [1309–1482] IQR 55 | 1108 [1084–1285] IQR 42 | -230 |
| Background decode() resolved | 1351 [1323–1495] IQR 55 | 1142 [1121–1324] IQR 40 | -209 |
|   decode lag after last byte | 13 [13–14] IQR 1 | 36 [34–39] IQR 3 | +23 |
| Gate opened (style inserted) | 1351 [1324–1495] IQR 55 | 1244 [1172–1324] IQR 38 | -107 |
| Scene first visible (opacity > 0) | 1405 [1378–1552] IQR 62 | 1306 [1238–1385] IQR 40 | -99 |
| All gate files decoded | 1351 [1323–1495] IQR 55 | 1244 [1172–1324] IQR 37 | -107 |
| Resting-scene files ready | 1351 [1323–1495] IQR 55 | 1244 [1172–1324] IQR 37 | -107 |
| Gate fade complete (opacity 1) | 1605 [1577–1752] IQR 62 | 1506 [1435–1585] IQR 43 | -99 |
| Complete resting scene first visible (opacity > 0, every resting file ready) | 1405 [1378–1552] IQR 62 | 1306 [1238–1385] IQR 40 | -99 |
| Complete resting scene fully shown (opacity 1, every resting file ready) | 1605 [1577–1752] IQR 62 | 1506 [1435–1585] IQR 43 | -99 |
| Last scene request finished | 1338 [1309–1482] IQR 55 | 1279 [1218–1306] IQR 48 | -59 |
| Scene bytes transferred (KB) | 5659 [5659–5659] IQR 0 | 5096 [5096–5096] IQR 0 | -563 |
| Gate opened by the 4 s fallback (before every awaited file had decoded) | 0/7 | 0/7 | |
| Normal openings: gate-open time (the fallback fires at ≈ 4.2 s) | 1351 [1324–1495] IQR 55 | 1244 [1172–1324] IQR 38 | |
| Background not yet decoded when the gate opened | 0/7 | 0/7 | |
| Background bytes (transfer) | 2291246 | 1714118 | -577128 |
| Scene requests / console errors | 94 / 0 | 94 / 0 | |

## 12 Mbps / 70 ms (baseline n = 7, experiment n = 7)

| Measure | Baseline (PNG) | Experiment (lossless WebP) | Median change |
|---|---|---|---|
| First contentful paint | 320 [316–336] IQR 14 | 320 [300–352] IQR 6 | 0 |
| Background download complete | 4551 [4443–4689] IQR 61 | 4013 [3951–4115] IQR 55 | -538 |
| Background decode() resolved | 4556 [4449–4705] IQR 61 | 4052 [3988–4152] IQR 54 | -504 |
|   decode lag after last byte | 5 [4–16] IQR 1 | 37 [36–40] IQR 2 | +32 |
| Gate opened (style inserted) | 4218 [4202–4233] IQR 9 | 4074 [3989–4152] IQR 60 | -144 |
| Scene first visible (opacity > 0) | 4284 [4274–4300] IQR 10 | 4127 [4053–4234] IQR 68 | -157 |
| All gate files decoded | 4556 [4449–4705] IQR 61 | 4074 [3989–4152] IQR 60 | -482 |
| Resting-scene files ready | 4556 [4449–4705] IQR 61 | 4074 [3989–4152] IQR 60 | -482 |
| Gate fade complete (opacity 1) | 4507 [4482–4515] IQR 17 | 4331 [4257–4434] IQR 69 | -176 |
| Complete resting scene first visible (opacity > 0, every resting file ready) | 4556 [4449–4705] IQR 61 | 4127 [4053–4234] IQR 68 | -429 |
| Complete resting scene fully shown (opacity 1, every resting file ready) | 4556 [4503–4705] IQR 59 | 4331 [4257–4434] IQR 69 | -225 |
| Last scene request finished | 4551 [4443–4689] IQR 61 | 4174 [4118–4254] IQR 90 | -377 |
| Scene bytes transferred (KB) | 5659 [5659–5659] IQR 0 | 5096 [5096–5096] IQR 0 | -563 |
| Gate opened by the 4 s fallback (before every awaited file had decoded) | 7/7 | 0/7 | |
| Normal openings: gate-open time (the fallback fires at ≈ 4.2 s) | — | 4074 [3989–4152] IQR 60 | |
| Background not yet decoded when the gate opened | 7/7 | 0/7 | |
| Background bytes (transfer) | 2291246 | 1714118 | -577128 |
| Scene requests / console errors | 94 / 0 | 94 / 0 | |

Background URL: baseline /scene/v2/environment/lab-background.png; experiment /scene/v2/environment/lab-background.m14s2-lossless.webp
