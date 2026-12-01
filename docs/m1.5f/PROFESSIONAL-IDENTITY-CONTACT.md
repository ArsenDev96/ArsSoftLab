# M1.5F — Professional identity and contact

**Date:** 1 December 2026
**Branch:** `feat/lab-v2`, from `c3e89e5`
**Status:** implementation candidate for owner visual review. **Not committed or pushed.**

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

**Awaiting the owner** (§5):
- LinkedIn and a CV;
- confirmation of the email address and the GitHub profile for public launch;
- sign-off on the About wording;
- approval of the header change, after which `npm run visual`'s references need updating (§10).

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
> Full-stack software engineer with about seven years of professional experience, focused on the backend and its architecture: Node.js, NestJS, TypeScript and PHP.
> I also design and build my own products: developer tools, educational platforms and games, each at its station in this lab.

**Where each claim comes from:**
- **Experience:** about seven years, full-stack, backend focus, Node.js, NestJS, TypeScript and PHP all come from the owner's brief.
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
| Email | the address published in `SITE.contactHref` since M1.1 | The site's own approved contact; a valid `mailto:` | **Yes**, the primary contact |
| GitHub | `https://github.com/ArsenDev96` | The account that owns this repository (`origin`) and the project repositories. The M1.4L audits record its commits as the owner's (AZIZ, Armat, TableRefresh). Public user profile (HTTP 200, 14 public repositories). | **Yes**: a supporting profile, opens in a new tab |
| LinkedIn | — | No profile in the repository, project data or audits | **No**: owner decision |
| CV / résumé | — | No public document exists | **No**: owner decision. No CV was generated. |
| Phone | — | — | Never published |

**Profile note (owner decision):** the GitHub profile also lists public repositories that earlier audits chose not to link directly. For example, `tableRefresh` contains internal working notes (`TABLEREFRESH-CONTENT-AUDIT.md`). Linking the profile doesn't link them, but they become one click away. Confirm the profile link, or tidy those repositories, before launch.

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

**Desktop layout:**
- The camera stays at rest, so the wide lines end above the Engineering label (y < 318 in reference px), and the rows below the rule are narrow enough to stay left of it.
- A soft shadow (two CSS radial gradients sized in reference px, no image) sits behind the text, over the left window and the servers. It fades with the panel and is not painted while About is closed.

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

## 5. Owner information still required

1. **LinkedIn:** the profile URL, if it should appear. The component accepts it once it's added to `PROFILES` in `data/site.ts`.
2. **CV:** a real public document, if wanted. None exists, and none was created.
3. **Email:** confirm the current Gmail address as the long-term public contact, or provide a domain address once a domain exists (M1.5D owner decision 10).
4. **GitHub:** confirm the profile link, given the public repositories it exposes (§3).
5. **About wording:** confirm the introduction, especially "about seven years" and NestJS, which no public project shows.
6. **Experience link from About:** recommended after the Koreez decision (§2).
7. **Header change:** approve hiding the search; then update `npm run visual`'s references (§10).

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
| Reduced motion | **PASS.** The panel uses the station panels' reduced-motion transitions. After closing, the heading's 620 ms fade-in is the only thing that runs, then nothing. |
| Touch targets | **PASS.** In the About sheet, every control is ≥ 44 px at 320, 390, 763 × 251, 844 × 390 and 768. On project pages below 1024 px, *Let's Talk*, the footer links and *Back to the lab* are 44 px. |
| Contrast (desktop About, against the actual backdrop) | **PASS.** Measured against the 95th-percentile-brightest background pixel in each element's box: name 7.98:1, introduction 9.89:1, products 8.66:1, Email me 9.81:1, GitHub 10.40:1, *Back to Lab* 7.87:1. Median background: 12–20:1. The first backdrop gave *Back to Lab* 4.39:1, so the lower gradient was strengthened. |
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
| 1366 × 768 | Hero slot | Clear of the Engineering label |
| 1648 × 928 and 1672 × 941 | Hero slot | Clear of the Engineering label |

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
