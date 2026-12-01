# M1.5F — Professional identity and contact

**Date:** 1 December 2026
**Branch:** integrated into `feat/lab-v2` (from `c3e89e5`) as one commit, "feat: add professional About and contact experience". The WIP branch `wip/m1.5f-about-contact` stays as the recovery checkpoint.
**Status:** **approved by the owner and final** (§12). Not merged into `main`.

**Not changed:**
- the scene, artwork, shadows, energy animations, renderers, Static Lite and scene caching;
- the project routes and project content.

**Evidence:**
- scripts: `docs/m1.5f/scripts/`;
- results: `docs/m1.5f/results/`;
- screenshots: `docs/m1.5f/work/` (git-ignored, local).

**Implemented:**
- an About panel in the laboratory;
- contact links: email (primary) and GitHub, on the lab, in About and on every project page;
- search removed from the header;
- accessible names for every contact action.

**Approved by the owner** (§12): desktop About at 1366 and 1672 px, the phone and landscape About sheets, the final About wording, the header without search, the project-page contact, and the email address and GitHub profile for public display.

**Still open** (§12): LinkedIn and a CV (none configured); re-capturing `npm run visual`'s baselines on the machine that keeps running the suite.

## 1. Navigation audit (before)

| Control | Before | Problem |
|---|---|---|
| About | `#lab-intro`, the hero already on screen | Did nothing (M1.5D P1-4) |
| Let's Talk (header, phone menu) | `mailto:` the address in `data/site.ts` | Worked; its accessible name didn't say it opens email |
| Search (Ctrl K) | A button that only took focus | Placeholder (M1.5D P1-6) |
| Projects, Experience, Lab, brand | `#lab-stations`, Experience station, in-place Lab (M1.5E) | Working |
| Project pages below 1024 px | Brand and Lab only | No contact action (M1.5D P1-3) |
| Project-page footer | Back to the lab and the station's name | No contact |
| Profiles | none anywhere | No GitHub, LinkedIn or CV |

**Smallest architectural change:**
- The hero slot already changes into a station's information on desktop. On phones it becomes the sheet above the dock, and on landscape phones the sheet beside the scene.
- An About panel built on the same `lab-station-info` component and styles inherits all three layouts and the reduced-motion rules, with no new page or route and no change to `LabState`.
- Contact gets one reusable component (`ContactLinks`), used by About and by the project pages.

## 2. Professional introduction

The text is in `data/site.ts` (`ABOUT`):

> **Arsen Manukyan**
> Full-stack software engineer with seven years of experience, specializing in backend development and system architecture. I work with Node.js, NestJS, TypeScript and PHP.
> I also build independent products—from developer tools to educational platforms and games. Explore them throughout this lab.

This is the owner's own wording, supplied with the refinement (§11). It replaces the first draft ("about seven years of professional experience, focused on the backend and its architecture…"). A no-break space joins "I work", so no line ends on a lone "I".

**Where each claim comes from:**
- **Experience:** seven years, full-stack, backend development and system architecture, Node.js, NestJS, TypeScript and PHP all come from the owner.
- **Consistency with the project data:**
  - Node.js and TypeScript: SQLOrbit;
  - PHP: TableRefresh;
  - TypeScript: AriMap, Armat, AZIZ.
- **NestJS** appears in no public project. It rests on the owner's brief alone.
- **Products:**
  - developer tools: SQLOrbit, TableRefresh;
  - educational platforms: AriMap, Armat;
  - games: AZIZ, AriMap.

No employer, client, qualification, award or metric is named. The intro avoids generic phrases.

**Experience station:**
- **Recommendation:** the introduction should **not link to Experience yet**. Its only entry is Koreez, with *Coming soon*, pending the employer's clearance.
- **Later:** once the owner decides how Koreez is shown (M1.5D P1-5), a "Professional experience" link from About would be natural.
- **Unchanged:** the Koreez description, and no Koreez information was added.

## 3. Verified profile destinations

| Destination | Value | Verification | Implemented |
|---|---|---|---|
| Email | `arsmanukyandev@gmail.com`, published in `SITE.contactHref` since M1.1 | The site's own contact; a valid `mailto:`. **Authorized by the owner for public display** (§12). | **Yes**, the primary contact |
| GitHub | `https://github.com/ArsenDev96` | The account that owns this repository (`origin`) and the project repositories. The M1.4L audits record its commits as the owner's (AZIZ, Armat, TableRefresh). Public user profile (HTTP 200, 14 public repositories). **Authorized by the owner for public display** (§12). | **Yes**: a supporting profile, opens in a new tab |
| LinkedIn | — | No profile in the repository, project data or audits | **No**: owner decision |
| CV / résumé | — | No public document exists | **No**: owner decision. No CV was generated. |
| Phone | — | — | Never published |

**Profile note:** the GitHub profile also lists public repositories that earlier audits chose not to link directly. For example, `tableRefresh` contains internal working notes (`TABLEREFRESH-CONTENT-AUDIT.md`). Linking the profile doesn't link them, but they become one click away. The owner has authorized the profile link (§12). Tidying those repositories remains optional, before launch.

## 4. Contact implementation

**About panel** (`components/lab/AboutPanel.tsx`, mounted in `LabHero`):

**Opening it:**
- any link to `#about` on the lab: the header's About, and About in the phone menu;
- arriving at `/#about`, which is the project pages' About.

**Behaviour:**
- **Opening:** adds no history entry. If a station is selected, it first returns to the lab, as *Back to Lab* does.
- **Closing:** Escape, *Back to Lab*, selecting a station (title, dock, chip, header Experience), or browser Back/Forward. Closing drops an arrival `#about`, so a reload doesn't reopen it.

**Content:**
- the name;
- the introduction;
- the amber rule;
- **Email me** and **GitHub**;
- *Back to Lab* (Esc).

**Desktop layout** (after the refinement, §11):
- The camera stays at rest, so the Engineering label stays at reference (425, 323), with its icon from x 360.
- **Wide zone:** the name, the introduction and the products line. It ends above the label (y < 302 in reference px).
- **Narrow zone:** the rule, the contact links and *Back to Lab*, left of the icon (x < 300).
- While About is open, the eyebrow ("Inside my lab") yields its line to the name, as the hero heading yields its slot.
- **Readability:** the text carries the in-scene copy's halo (`.lab-copy-shadow`'s text-shadow). A soft shadow (two CSS radial gradients sized in reference px, no image) sits behind it, over the left window and the servers. The shadow fades with the panel and is not painted while About is closed.

**Phones and tablets in portrait:** the sheet above the dock.

**Landscape phones:** the sheet below the header, on the left. It scrolls; at 763 × 251 it is 123 px tall.

**Header** (`components/ui/SiteHeader.tsx`):
- **Search removed:** `SearchTrigger` is no longer rendered. The file is kept; Ctrl K no longer does anything. The Cinematic/Lite selector moves right into the freed space (§10).
- **Let's Talk:** unchanged visually. Its accessible name is now "Let's Talk by email", also in the phone menu.

**Project pages** (`components/project/ProjectDetail.tsx`), one component for all six:
- **Below 1024 px:** *Let's Talk* (email) on the right of the *Back to the lab* row, at the top of the page. A 44 px touch area, hidden on desktop, where the header already has it.
- **Footer, every size:** **Get in touch**, with the email address written out (for visitors without a mail client) and GitHub. 44 px touch areas below 1024 px. *Back to the lab* and the station line follow.
- **Unchanged:** project URLs, *Back to the lab*, and every section.

**Accessible names:**
- "Email me at ⟨address⟩", "GitHub profile (opens in a new tab)" and "Let's Talk by email".
- The visible text comes first in each, so voice control matches it.

**No contact form or backend, and no new dependency.**

## 5. Owner information

**Resolved** (§12):
- **Email:** `arsmanukyandev@gmail.com`, authorized for public display. A domain address can replace it once a domain exists (M1.5D owner decision 10); only `SITE.contactHref` and `PROFILES.email` in `data/site.ts` change.
- **GitHub:** `https://github.com/ArsenDev96`, authorized for public display.
- **About wording:** the owner's own text (§2), approved.
- **Header change:** search hidden, approved.

**Still open:**
1. **LinkedIn:** the profile URL, if it should appear. The component accepts it once it's added to `PROFILES` in `data/site.ts`. No placeholder was added.
2. **CV:** a real public document, if wanted. None exists, none was created, and no placeholder was added.
3. **Experience link from About:** recommended after the Koreez decision (§2). Koreez is unchanged.
4. **`npm run visual`'s baselines:** re-capture them now that the header is approved, on the machine that keeps running the suite (§11, §12).

## 6. Files changed

| File | Change |
|---|---|
| `components/lab/AboutPanel.tsx` (new) | The About panel |
| `components/ui/ContactLinks.tsx` (new) | Email and GitHub links, reused by About and the project pages |
| `data/site.ts` | `PROFILES` (verified destinations), `ABOUT` (the text). NAV_ITEMS About is `#about` (was `#lab-intro`). |
| `components/lab/LabHero.tsx` | Mounts `AboutPanel` in the hero slot |
| `app/globals.css` | Hides the heading and explore cue while About is open, as for a station. Adds the desktop shadow, the 44 px links in the sheet, and no shadow on phones. |
| `components/ui/SiteHeader.tsx` | Search removed; Let's Talk accessible name |
| `components/lab/MobileLab.tsx` | Let's Talk accessible name in the phone menu; comment |
| `components/project/ProjectDetail.tsx` | *Let's Talk* in the top row below 1024 px; the footer's "Get in touch" |

**Not in the integration:** `scripts/visual/cdp.mjs`. The WIP checkpoint carried a test-harness change to it (§12): Chrome launched without default extensions, its temp files kept inside the profile, and a reliable profile cleanup. It is general tooling, not M1.5F, and the M1.5F scripts work without it.

**Not changed:**
- the scene components;
- `LabState`, `HeaderStationLinks` and `LabRendererSwitch`;
- every file under `public/`;
- the Static Lite manifest, `next.config.ts` and the project data.

## 7. Accessibility

`results/checks.json`, `results/contrast.json`. Automated, headless Chrome.

| Check | Result |
|---|---|
| Semantics | **PASS.** About is a `section` named by its `h2` (the creator's name), in the hero slot, after the station panels. It's not a dialog: it's non-modal and the lab stays usable, like a station panel. `inert` while closed. The project footer adds an `h2` "Get in touch". |
| Reading order | **PASS.** Name, introduction, products, contact links, *Back to Lab*. |
| Focus | **PASS.** Opening moves focus to the heading. Tab reaches Email me, GitHub and *Back to Lab*, each with a visible focus ring. Closing returns focus to the About link, or to the menu button on phones. |
| Escape and close | **PASS.** Escape, *Back to Lab* by click, Enter or tap, a station selection, or browser Back. |
| Link names | **PASS** (see §4). External links say they open in a new tab. |
| Reduced motion | **PASS.** The panel uses the station panels' reduced-motion transitions. After closing, the heading's 620 ms fade-in (on desktop, with the eyebrow's, on the same timing) is the only thing that runs, then nothing. |
| Touch targets | **PASS.** In the About sheet, every control is ≥ 44 px at 320, 390, 763 × 251, 844 × 390 and 768. On project pages below 1024 px, *Let's Talk*, the footer links and *Back to the lab* are 44 px. |
| Contrast (desktop About, against the actual backdrop) | **PASS.** After the refinement (§11), measured at 1648 × 928 against the 95th-percentile-brightest background pixel in each element's box: name 8.05:1, introduction 8.94:1, products 8.15:1, Email me 7.65:1, GitHub 8.74:1, *Back to Lab* 5.42:1. Median background: 11–20:1. Without the text halo (the shadow alone), the lowest is *Back to Lab* at 4.58:1. Before the refinement: 7.87–10.40:1 under a darker shadow. |
| Not tested | TalkBack, iPhone VoiceOver, Android large text and a physical keyboard. None is claimed. |

## 8. Responsive results

`results/checks.json`. Desktop Chrome with device emulation; no physical device.

| Size | About | Notes |
|---|---|---|
| 320 × 640 touch | Sheet above the dock | No horizontal overflow; all controls on screen, ≥ 44 px; dock usable |
| 390 × 844 touch | Sheet above the dock | Same. A dock station closes About and opens the station. |
| 763 × 251 touch (landscape) | Sheet below the header | Scrolls (`overflow-y: auto`) and ends above the dock. *Back to Lab* reachable, 44 px. |
| 844 × 390 touch (landscape) | Sheet below the header | Same |
| 768 × 1024 touch | Sheet above the dock | Same |
| 1366 × 768 | Hero slot | Clear of the Engineering label: 18 px above it, 51 px left of its icon (§11) |
| 1648 × 928 and 1672 × 941 | Hero slot | Clear of the Engineering label: 22 and 23 px above it, 61 and 62 px left of its icon (§11) |

**At every size:**
- no continuously running animation, and no new image download (the shadow is CSS);
- the mobile first visit is unchanged: one image, no Cinematic artwork (`npm run visual`).

**Project pages** (all six at 390 and 1648; AZIZ also at 320, 768 and 1366):
- no horizontal overflow;
- contact at the top below 1024 px (header on desktop) and in the footer;
- *Back to the lab* to `/?station=…&project=…`;
- URLs unchanged.

## 9. Visual review

Local and git-ignored, under `docs/m1.5f/work/review/`:

| # | Capture | Path |
|---|---|---|
| 1 | Homepage with About, desktop | `01-about-desktop-1672.png`, `01-about-desktop-1648.png`, `01-about-desktop-1366.png` |
| 2 | Header with the updated controls | `02-header-1672.png`; before/after: `02-header-before-after.png` |
| 3 | About on mobile | `03-about-phone-390.png`, `03-about-phone-320.png`, `03-about-tablet-768.png` |
| 4 | About on landscape phones | `04-about-landscape-763x251.png`, `04-about-landscape-844x390.png` |
| 5 | Desktop project page with contact | `05-project-aziz-top-desktop-1648.png`, `05-project-aziz-footer-desktop-1648.png` |
| 6 | Mobile project page with contact | `06-project-aziz-top-phone-390.png`, `06-project-aziz-footer-phone-390.png`, `06-project-aziz-top-tablet-768.png`, `06-project-aziz-footer-tablet-768.png` |
| 7 | Full homepage reference (artwork isolation) | `07-home-rest-1672.png` |

## 10. Final verification

| Check | Result |
|---|---|
| `npm run typecheck` | **PASS** |
| `npm run build` | **PASS** |
| `npm run static-lite:check` | **PASS:** current (6 images, 224 sources, `56fc21c`). No source changed and no re-bake. |
| About and contact checks (`af-checks.mjs`) | **PASS:** 44 of 44. They cover interactions, keyboard, focus, Escape, history, `/#about`, Lite, phone, dock, the landscape sheet, seven responsive sizes and 14 project-page cases. |
| Console and hydration errors | **0** in every check |
| Homepage isolation (`npm run visual`, `results/visual-home.txt`) | 50 pass and 2 fail, as expected (below) |

**The two failures:** the Cinematic and Lite appearance comparisons fail **only inside x 1166–1440, y 18–56**, where the Cinematic/Lite selector moved right after the search control was removed.
- The scene differs from the approved `a028b94` references in **0 pixels** outside that box.
- The phone view is pixel-identical.
- Routes, deep links, navigation, Lite, the mobile first visit and the cookie all pass.

**After you approve the header**, `docs/m1.5e/baseline/lab-cinematic-1672x941.png` and `lab-lite-1672x941.png` need re-capturing, so `npm run visual` passes again. They were left unchanged, so they still describe the approved laboratory until then.

## 11. Desktop About refinement (1 December 2026)

**Scope:** typography, spacing and readability of desktop About, plus the owner's About wording (§2). The mobile and landscape sheets, the header, the project-page contact, station navigation, and keyboard and focus behaviour are unchanged. There are no scene, artwork or Static Lite changes, no new dependency and no new animation.

### Problem

At the checkpoint the products line ended 14 px above the Engineering label at 1672 px, 13 px at 1648 and 11 px at 1366. It ran straight over the label. The parts were packed tightly: 8 px between the name and the introduction, and 6 px between the paragraphs.

A wide layout can't add room there:
- The name, a three-line introduction and a two-line products line need about 180 reference px.
- The eyebrow's line to the label offers about 178.
- Below the label's top (y 312), only about 215 px of width stays clear of the icon. That is too narrow for prose: a prototype put the products line there at five lines, and the actions dropped onto the laptop desk.

### Change

Desktop only: `app/globals.css`, a media query that is the complement of the station sheet's. Phones, landscape phones and tablets in portrait keep the inline values.

| | Before | After (reference px) |
|---|---|---|
| Eyebrow while About is open | Shown | Yields its line to the name, as the hero heading yields its slot; the panel moves up 25.6 |
| Panel width | 430 | 480 |
| Introduction | 16 / 22.5, 8 below the name | 16.5 / 24, 12 below the name, up to 472 wide |
| Products line | 14.5 / 20.5, 6 below | 15 / 21.5, 12 below, up to 472 wide |
| Rule, links, *Back to Lab* | 14, 10 and 8 above | 18, 12 and 10 above |
| Text halo | None | `.lab-copy-shadow`'s text-shadow, as on the station labels |
| Backdrop shadow | Two ellipses at 0.82 / 0.84 peak | The same two, refitted to the new text block, at 0.74 / 0.72 peak |

Other files:
- `components/lab/AboutPanel.tsx`: class hooks on the two paragraphs (`lab-about-intro`, `lab-about-products`); the markup is otherwise unchanged.
- `data/site.ts`: the owner's wording.
- Evidence tooling: `scripts/af-geometry.mjs` and `scripts/af-contrast.mjs` (new), `results/geometry.json` (new), and `results/checks.json` and `results/contrast.json` (re-run).

### Result

`results/geometry.json`, from `scripts/af-geometry.mjs`. Text rows exclude screen-reader-only text.

| Size | Above the Engineering label | Left of its icon | Lines |
|---|---|---|---|
| 1672 × 941 | 23 px (was 14) | 62 px | introduction 3, products 2 |
| 1648 × 928 | 22 px (was 13) | 61 px | 3, 2 |
| 1366 × 768 | 18 px (was 11) | 51 px | 3, 2 |

The composition is identical at the three sizes: they share the reference aspect, so every length scales with `--u`. Contrast: §7.

### Verification

| Check | Result |
|---|---|
| `npm run typecheck` | **PASS** |
| `npm run build` | **PASS.** The first run failed on stale generated types in `.next/dev/types`, left by a dev server from before `app/lab-v2/page.tsx` was removed. That folder is build output; it was cleared and the build passed. |
| `npm run static-lite:check` | **PASS:** current (6 images, 224 sources, `56fc21c`). No re-bake. |
| `af-checks.mjs` | **PASS: 44 of 44** (interactions, keyboard, focus, Escape, history, `/#about`, Lite, phone, dock, the landscape sheet, seven responsive sizes, 14 project-page cases) |
| Console and hydration errors | **0** |
| Contrast | **PASS** (§7). On this machine (no Python), computed with `scripts/af-contrast.mjs`, a Node port of `af-contrast.py` using the same metric. |
| Mobile sheets | Unchanged layout. Panel boxes are identical to the checkpoint at 390, 763 × 251, 844 × 390 and 768. At 320 the new wording takes one more line, so the sheet is 21 px taller; it still clears the dock, and every control stays on screen at ≥ 44 px. |
| Resting homepage (About closed) | **Pixel-identical to the checkpoint** in Cinematic and Lite at 1672 × 941 and the phone at 390 × 844: 0 differing pixels. |

**`npm run visual` on this machine:** it reports 49 passed and 3 failed. The three are the appearance comparisons against the approved baselines (1672 Cinematic, 1672 Lite and 390 phone). It gives **the same three failures, with the same pixel counts, for the unmodified checkpoint `6740c4b`**: 28 406, 15 447 and 7 909 px over 2.
- The heatmaps show faint noise over the whole frame, with bands at tile edges.
- This is the local Chrome's rendering, not the refinement. The checkpoint's own run (§10, a different session) had only the two expected header failures, and the phone was identical.
- Re-capture the baselines after the header approval, on the machine that will keep running the suite.

### Evidence (local, git-ignored)

| # | Capture | Path |
|---|---|---|
| 1 | Desktop About, 1672 | `work/review/01-about-desktop-1672.png` (also `work/refine/after-1672.png`; before: `work/refine/before-about-1672.png`) |
| 2 | Desktop About, 1366 | `work/review/01-about-desktop-1366.png` (also `work/refine/after-1366.png`; before: `work/refine/before-about-1366.png`) |
| 3 | Mobile About, 390 | `work/review/03-about-phone-390.png` (320: `03-about-phone-320.png`) |
| 4 | Header reference | `work/review/02-header-1672.png` |
| — | Other review captures | the rest of `work/review/` (§9's list, re-captured) |
| — | Homepage suite runs | `work/refine/visual-home.txt` (refinement), `work/refine/visual-home-checkpoint.txt` (checkpoint) |

### Trade-offs (accepted with the owner's approval, §12)

1. **The eyebrow:** "Inside my lab" is hidden while About is open, on desktop only. Keeping it would mean the products line runs over the label again, or the name shrinks below the station panels' size. Phones and landscape phones keep it.
2. **The widest lines:** they reach about x 587 at 1672 (the introduction's second line and the products line's first), over the edge of the left window and its foliage. The shadow and the halo keep them at 8:1 or better.
3. **The rule:** it sits level with the top of the Engineering label but 240 px to its left. It reads as the end of the text block, as the hero's rule does.
4. **1366 px:** the body text is 13.5 px (introduction) and 12.3 px (products), because the hero scales with the scene. That is the same scale as the station panels at that width.

The refinement is complete and approved (§12). The decisions it left open are resolved in §5.

## 12. Owner approval and integration (1 December 2026)

### Approved by the owner

- Desktop About at 1366 and 1672 px (the refinement in §11, including its trade-offs).
- The phone and landscape-phone About sheets.
- The final About wording (§2).
- The header without search.
- The project-page contact actions.
- **Public display of both contact destinations:**
  - email `arsmanukyandev@gmail.com`;
  - GitHub `https://github.com/ArsenDev96`.

No further visual change was made after approval. There are no LinkedIn or CV placeholders, and Koreez is unchanged.

### Final About copy

> **Arsen Manukyan**
> Full-stack software engineer with seven years of experience, specializing in backend development and system architecture. I work with Node.js, NestJS, TypeScript and PHP.
> I also build independent products—from developer tools to educational platforms and games. Explore them throughout this lab.

Actions: **Email me**, **GitHub**, *Back to Lab* (Esc).

### Integration

- `feat/lab-v2` was fast-forwarded to `origin/feat/lab-v2` (`c3e89e5`). The two WIP commits (`6740c4b`, and the refinement on top of it) were then squashed into **one commit, "feat: add professional About and contact experience"**. History was not rewritten and nothing was force-pushed.
- `wip/m1.5f-about-contact` stays as the recovery checkpoint.

**`scripts/visual/cdp.mjs` is excluded.** The WIP checkpoint carried a change to it, made before M1.5F:
- Chrome launched with `--disable-extensions`, `--disable-default-apps` and `--disable-component-update`;
- its `TEMP` pointed into the throwaway profile;
- `close()` waits for Chrome's exit before removing the profile, with retries.

This is general test-harness hygiene, not part of About or contact, and every M1.5F script runs on the baseline `cdp.mjs` (the checks below did). It is kept for separate review on the local branch **`chore/cdp-chrome-hygiene`** (one commit on `c3e89e5`). It is also still in `6740c4b` on the WIP branch.

### Final verification (the integrated tree, baseline `cdp.mjs`)

| Check | Result |
|---|---|
| `tsc --noEmit` | **PASS** |
| `npm run build` | **PASS** |
| `npm run static-lite:check` | **PASS:** current (6 images, 224 sources, `56fc21c`). No re-bake. |
| `af-checks.mjs` | **PASS: 44 of 44.** About opens and closes (header, phone menu, `/#about`, Escape, *Back to Lab*, a station, browser Back). Focus and Tab order. Email is a `mailto:` to `arsmanukyandev@gmail.com`; GitHub is `https://github.com/ArsenDev96` in a new tab, `noopener noreferrer`. Seven responsive sizes. Project-page contact on all six pages at 390 and 1648, and AZIZ at 320, 768 and 1366. |
| Console and hydration errors | **0** |
| Desktop layout (`af-geometry.mjs`) | Clear of the Engineering label: 23 / 22 / 18 px above it and 62 / 61 / 51 px left of its icon at 1672 / 1648 / 1366 |
| Contrast (`af-contrast.mjs`) | 5.42–8.94:1 worst case (§7) |
| Laboratory artwork | **Unchanged.** The resting Cinematic and Lite at 1672 × 941 and the phone at 390 × 844 are pixel-identical to the checkpoint's (0 differing pixels). |
| `npm run visual` | 49 passed, 3 failed. The 3 are the machine-specific appearance comparisons (below). Routes, deep links, navigation, Lite, the mobile first visit and the cookie pass. |

### Known machine-specific visual-test differences

On this Windows machine, `npm run visual`'s three appearance comparisons fail against the approved M1.5E baselines (`docs/m1.5e/baseline/`): 1672 Cinematic, 1672 Lite and 390 phone.
- **Not caused by M1.5F:** the unmodified checkpoint `6740c4b` gives the same three failures, with identical pixel counts (28 406, 15 447 and 7 909 px over 2), and M1.5F's resting captures match the checkpoint's to the pixel.
- **Cause:** the heatmaps show faint noise over the whole frame, banded at tile edges: this Chrome's rasterization. The checkpoint's own run in an earlier session (§10) had only the expected header-selector failures, and the phone was identical.
- **Action:** with the header approved, re-capture `lab-cinematic-1672x941.png` and `lab-lite-1672x941.png` (and check the phone) on the machine that will keep running the suite, not this one.

### Remaining accessibility limitations

- **Not tested:** TalkBack, iPhone VoiceOver, Android large text and a physical keyboard. The keyboard checks are automated (CDP key events); none of these is claimed.
- **Text size at 1366 px:** desktop About's body text is 13.5 and 12.3 px, scaled with the scene as the station panels are. Browser zoom enlarges it.
- **Contrast floor:** *Back to Lab* is the lowest at 5.42:1 (4.58:1 without the text halo), measured against the static Cinematic frame. The energy animation isn't behind it.

### Remaining launch requirements

1. LinkedIn and a CV, if wanted: neither is configured, and no placeholder exists.
2. Re-capturing `npm run visual`'s baselines for the approved header (above).
3. The Experience link from About: after the Koreez decision. Koreez is unchanged.
4. Optional: tidy the GitHub profile's public repositories that hold internal notes (§3).
5. A domain email address, when a domain exists (§5).
6. The SEO and deployment phase.
