
## 50 Mbps / 20 ms (n = 7)

| Milestone | Median [min–max] IQR (ms) |
|---|---|
| 2. First contentful paint | 212 [184–276] IQR 30 |
| 3. Resting-scene files ready (all files visible at rest: arrived and decoded) | 1361 [1333–1441] IQR 81 |
| 4. Scene first visible (gate opacity > 0) | 1433 [1392–1508] IQR 71 |
|    Gate opened (style inserted) | 1361 [1333–1441] IQR 80 |
| 5. Every gate-awaited file decoded | 1361 [1333–1441] IQR 81 |
| 6a. Gate fade complete (opacity 1) | 1633 [1592–1708] IQR 70 |
| 6b. Complete resting scene shown (max of 3 and 6a) | 1633 [1592–1708] IQR 70 |
| 7. Last scene request finished | 1347 [1317–1426] IQR 80 |

Fallback opened the gate: 0/7. Resting-scene element files not ready when it opened: median 0 files, 0 KB.
Missing at opening (trials): none
Last resting-scene file to be ready: {"/scene/v2/environment/lab-background.png":7}
Bytes finished before the resting scene was ready, median: rest 4564 KB, not needed at rest 1096 KB

## 12 Mbps / 70 ms (n = 7)

| Milestone | Median [min–max] IQR (ms) |
|---|---|
| 2. First contentful paint | 332 [316–348] IQR 10 |
| 3. Resting-scene files ready (all files visible at rest: arrived and decoded) | 4542 [4501–4710] IQR 106 |
| 4. Scene first visible (gate opacity > 0) | 4296 [4276–4409] IQR 25 |
|    Gate opened (style inserted) | 4224 [4215–4243] IQR 8 |
| 5. Every gate-awaited file decoded | 4542 [4501–4710] IQR 106 |
| 6a. Gate fade complete (opacity 1) | 4496 [4477–4656] IQR 26 |
| 6b. Complete resting scene shown (max of 3 and 6a) | 4542 [4501–4710] IQR 113 |
| 7. Last scene request finished | 4537 [4498–4687] IQR 103 |

Fallback opened the gate: 7/7. Resting-scene element files not ready when it opened: median 1 files, 2238 KB.
Missing at opening (trials): v2/environment/lab-background.png ×7
Last resting-scene file to be ready: {"/scene/v2/environment/lab-background.png":7}
Bytes finished before the resting scene was ready, median: rest 4564 KB, not needed at rest 1096 KB

## Per file (medians; ms from navigation start)

| File | Class | Awaited | Initiator | Priority | KB | 50/20 start | 50/20 end | 50/20 ready | 12/70 start | 12/70 end | 12/70 ready |
|---|---|---|---|---|---|---|---|---|---|---|---|
| v2/m14i2/m14h4-floor-light.png | rest | yes | image | Medium | 3 | 65 | 92 | 117 | 100 | 190 | 226 |
| activation/core.png | interaction |  | link | Low | 20 | 60 | 102 | 117 | 98 | 225 | 245 |
| v2/m14i2/m14h1-engineering-floor.png | rest | yes | image | Medium | 28 | 65 | 117 | 181 | 100 | 284 | 308 |
| v2/m14e1/playground-strip-off.png | rest | yes | link | Low->High / Low | 30 | 64 | 150 | 188 | 99 | 391 | 395 |
| v2/m14h1/engineering-body-light.png | rest | yes | link | Low->High / Low | 9 | 64 | 150 | 192 | 99 | 403 | 408 |
| v2/m14h1/engineering-body.png | rest | yes | link | Low->High | 82 | 64 | 199 | 213 | 99 | 575 | 579 |
| v2/m14f1/engineering.png | interaction | yes | link | Low->High | 91 | 64 | 223 | 233 | 99 | 638 | 643 |
| v2/m14h1/engineering-screen-mask.png | rest (css) |  | css | Low->High | 7 | 126 | 309 | 309 | 235 | 732 | 732 |
| v2/m14e1/playground-route-wide.png | rest (css) |  | css | Low->High | 11 | 134 | 443 | 443 | 241 | 748 | 748 |
| v2/m14f/experience-light.png | interaction | yes | link | Low->High | 22 | 65 | 276 | 280 | 100 | 764 | 767 |
| v2/m14e/fg-steam.png | rest | yes | link | Low->High | 18 | 65 | 305 | 309 | 100 | 843 | 849 |
| v2/m14h2/educational-wave.png | rest (css) |  | css | Low->High | 58 | 123 | 350 | 350 | 232 | 919 | 919 |
| activation/lines/creative-route.png | rest (css) |  | css | Low->High | 2 | 135 | 428 | 428 | 241 | 1201 | 1201 |
| v2/m14h2/educational-crest.png | interaction (css) |  | css | Low->High | 84 | 125 | 433 | 433 | 234 | 1256 | 1256 |
| v2/m14f/creative.png | rest | yes | link | Low->High | 141 | 64 | 400 | 407 | 99 | 1261 | 1266 |
| v2/m14h3/creative-sunrise.png | rest (css) |  | css | Low->High | 73 | 129 | 434 | 434 | 238 | 1282 | 1282 |
| activation/lines/experience-route.png | rest (css) |  | css | Low->High | 2 | 136 | 432 | 432 | 241 | 1329 | 1329 |
| v2/m14h2/educational-ring-core.png | interaction (css) |  | css | Low->High | 14 | 125 | 458 | 458 | 234 | 1341 | 1341 |
| activation/lines/educational-route.png | rest (css) |  | css | Low->High | 1 | 133 | 489 | 489 | 241 | 1356 | 1356 |
| activation/lines/creative-route-glow.png | rest (css) |  | css | Low->High | 6 | 135 | 475 | 475 | 241 | 1364 | 1364 |
| activation/lines/experience-route-glow.png | rest (css) |  | css | Low->High | 7 | 135 | 507 | 507 | 241 | 1413 | 1413 |
| activation/lines/engineering-route.png | rest (css) |  | css | Low->High | 2 | 134 | 632 | 632 | 241 | 1434 | 1434 |
| v2/m14g/floor-mask.png | rest (css) |  | css | Low->High | 9 | 121 | 557 | 557 | 229 | 1437 | 1437 |
| v2/m14e1/playground-route-core.png | rest (css) |  | css | Low->High | 9 | 135 | 552 | 552 | 241 | 1438 | 1438 |
| activation/lines/educational-route-wide.png | rest (css) |  | css | Low->High | 1 | 133 | 536 | 536 | 240 | 1497 | 1497 |
| v2/m14h3/creative-crest.png | interaction (css) |  | css | Low->High | 141 | 129 | 740 | 740 | 238 | 1508 | 1508 |
| activation/lines/creative-route-wide.png | rest (css) |  | css | Low->High | 8 | 135 | 493 | 493 | 241 | 1546 | 1546 |
| v2/m14e1/playground-route-glow.png | rest (css) |  | css | Low->High | 10 | 134 | 601 | 601 | 241 | 1575 | 1575 |
| activation/lines/educational-route-glow.png | rest (css) |  | css | Low->High | 1 | 133 | 544 | 544 | 240 | 1578 | 1578 |
| activation/lines/experience-route-wide.png | rest (css) |  | css | Low->High | 9 | 135 | 572 | 572 | 241 | 1603 | 1603 |
| v2/m14e/hub-light.png | rest | yes | link | Low->High | 30 | 64 | 414 | 419 | 99 | 1691 | 1696 |
| v2/m14h1/engineering-chart-light.png | rest | yes | link | Low->High | 16 | 64 | 196 | 202 | 99 | 1699 | 1701 |
| v2/m14h4/experience-reveal.png | rest (css) |  | css | Low->High | 246 | 130 | 542 | 542 | 239 | 1727 | 1727 |
| v2/m14g1/creative-light.png | interaction | yes | link | Low->High | 22 | 65 | 602 | 608 | 100 | 1861 | 1866 |
| v2/m14e/hub.png | rest | yes | link | Low->High | 69 | 64 | 242 | 250 | 99 | 1948 | 1954 |
| v2/m14h2/educational-light.png | interaction (css) |  | css | Low->High | 104 | 125 | 633 | 633 | 234 | 1978 | 1978 |
| activation/lines/engineering-route-wide.png | rest (css) |  | css | Low->High | 8 | 134 | 505 | 505 | 241 | 2105 | 2105 |
| activation/lines/engineering-route-glow.png | rest (css) |  | css | Low->High | 6 | 134 | 477 | 477 | 241 | 2168 | 2168 |
| v2/stations/playground.png | rest | yes | link | Low->High | 630 | 64 | 650 | 664 | 99 | 2183 | 2193 |
| v2/m14h1/engineering-chart.png | interaction (css) |  | css | Low->High | 16 | 128 | 617 | 617 | 237 | 2209 | 2209 |
| v2/m14f/experience.png | rest | yes | link | Low->High | 183 | 65 | 743 | 749 | 100 | 2388 | 2393 |
| v2/m14i2/m14h2-educational-floor-cyan.png | rest | yes | image | Low | 6 | 65 | 820 | 851 | 100 | 2573 | 2583 |
| v2/m14i2/m14h2-educational-floor.png | rest | yes | image | Low | 18 | 65 | 805 | 808 | 100 | 2577 | 2586 |
| v2/m14i2/m14j3-creative-floor-rest.png | rest | yes | image | Low | 13 | 65 | 837 | 854 | 100 | 2603 | 2604 |
| v2/m14i2/m14j3-creative-floor-edge.png | rest | yes | image | Low | 2 | 65 | 835 | 861 | 100 | 2629 | 2635 |
| v2/m14i2/m14h3-creative-floor-top.png | rest | yes | image | Low | 10 | 65 | 841 | 861 | 100 | 2663 | 2664 |
| v2/m14i2/m14j4-experience-floor-edge.png | rest | yes | image | Low | 1 | 65 | 862 | 882 | 100 | 2698 | 2699 |
| v2/m14i2/m14j4-experience-floor-rest.png | rest | yes | image | Low | 25 | 65 | 853 | 875 | 100 | 2713 | 2714 |
| v2/m14i2/m14j4-experience-floor-lit-rest.png | rest | yes | image | Low | 24 | 65 | 860 | 875 | 100 | 2713 | 2715 |
| v2/m14i2/m14h4-experience-floor-top.png | rest | yes | image | Low | 12 | 65 | 880 | 891 | 100 | 2729 | 2729 |
| v2/m14i2/m14g1-playground-ring.png | rest | yes | image | Low | 3 | 66 | 867 | 882 | 100 | 2753 | 2754 |
| v2/m14i2/m14g1-playground-ring-lit.png | interaction | yes | image | Low | 3 | 66 | 882 | 891 | 100 | 2792 | 2793 |
| v2/m14i2/m14g1-playground-occlusion.png | rest | yes | image | Low | 5 | 66 | 885 | 897 | 100 | 2807 | 2808 |
| v2/m14i2/m14g1-playground-reflection-lit.png | interaction | yes | image | Low | 6 | 66 | 896 | 897 | 100 | 2838 | 2839 |
| v2/m14i2/m14g1-playground-reflection.png | rest | yes | image | Low | 20 | 66 | 898 | 899 | 100 | 2853 | 2854 |
| v2/m14i2/m14g-contact.png | rest | yes | image | Low | 7 | 66 | 927 | 930 | 100 | 2855 | 2858 |
| v2/m14i2/m14h2-educational-orbit.png | rest | yes | image | Low | 9 | 66 | 943 | 945 | 100 | 2962 | 2963 |
| v2/m14i2/m14h2-educational-globe.png | rest | yes | image | Low | 55 | 66 | 960 | 962 | 100 | 3070 | 3072 |
| v2/m14i2/m14f1-educational-light.png | interaction | yes | image | Low | 36 | 66 | 990 | 992 | 100 | 3071 | 3072 |
| v2/m14i2/m14h2-educational-globe-light.png | rest | yes | image | Low | 31 | 66 | 1007 | 1009 | 100 | 3149 | 3151 |
| v2/m14i2/m14h2-educational-orbit-light.png | rest | yes | image | Low | 5 | 66 | 992 | 993 | 100 | 3165 | 3166 |
| v2/m14i2/m14h2-educational-strip-floor.png | rest | yes | image | Low | 3 | 66 | 1023 | 1024 | 100 | 3165 | 3166 |
| v2/m14i2/m14h2-educational-body.png | rest | yes | image | Low | 101 | 66 | 1005 | 1006 | 100 | 3185 | 3187 |
| v2/m14i2/m14h2-educational-strip-off.png | rest | yes | image | Low | 7 | 66 | 1025 | 1026 | 101 | 3244 | 3245 |
| v2/m14i2/m14h2-educational-strip-light.png | interaction | yes | image | Low | 9 | 66 | 1032 | 1033 | 101 | 3275 | 3276 |
| v2/m14i2/m14f1-educational.png | interaction | yes | image | Low | 130 | 66 | 1029 | 1031 | 100 | 3280 | 3282 |
| v2/m14i2/m14h2-educational-base.png | interaction | yes | image | Low | 15 | 66 | 1053 | 1054 | 101 | 3290 | 3291 |
| v2/m14i2/m14h1-engineering-strip-floor.png | rest | yes | image | Low | 4 | 66 | 1055 | 1055 | 102 | 3337 | 3338 |
| v2/m14i2/m14h2-educational-flare.png | interaction | yes | image | Low | 49 | 66 | 1082 | 1084 | 101 | 3357 | 3358 |
| v2/m14i2/m14h1-engineering-strip-off.png | rest | yes | image | Low | 5 | 66 | 1057 | 1058 | 102 | 3369 | 3370 |
| v2/m14i2/m14h1-engineering-screen-bars.png | rest | yes | image | Low | 2 | 66 | 1083 | 1084 | 102 | 3373 | 3373 |
| v2/m14i2/m14h1-engineering-strip-light.png | interaction | yes | image | Low | 6 | 66 | 1060 | 1061 | 102 | 3374 | 3374 |
| v2/m14i2/m14h1-engineering-chart.png | rest | yes | image | Low | 9 | 66 | 1097 | 1099 | 102 | 3433 | 3434 |
| v2/m14i2/m14j3-creative-fill.png | interaction | yes | image | Low | 12 | 66 | 1102 | 1103 | 102 | 3459 | 3460 |
| v2/m14i2/m14j3-creative-light-edge.png | rest | yes | image | Low | 5 | 66 | 1116 | 1117 | 102 | 3465 | 3466 |
| v2/m14i2/m14h3-creative-strip-off.png | rest | yes | image | Low | 7 | 67 | 1118 | 1119 | 102 | 3478 | 3479 |
| v2/m14i2/m14j3-creative-light-spill.png | rest | yes | image | Low | 11 | 66 | 1102 | 1103 | 102 | 3480 | 3480 |
| v2/m14i2/m14j3-creative-fill-off.png | interaction | yes | image | Low | 1 | 67 | 1121 | 1122 | 102 | 3524 | 3525 |
| v2/m14i2/m14h3-creative-strip-light.png | interaction | yes | image | Low | 7 | 67 | 1133 | 1134 | 102 | 3542 | 3544 |
| v2/m14i2/m14h3-creative-warm.png | interaction | yes | image | Low | 7 | 67 | 1148 | 1150 | 102 | 3574 | 3574 |
| v2/m14i2/m14j4-experience-light-spill.png | rest | yes | image | Low | 12 | 67 | 1159 | 1160 | 102 | 3637 | 3638 |
| v2/m14i2/m14j4-experience-light-edge.png | rest | yes | image | Low | 6 | 67 | 1165 | 1165 | 102 | 3642 | 3645 |
| v2/m14i2/m14h3-creative-standby.png | rest | yes | image | Low | 37 | 67 | 1148 | 1150 | 102 | 3644 | 3646 |
| v2/m14i2/m14h3-creative-highlights.png | interaction | yes | image | Low | 25 | 67 | 1162 | 1163 | 102 | 3644 | 3647 |
| v2/m14i2/m14h4-experience-strip-off.png | rest | yes | image | Low | 8 | 67 | 1180 | 1181 | 102 | 3668 | 3669 |
| v2/m14i2/m14j3-creative-books.png | interaction | yes | image | Low | 2 | 67 | 1195 | 1195 | 102 | 3730 | 3731 |
| v2/m14i2/m14h4-experience-strip-light.png | interaction | yes | image | Low | 8 | 67 | 1181 | 1182 | 102 | 3743 | 3744 |
| v2/m14i2/m14j3-creative-steam.png | interaction | yes | image | Low | 8 | 67 | 1197 | 1197 | 102 | 3750 | 3751 |
| v2/m14i2/m14h4-experience-standby.png | rest | yes | image | Low | 32 | 67 | 1199 | 1200 | 102 | 3797 | 3799 |
| v2/m14i2/m14e-fg-plant.png | rest | yes | image | Low | 33 | 67 | 1227 | 1230 | 117 | 3916 | 3917 |
| v2/m14h3/creative-glints.png | interaction (css) |  | css | Low | 43 | 129 | 1257 | 1257 | 238 | 3961 | 3961 |
| v2/m14i2/m14e-fg-table.png | rest | yes | image | Low | 86 | 67 | 1271 | 1274 | 117 | 4023 | 4025 |
| v2/m14h4/experience-light.png | interaction (css) |  | css | Low | 216 | 131 | 1333 | 1333 | 239 | 4215 | 4215 |
| v2/environment/lab-background.png | rest | yes | link | Low->High | 2238 | 64 | 1347 | 1361 | 99 | 4537 | 4542 |
