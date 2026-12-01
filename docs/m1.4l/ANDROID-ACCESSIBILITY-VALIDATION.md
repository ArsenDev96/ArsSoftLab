# M1.4Y: Android accessibility validation (29 Nov 2026)

**Scope:** the mobile lab (`/lab-v2`, portrait station mode) at `707f679`, on a physical POCO C85. Validation only: no application code, artwork, cache policy or dependency changed. Nothing committed.

**Recommendation: PARTIAL** (§12).

**What the automated checks on the phone found:**

- **The portrait lab is sound:**
  - every control is named, with correct states and focus handling;
  - the dock, menu, Back to Lab and project actions are at least 44 × 44 CSS px;
  - there is no horizontal scroll;
  - Android's "Remove animations" removes the station cross-fade and leaves nothing running.

**Not tested:**

- **TalkBack** (the owner chose to skip it);
- **large text** (the owner's change never reached the device).

**Defects found:**

- **Undersized targets** on the project pages, and in the landscape scene;
- **a few naming and announcement details.**

**How to read this report:**

- **Every result is labelled automated or manual.**
- **No TalkBack result is claimed.**

## 1. Device and browser environment

| Item | Value |
|---|---|
| Device | POCO C85, Android 16, connected over USB (ADB) |
| Browser | Chrome 157.0.8103.50 |
| Viewport (portrait) | 360 × 691 CSS px, device pixel ratio 2, visual viewport scale 1; station mode active |
| Build | Production build of `707f679` (clean tree), served on `127.0.0.1:3110` only, reached through `adb reverse`; no network exposure |
| Tab | One Chrome tab on `localhost:3110/lab-v2` |
| Accessibility tools on the device | TalkBack, Switch Access and the Android Accessibility Menu are installed; `uiautomator` is available. Nothing was enabled through ADB |
| Settings at the start | font scale 1.0; accessibility off, no services; magnification off; animator scale unset (default 1), transition and window scales 1.0; density 320 dpi |
| Settings at the end | the same. The animator scale now reads an explicit **1.0** instead of unset (the same effective value), after the owner switched "Remove animations" off again |
| ADB setting changes | **All refused** by HyperOS, so nothing changed: font scale, the animation scales and display density each failed with `WRITE_SETTINGS` / `WRITE_SECURE_SETTINGS`, as did enabling TalkBack. Every setting change was therefore left to the owner |

No serial number, account or other personal device data is recorded.

## 2. Testing methods

| Method | What it is | What it isn't |
|---|---|---|
| **Accessibility tree** (`Accessibility.getFullAXTree` through Chrome DevTools on the phone) | The tree Chrome builds and hands to Android's accessibility services: roles, names, states, focusability, live regions | **Not** what TalkBack speaks, nor how a person navigates it |
| **Rendered geometry** (in the page on the phone) | Boxes of visible interactive elements, a hit-test at each centre, overlaps; clipping, the sheet's fit, scroll width | **Not** a judgement of comfort with a finger |
| **Simulated keyboard** (`Input.dispatchKeyEvent`) | Tab, Enter, Space and Escape as Chrome receives them from a keyboard | **Not** a physical keyboard, and **not** screen-reader usage |
| **DevTools touch events** (`Input.dispatchTouchEvent`) | Taps at element centres, inside Chrome | **Not** a finger; Android's input path before Chrome is skipped |
| **Owner, by hand** | Changing device settings | The owner did no TalkBack or finger testing in this milestone (§11) |

**Landscape:** checked by Chrome's viewport emulation on the phone (800 × 360), not by a physical rotation.

## 3. TalkBack results

**NOT TESTED.**

**Why:**

- **Through ADB:** enabling TalkBack this way was refused by the device (§1).
- **By hand:** the owner tried twice; the phone reported no accessibility service running either time.
- **The owner then chose to skip TalkBack.**

**Not validated, so:**

- reading order as spoken;
- announcement of the station names and the selected state;
- focus movement as heard;
- whether project links and Back to Lab can be reached by swipe;
- the menu, project pages and browser Back under TalkBack;
- duplicate announcements.

§4 gives the automated basis for each of these, and §11 the hypotheses for a TalkBack session to confirm.

## 4. Accessibility-tree findings (automated)

**Source:** `a11y-default.json`, five states.

| Check | Result |
|---|---|
| Interactive controls without an accessible name | **0** in every state |
| Duplicate names among interactive controls | **0** |
| Dock buttons | `button` "Engineering", "Educational", "Playground", "Creative Studio" (the full name, though "Creative" is shown) and "Experience", each with `expanded` false. The selected one reports **`expanded: true`** (a disclosure pattern, `aria-controls` → its panel). So the selected state is exposed as expanded rather than "selected" |
| Station panels | Only the open one is exposed: a `region` named by its heading ("Engineering"), with `h2` and an `h3` "Projects". The four closed panels are `inert` and absent from the tree |
| Project names | `button` with `pressed` false or true ("SQLOrbit", "TableRefresh"); "Open project SQLOrbit" appears once one is chosen |
| Back to Lab | `button` "Back to Lab", `keyshortcuts: Escape` |
| Compact header and menu | link "Arsen Manukyan — ArsSoftLab home"; `button` "Menu" with `expanded`. When open: a navigation landmark "Primary" with Lab, Projects, Experience, About and Let's Talk |
| Render preference (Cinematic/Lite) | Hidden in portrait (`display: none`), so absent from the tree. In landscape it is a `fieldset` with a legend "Rendering mode" and two radio buttons |
| The scene image | One image. At rest, the lab's description; with a station, "Engineering, lit, in the stone laboratory." Older views during a fade are `aria-hidden` |
| Hidden Cinematic content | **Not exposed.** The Cinematic scene isn't mounted in station mode (M1.4V), and no in-scene titles or chips appear in the tree |
| Live region | One polite region. **On selection:** "Engineering selected. Developer tools and production engineering. Press Escape or Back to Lab to return." **With a project:** "SQLOrbit selected. A Node.js developer tool …" |
| Landmarks | banner, main, the hero `region`, the "Lab stations" navigation; plus the open station's region, and "Primary" when the menu is open |
| **Hero heading's name** | **"Explore my world of products, tools andideas."** with no space between "and" and "ideas." (defect D1) |
| Hero region while a station is open | Still exposed with the hero heading's name, though the heading itself is hidden (D6) |

## 5. Large-text and display-scaling results

**NOT TESTED. No scaling level was in effect at any point.**

**What happened:**

- **ADB:** the font scale and display density changes were refused (§1).
- **By hand:** the owner reported setting the system text size to its largest step, twice.
- **On the device each time:**
  - Android reported `font_scale` 1.0 (and `device_font_scale` 1.0);
  - the global configuration said 1.0 at 320 dpi;
  - Chrome's page kept a 360 px viewport, a 16 px root font and 10.4 px dock labels.

**A run taken while the owner believed the text was enlarged** measured the default size, so it was discarded, not reported.

**Baseline measured at the default size** (`a11y-default.json`, for comparison later):

- **Clipping:** no clipped or off-screen visible text in any state.
- **Dock labels:** each fits its 63 px button (labels 41–57 px wide, at 10.4 px).
- **Sheets:** never scroll (194–290 px tall); they sit clear of the header (bottom 60) and the dock (top 619). Back to Lab is visible and hit-testable in every state.
- **Page width:** no horizontal scroll (scroll width 360).

**Still to test:** the system text size at its largest step, and at least one display-size step.

- **The question that matters:** whether Chrome 157 scales this page's text with the system setting at all.
- **If it does,** check:
  - the 10.4 px dock labels against their 63 px buttons;
  - the sheet's scrolling;
  - Back to Lab's reachability.

## 6. Reduced-motion results

**How it was set:**

- **The setting:** "Remove animations", switched on by the owner; Android reported all three animation scales 0.0.
- **Restored afterwards** by the owner (§1).

**Chrome's report:**

- **Immediately after the change, `prefers-reduced-motion: reduce` was false,** even after a reload.
- **After Chrome was restarted** (a force-stop and relaunch, no setting changed) it was **true**.
- **So Chrome 157 on this phone applies the setting only when Chrome starts.**
- **Undoing it needs another restart:** after the owner switched it off, a restart was needed to return to `no-preference` (confirmed).

**Under reduced motion** (`reduced-motion.json`, DevTools touch):

| Area | Behaviour |
|---|---|
| Initial scene | Station view, no canvas, **0 running animations** |
| Station selection (all five) | **Works**: the right station, sheet and sprite. **The cross-fade is removed:** the view's transition is `0s`, it swaps directly, and two views exist for under 50 ms at most. **3 s later:** one view, **0 running animations** |
| What still animates on selection | Opacity and colour only, nothing that moves. **The sheet:** a 150 ms opacity fade (its slide and 260 ms delay are removed by the existing rule). **The hero heading:** a 280 ms opacity fade. **The dock button:** its colour and ring over 220 ms, and its icon's opacity. The dock button's 1 px press movement is off |
| Project selection, menu | No animations |
| Back to Lab | The same short opacity and colour fades; nothing left running |
| Browser Back and Forward | Back returns to the lab; Forward restores Playground with its sheet |
| Console | No errors |

**Readable and navigable throughout.**

## 7. Focus and keyboard results (simulated keyboard)

**Source:** `a11y-default.json` → `keyboard`.

| Check | Result |
|---|---|
| Tab order from load | Skip to lab stations → brand → Menu → Engineering → Educational → Playground → Creative Studio → Experience → (out of the page). Logical; the hidden panels and hero aren't in the order |
| Visible focus indicator | Every tabbed control matches `:focus-visible` with a 2 px amber outline (or the menu button's ring) |
| Skip link | "Skip to lab stations" is the first stop; Enter moves focus to the Engineering dock button (station mode's handling of `#lab-stations`) |
| Enter or Space on a dock button | Opens that station; focus moves to its panel heading (`h2`, `tabindex=-1`) |
| In the panel | SQLOrbit → TableRefresh → Back to Lab. Enter on SQLOrbit selects it (`pressed`), and "Open project SQLOrbit" joins the order before Back to Lab |
| Escape inside the panel | Closes the station; focus returns to that station's dock button |
| Enter on Back to Lab | Closes the station; focus returns to the dock button |
| Menu | Enter opens it (`expanded` true; focus stays on the button). Tab reaches "Lab" first. Escape closes it and returns focus to the Menu button. Tabbing out of the menu closes it |
| Station heading focus | Receives focus on opening but shows **no focus ring** (it has `outline-none`). It's a programmatic target, not a control; noted, not counted as a defect |

No physical keyboard was used.

## 8. Touch-target measurements

**Method:** rendered boxes of visible interactive elements on the phone (CSS px), with a hit-test at each centre and overlaps between targets.

| Target | Size (W × H) | ≥ 44 × 44 | Notes |
|---|---|---|---|
| Dock buttons (×5) | 63 × 56 | **yes** | Hit-test reaches each; no overlaps |
| Menu button | 44 × 44 | **yes** | |
| Brand link (lab) | 154 × 44 | **yes** | |
| Back to Lab | 106 × 44 | **yes** | Visible above the dock in every state |
| Project names (SQLOrbit, TableRefresh) | 82 × 44, 108 × 44 | **yes** | |
| Open project SQLOrbit | 102 × 44 | **yes** | |
| Menu links (×5) | 248 × 44 | **yes** | |
| Cinematic / Lite (landscape only) | 83 × 44, 46 × 44 | **yes** | Hidden in portrait |
| Skip to lab stations | visually hidden until focused (clipped box 24 × 16) | n/a | A keyboard target, not a touch target. Its clipped box overlaps the brand link by 9 × 7 px; harmless |
| **Project pages:** "Back to the lab" | **127 × 23** | **no** | Also under WCAG 2.2's 24 px minimum height (its spacing exception was not evaluated). D2 |
| Project pages: brand link | 204 × 36 | no | D2 |
| Project pages: "Lab" link | 56 × 30 | no | D2 |
| **Landscape (800 × 360):** in-scene station titles | 51–72 × **10–11** | **no** | The scene's own labels (Educational, Engineering, Playground, Creative Studio, Experience). D3 |
| Landscape: in-scene project chips | 28–48 × **12** | **no** | AriMap, Armat, SQLOrbit, TableRefresh, AZIZ, Wallpapers, Koreez. D3 |
| Landscape: "Explore the Lab" | 67 × 40 | no | D3 |

**Portrait lab: every visible control passes,** with no overlaps between controls.

**Project pages:** only their first screen was measured.

## 9. Functional smoke test

**Source:** `smoke.json`; DevTools touch on the phone.

| Step | Result |
|---|---|
| Select Engineering | `?station=engineering`, Engineering sheet |
| Choose SQLOrbit, open its page | `/lab-v2/projects/sqlorbit` |
| Back to the lab (page link) | `?station=engineering&project=sqlorbit`, station and project restored |
| Back to Lab | `/lab-v2` |
| Select Playground, choose AZIZ, open its page | `/lab-v2/projects/aziz` |
| Back to the lab, Back to Lab | restored, then `/lab-v2` |
| Menu open, close | `expanded` true, then false |
| Browser Back, Forward | the previous entry (Playground with AZIZ), then the lab |
| Horizontal scroll | none at any step |
| Console and hydration errors | **none** (this run, the reduced-motion run and the tree runs) |

## 10. Reproducible accessibility defects

**None blocks the portrait lab's use with touch or a keyboard.**

| # | Defect | Where | Evidence | Severity |
|---|---|---|---|---|
| D1 | The hero heading's accessible name runs two words together: "tools **andideas.**" The three line spans and the highlighted word collapse the space. Whether TalkBack then says "andideas" is unconfirmed | `/lab-v2`; the homepage shares the hero (`LabHero`), not checked on the phone | Accessibility tree, every rest state | Low |
| D2 | Project pages' top controls are below 44 px: "Back to the lab" **127 × 23** (the main way back), the brand link 204 × 36, "Lab" 56 × 30 | `/lab-v2/projects/sqlorbit`, `/aziz` (portrait) | Measured on the phone | Medium |
| D3 | In landscape on a phone, the scene's in-scene station titles (10–11 px tall) and project chips (12 px) are the only way to reach stations and projects; "Explore the Lab" is 67 × 40 | `/lab-v2`, landscape (outside station mode) | Viewport emulation on the phone, 800 × 360 | Medium (landscape phone users) |
| D4 | The selection announcement tells touch and screen-reader users to "Press Escape", a keyboard key they may not have | Live region on selection | Accessibility tree | Low |
| D5 | Possible double announcement on opening a station: focus moves to the panel heading **and** the live region announces the station | Station selection | Inferred from the tree and the code. **Needs TalkBack to confirm** | Unconfirmed |
| D6 | While a station is open, the hero `region` landmark stays exposed with the hidden heading's name ("Explore my world …"). TalkBack's landmark navigation may list it | Station open | Accessibility tree | Low |

**Separate finding:** Chrome 157 reflects Android's "Remove animations" only after Chrome restarts (§6). That is browser behaviour, not a site defect.

## 11. Tests requiring owner confirmation

**Owner, by hand, on the phone:**

1. **TalkBack, the full session:**
   - reading order from the header to the dock;
   - the five station names, and how the selected one is spoken ("expanded"?);
   - opening and closing panels, and where focus lands;
   - reaching both project names, Open project and Back to Lab by swipe;
   - the menu, a project page and back, browser Back;
   - whether D1 ("andideas") and D5 (double announcement) are audible.

   **Enable it by hand:** Settings → Accessibility → TalkBack, then confirm "Allow". The phone reported no service running after both attempts here.
2. **Large text:** the largest system text size, confirmed as registered (`font_scale` above 1.0), then the same checks as §5. Also one display-size step.
3. **Finger use:** the dock, project names and Back to Lab by finger, and the project pages' "Back to the lab" (D2).
4. **Physical rotation:** the landscape scene's labels by finger (D3).
5. **A physical keyboard**, if one is available: Tab, Enter, Space and Escape as in §7.
6. **Reduced motion:** the cross-fade's removal by eye (Chrome restarted after the change).

**Still outside this milestone:**

- iOS VoiceOver, iPhone Safari and iPad;
- other Android browsers.

## 12. Android accessibility recommendation

**PARTIAL.**

**Why not PASS:**

- **TalkBack and large text, the two checks that most decide accessible use on Android, were not performed** (§3, §5).
- **Touch-target defects** remain on the project pages (D2) and in landscape (D3).

**Why not FAIL:**

- **The automated evidence for the portrait lab is consistently good:**
  - named controls with correct states;
  - logical keyboard order with visible focus;
  - focus returned on closing;
  - inert hidden panels, and no exposed Cinematic content;
  - 44 px targets with no overlaps, and no horizontal scroll;
  - correct reduced-motion behaviour;
  - no console errors.
- **Nothing found blocks use.**

**Before calling it PASS:**

- **Owner checks:** the TalkBack session and the large-text check (§11, items 1–2), done by the owner.
- **Fixes:** separately approved fixes for D2 and D3 at least, and for D1, D4 and D6 if wanted, each re-verified on the phone.
