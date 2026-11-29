# M1.4Z: Android accessibility fixes

**Status:** prototype, not committed. The landscape layout needs the owner's visual approval before any commit (§10).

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

## 2. Files changed

| File | Change |
|---|---|
| `components/project/ProjectDetail.tsx` | `TOUCH_44`: an invisible, absolutely positioned `::before`, 44 px tall, centred on the link and as wide as it. Below `lg` only (`max-lg:`). Applied to:<ul><li>the compact header's brand and Lab links (that header is hidden from `lg`);</li><li>both "Back to the lab" links;</li><li>the Links section.</li></ul>Wrapped rows in the Links section are 20 px apart below `lg`, not 16, so two rows' areas can't overlap. Each page has one link today, so nothing moves |
| `components/lab/LabHero.tsx` | The last line's space is part of its own text node (`"and "`), not a separate whitespace-only node. Chrome's accessibility tree drops whitespace-only nodes |
| `components/lab/LabState.tsx` | The station announcement no longer ends "Press Escape or Back to Lab to return." |
| `components/lab/MobileLab.tsx` | Adds `LANDSCAPE_PHONE_QUERY`. Going back to the lab returns focus to the dock button wherever the dock is shown, now including landscape phones. The comment describes the landscape layout |
| `app/globals.css` | <ul><li>The station sheet's look and its 44 px target rules move to a block shared by station mode and landscape phones. Portrait sheet positioning stays in the station-mode block, with the same values.</li><li>A new landscape-phone block.</li><li>Below 640 px, the landscape dock shows the short name "Creative".</li></ul> |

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

## 5. Accessibility semantics

The review is of the code plus the phone's accessibility tree (portrait, re-run of the M1.4Y script; `results/portrait-a11y-phone.json`).

| Item | Finding | Action |
|---|---|---|
| Hero heading | Was "…tools andideas.", now **"Explore my world of products, tools and ideas."** (h1 and the hero region). The visible text is unchanged: the homepage is pixel-identical (§7) | Fixed (D1) |
| Station announcement (polite live region, `LabState`) | Now "Engineering selected. Developer tools and production engineering." Project announcements are unchanged, and so is "Back in the lab." | Fixed (D4). How to go back is already there in two places: Back to Lab, the button that follows in the panel, and its `aria-keyshortcuts="Escape"`, which tells keyboard and screen-reader users about the key. Escape still works (LabState's key handler is unchanged) |
| Dock and in-scene station buttons | `aria-expanded` + `aria-controls` pointing at the panel: the disclosure pattern, which is valid for a button that shows a panel. The tree says "expanded", not "selected" | No change; `aria-pressed` or `aria-current` would add no information. In landscape there are two sets of station buttons (in the scene, then the dock), both controlling the same panels |
| Focus on panel headings | Opening a station moves focus to the panel's `h2` (`tabindex="-1"`); deep links don't move it | Kept: useful for keyboard users, and there's no evidence against it |
| D5: possible double announcement | Focus on the heading ("Engineering, heading") and the live region ("Engineering selected. …") can both speak. D4 has shortened the second | **Needs TalkBack.** If both are spoken, the smallest fix is to drop the station sentence from the live region and keep the focus move |
| Hidden panels | `inert` and `visibility: hidden` when closed; the tree exposes only the open one. Back to Lab's name is "Back to Lab" (the "Esc" badge is hidden on touch layouts) | Correct |
| D6: hero landmark | While a station is open, the hero `region` keeps the hidden heading's name and contains the open panel's own region | Not changed. Renaming it (for example to its eyebrow, "Inside my lab") would change the homepage's landmark too. Owner decision; TalkBack would show whether it matters |
| Other live regions | Each panel's "coming soon" notice (polite, only on activation), and Next.js's route announcer (`alert`, empty) | Correct |

**Portrait regression:** compared with the M1.4Y run on the same phone, these are identical:

- targets, focus order, the simulated keyboard sequence, the environment and the sheet positions;
- console errors: 0.

The accessibility tree differs only in the corrected heading name and the shorter announcement. The `clipped` lists are gone because the script now excludes visually hidden text (M1.4Y caveat).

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

## 10. Owner decisions required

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
