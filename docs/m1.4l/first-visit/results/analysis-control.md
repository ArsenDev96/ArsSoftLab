
## 50 Mbps / 20 ms (n = 7)

| Milestone | Median [min–max] IQR (ms) |
|---|---|
| 2. First contentful paint | 208 [188–292] IQR 60 |
| 3. Resting-scene files ready (all files visible at rest: arrived and decoded) | 1337 [1289–1471] IQR 81 |
| 4. Scene first visible (gate opacity > 0) | 1404 [1340–1536] IQR 80 |
|    Gate opened (style inserted) | 1337 [1289–1472] IQR 82 |
| 5. Every gate-awaited file decoded | 1337 [1289–1471] IQR 81 |
| 6a. Gate fade complete (opacity 1) | 1603 [1540–1736] IQR 79 |
| 6b. Complete resting scene shown (max of 3 and 6a) | 1603 [1540–1736] IQR 79 |
| 7. Last scene request finished | 1322 [1289–1457] IQR 82 |

Fallback opened the gate: 0/7. Resting-scene element files not ready when it opened: median 0 files, 0 KB.
Missing at opening (trials): none
Last resting-scene file to be ready: {"/scene/v2/environment/lab-background.png":7}
Bytes finished before the resting scene was ready, median: rest 4564 KB, not needed at rest 1096 KB

## 12 Mbps / 70 ms (n = 7)

| Milestone | Median [min–max] IQR (ms) |
|---|---|
| 2. First contentful paint | 340 [320–348] IQR 18 |
| 3. Resting-scene files ready (all files visible at rest: arrived and decoded) | 4531 [4477–4606] IQR 66 |
| 4. Scene first visible (gate opacity > 0) | 4313 [4261–4325] IQR 28 |
|    Gate opened (style inserted) | 4243 [4195–4247] IQR 16 |
| 5. Every gate-awaited file decoded | 4531 [4477–4606] IQR 66 |
| 6a. Gate fade complete (opacity 1) | 4514 [4462–4528] IQR 28 |
| 6b. Complete resting scene shown (max of 3 and 6a) | 4531 [4477–4606] IQR 57 |
| 7. Last scene request finished | 4526 [4474–4602] IQR 64 |

Fallback opened the gate: 7/7. Resting-scene element files not ready when it opened: median 1 files, 2238 KB.
Missing at opening (trials): v2/environment/lab-background.png ×7
Last resting-scene file to be ready: {"/scene/v2/environment/lab-background.png":7}
Bytes finished before the resting scene was ready, median: rest 4564 KB, not needed at rest 1096 KB

## Per file (medians; ms from navigation start)

| File | Class | Awaited | Initiator | Priority | KB | 50/20 start | 50/20 end | 50/20 ready | 12/70 start | 12/70 end | 12/70 ready |
|---|---|---|---|---|---|---|---|---|---|---|---|
| v2/m14i2/m14h4-floor-light.png | rest | yes | image | Medium | 3 | 61 | 101 | 127 | 104 | 209 | 242 |
| activation/core.png | interaction |  | link | Low | 20 | 58 | 101 | 113 | 102 | 247 | 266 |
| v2/m14i2/m14h1-engineering-floor.png | rest | yes | image | Medium | 28 | 61 | 148 | 211 | 104 | 348 | 350 |
| v2/m14h2/educational-ring-core.png | interaction (css) |  | css | Low->High | 14 | 121 | 303 | 303 | 252 | 488 | 488 |
| activation/lines/experience-route-glow.png | rest (css) |  | css | Low->High | 7 | 130 | 441 | 441 | 262 | 615 | 615 |
| activation/lines/educational-route.png | rest (css) |  | css | Low->High | 1 | 130 | 406 | 406 | 260 | 630 | 630 |
| v2/m14e1/playground-route-core.png | rest (css) |  | css | Low->High | 9 | 130 | 492 | 492 | 261 | 643 | 643 |
| v2/m14h1/engineering-screen-mask.png | rest (css) |  | css | Low->High | 7 | 123 | 293 | 293 | 254 | 645 | 645 |
| v2/m14f1/engineering.png | interaction | yes | link | Low->High | 91 | 60 | 325 | 329 | 104 | 705 | 710 |
| v2/m14f/experience-light.png | interaction | yes | link | Low->High | 22 | 61 | 360 | 365 | 104 | 710 | 715 |
| activation/lines/educational-route-wide.png | rest (css) |  | css | Low->High | 1 | 129 | 374 | 374 | 260 | 723 | 723 |
| activation/lines/creative-route.png | rest (css) |  | css | Low->High | 2 | 130 | 346 | 346 | 261 | 729 | 729 |
| activation/lines/experience-route.png | rest (css) |  | css | Low->High | 2 | 131 | 401 | 401 | 262 | 814 | 814 |
| activation/lines/creative-route-wide.png | rest (css) |  | css | Low->High | 8 | 130 | 357 | 357 | 261 | 831 | 831 |
| activation/lines/educational-route-glow.png | rest (css) |  | css | Low->High | 1 | 130 | 593 | 593 | 260 | 954 | 954 |
| v2/m14h1/engineering-body-light.png | rest | yes | link | Low->High | 9 | 60 | 459 | 463 | 104 | 955 | 961 |
| activation/lines/engineering-route.png | rest (css) |  | css | Low->High | 2 | 130 | 481 | 481 | 261 | 1050 | 1050 |
| activation/lines/creative-route-glow.png | rest (css) |  | css | Low->High | 6 | 130 | 343 | 343 | 261 | 1062 | 1062 |
| v2/m14h2/educational-crest.png | interaction (css) |  | css | Low->High | 84 | 121 | 400 | 400 | 252 | 1077 | 1077 |
| activation/lines/engineering-route-wide.png | rest (css) |  | css | Low->High | 8 | 130 | 684 | 684 | 261 | 1159 | 1159 |
| v2/m14h3/creative-crest.png | interaction (css) |  | css | Low->High | 141 | 126 | 648 | 648 | 257 | 1207 | 1207 |
| v2/m14e/fg-steam.png | rest | yes | link | Low->High | 18 | 61 | 492 | 498 | 104 | 1230 | 1235 |
| v2/m14f/creative.png | rest | yes | link | Low->High | 141 | 60 | 534 | 540 | 104 | 1292 | 1298 |
| v2/m14h1/engineering-chart.png | interaction (css) |  | css | Low->High | 16 | 125 | 438 | 438 | 255 | 1311 | 1311 |
| v2/m14h2/educational-light.png | interaction (css) |  | css | Low->High | 104 | 121 | 376 | 376 | 252 | 1343 | 1343 |
| v2/m14e1/playground-strip-off.png | rest | yes | link | Low->High | 30 | 60 | 220 | 245 | 104 | 1385 | 1389 |
| activation/lines/engineering-route-glow.png | rest (css) |  | css | Low->High | 6 | 130 | 373 | 373 | 261 | 1406 | 1406 |
| v2/m14e1/playground-route-glow.png | rest (css) |  | css | Low->High | 10 | 130 | 610 | 610 | 261 | 1415 | 1415 |
| v2/m14e1/playground-route-wide.png | rest (css) |  | css | Low->High | 11 | 130 | 313 | 313 | 261 | 1464 | 1464 |
| v2/m14h1/engineering-body.png | rest | yes | link | Low->High | 82 | 60 | 559 | 563 | 104 | 1496 | 1502 |
| v2/m14h3/creative-sunrise.png | rest (css) |  | css | Low->High | 73 | 126 | 565 | 565 | 257 | 1570 | 1570 |
| v2/m14e/hub-light.png | rest | yes | link | Low->High | 30 | 60 | 619 | 622 | 104 | 1585 | 1591 |
| v2/m14g/floor-mask.png | rest (css) |  | css | Low->High | 9 | 116 | 578 | 578 | 245 | 1695 | 1695 |
| v2/m14h2/educational-wave.png | rest (css) |  | css | Low->High | 58 | 119 | 507 | 507 | 249 | 1791 | 1791 |
| v2/m14e/hub.png | rest | yes | link | Low->High | 69 | 60 | 664 | 669 | 104 | 1818 | 1824 |
| activation/lines/experience-route-wide.png | rest (css) |  | css | Low->High | 9 | 130 | 637 | 637 | 261 | 1834 | 1834 |
| v2/m14g1/creative-light.png | interaction | yes | link | Low->High | 22 | 61 | 680 | 684 | 104 | 1936 | 1939 |
| v2/m14h1/engineering-chart-light.png | rest | yes | link | Low->High | 16 | 60 | 687 | 694 | 104 | 1952 | 1956 |
| v2/m14h4/experience-reveal.png | rest (css) |  | css | Low->High | 246 | 128 | 557 | 557 | 258 | 1989 | 1989 |
| v2/m14i2/m14h2-educational-floor.png | rest | yes | image | Low | 18 | 61 | 762 | 765 | 104 | 2391 | 2402 |
| v2/m14i2/m14h2-educational-floor-cyan.png | rest | yes | image | Low | 6 | 61 | 764 | 765 | 104 | 2455 | 2467 |
| v2/m14f/experience.png | rest | yes | link | Low->High | 183 | 61 | 805 | 813 | 104 | 2468 | 2475 |
| v2/m14i2/m14j3-creative-floor-rest.png | rest | yes | image | Low | 13 | 61 | 774 | 775 | 104 | 2485 | 2488 |
| v2/m14i2/m14j3-creative-floor-edge.png | rest | yes | image | Low | 2 | 62 | 785 | 787 | 104 | 2501 | 2503 |
| v2/m14i2/m14h3-creative-floor-top.png | rest | yes | image | Low | 10 | 62 | 805 | 809 | 104 | 2530 | 2532 |
| v2/m14i2/m14j4-experience-floor-edge.png | rest | yes | image | Low | 1 | 62 | 813 | 814 | 105 | 2599 | 2600 |
| v2/m14i2/m14j4-experience-floor-rest.png | rest | yes | image | Low | 25 | 62 | 821 | 823 | 104 | 2625 | 2626 |
| v2/m14i2/m14j4-experience-floor-lit-rest.png | rest | yes | image | Low | 24 | 62 | 821 | 824 | 105 | 2638 | 2640 |
| v2/m14i2/m14h4-experience-floor-top.png | rest | yes | image | Low | 12 | 63 | 841 | 843 | 105 | 2677 | 2678 |
| v2/m14i2/m14g1-playground-ring.png | rest | yes | image | Low | 3 | 63 | 837 | 839 | 105 | 2687 | 2688 |
| v2/m14i2/m14g1-playground-ring-lit.png | interaction | yes | image | Low | 3 | 63 | 839 | 846 | 105 | 2717 | 2718 |
| v2/m14i2/m14g1-playground-occlusion.png | rest | yes | image | Low | 5 | 63 | 849 | 850 | 105 | 2754 | 2755 |
| v2/m14i2/m14g1-playground-reflection-lit.png | interaction | yes | image | Low | 6 | 64 | 872 | 874 | 105 | 2781 | 2782 |
| v2/m14i2/m14g1-playground-reflection.png | rest | yes | image | Low | 20 | 63 | 872 | 873 | 105 | 2796 | 2797 |
| v2/stations/playground.png | rest | yes | link | Low->High | 630 | 60 | 690 | 701 | 104 | 2786 | 2798 |
| v2/m14i2/m14g-contact.png | rest | yes | image | Low | 7 | 64 | 875 | 878 | 105 | 2811 | 2815 |
| v2/m14i2/m14h2-educational-orbit.png | rest | yes | image | Low | 9 | 64 | 902 | 905 | 105 | 2910 | 2912 |
| v2/m14i2/m14f1-educational-light.png | interaction | yes | image | Low | 36 | 64 | 953 | 955 | 105 | 3050 | 3051 |
| v2/m14i2/m14h2-educational-globe.png | rest | yes | image | Low | 55 | 64 | 915 | 917 | 105 | 3051 | 3052 |
| v2/m14i2/m14h2-educational-globe-light.png | rest | yes | image | Low | 31 | 64 | 966 | 968 | 105 | 3105 | 3107 |
| v2/m14i2/m14h2-educational-body.png | rest | yes | image | Low | 101 | 64 | 968 | 969 | 105 | 3136 | 3138 |
| v2/m14i2/m14h2-educational-orbit-light.png | rest | yes | image | Low | 5 | 64 | 956 | 956 | 105 | 3144 | 3145 |
| v2/m14i2/m14h2-educational-strip-floor.png | rest | yes | image | Low | 3 | 64 | 987 | 988 | 105 | 3144 | 3146 |
| v2/m14i2/m14h2-educational-strip-off.png | rest | yes | image | Low | 7 | 64 | 989 | 990 | 105 | 3193 | 3195 |
| v2/m14i2/m14h2-educational-strip-light.png | interaction | yes | image | Low | 9 | 64 | 999 | 1000 | 105 | 3222 | 3224 |
| v2/m14i2/m14f1-educational.png | interaction | yes | image | Low | 130 | 64 | 1010 | 1014 | 105 | 3245 | 3248 |
| v2/m14i2/m14h2-educational-base.png | interaction | yes | image | Low | 15 | 64 | 1011 | 1014 | 105 | 3268 | 3269 |
| v2/m14i2/m14h1-engineering-strip-floor.png | rest | yes | image | Low | 4 | 67 | 1018 | 1019 | 105 | 3283 | 3284 |
| v2/m14i2/m14h1-engineering-strip-off.png | rest | yes | image | Low | 5 | 67 | 1029 | 1030 | 105 | 3315 | 3316 |
| v2/m14i2/m14h2-educational-flare.png | interaction | yes | image | Low | 49 | 64 | 1048 | 1049 | 105 | 3328 | 3330 |
| v2/m14i2/m14h1-engineering-strip-light.png | interaction | yes | image | Low | 6 | 67 | 1045 | 1046 | 105 | 3341 | 3342 |
| v2/m14i2/m14h1-engineering-screen-bars.png | rest | yes | image | Low | 2 | 67 | 1043 | 1044 | 105 | 3360 | 3361 |
| v2/m14i2/m14h1-engineering-chart.png | rest | yes | image | Low | 9 | 67 | 1074 | 1076 | 105 | 3437 | 3437 |
| v2/m14i2/m14j3-creative-light-edge.png | rest | yes | image | Low | 5 | 68 | 1080 | 1081 | 105 | 3450 | 3451 |
| v2/m14i2/m14j3-creative-fill.png | interaction | yes | image | Low | 12 | 67 | 1075 | 1079 | 105 | 3462 | 3463 |
| v2/m14i2/m14j3-creative-light-spill.png | rest | yes | image | Low | 11 | 68 | 1080 | 1081 | 105 | 3462 | 3464 |
| v2/m14i2/m14h3-creative-strip-off.png | rest | yes | image | Low | 7 | 68 | 1085 | 1086 | 105 | 3510 | 3511 |
| v2/m14i2/m14j3-creative-fill-off.png | interaction | yes | image | Low | 1 | 68 | 1102 | 1103 | 105 | 3517 | 3518 |
| v2/m14i2/m14h3-creative-strip-light.png | interaction | yes | image | Low | 7 | 68 | 1107 | 1109 | 105 | 3538 | 3539 |
| v2/m14i2/m14h3-creative-warm.png | interaction | yes | image | Low | 7 | 68 | 1112 | 1113 | 105 | 3550 | 3550 |
| v2/m14i2/m14h3-creative-standby.png | rest | yes | image | Low | 37 | 68 | 1125 | 1126 | 105 | 3608 | 3609 |
| v2/m14i2/m14j4-experience-light-edge.png | rest | yes | image | Low | 6 | 68 | 1138 | 1139 | 110 | 3626 | 3627 |
| v2/m14i2/m14j4-experience-light-spill.png | rest | yes | image | Low | 12 | 68 | 1133 | 1134 | 110 | 3627 | 3628 |
| v2/m14i2/m14h4-experience-strip-off.png | rest | yes | image | Low | 8 | 68 | 1140 | 1141 | 110 | 3644 | 3645 |
| v2/m14i2/m14h3-creative-highlights.png | interaction | yes | image | Low | 25 | 68 | 1127 | 1128 | 105 | 3645 | 3647 |
| v2/m14i2/m14h4-experience-strip-light.png | interaction | yes | image | Low | 8 | 68 | 1162 | 1164 | 111 | 3697 | 3700 |
| v2/m14i2/m14j3-creative-steam.png | interaction | yes | image | Low | 8 | 68 | 1172 | 1173 | 111 | 3718 | 3719 |
| v2/m14i2/m14j3-creative-books.png | interaction | yes | image | Low | 2 | 68 | 1168 | 1169 | 111 | 3723 | 3724 |
| v2/m14i2/m14h4-experience-standby.png | rest | yes | image | Low | 32 | 68 | 1178 | 1179 | 111 | 3768 | 3769 |
| v2/m14i2/m14e-fg-plant.png | rest | yes | image | Low | 33 | 68 | 1212 | 1216 | 115 | 3882 | 3884 |
| v2/m14h3/creative-glints.png | interaction (css) |  | css | Low | 43 | 127 | 1232 | 1232 | 257 | 3928 | 3928 |
| v2/m14i2/m14e-fg-table.png | rest | yes | image | Low | 86 | 68 | 1225 | 1228 | 115 | 3948 | 3950 |
| v2/m14h4/experience-light.png | interaction (css) |  | css | Low | 216 | 128 | 1305 | 1305 | 259 | 4184 | 4184 |
| v2/environment/lab-background.png | rest | yes | link | Low->High | 2238 | 60 | 1322 | 1337 | 104 | 4526 | 4531 |
