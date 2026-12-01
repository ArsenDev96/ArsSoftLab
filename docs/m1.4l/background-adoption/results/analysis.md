# M1.4S.3 first visits: baseline (028d160, PNG) vs adoption build (<picture>, WebP)

Set 1, idle machine (baseline.json vs adoption.json). "Experiment" in the column headers is the adoption build.

## 50 Mbps / 20 ms (baseline n = 7, experiment n = 7)

| Measure | Baseline (PNG) | Experiment (lossless WebP) | Median change |
|---|---|---|---|
| First contentful paint | 188 [172–188] IQR 6 | 184 [168–196] IQR 20 | -4 |
| Background download complete | 1305 [1277–1565] IQR 37 | 1088 [1061–1395] IQR 167 | -217 |
| Background decode() resolved | 1318 [1292–1579] IQR 37 | 1125 [1096–1431] IQR 166 | -193 |
|   decode lag after last byte | 14 [13–15] IQR 1 | 36 [35–41] IQR 2 | +22 |
| Gate opened (style inserted) | 1318 [1292–1579] IQR 36 | 1221 [1109–1518] IQR 180 | -97 |
| Scene first visible (opacity > 0) | 1371 [1345–1633] IQR 34 | 1285 [1167–1581] IQR 181 | -86 |
| All gate files decoded | 1318 [1292–1579] IQR 37 | 1221 [1109–1518] IQR 180 | -97 |
| Resting-scene files ready | 1318 [1292–1579] IQR 37 | 1221 [1109–1518] IQR 180 | -97 |
| Gate fade complete (opacity 1) | 1571 [1544–1832] IQR 34 | 1486 [1368–1781] IQR 186 | -85 |
| Complete resting scene first visible (opacity > 0, every resting file ready) | 1371 [1345–1633] IQR 34 | 1285 [1167–1581] IQR 181 | -86 |
| Complete resting scene fully shown (opacity 1, every resting file ready) | 1571 [1544–1832] IQR 34 | 1486 [1368–1781] IQR 186 | -85 |
| Last scene request finished | 1305 [1277–1565] IQR 27 | 1238 [1134–1561] IQR 173 | -67 |
| Scene bytes transferred (KB) | 5659 [5659–5659] IQR 0 | 5096 [5096–5096] IQR 0 | -563 |
| Gate opened by the 4 s fallback (before every awaited file had decoded) | 0/7 | 0/7 | |
| Normal openings: gate-open time (the fallback fires at ≈ 4.2 s) | 1318 [1292–1579] IQR 36 | 1221 [1109–1518] IQR 180 | |
| Background not yet decoded when the gate opened | 0/7 | 0/7 | |
| Background bytes (transfer) | 2291246 | 1714118 | -577128 |
| Scene requests / console errors | 94 / 0 | 94 / 0 | |

## 12 Mbps / 70 ms (baseline n = 7, experiment n = 7)

| Measure | Baseline (PNG) | Experiment (lossless WebP) | Median change |
|---|---|---|---|
| First contentful paint | 324 [308–336] IQR 20 | 316 [312–328] IQR 10 | -8 |
| Background download complete | 4536 [4443–4673] IQR 75 | 3943 [3893–4121] IQR 54 | -593 |
| Background decode() resolved | 4541 [4447–4689] IQR 75 | 3980 [3928–4157] IQR 55 | -561 |
|   decode lag after last byte | 4 [3–16] IQR 2 | 36 [34–37] IQR 2 | +32 |
| Gate opened (style inserted) | 4218 [4196–4233] IQR 20 | 4028 [3942–4204] IQR 69 | -190 |
| Scene first visible (opacity > 0) | 4272 [4258–4289] IQR 15 | 4110 [3997–4255] IQR 70 | -162 |
| All gate files decoded | 4541 [4447–4689] IQR 75 | 4028 [3941–4253] IQR 69 | -513 |
| Resting-scene files ready | 4541 [4447–4689] IQR 75 | 4028 [3941–4253] IQR 69 | -513 |
| Gate fade complete (opacity 1) | 4482 [4460–4515] IQR 30 | 4309 [4197–4456] IQR 73 | -173 |
| Complete resting scene first visible (opacity > 0, every resting file ready) | 4541 [4447–4689] IQR 75 | 4110 [3997–4255] IQR 70 | -431 |
| Complete resting scene fully shown (opacity 1, every resting file ready) | 4541 [4478–4689] IQR 55 | 4309 [4197–4456] IQR 73 | -232 |
| Last scene request finished | 4536 [4443–4673] IQR 75 | 4160 [4021–4388] IQR 96 | -376 |
| Scene bytes transferred (KB) | 5659 [5659–5659] IQR 0 | 5096 [5096–5096] IQR 0 | -563 |
| Gate opened by the 4 s fallback (before every awaited file had decoded) | 7/7 | 1/7 | |
| Normal openings: gate-open time (the fallback fires at ≈ 4.2 s) | — | 4028 [3942–4086] IQR 60 | |
| Background not yet decoded when the gate opened | 7/7 | 0/7 | |
| Background bytes (transfer) | 2291246 | 1714118 | -577128 |
| Scene requests / console errors | 94 / 0 | 94 / 0 | |

Background URL: baseline /scene/v2/environment/lab-background.png; experiment /scene/v2/environment/lab-background.webp

# Replicate, under load (baseline.json vs adoption-replicate.json, 12 / 70 only)
## 12 Mbps / 70 ms (baseline n = 7, experiment n = 7)

| Measure | Baseline (PNG) | Experiment (lossless WebP) | Median change |
|---|---|---|---|
| First contentful paint | 324 [308–336] IQR 20 | 340 [336–768] IQR 2 | +16 |
| Background download complete | 4536 [4443–4673] IQR 75 | 4056 [3794–4175] IQR 118 | -480 |
| Background decode() resolved | 4541 [4447–4689] IQR 75 | 4093 [3832–4213] IQR 119 | -448 |
|   decode lag after last byte | 4 [3–16] IQR 2 | 38 [37–41] IQR 1 | +34 |
| Gate opened (style inserted) | 4218 [4196–4233] IQR 20 | 4150 [4019–4755] IQR 109 | -68 |
| Scene first visible (opacity > 0) | 4272 [4258–4289] IQR 15 | 4203 [4071–4849] IQR 124 | -69 |
| All gate files decoded | 4541 [4447–4689] IQR 75 | 4150 [4019–5116] IQR 109 | -391 |
| Resting-scene files ready | 4541 [4447–4689] IQR 75 | 4150 [4019–5116] IQR 109 | -391 |
| Gate fade complete (opacity 1) | 4482 [4460–4515] IQR 30 | 4403 [4271–5049] IQR 124 | -79 |
| Complete resting scene first visible (opacity > 0, every resting file ready) | 4541 [4447–4689] IQR 75 | 4203 [4071–5116] IQR 124 | -338 |
| Complete resting scene fully shown (opacity 1, every resting file ready) | 4541 [4478–4689] IQR 55 | 4403 [4271–5116] IQR 124 | -138 |
| Last scene request finished | 4536 [4443–4673] IQR 75 | 4210 [4125–5242] IQR 91 | -326 |
| Scene bytes transferred (KB) | 5659 [5659–5659] IQR 0 | 5096 [5096–5096] IQR 0 | -563 |
| Gate opened by the 4 s fallback (before every awaited file had decoded) | 7/7 | 1/7 | |
| Normal openings: gate-open time (the fallback fires at ≈ 4.2 s) | — | 4122 [4019–4213] IQR 87 | |
| Background not yet decoded when the gate opened | 7/7 | 0/7 | |
| Background bytes (transfer) | 2291246 | 1714118 | -577128 |
| Scene requests / console errors | 94 / 0 | 94 / 0 | |

Background URL: baseline /scene/v2/environment/lab-background.png; experiment /scene/v2/environment/lab-background.webp

Replicate trial 2 started with FCP 768 ms (others 308–344 ms): the renderer ran about 450 ms late from the start, and the gate's fallback timer, which starts with the inline script, fired at 4755 ms.
