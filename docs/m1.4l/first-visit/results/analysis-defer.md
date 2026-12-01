
## 50 Mbps / 20 ms (n = 7)

| Milestone | Median [min–max] IQR (ms) |
|---|---|
| 2. First contentful paint | 204 [188–236] IQR 16 |
| 3. Resting-scene files ready (all files visible at rest: arrived and decoded) | 1080 [1056–1122] IQR 12 |
| 4. Scene first visible (gate opacity > 0) | 1379 [1352–1434] IQR 20 |
|    Gate opened (style inserted) | 1322 [1265–1356] IQR 23 |
| 5. Every gate-awaited file decoded | 1322 [1265–1356] IQR 23 |
| 6a. Gate fade complete (opacity 1) | 1579 [1552–1635] IQR 21 |
| 6b. Complete resting scene shown (max of 3 and 6a) | 1579 [1552–1635] IQR 21 |
| 7. Last scene request finished | 1376 [1327–1408] IQR 34 |

Fallback opened the gate: 0/7. Resting-scene element files not ready when it opened: median 0 files, 0 KB.
Missing at opening (trials): none
Last resting-scene file to be ready: {"/scene/v2/environment/lab-background.png":7}
Bytes finished before the resting scene was ready, median: rest 4564 KB, not needed at rest 0 KB

## 12 Mbps / 70 ms (n = 7)

| Milestone | Median [min–max] IQR (ms) |
|---|---|
| 2. First contentful paint | 336 [328–392] IQR 10 |
| 3. Resting-scene files ready (all files visible at rest: arrived and decoded) | 3795 [3679–3844] IQR 111 |
| 4. Scene first visible (gate opacity > 0) | 4291 [4280–4442] IQR 14 |
|    Gate opened (style inserted) | 4220 [4202–4371] IQR 21 |
| 5. Every gate-awaited file decoded | 4517 [4417–4581] IQR 121 |
| 6a. Gate fade complete (opacity 1) | 4492 [4481–4642] IQR 13 |
| 6b. Complete resting scene shown (max of 3 and 6a) | 4492 [4481–4642] IQR 13 |
| 7. Last scene request finished | 4717 [4618–4785] IQR 115 |

Fallback opened the gate: 7/7. Resting-scene element files not ready when it opened: median 0 files, 0 KB.
Missing at opening (trials): none
Last resting-scene file to be ready: {"/scene/v2/environment/lab-background.png":7}
Bytes finished before the resting scene was ready, median: rest 4564 KB, not needed at rest 0 KB

## Per file (medians; ms from navigation start)

| File | Class | Awaited | Initiator | Priority | KB | 50/20 start | 50/20 end | 50/20 ready | 12/70 start | 12/70 end | 12/70 ready |
|---|---|---|---|---|---|---|---|---|---|---|---|
| v2/m14i2/m14h4-floor-light.png | rest | yes | image | Medium / Low | 3 | 52 | 85 | 101 | 103 | 209 | 232 |
| v2/m14i2/m14h1-engineering-floor.png | rest | yes | image | Medium / Low | 28 | 52 | 132 | 189 | 103 | 355 | 365 |
| v2/m14h1/engineering-screen-mask.png | rest (css) |  | css | Low->High | 7 | 111 | 309 | 309 | 232 | 555 | 555 |
| activation/lines/creative-route-glow.png | rest (css) |  | css | Low->High | 6 | 118 | 489 | 489 | 242 | 568 | 568 |
| v2/m14h1/engineering-body-light.png | rest | yes | link | Low->High | 9 | 52 | 224 | 273 | 102 | 615 | 619 |
| activation/lines/engineering-route-glow.png | rest (css) |  | css | Low->High | 6 | 117 | 240 | 240 | 242 | 651 | 651 |
| activation/lines/educational-route-glow.png | rest (css) |  | css | Low->High | 1 | 117 | 493 | 493 | 241 | 661 | 661 |
| activation/lines/engineering-route-wide.png | rest (css) |  | css | Low->High | 8 | 117 | 553 | 553 | 242 | 712 | 712 |
| activation/lines/experience-route-wide.png | rest (css) |  | css | Low->High | 9 | 118 | 269 | 269 | 243 | 714 | 714 |
| v2/m14e/fg-steam.png | rest | yes | link | Low->High | 18 | 52 | 385 | 390 | 102 | 792 | 797 |
| v2/m14e1/playground-route-core.png | rest (css) |  | css | Low->High | 9 | 117 | 437 | 437 | 242 | 823 | 823 |
| v2/m14e1/playground-route-glow.png | rest (css) |  | css | Low->High | 10 | 117 | 385 | 385 | 242 | 902 | 902 |
| v2/m14h3/creative-sunrise.png | rest (css) |  | css | Low->High | 73 | 113 | 352 | 352 | 234 | 989 | 989 |
| v2/m14f/creative.png | rest | yes | link | Low->High | 141 | 52 | 383 | 390 | 102 | 995 | 1003 |
| v2/m14g/floor-mask.png | rest (css) |  | css | Low->High | 9 | 105 | 432 | 432 | 227 | 1120 | 1120 |
| activation/lines/creative-route.png | rest (css) |  | css | Low->High | 2 | 118 | 456 | 456 | 242 | 1131 | 1131 |
| v2/m14h1/engineering-body.png | rest | yes | link | Low->High | 82 | 52 | 246 | 273 | 102 | 1128 | 1135 |
| v2/m14e1/playground-strip-off.png | rest | yes | link | Low->High | 30 | 52 | 212 | 242 | 102 | 1176 | 1182 |
| activation/lines/experience-route-glow.png | rest (css) |  | css | Low->High | 7 | 118 | 318 | 318 | 243 | 1194 | 1194 |
| activation/lines/educational-route-wide.png | rest (css) |  | css | Low->High | 1 | 116 | 263 | 263 | 241 | 1211 | 1211 |
| v2/m14h2/educational-wave.png | rest (css) |  | css | Low->High | 58 | 108 | 383 | 383 | 229 | 1265 | 1265 |
| v2/m14e/hub-light.png | rest | yes | link | Low->High | 30 | 52 | 477 | 482 | 102 | 1272 | 1277 |
| activation/lines/creative-route-wide.png | rest (css) |  | css | Low->High | 8 | 117 | 349 | 349 | 242 | 1302 | 1302 |
| v2/m14h1/engineering-chart-light.png | rest | yes | link | Low->High | 16 | 52 | 508 | 513 | 102 | 1335 | 1339 |
| activation/lines/educational-route.png | rest (css) |  | css | Low->High | 1 | 117 | 255 | 255 | 241 | 1344 | 1344 |
| activation/lines/experience-route.png | rest (css) |  | css | Low->High | 2 | 118 | 323 | 323 | 243 | 1433 | 1433 |
| activation/lines/engineering-route.png | rest (css) |  | css | Low->High | 2 | 117 | 239 | 239 | 242 | 1435 | 1435 |
| v2/m14e/hub.png | rest | yes | link | Low->High | 69 | 52 | 520 | 527 | 102 | 1464 | 1468 |
| v2/m14e1/playground-route-wide.png | rest (css) |  | css | Low->High | 11 | 117 | 430 | 430 | 242 | 1523 | 1523 |
| v2/m14h4/experience-reveal.png | rest (css) |  | css | Low->High | 246 | 115 | 567 | 567 | 238 | 1584 | 1584 |
| v2/m14i2/m14h2-educational-floor.png | rest | yes | image | Low | 18 | 52 | 582 | 583 | 103 | 1867 | 1881 |
| v2/m14i2/m14h2-educational-floor-cyan.png | rest | yes | image | Low | 6 | 52 | 603 | 604 | 103 | 1945 | 1946 |
| v2/m14i2/m14j3-creative-floor-edge.png | rest | yes | image | Low | 2 | 52 | 636 | 638 | 103 | 1964 | 1965 |
| v2/m14i2/m14j3-creative-floor-rest.png | rest | yes | image | Low | 13 | 52 | 620 | 621 | 103 | 1966 | 1967 |
| v2/m14f/experience.png | rest | yes | link | Low->High | 183 | 52 | 651 | 658 | 102 | 2027 | 2034 |
| v2/m14i2/m14h3-creative-floor-top.png | rest | yes | image | Low | 10 | 52 | 651 | 653 | 103 | 2043 | 2044 |
| v2/m14i2/m14j4-experience-floor-edge.png | rest | yes | image | Low | 1 | 52 | 679 | 681 | 103 | 2106 | 2107 |
| v2/m14i2/m14j4-experience-floor-rest.png | rest | yes | image | Low | 25 | 52 | 677 | 678 | 103 | 2121 | 2123 |
| v2/m14i2/m14j4-experience-floor-lit-rest.png | rest | yes | image | Low | 24 | 52 | 684 | 685 | 103 | 2121 | 2123 |
| v2/m14i2/m14h4-experience-floor-top.png | rest | yes | image | Low | 12 | 52 | 686 | 688 | 103 | 2189 | 2190 |
| v2/m14i2/m14g1-playground-ring.png | rest | yes | image | Low | 3 | 52 | 688 | 689 | 103 | 2199 | 2202 |
| v2/m14i2/m14g1-playground-occlusion.png | rest | yes | image | Low | 5 | 52 | 709 | 710 | 103 | 2215 | 2216 |
| v2/m14i2/m14g1-playground-reflection.png | rest | yes | image | Low | 20 | 52 | 724 | 726 | 103 | 2249 | 2250 |
| v2/m14i2/m14g-contact.png | rest | yes | image | Low | 7 | 52 | 720 | 723 | 103 | 2268 | 2271 |
| v2/m14i2/m14h2-educational-orbit.png | rest | yes | image | Low | 9 | 53 | 754 | 757 | 106 | 2360 | 2361 |
| v2/stations/playground.png | rest | yes | link | Low->High | 630 | 52 | 653 | 663 | 102 | 2377 | 2387 |
| v2/m14i2/m14h2-educational-globe-light.png | rest | yes | image | Low | 31 | 53 | 777 | 778 | 106 | 2457 | 2458 |
| v2/m14i2/m14h2-educational-globe.png | rest | yes | image | Low | 55 | 53 | 760 | 762 | 106 | 2465 | 2467 |
| v2/m14i2/m14h2-educational-orbit-light.png | rest | yes | image | Low | 5 | 53 | 758 | 759 | 106 | 2465 | 2467 |
| v2/m14i2/m14h2-educational-body.png | rest | yes | image | Low | 101 | 53 | 781 | 783 | 106 | 2532 | 2533 |
| v2/m14i2/m14h2-educational-strip-floor.png | rest | yes | image | Low | 3 | 53 | 784 | 785 | 106 | 2534 | 2541 |
| v2/m14i2/m14h1-engineering-strip-floor.png | rest | yes | image | Low | 4 | 53 | 787 | 788 | 107 | 2559 | 2559 |
| v2/m14i2/m14h2-educational-strip-off.png | rest | yes | image | Low | 7 | 53 | 786 | 787 | 107 | 2559 | 2560 |
| v2/m14i2/m14h1-engineering-strip-off.png | rest | yes | image | Low | 5 | 53 | 810 | 811 | 107 | 2565 | 2567 |
| v2/m14i2/m14h1-engineering-screen-bars.png | rest | yes | image | Low | 2 | 53 | 809 | 811 | 107 | 2613 | 2614 |
| v2/m14i2/m14h1-engineering-chart.png | rest | yes | image | Low | 9 | 53 | 812 | 813 | 107 | 2656 | 2657 |
| v2/m14i2/m14j3-creative-light-edge.png | rest | yes | image | Low | 5 | 53 | 813 | 813 | 107 | 2657 | 2658 |
| v2/m14i2/m14h3-creative-strip-off.png | rest | yes | image | Low | 7 | 53 | 842 | 843 | 107 | 2660 | 2661 |
| v2/m14i2/m14j3-creative-light-spill.png | rest | yes | image | Low | 11 | 53 | 814 | 815 | 107 | 2672 | 2675 |
| v2/m14i2/m14j4-experience-light-spill.png | rest | yes | image | Low | 12 | 53 | 846 | 847 | 118 | 2764 | 2765 |
| v2/m14i2/m14j4-experience-light-edge.png | rest | yes | image | Low | 6 | 53 | 843 | 844 | 118 | 2764 | 2765 |
| v2/m14i2/m14h3-creative-standby.png | rest | yes | image | Low | 37 | 53 | 870 | 874 | 107 | 2764 | 2766 |
| v2/m14i2/m14h4-experience-strip-off.png | rest | yes | image | Low | 8 | 53 | 845 | 846 | 118 | 2767 | 2768 |
| v2/m14i2/m14h4-experience-standby.png | rest | yes | image | Low | 32 | 53 | 889 | 890 | 118 | 2811 | 2812 |
| v2/m14i2/m14e-fg-plant.png | rest | yes | image | Low | 33 | 53 | 893 | 896 | 119 | 2920 | 2922 |
| v2/m14i2/m14e-fg-table.png | rest | yes | image | Low | 86 | 53 | 916 | 918 | 119 | 3000 | 3001 |
| v2/environment/lab-background.png | rest | yes | link | Low->High | 2238 | 51 | 1065 | 1080 | 102 | 3781 | 3795 |
| v2/m14i2/m14g1-playground-ring-lit.png | interaction | yes | image | Low | 3 | 52 | 1111 | 1113 | 103 | 3876 | 3877 |
| v2/m14i2/m14g1-playground-reflection-lit.png | interaction | yes | image | Low | 6 | 52 | 1113 | 1114 | 103 | 3892 | 3894 |
| activation/core.png | interaction |  | link | Low->High | 20 | 48 | 1126 | 1127 | 100 | 3924 | 3925 |
| v2/m14f/experience-light.png | interaction | yes | link | Low->High | 22 | 52 | 1128 | 1134 | 103 | 3927 | 3932 |
| v2/m14g1/creative-light.png | interaction | yes | link | Low->High | 22 | 52 | 1126 | 1131 | 102 | 3928 | 3935 |
| v2/m14f1/engineering.png | interaction | yes | link | Low->High | 91 | 52 | 1144 | 1150 | 102 | 4030 | 4037 |
| v2/m14h2/educational-ring-core.png | interaction (css) |  | css | Low->High | 14 | 110 | 1164 | 1164 | 231 | 4060 | 4060 |
| v2/m14h1/engineering-chart.png | interaction (css) |  | css | Low->High | 16 | 112 | 1173 | 1173 | 233 | 4062 | 4062 |
| v2/m14h2/educational-crest.png | interaction (css) |  | css | Low->High | 84 | 110 | 1186 | 1186 | 231 | 4183 | 4183 |
| v2/m14i2/m14h2-educational-strip-light.png | interaction | yes | image | Low | 9 | 53 | 1220 | 1221 | 107 | 4185 | 4186 |
| v2/m14i2/m14f1-educational-light.png | interaction | yes | image | Low | 36 | 53 | 1228 | 1229 | 106 | 4263 | 4265 |
| v2/m14h2/educational-light.png | interaction (css) |  | css | Low->High | 104 | 110 | 1212 | 1212 | 231 | 4265 | 4265 |
| v2/m14i2/m14h2-educational-base.png | interaction | yes | image | Low | 15 | 53 | 1238 | 1238 | 107 | 4309 | 4310 |
| v2/m14i2/m14h1-engineering-strip-light.png | interaction | yes | image | Low | 6 | 53 | 1256 | 1257 | 107 | 4355 | 4358 |
| v2/m14i2/m14j3-creative-fill-off.png | interaction | yes | image | Low | 1 | 53 | 1272 | 1273 | 107 | 4387 | 4387 |
| v2/m14i2/m14j3-creative-fill.png | interaction | yes | image | Low | 12 | 53 | 1267 | 1268 | 107 | 4387 | 4388 |
| v2/m14i2/m14h2-educational-flare.png | interaction | yes | image | Low | 49 | 53 | 1274 | 1277 | 107 | 4402 | 4403 |
| v2/m14h3/creative-crest.png | interaction (css) |  | css | Low->High | 141 | 113 | 1254 | 1254 | 235 | 4417 | 4417 |
| v2/m14i2/m14f1-educational.png | interaction | yes | image | Low | 130 | 53 | 1269 | 1271 | 106 | 4433 | 4436 |
| v2/m14i2/m14h3-creative-strip-light.png | interaction | yes | image | Low | 7 | 53 | 1288 | 1288 | 107 | 4448 | 4449 |
| v2/m14i2/m14h3-creative-warm.png | interaction | yes | image | Low | 7 | 53 | 1289 | 1292 | 107 | 4481 | 4482 |
| v2/m14i2/m14h4-experience-strip-light.png | interaction | yes | image | Low | 8 | 53 | 1313 | 1316 | 118 | 4497 | 4499 |
| v2/m14i2/m14h3-creative-highlights.png | interaction | yes | image | Low | 25 | 53 | 1299 | 1300 | 107 | 4512 | 4514 |
| v2/m14i2/m14j3-creative-books.png | interaction | yes | image | Low | 2 | 53 | 1316 | 1319 | 118 | 4515 | 4516 |
| v2/m14i2/m14j3-creative-steam.png | interaction | yes | image | Low | 8 | 53 | 1319 | 1321 | 118 | 4516 | 4517 |
| v2/m14h3/creative-glints.png | interaction (css) |  | css | Low | 43 | 114 | 1337 | 1337 | 235 | 4560 | 4560 |
| v2/m14h4/experience-light.png | interaction (css) |  | css | Low | 216 | 115 | 1376 | 1376 | 238 | 4717 | 4717 |
