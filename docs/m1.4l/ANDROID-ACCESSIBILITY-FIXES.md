# M1.4Z: Android accessibility fixes

**Status:** final. On 30 Nov 2026 the owner visually approved the landscape layout at 763 × 251 CSS px, including scrolling inside the panel on short landscape screens (§10). One accessibility correction was added after approval: the duplicate station controls (§5.1). Final verification is in §11. The work is integrated into `feat/lab-v2`.

Sections 1–9 describe the prototype as it was tested on the phone (checkpoint `bc93d6a`). Their evidence is unchanged. Where the final state differs, the section says so and points to §5.1 or §11.

This milestone fixes the defects that [ANDROID-ACCESSIBILITY-VALIDATION.md](ANDROID-ACCESSIBILITY-VALIDATION.md) (M1.4Y) confirmed. That report and its evidence (`android-a11y/`) are unchanged. The evidence for this one is in [`android-a11y-fixes/`](android-a11y-fixes/README.md).

**Setup:**

- **Phone:** POCO C85, Android 16, Chrome 157, over USB.
- **Builds:** production builds served on `127.0.0.1` only:
  - the baseline, `707f679`, on port 3111;
  - the changed tree, on port 3110.
- **Labels used throughout:**
  - **automation:** DevTools touch events, the accessibility tree and measurements;
  - **finger:** the owner's own taps;
  - **headless:** Chrome on the computer.

## 1. Confirmed issues addressed

| M1.4Y | Issue | Fix |
|---|---|---|
| D2 | Project pages: three ways back were too small: "Back to the lab" 127 × 23, the brand 204 × 36, Lab 56 × 30. This milestone found one more: each external link (Armat, TableRefresh, AZIZ) is about 24 px tall | Each link's touch area is 44 px tall below 1024 px. Look and layout are unchanged (§3) |
| D3 | Landscape phones: the only way to pick stations and projects was in-scene labels 10–12 px tall, plus "Explore the Lab" at 67 × 40 | The five-station dock, in one row along the bottom. The selected station's panel opens as the station sheet (§4) |
| D1 | The hero heading's accessible name was "…tools **andideas.**" | It is now "Explore my world of products, tools and ideas." The visible text is unchanged |
| D4 | The selection announcement said "Press Escape or Back to Lab to return." | It now says "‹Station› selected. ‹Summary›" (§5) |
| D5, D6 | A possible double announcement, and the hero landmark staying exposed | Reviewed only; nothing changed without TalkBack evidence (§5) |
| (final) | Landscape phones exposed every station twice: the in-scene labels and the dock (10 station buttons in the accessibility tree; each station twice in the Tab order), plus the in-scene project chips | While the landscape dock is shown, the in-scene layer is hidden from assistive technology and taken out of the Tab order. It stays visible and still takes taps (§5.1) |

## 2. Files changed

| File | Change |
|---|---|
| `components/project/ProjectDetail.tsx` | `TOUCH_44`: an invisible, absolutely positioned `::before`, 44 px tall, centred on the link and as wide as it. Below `lg` only (`max-lg:`). Applied to:<ul><li>the compact header's brand and Lab links (that header is hidden from `lg`);</li><li>both "Back to the lab" links;</li><li>the Links section.</li></ul>Wrapped rows in the Links section are 20 px apart below `lg`, not 16, so two rows' areas can't overlap. Each page has one link today, so nothing moves |
| `components/lab/LabHero.tsx` | The last line's space is part of its own text node (`"and "`), not a separate whitespace-only node. Chrome's accessibility tree drops whitespace-only nodes |
| `components/lab/LabState.tsx` | The station announcement no longer ends "Press Escape or Back to Lab to return." |
| `components/lab/MobileLab.tsx` | Adds `LANDSCAPE_PHONE_QUERY`. Going back to the lab returns focus to the dock button wherever the dock is shown, now including landscape phones. The comment describes the landscape layout |
| `app/globals.css` | <ul><li>The station sheet's look and its 44 px target rules move to a block shared by station mode and landscape phones. Portrait sheet positioning stays in the station-mode block, with the same values.</li><li>A new landscape-phone block.</li><li>Below 640 px, the landscape dock shows the short name "Creative".</li></ul> |

**Added in the final correction** (§5.1):

| File | Change |
|---|---|
| `components/lab/landscape-dock.ts` (new) | `LANDSCAPE_PHONE_QUERY` (moved from `MobileLab.tsx`) and `useLandscapeDock`: true while the landscape query matches on `/lab-v2` (`[data-lab-mobile]`). False on the server and during hydration. A separate module, so the homepage's scripts don't take in the compact header and dock |
| `components/lab/LabStations.tsx` | While `useLandscapeDock` is true: `aria-hidden="true"` on `#lab-stations`, and `focusable={false}` to each station |
| `components/lab/ProjectStation.tsx` | New `focusable` prop (default true). When false, the station title and its project chips get `tabIndex={-1}` |
| `components/lab/MobileLab.tsx` | Imports the query from `landscape-dock.ts`. The in-lab anchors are handled wherever the dock is shown (was: station mode only): `#lab-stations` (skip link, Projects) focuses a dock button, `#station-experience` (Experience) opens that station |
| `app/globals.css` | Comment only: where `LANDSCAPE_PHONE_QUERY` now lives |

No new artwork, dependencies, re-bake, caching or animation change. No project content. The M1.4X dock rule (`will-change` on the icons) is untouched and still applies in portrait station mode only.

## 3. Touch targets, before and after

The new script measures targets by hit testing (`android-a11y-fixes/scripts/mf-lib.mjs`). It finds how far, through the element's centre, `document.elementFromPoint()` still lands on the element, sampled every 0.25 px (± 0.25 px). An area enlarged by a pseudo-element counts; an area covered by something else does not.

**Project pages, portrait phone, all five pages** (AriMap, Armat, SQLOrbit, TableRefresh, AZIZ). Sizes in CSS px:

| Target | Before (baseline, headless 360 × 691) | After: box (visual, unchanged) | After: touch area (physical phone) |
|---|---|---|---|
| Brand ("Arsen Manukyan — ArsSoftLab home") | 204 × 36 | 204 × 36 | **204 × 44** |
| Lab | 56 × 30 | 56 × 30 | **56 × 44** |
| Back to the lab (top and footer) | 127 × 23 | 127 × 23 | **127 × 44** |
| armat.site | 74 × 24 | 74 × 24 | **74 × 44** |
| TableRefresh on WordPress.org | 224 × 24 | 224 × 24 | **224 × 44** |
| AZIZ on Google Play | 145 × 24 | 145 × 24 | **145 × 44** |
| Screenshot buttons, related-project cards | 148–312 × 220–400 | unchanged | unchanged |

- **Measurement:** hit extents 44.25 × 44.25 (± 0.25), and the computed `::before` is 44 px tall.
- **Result:** no target under 44 on any page, no overlapping touch areas, no horizontal scroll, no console errors. Source: `results/project-targets-phone.json`; baseline in `results/project-targets-before-headless.json`.
- **Ways back, tapped at the edge** (automation, phone, `results/project-nav-phone.json`). On all five pages, each link was tapped 19 px from its centre: outside its visible box, inside its touch area. **30 of 30 passed:**
  - "Back to the lab" (top and footer) opens `/lab-v2?station=…&project=…` with that project selected;
  - browser Back returns to the project page;
  - Lab opens the lab at rest;
  - the brand opens `/`.
- **Finger:** the owner tapped just above the words "Back to the lab" and on the Lab button. Both worked.
- **Keyboard focus:** the ring is unchanged. The `::before` has no effect on outline or layout; the headless pixel comparison is identical (§7).

## 4. Landscape navigation design

**Where it applies:** `(max-width: 1023.98px) and (max-height: 500px) and (min-aspect-ratio: 5001/4000)`. That means landscape phones (and short, narrow windows) wider than 5:4. The rules use viewport size, not the user agent.

**What doesn't change:**

- **Portrait and near-square screens:** station mode is exactly as before.
- **Tablets:** a 1024 × 768 landscape tablet and portrait tablets are outside the query.
- **Desktop:** at least 1024 px wide, so outside the query.

**Design:**

- **Scene:** Cinematic or Static Lite, with its camera and in-scene labels, as approved. The renderer choice (`LabRendererSwitch`) is untouched.
- **Dock:** the existing `LabStationDock` component, with the same `toggleStation` handler, state, URL and history code. There is no new selection state.
  - It sits along the bottom, centred, at most 600 px wide, in one row: icon beside the name.
  - Each button is 44 px tall; the dock is 52 px tall.
  - The "Explore the Lab" cue, which it replaces, is hidden.
- **Panel:** the station sheet from portrait (same look; project names, Open project and Back to Lab at 44 px).
  - Placed just under the header and above the dock, `min(380px, 46vw)` wide, scrolling inside if it runs out of height.
  - It opens on the side away from the station: on the right for Engineering and Creative Studio, on the left for the other three. The selected station stays visible.
- **Hero at rest:** the heading and eyebrow keep their exact positions. The hero box now reaches the dock, and its padding replaces the old offsets.
- **Focus:** closing a station returns focus to its dock button.

**Results:** automation on the physical phone; emulated sizes use Chrome's device-metrics emulation on the phone (`results/landscape-phone-emulated.json`, `results/landscape-phone-rotated.json`).

| Viewport | Dock buttons | Sheet height | Sheet with a station | Sheet with a project chosen |
|---|---|---|---|---|
| 844 × 390 (emulated) | 5 × 115.5 × 44.25 | 187 | fits | fits, Open project on the names row |
| 740 × 360 (emulated) | 5 × 115.5 × 44.25 | 187 | fits | scrolls for 4 of 5 stations |
| 667 × 375 (emulated) | 5 × 115.5 × 44.25 | 187–208 | fits | scrolls |
| 800 × 290 (emulated) | 5 × 115.5 × 44.25 | 162 | scrolls; 25 px of Back to Lab visible | scrolls |
| **763 × 251 (physical rotation, the POCO in Chrome)** | 5 × 115.5 × 44.25 | **123** | **scrolls; Back to Lab only after scrolling** | scrolls |
| 568 × 320 (headless) | 5 × 105 × 44 ("Creative") | 192 | scrolls | scrolls |

**At every size, in Cinematic and Lite:**

- every station opened from its dock button, with the right URL (`?station=…`);
- the project chosen in the sheet was selected, and Open project was 102 × 44;
- Back to Lab went back to `/lab-v2` and returned focus to the dock button;
- browser Back and Forward followed the selection;
- no overlap between the sheet and the dock, the header or the selected station's in-scene label;
- no horizontal scroll and no console errors.

The in-scene labels keep their size (10–14 px). They now duplicate the dock, which is the full-size way to do the same thing.

**Physical phone, by finger, in real landscape** (the owner turned auto-rotate on and then off again):

- all five dock buttons opened their station;
- tapping again closed it;
- scrolling the sheet to Back to Lab worked.

**The limit:** this phone's real landscape viewport is 251 px tall once Chrome's toolbar and the status bar are taken out. The 60 px header and 58 px of dock leave the sheet 123 px. It shows the station's name, summary and project names. Open project and Back to Lab need a scroll inside the sheet; its scrollbar shows, and the dock button or browser Back also close it.

A smaller header, no summary and no rule would still not fit everything in 251 px. So the layout was **not** squeezed further. The owner decides (§10).

**Approved (30 Nov 2026):** the owner approved this layout as it is, at 763 × 251, including the scroll inside the sheet (option (a) in §10). Back to Lab is not pinned. The final touch-swipe check (§11) confirms the scroll reaches Back to Lab without moving the page.

## 5. Accessibility semantics

The review is of the code plus the phone's accessibility tree (portrait, re-run of the M1.4Y script; `results/portrait-a11y-phone.json`).

| Item | Finding | Action |
|---|---|---|
| Hero heading | Was "…tools andideas.", now **"Explore my world of products, tools and ideas."** (h1 and the hero region). The visible text is unchanged: the homepage is pixel-identical (§7) | Fixed (D1) |
| Station announcement (polite live region, `LabState`) | Now "Engineering selected. Developer tools and production engineering." Project announcements are unchanged, and so is "Back in the lab." | Fixed (D4). How to go back is already there in two places: Back to Lab, the button that follows in the panel, and its `aria-keyshortcuts="Escape"`, which tells keyboard and screen-reader users about the key. Escape still works (LabState's key handler is unchanged) |
| Dock and in-scene station buttons | `aria-expanded` + `aria-controls` pointing at the panel: the disclosure pattern, which is valid for a button that shows a panel. The tree says "expanded", not "selected" | No change; `aria-pressed` or `aria-current` would add no information. In landscape there are two sets of station buttons (in the scene, then the dock), both controlling the same panels. **Final:** corrected; see §5.1 |
| Focus on panel headings | Opening a station moves focus to the panel's `h2` (`tabindex="-1"`); deep links don't move it | Kept: useful for keyboard users, and there's no evidence against it |
| D5: possible double announcement | Focus on the heading ("Engineering, heading") and the live region ("Engineering selected. …") can both speak. D4 has shortened the second | **Needs TalkBack.** If both are spoken, the smallest fix is to drop the station sentence from the live region and keep the focus move |
| Hidden panels | `inert` and `visibility: hidden` when closed; the tree exposes only the open one. Back to Lab's name is "Back to Lab" (the "Esc" badge is hidden on touch layouts) | Correct |
| D6: hero landmark | While a station is open, the hero `region` keeps the hidden heading's name and contains the open panel's own region | Not changed. Renaming it (for example to its eyebrow, "Inside my lab") would change the homepage's landmark too. Owner decision; TalkBack would show whether it matters |
| Other live regions | Each panel's "coming soon" notice (polite, only on activation), and Next.js's route announcer (`alert`, empty) | Correct |

**Portrait regression:** compared with the M1.4Y run on the same phone, these are identical:

- targets, focus order, the simulated keyboard sequence, the environment and the sheet positions;
- console errors: 0.

The accessibility tree differs only in the corrected heading name and the shorter announcement. The `clipped` lists are gone because the script now excludes visually hidden text (M1.4Y caveat).

### 5.1 Duplicate station controls (final correction)

**Finding (confirmed, automation):** measured in headless Chrome on the approved prototype (`bc93d6a`). On landscape phones the in-scene layer (`#lab-stations`) stayed fully exposed next to the dock, at 763 × 251 and 844 × 390, in Cinematic and Lite. The effect:

- 10 station buttons in the accessibility tree: 5 in-scene titles and 5 dock buttons;
- also the 7 in-scene project chips;
- each station twice in the Tab order: the scene's five, then the dock's.

Portrait station mode exposes 5 (the dock; the in-scene layer is `display: none`), and desktop exposes 5 (the scene; no dock).

**Correction:** the smallest semantic change that keeps every approved visual:

- **While the landscape dock is shown on `/lab-v2`:**
  - `#lab-stations` gets `aria-hidden="true"`;
  - its station titles and project chips get `tabIndex={-1}`.
- **What stays:** the labels and chips are still drawn, and the titles, chips and platforms still respond to taps. So nothing changes for finger users or on screen.
- **Why not `inert`:** it would also have blocked those taps.
- **Reach:** the dock reaches every station, and the sheet reaches every project, as in portrait.
- **In-lab anchors:** the skip link and the compact menu's Projects (`#lab-stations`) now go to the dock in landscape too, and its Experience (`#station-experience`) opens the Experience station. The same handler already did this in portrait. Without the change they would have pointed into the hidden layer.
- **Where it applies:** only where the landscape query matches on `/lab-v2`. Portrait has no in-scene layer, and the homepage, tablets and desktop have no landscape dock, so none of them change. The first render (server and hydration) is unchanged, and the attributes are applied straight after hydration and on every orientation change.
- **Focus on return:** closing a station still returns focus to its dock button (§4). LabState's own return to the in-scene title never runs there, because the dock's effect has already placed focus.

**Result (headless, automation; `results/final/station-controls-headless.json`):**

| Viewport | Station buttons in the tree | In-scene chips in the tree | Tab stops in the in-scene layer |
|---|---|---|---|
| Before (`bc93d6a`): 763 × 251 and 844 × 390 Cinematic, 763 × 251 Lite | 10 | 7 | 12 |
| After: 763 × 251 and 844 × 390 (Cinematic and Lite), 568 × 320 | **5 (the dock)** | **0** | **0** |
| Portrait 360 × 691 | 5 (the dock), unchanged | 0 | (no in-scene layer) |
| 1024 × 768, desktop 1648 × 928, homepage 844 × 390 and 1648 × 928 | 5 (the scene), unchanged | 7 | 12 |

Console errors: 0. The anchors' results are in §11.

## 6. Focused test results

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npm run static-lite:check` | "Lite's static images are current (6 images, 197 sources, baked at 028d160)" |
| `next build` (production) | success |
| Project-page targets, all five pages | Phone, automation: 0 under 44 (§3) |
| Project-page navigation and history | Phone, automation: 30 / 30. Finger: passed |
| Landscape station selection, sheet, focus, history | Phone, automation: 5 viewports × Cinematic and Lite × 5 stations, all correct. Finger: passed (§4) |
| Portrait lab: accessibility tree, targets, keyboard, layout | Phone, automation: identical to M1.4Y except D1 and D4 (§5) |
| Console and hydration errors | 0 in every run (project pages, landscape, portrait) |
| Horizontal scroll | None, anywhere measured |

**Not re-measured, with reasons:**

- **Station transition smoothness and dock tap latency:** the portrait station view's CSS, markup and the M1.4X rule are unchanged, and its pixels are identical (§7). No GPU profiling was run.
- **Off-screen animations:** the landscape dock adds no animation; the scene's own loops are unchanged.

## 7. Desktop and homepage isolation

**Method:** the baseline build against the changed build, in headless Chrome with reduced motion, compared element by element (box, display, visibility, opacity, transform, background image) and pixel by pixel (`results/isolation.json`).

| Case | Fingerprint | Pixels |
|---|---|---|
| Desktop Lite, at rest and selected (1648) | identical | identical |
| Desktop Cinematic (1648, 1366, 1920; selected) | identical, apart from 3 rows explained below | see the note on noise |
| Compact landscape 1024 × 768 (outside the landscape-phone query) | identical, apart from the same 3 rows | see the note on noise |
| Portrait tablet 768 × 1024; portrait phone 360 × 691 (at rest, and Engineering with SQLOrbit); 412 × 915 (Experience) | identical | identical |
| Homepage `/`: 1648 (at rest and selected), 1366, 390 × 844, 844 × 390 | identical | identical |
| Project pages: SQLOrbit and Armat at 1648; SQLOrbit and AZIZ at 360 × 691; Armat at 844 × 390 | identical | identical |
| Lab, landscape phone 844 × 390 | differs | differs: the dock, the hidden cue. This is the intended change |

**The 3 Cinematic rows:** three background images' absolute URLs, which differ only in the server's port (`:3111` against `:3110`).

**Cinematic noise:** its time-based light makes about 25,000–28,000 pixels differ from run to run. The baseline against itself gave the same counts (28,247 at 1366; 27,536 at 1024 × 768), and other runs gave 0 for both builds. Cinematic is therefore judged on the fingerprint.

**Images and preloads:** the same in every case.

## 8. Visual screenshots

Kept outside the repository, in the session's local scratch folder `m1.4z-screenshots/` (not committed). Phone screenshots come from Chrome on the POCO; "headless" ones were taken on the computer.

1. `1-project-mobile-header-sqlorbit.png`: project page header, phone (portrait). It looks the same as before.
2. `2-project-back-to-the-lab-aziz.png`: "Back to the lab" on a project page, phone.
3. `3-landscape-phone-rotated-763x251-dock.png`: physical landscape on the POCO, the dock at rest. `3b-landscape-844x390-dock-headless.png`: 844 × 390.
4. `4-landscape-phone-rotated-763x251-engineering-sqlorbit.png`: physical landscape, Engineering with SQLOrbit (the sheet scrolls). Also at 844 × 390:
   - `4b-landscape-844x390-engineering-sqlorbit-headless.png` (everything fits);
   - `4c-landscape-844x390-playground-headless.png` (the sheet on the left).
5. `5-portrait-regression-engineering-sqlorbit.png`, `5b-portrait-regression-rest.png`: portrait station view, phone. Unchanged.

The phone's captures in emulated landscape came out tiled (a capture artefact of emulation on this device), so the 844 × 390 views were taken headless.

**Approval captures (30 Nov 2026):** these are what the owner approved. They are headless at 763 × 251 and DPR 2, in Cinematic, from `bc93d6a`, and are kept locally in `work/captures/landscape-review/`, which Git ignores:

- `landscape-763x251-dock.png`: the dock at rest;
- `landscape-763x251-experience.png`: Experience selected, with its artwork, panel and dock.

The same two states captured from the final build look the same. The §5.1 attributes don't affect rendering.

## 9. Outstanding TalkBack and large-text tests

Neither was possible here: M1.4Y found HyperOS refuses these changes over ADB, and no service was turned on for this milestone. Nothing in this report is a TalkBack or large-text result.

- **TalkBack, portrait and landscape:**
  - whether the heading is now read "tools and ideas";
  - whether opening a station is spoken once or twice (D5);
  - whether the hero region's stale name is noticeable (D6);
  - whether the landscape dock is reachable and announced as five buttons in "Lab stations";
  - whether the sheet's content after the visible part (Open project, Back to Lab) is reachable by swiping in the 123 px landscape sheet.
- **Large text (Android font size, Chrome text scaling):**
  - the landscape sheet, already scrolling at default size;
  - the one-row dock labels, which could clip at larger sizes (the label is `nowrap`);
  - the project pages' links, whose touch areas are a fixed 44 px and don't depend on the text.
- **Physical keyboard:** focus rings on the project pages' links and on the landscape dock (simulated only in portrait).

**Still outstanding after the final correction** (nothing in §5.1 or §11 is a TalkBack, large-text or real-keyboard result):

- **TalkBack:**
  - in landscape, that the in-scene labels are no longer spoken and each station is announced once, as a dock button;
  - that touch-exploring the scene's artwork doesn't land on the hidden labels;
  - D5 (spoken once or twice on opening a station) and D6 (the hero region's name), both deliberately left as they are until TalkBack is tested.
- **Large text:** as above; not re-measured.
- **Real keyboard:** the landscape dock, the skip link's jump to the dock, and the project pages' focus rings. All were simulated only.

## 10. Owner decisions required

*Recorded as they were put to the owner. The decisions are listed after them.*

1. **Approve the landscape design (required before committing).** Screenshots 3 and 4 show it. On 844 × 390 everything fits. On the POCO's real 763 × 251 landscape, the sheet scrolls to reach Open project and Back to Lab. Options:
   - **(a)** accept as is;
   - **(b)** on very short landscapes (under about 300 px tall), keep Back to Lab fixed at the bottom of the sheet (`position: sticky`);
   - **(c)** on very short landscapes, replace the sheet with a compact bar (station name, project names and Back to Lab in one row) above the dock;
   - **(d)** a slimmer header in landscape (48 px instead of 60), which helps only a little.

   Recommendation: (a), or (b) if Back to Lab should always be visible.
2. **In-scene labels in landscape:** keep them as they are (the scene stays recognisable; the dock is the full-size control), or hide them as station mode does. Hiding them would also remove the duplicate set of station buttons for screen readers.
3. **D6:** rename the hero landmark (homepage included), or wait for TalkBack.
4. **D5:** wait for TalkBack before touching the live region.
5. **Commit:** nothing is committed or pushed. M1.4Y's report and evidence and this milestone's are all untracked.

**Decisions (owner, 30 Nov 2026):**

1. **Landscape design:** approved as is, at 763 × 251 CSS px, option (a). Scrolling inside the panel on short landscape screens is accepted. Back to Lab is not pinned. The dock stays as five stations in one row, and the panel stays beside the station artwork.
2. **In-scene labels in landscape:** kept visually. Duplicate accessible station controls are not to be exposed while the dock is present: done in §5.1, with no visual change.
3. **D6 (hero landmark):** unchanged.
4. **D5 (possible double announcement):** deferred until real TalkBack testing.
5. **Commit:** checkpoint `bc93d6a`, then the final correction and this report, on `feat/lab-v2` (§11).

## 11. Final verification (30 Nov 2026)

**Builds:** production builds of `707f679` (rebuilt from Git, port 3111) and the final tree (port 3110), both on `127.0.0.1`.

**Method:** all of this is headless Chrome on the computer, run with `MV_HEADLESS=1` where a script supports it. **The phone was not connected.** Nothing here is a device measurement, a finger, TalkBack or a human keyboard user. The phone and finger results in §3–§5 stand as recorded. Evidence: `android-a11y-fixes/results/final/`.

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npm run static-lite:check` | "Lite's static images are current (6 images, 197 sources, baked at 028d160)" |
| `next build` (production) | success |
| Project-page targets, five pages, 360 × 691 (`project-targets-headless.json`) | 0 under 44 × 44; no horizontal scroll; 0 console errors |
| Project-page ways back, tapped 19 px from centre (`project-nav-headless.json`) | 30 / 30: Back to the lab (top and footer) opens the lab with that project selected, Lab opens the lab at rest, the brand opens `/`, and browser Back returns to the page |
| Landscape selection, project, Back to Lab, focus, history (`landscape-headless.json`) | 763 × 251, 800 × 290, 844 × 390, 740 × 360, 667 × 375 and 568 × 320, in Cinematic and Lite, all 5 stations each. Every station opened from the dock with the right URL. The project was selected, and Open project was 102 × 44. Back to Lab returned to the lab with focus on the dock button. Browser Back and Forward followed. No overlap between the sheet and the dock, the header or the station's label. Dock buttons 105–116 × 44.75. Nothing under 44 at rest; no horizontal scroll; 0 console errors |
| Landscape scrolling by touch (`landscape-scroll-headless.json`) | 30 / 30 (763 × 251, 800 × 290 and 568 × 320, Cinematic and Lite, 5 stations each, with a project chosen). Swipes inside the sheet scroll it to its end (2 swipes at 763 × 251, scrolling 110–130 px), and Back to Lab then comes fully into view. One more swipe at the end moves neither the page nor `<main>`: the sheet is `touch-action: auto`, `overscroll-behavior: contain`. A tap on Back to Lab returns to the lab. A swipe on the scene scrolls nothing, and the next dock tap opens the next station. 0 console errors |
| Duplicate station controls (`station-controls-headless.json`; before: `station-controls-before-headless.json`) | Landscape: 10 → **5** station buttons in the tree. Tab stops: each station once, on the dock. The in-scene layer is `aria-hidden`, with 0 Tab stops. Portrait, 1024 × 768, desktop and homepage: unchanged (§5.1) |
| In-lab anchors (`anchors-headless.json`) | At 763 × 251 and 844 × 390, the first Tab is the skip link. Enter on it focuses the Engineering dock button. The menu's Projects does the same, and the menu's Experience opens Experience with focus on its heading. Nothing scrolls. Portrait 360 × 691: the same, as before |
| Hero heading accessible text | "Explore my world of products, tools and ideas." (portrait tree, `portrait-a11y-headless.json`) |
| Touch announcements | No "Press Escape" anywhere in the tree or live region. Station: "‹Station› selected. ‹Summary›" |
| Portrait regression (`portrait-a11y-headless.json`, M1.4Y's `mz-a11y.mjs`) | No duplicate names, no unnamed controls, 0 console errors. Targets: only "Skip to lab stations" (24 × 16, visually hidden until focused) is under 44, as in M1.4Y and §5. The simulated keyboard sequence, panel order and sheet positions are as in §5 |
| Isolation, `707f679` against final (`isolation.json`) | Pixel-identical (0 differing pixels) and fingerprint-identical for desktop Lite, portrait tablet, portrait phone (at rest and selected), the homepage (1648, 1366, 390 × 844, 844 × 390) and the project pages. Desktop Cinematic and 1024 × 768: 0 pixels, with only the 3 port-only rows (§7). Lab at 844 × 390: differs, the intended landscape dock |
| Scripts | Homepage: 703,361 bytes (`707f679`: 702,861; `bc93d6a`: 702,822). `/lab-v2`: 717,710 (`707f679`: 717,180) |
| Console and hydration errors | 0 in every run |

**Notes on the method:**

- **Touch scroll:** `Input.synthesizeScrollGesture` doesn't scroll in headless Chrome, so the scroll check drives raw DevTools touch events (`touchStart`, then `touchMove`, then `touchEnd`).
- **Isolation script hang:** `mf-isolation.mjs` hung while waiting for Chrome to answer `Browser.close`. It now waits 2 s at most. Nothing else in it changed.
- **Not run:** no full historical performance suite, and no GPU or tap-latency profiling. The portrait station view's CSS and markup are unchanged, and its pixels are identical.
