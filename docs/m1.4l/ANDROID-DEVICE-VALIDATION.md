# M1.4T: Android real-device validation (28 Nov 2026)

**Scope:** whether the mobile laboratory (compact header, Cinematic/Lite selector, station dock, project panels and project pages) works on a physical Android phone in Chrome.

- **Build:** production build of `feat/lab-v2` at `cfe3505`.
- **No changes:** application code, artwork, animations and the cache policy are unchanged; nothing committed.
- **Status: pending the owner's hands-on results.** Until they arrive, every physical test below is **NOT YET TESTED**. Automated results are listed separately and never count as touch results.
- **Later note (29 Nov 2026, M1.4U–M1.4V):** the phone, a POCO C85, was later connected over USB for [`MOBILE-STATION-EXPERIENCE-AUDIT.md`](MOBILE-STATION-EXPERIENCE-AUDIT.md) and [`MOBILE-STATION-PROTOTYPE.md`](MOBILE-STATION-PROTOTYPE.md).
  - **Those checks are automated:** DevTools touch events into the phone's Chrome.
  - **They are not human finger tests,** and none of them changes a PENDING result below.
  - **Still to be tested by hand:** the finger, rotation, toolbar and large-text tests, per [`MOBILE-STATION-PROTOTYPE.md`](MOBILE-STATION-PROTOTYPE.md) §13.8.

## 1. Device and browser

| Item | Value |
|---|---|
| Physical device connected to the computer | **none.** ADB (platform-tools 36.0.0) lists no devices, and Windows shows no Android device on USB |
| Test method | manual: the owner opens the site in Chrome on the phone over the local network |
| Device model, Android version | *to be reported by the owner* |
| Chrome version (`chrome://version`, first line) | *to be reported by the owner* |
| Screen size in CSS px (`window.innerWidth` × `innerHeight`, portrait) | *to be reported by the owner, if convenient* |
| TalkBack | **not used** (owner's decision) |

No device identifiers, serial numbers or account details are recorded.

## 2. Server and network setup

- **Server:** production build (`npm run build`, then `next start -H 0.0.0.0 -p 3110`).
  - It runs next to the owner's development server on port 3000, which was not touched.
  - Port 3110 was free.
- **Network:** this computer's address on the local network, for the phone to open `http://<computer-LAN-address>:3110/`. The address itself is not recorded here.
  - **Phone requirements:** the same network (router), not a guest or isolated Wi-Fi.
- **Firewall:** Windows classifies this network as Public. The existing inbound rules already allow the Node.js runtime on the Public profile, so no firewall, router or port-forwarding change was made.
  - **Checked from the computer itself:** the LAN address serves `/`, `/lab-v2`, `?render=lite`, `?station=experience`, the five project pages and the WebP background (all 200).
  - **Not yet confirmed:** that the phone can reach it.
- **Public deployment:** none.

## 3. Tests and results

**Status values:** PASS / FAIL, confirmed by the owner on the phone; PENDING if not yet reported.

**Project pages per station:**

| Station | Project pages |
|---|---|
| Engineering | SQLOrbit, TableRefresh |
| Educational | AriMap, ArMat |
| Playground | Aziz |
| Creative, Experience | no project-detail page |

| # | Test (portrait unless stated) | How | Result |
|---|---|---|---|
| T1 | Initial laboratory appearance | open `/lab-v2`: scene appears complete, nothing cut off or overlapping | PENDING |
| T2 | Compact header | header fits, logo and menu button visible, nothing overlaps | PENDING |
| T3 | Cinematic/Lite selector | switch to Lite and back; the URL gains and loses `render=lite`; the scene changes mode | PENDING |
| T4 | Five-station dock | all five stations visible and reachable without zooming | PENDING |
| T5 | Station selection | tap each of the five stations in the dock | PENDING |
| T6 | Selected-state indicators | the tapped station is clearly marked as selected in the dock and in the scene | PENDING |
| T7 | Project panel opens | selecting a station opens its panel with its projects | PENDING |
| T8 | Internal panel scrolling | scroll inside a long panel (Educational or Engineering) by touch; the page behind does not scroll | PENDING |
| T9 | Panel never trapped | the panel's end, its links and its close or Back to Lab control can be reached above the dock and the browser toolbar | PENDING |
| T10 | Back to Lab | closes the panel and returns to the plain lab view | PENDING |
| T11 | Open a project-detail page | e.g. Educational → AriMap | PENDING |
| T12 | Return to the selected station | from the project page, back to the lab with the same station selected | PENDING |
| T13 | Browser Back and Forward | across lab → station → project page → back → forward | PENDING |
| T14 | Deep links | open each directly: `/lab-v2?station=experience`, `/lab-v2?station=engineering&render=lite`, `/lab-v2/projects/aziz` | PENDING |
| T15 | Compact navigation menu | open the header menu; its entries work, including Experience | PENDING |
| T16 | Landscape | rotate with a station selected: layout adapts, the panel is usable, the dock is reachable; rotate back | PENDING |
| T17 | Safe area and browser toolbar | as the Chrome toolbar hides and shows during scrolling, the dock and the panel stay fully visible and tappable | PENDING |

## 4. Touch and layout observations

| # | Check | Result |
|---|---|---|
| U1 | Dock buttons comfortably tappable (no mis-taps) | PENDING |
| U2 | No overlapping touch targets (header, dock, panel, scene hotspots) | PENDING |
| U3 | Project links respond on the first tap | PENDING |
| U4 | Text readable without zooming | PENDING |
| U5 | No unexpected zoom (including on double tap) and no horizontal scrolling | PENDING |
| U6 | Focus after navigation is sensible (e.g. a panel's title or the dock; no jump to the page top) | PENDING (as far as observable without a screen reader) |

## 5. Portrait and landscape

To be completed from T16 and T17.

## 6. Accessibility coverage

**TalkBack was not used** (the owner's decision), so **no screen-reader verification is claimed** for Android. The automated checks below cover focus targets and ARIA state in an emulated browser only.

## 7. Performance observations

**Subjective, from the owner; no FPS measurements:**

| # | Observation | Result |
|---|---|---|
| P1 | Initial scene appearance: time to the complete scene; any half-loaded background | PENDING |
| P2 | Cinematic animation smoothness (station hover/selection effects, Playground) | PENDING |
| P3 | Lite responsiveness | PENDING |
| P4 | Station transitions | PENDING |
| P5 | Image loading (no missing or late pieces) | PENDING |
| P6 | Orientation change: smooth, no broken frame or reload | PENDING |

## 8. Automated evidence (not device tests)

Results from earlier milestones on desktop Chrome with mobile emulation, for context only. They do not stand in for any test in §3–§7.

- M1.4P navigation suite at 390 × 844 with touch emulation, including the mobile dock, the compact menu and Experience: 65 / 65 on the final build (`background-adoption/results/final/regression.txt`).
- Project pages to the lab: 86 / 86.

## 9. Reproducible defects

None reported yet.

## 10. Untested requirements

- **Every physical test in §3–§7**, until the owner reports.
- **TalkBack.**
- **Other Android browsers:** optional, not requested.
- **iOS Safari:** Android results say nothing about it. Real iPhone testing remains a separate requirement.

## 11. Recommendation

**Pending.** It will be GO or "targeted fix required" once the owner's results are in.
