# M1.5B: Wallpapers project presentation

**Status:** approved by the owner and committed, 1 Dec 2026 (§10).
- Wallpapers is presented as a **concept-stage project, in design**.
- The page is final as reviewed. The one content change is the project summary, now "A message-led wallpaper collection in design."
- §1–9 are the review-stage record.

**Branch:** `feat/lab-v2`, from `8a7fe95`.

**Scope:** a project page for Wallpapers at `/lab-v2/projects/wallpapers`, reached from the Creative Studio station.

**Summary:**
- **No wallpaper artwork, app code or release exists in the repository**, so the page presents Wallpapers as a concept in design. It shows no images.
- Its visual weight comes from typography:
  - the project's principle, set large under the hero;
  - the four creative directions, each named in its own type treatment;
  - a status timeline that separates what is defined from what is in progress and what is planned.
- It reuses the existing project-page component, extended with three optional data fields. Every other page renders exactly as before.

## 1. Verified project facts

| Fact | Source | Used on the page |
|---|---|---|
| Positioning "Wallpapers that speak to you." | This brief; owner decision recorded in M1.4L.8A | Tagline and page description |
| Four visual directions: cinematic storytelling, bold editorial typography, minimalist emotional design, surreal and symbolic imagery | This brief | Creative direction |
| Principle: the image reinforces the message rather than decorating a quotation | This brief; M1.4L.8A §4 | Statement, Overview |
| Format: portrait 9:20, 1440 × 3200 px | Owner decision, M1.4L.8A §4 (a specification, not a measured file) | Product vision, as a design format |
| Moods: emotional, motivational, philosophical, funny, bold, personal | Owner decision, M1.4L.8A §4 | Product vision |
| Language: English first | Owner decision, M1.4L.8A §4 | Facts, Product vision |
| A mobile app is planned | Owner decision, M1.4L.8A §1 | Described as planned only |
| Lab summary "A collection of message-driven wallpapers…" | `data/projects.ts`, unchanged by owner decision | Unchanged |

**Searched in this repository** (all of it, excluding builds and `node_modules`):
- **Artwork:** no wallpaper images, and no `public/projects/wallpapers/`.
- **App code:** none.
- **References:** only `data/projects.ts`, `data/zones.ts`, test scripts and documentation.

M1.4L.8A's wider search (the office computer and the owner's public repositories) found none either. The ChatGPT conversations where the concepts were developed have never been available.

**Not used, because unverified:**
- the "more than 100 concepts" (a planning figure, not a collection size);
- the number of finished wallpapers;
- any app feature, platform, stack, store, release or date;
- tools, typefaces, message authorship;
- AZIZ as a related project (W6 still open).

## 2. Assets available

**None.** No wallpaper artwork, screenshots or app material exists in the repository, and none was created. There are no placeholders, mockups, stock images, generated art or device frames.

## 3. Narrative

| Part | Content |
|---|---|
| **Hero** | Eyebrow "Creative Studio · Project" (amber dot), the name, the positioning, and the facts: Status *In design*, Category *Creative / Visual design*, Role *Creator & Designer*, Languages *English*. No platforms or release rows |
| **Statement** (the primary visual) | "The principle" — *The image doesn't decorate the words. **It says them too.*** |
| **01 Overview** | What it is (phone wallpapers built around a short message); the idea (words first, image and type carry the same feeling); where it stands (design stage, wallpapers being made, app planned) |
| **02 Creative direction** | One line on how the directions relate, then four cards, one per direction, with a one-sentence description each |
| **03 Product vision** | The collection first; a mobile app planned to carry it to the phone. Format, moods, language |
| **04 Project status** | Timeline: **Defined** (idea, principle, directions, format, moods), **In progress** (the wallpapers themselves; finished pieces will appear once complete), **Planned** (a mobile app) |

**Left out, as the brief allows:**
- **Wallpaper collection:** no verified artwork, so no empty gallery.
- **Links, related project, technology stack, contributions:** nothing verified to put in them.

**About the copy:** the direction descriptions, the statement and the Overview wording are new drafts for the owner's review. They interpret the brief's directions; they claim no facts beyond §1.

## 4. Implementation

**Changed files:** two, plus this folder. No dependency, stylesheet or asset was added.

**[`data/projects.ts`](../../data/projects.ts):**
- `wallpapers.detail`: the content above.
- Three optional fields, all documented in the type:
  - `ProjectDetail.statement` (`lines`, `label`);
  - `ProjectSection.variant`: `"cards"` or `"timeline"`;
  - `ProjectSectionItem.look`: `letterbox`, `heavy`, `quiet` or `symbol`, for cards;
  - `ProjectSectionItem.state`: `done`, `current` or `planned`, for the timeline.
- `ProjectSectionItem` names the item type the sections already used.

**[`components/project/ProjectDetail.tsx`](../../components/project/ProjectDetail.tsx):**
- **`Statement`:**
  - A band under the hero. The lines are `clamp(2.5rem, 7vw, 6rem)`; the first lines are light (weight 260) and muted, the last heavy (680) in the heading colour.
  - The only motion on the page: the two lines rise into place once, 900 ms with a 160 ms stagger, and only when the visitor allows motion. With reduced motion they are simply visible.
  - Its CSS is inline in the component; `globals.css` is unchanged.
- **`Cards`:**
  - Two across from 640 px. Each card has a number, its term as an `h3` in its look, and a line under it.
  - The looks are type only:
    - `letterbox`: wide caps between two rules;
    - `heavy`: weight 800, tight;
    - `quiet`: light, lowercase, a small dot;
    - `symbol`: a CSS eclipse mark, decorative and hidden from assistive technology.
- **`Timeline`:**
  - Three stages across from 768 px, stacked below, joined by a hairline.
  - The marker shape repeats the state: filled, half filled, outline. The state is always written in the stage's heading too, never shown by colour alone.

All three render only when their data is present, so the other five pages' markup is unchanged (§7). The Wallpapers page uses the existing header, facts, numbered sections, Back links and footer.

**The lab:**
- Wallpapers now has page content, so the lab's Open project for it is a link. This comes from the existing `projectsWithPages()`; no lab code changed.
- The station artwork, the Creative Studio station and Static Lite are untouched.
- The homepage `/` keeps "Coming soon": it links by `href`, which stays unset.

**Ready for the real collection later:**
- Add the five approved portrait finals as `detail.media`, with measured sizes, alt text and captions, plus `mediaNotes` for provenance and fonts.
- Add a section `{ id: "collection", title: "The collection", showMedia: true }`.
- The existing `ScreenRow` lays out all-portrait images five across, staggered, with the full-size viewer, which suits 9:20 wallpapers.
- No component change is needed.
- At the same time, move "The wallpapers themselves" from *In progress* to *Defined*, and drop the Overview's "in the making".

## 5. Described as planned (not claimed)

- **The mobile app:** "planned", in the Overview, Product vision and the status timeline. No features, platform or timing.
- **The wallpapers:** "being made" / "In progress". There is no count, and none is shown.
- **Format, moods and language:** stated as the collection's design specification (owner decisions), not as properties of measured files.

## 6. Visual results

Screenshots are in `docs/m1.5b/work/shots/`, which Git ignores. They were taken in headless Chrome against the production build.

| File | Shows |
|---|---|
| `1-wallpapers-hero-desktop-1648x928.png` | Desktop hero, first screen: the hero, then the principle band beginning |
| `2-wallpapers-full-desktop-1648.png` | The full page on desktop (1648 × 3302) |
| `3-wallpapers-full-mobile-390.png` | The full page on a 390 px phone (390 × 4289) |
| `4a-lab-creative-wallpapers-selected.png` | The lab, Creative Studio open with Wallpapers selected: summary and "Open project →" |
| `4b-lab-to-wallpapers-page.png` | The page that link opens |
| `5-compare-aziz-…png`, `5-compare-arimap-…png` | The AZIZ and AriMap heroes at the same size, for comparison |

**Compared with the existing pages:**
- **The same frame:** header, eyebrow, title scale, amber rule, facts panel, numbered sections and footer. The first screen reads as part of the same portfolio as AZIZ and AriMap.
- **What is distinctive:**
  - the principle set at display size;
  - the four type treatments;
  - the status timeline.
- **Restraint:**
  - one amber accent, the station's colour;
  - one short motion;
  - no imagery standing in for work that doesn't exist yet.
- **Mobile:**
  - the statement scales down;
  - cards stack into one column;
  - the timeline turns vertical;
  - nothing scrolls sideways at 390 or 320 px.

**Open design point, for the owner:**
- The hero shows the name "Wallpapers" and then the positioning "Wallpapers that speak to you.", so the word appears twice.
- It is the approved positioning, so it stays as written. A shorter tagline, or the positioning moved into the statement band, would avoid the repetition.

## 7. Verification

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `next build` (production) | success; 13 static pages (12 before, plus Wallpapers) |
| `npm run static-lite:check` | exit 0, current. `data/projects.ts` and `components/project` are not Static Lite sources; no re-bake |
| `wallpapers-nav.mjs`, production build | **64 passed, 0 failed** (`results/wallpapers-nav.txt`) |
| Isolation, 22 cases against `8a7fe95` | §7.2 (`results/isolation.json`) |

### 7.1 Navigation, content, layout and accessibility

Results: `results/wallpapers-nav.txt`, 64 checks.

**Lab and navigation:**
- Creative Studio's Open project links to the page, and the lab summary is unchanged.
- Koreez, still without a page, keeps the disabled "Coming soon".
- AriMap and AZIZ still link to their pages.
- **Lab → page → lab:** client-side, with no reload. Back to the lab returns to Creative Studio with Wallpapers selected.
- **History:** browser Back restores the selection, Forward returns to the page, and further Back walks the lab's own history.
- **Direct links:** with and without `render` / `floor`, the way back keeps the view.

**Routes:**
- `/lab-v2/projects/wallpapers` and the five existing pages answer 200.
- Koreez, an unknown slug and `/projects/wallpapers` are 404s.

**Content:**
- Title "Wallpapers — Lab v2 (experimental)", the description is the positioning, and the page is noindex.
- Facts, statement, section order, Overview, the four directions and the three stages are exactly as written.
- Headings run h1 → h2 → h3.
- There are no images, viewer, gallery, external links or links to other projects.
- No claim of downloads, users, ratings, stores, platforms, launches, counts or tools; American spelling throughout.

**Motion:**
- When motion is allowed, only the two statement lines animate, once, finishing within 1.5 s; then nothing moves.
- With reduced motion: no animations, the statement is visible at once, and links have no transitions.

**Keyboard:**
- Tab reaches the skip link and both Back links, each with a visible focus ring.
- Cards and stages are not focusable.

**Layout:**
- At 1648, 390 and 320 px: no horizontal scroll, the statement fits, and the cards are two across on desktop and one on phones.
- Below 1024 px every link is at least 44 px tall to touch.

**Portrait station view (390 px):** Wallpapers' Open project goes to the page and back to Creative Studio.

**Homepage `/`:** Wallpapers still shows "Coming soon", there are no project-page links, and the header is unchanged.

**Console:** no errors or exceptions.

### 7.2 Isolation

Results: `results/isolation.json`, M1.4Z's 22 cases; production `8a7fe95` (`:3111`) against this tree (`:3110`).

| Case group | Result |
|---|---|
| Homepage (5 cases) | Identical: 0 px, 0 fingerprint rows |
| Project pages: SQLOrbit, Armat, AZIZ (5 cases) | Identical |
| Lite (2), tablet, portrait phones (3), landscape phone | Identical |
| Desktop Cinematic (5 cases) | 3 fingerprint rows each, all background-image URLs that differ only in the server's port. Pixels: 0 in two cases; in the others, the time-based Cinematic light |

**Why the Cinematic pixels are noise:**
- The baseline compared with itself differs by 40,303 px at 1648 and 51,226 px at 1920 (`results/isolation-base-noise.json`).
- `lab-cinematic-selected-1648` re-ran twice at 0 px (`results/isolation-rerun.json`).

**Unchanged, as required:**
- the lab artwork, energy connections and station animations;
- Static Lite, the mobile renderer and the landscape dock;
- the accessibility fixes;
- the other case studies and the homepage.

**Not run:** the long historical visual suites.

## 8. Missing content and open decisions

| # | Item | Notes |
|---|---|---|
| W1 | **Finished, approved artwork** | The page's main gap. When supplied: five portrait finals with measured dimensions, theme, provenance, approval and alt text (M1.4L.8A §7), added as in §4 |
| W2 | App code | If any exists, where and on which platforms. Until then "planned" |
| W3 | Provenance and usage rights of the artwork | Needed before any image is shown |
| W4 | Typefaces and their licenses; who wrote the messages | Needed with the artwork |
| W5 | Role, category and status wording | Drafts used: *Creator & Designer*, *Creative / Visual design*, *In design* |
| W6 | AZIZ as the related project | Still provisional, so the page has no Related section |
| New | Copy approval | The statement, the four direction descriptions and the Overview are new wording |
| New | Hero repetition | See §6 |
| New | Lab summary | Unchanged by the earlier decision. Note that "A collection of…" reads as finished work; "A message-led wallpaper collection in design…" would match the page |

**Tests that change meaning:**
- Earlier navigation scripts (`docs/m1.4l/work/*-nav.mjs`) used Wallpapers as their "Coming soon" example and expected `/lab-v2/projects/wallpapers` to be a 404.
- Those two checks now describe the old state. They weren't re-run, and they weren't changed.
- `wallpapers-nav.mjs` uses Koreez as the example instead.
- `scripts/visual/check.mjs` uses Wallpapers only for homepage deep links, which are unchanged.

## 9. Evidence

**New and uncommitted:**
- `docs/m1.5b/scripts/wp-shots.mjs`: the review captures;
- `docs/m1.5b/scripts/wallpapers-nav.mjs`: the 64 checks;
- `docs/m1.5b/results/`: `wallpapers-nav.txt`, `isolation.json`, `isolation-rerun.json`, `isolation-base-noise.json`.

**Reused:**
- M1.4Z's `mf-isolation.mjs`;
- M1.4AC's `ac-fp-rows.mjs`, to name the fingerprint rows.

**Not committed:** the screenshots (`docs/m1.5b/work/`) are ignored by Git.

## 10. Owner approval and final state (1 Dec 2026)

### Approved content

The owner approved the page as a concept-stage project, as reviewed:

| Element | Final |
|---|---|
| Status | In design |
| Category | Creative / Visual design |
| Role | Creator & Designer |
| Tagline | "Wallpapers that speak to you." |
| Principle | "The image doesn't decorate the words. It says them too." |
| Creative direction | The four directions, as cards |
| Product vision | Collection first; the mobile app planned |
| Gallery | None until verified assets exist; no placeholder artwork |
| Motion | The statement's one-time rise; nothing with reduced motion |
| Hero | Unchanged: the name and the tagline serve different purposes (decision on §6's open point) |

**Project summary:** changed from "A collection of message-driven wallpapers combining typography, visual storytelling, and design." to **"A message-led wallpaper collection in design."**
- `projectSummary()` is shared, so it shows wherever Wallpapers is selected: the Creative Studio panel and its live announcement in `/lab-v2`, and the same panel on the homepage `/`.
- On the homepage that text is the only change; Wallpapers there still says "Coming soon".

### Verified limitations

Unchanged from §1–2:
- No wallpaper artwork, app code, release, store listing or link exists in the repository.
- The page claims none. Format, moods and language are design specifications, and the app is planned.

### Navigation checks updated

The earlier page checks used Wallpapers as their project without a page. All four (`docs/m1.4l/work/arimap-nav.mjs`, `armat-nav.mjs`, `aziz-nav.mjs`, `tablerefresh-nav.mjs`) had the same two assertions, and both now follow the new route:
- **The lab:** Wallpapers' Open project must link to `/lab-v2/projects/wallpapers`. The "Coming soon" check uses Koreez, the one project still without a page.
- **Routes:** `/lab-v2/projects/wallpapers` must answer 200; `koreez` stays a 404. It was added to TableRefresh's list, which didn't have it.

Nothing else in those scripts changed; no check was removed or loosened. `wallpapers-nav.mjs` now expects the approved summary in the lab and on the homepage.

### Final verification

Production build of the final tree:

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `next build` | success; 13 static pages |
| `npm run static-lite:check` | exit 0, current (no re-bake; nothing it watches changed) |
| `wallpapers-nav.mjs` | **65 passed, 0 failed** |
| `aziz-nav.mjs` | 54 passed, 0 failed |
| `arimap-nav.mjs` | 31 passed, 0 failed |
| `armat-nav.mjs` | 53 passed, 0 failed |
| `tablerefresh-nav.mjs` | 43 passed, 0 failed |

**What they confirm:**
- **Navigation:**
  - Wallpapers opens from Creative Studio, and its direct URL works, with and without the view parameters.
  - Back to the lab restores Creative Studio with Wallpapers selected.
  - Browser Back and Forward work.
  - No console errors, exceptions or hydration errors in any run.
- **Homepage:** unchanged apart from the approved summary text: "Coming soon", header and links as before.
- **The other five pages:** their content, related links and routes pass their own checks.
- **Isolation (§7.2, run on the reviewed page):** identical against `8a7fe95` (homepage, project pages, Lite, mobile). The only change since then is the summary string, shown only with Wallpapers selected, which no isolation case does.
- **No artwork, renderer, Static Lite or scene change:** the commit touches only `data/projects.ts`, `components/project/ProjectDetail.tsx`, test scripts with their results, and this documentation.

### Outstanding: the Wallpapers gallery

What a gallery needs before any image is shown (M1.4L.8A §7, §8):
1. **Five approved, finished portrait wallpapers**, exported at 9:20 (target 1440 × 3200 px). They should show five different messages, ideally five of the six moods.
2. **For each:**
   - the measured pixel size;
   - the mood;
   - the approval date;
   - provenance: hand-made, or the generation tool with its terms checked for portfolio use;
   - typefaces and their licenses;
   - the message's author: original wording only, with no unlicensed quotations or trademarks;
   - alt text: the message plus a description of the image.
3. **Files:** WebP in `public/projects/wallpapers/`, with PNG masters kept outside the repository. No mockups, device frames or composites.
4. **Then:**
   - `detail.media` (five portrait items), `mediaNotes`, and a section `{ id: "collection", title: "The collection", showMedia: true }`, with no component change;
   - move "The wallpapers themselves" from *In progress* to *Defined*;
   - drop "in the making" from the Overview.

**Still open:** W2 (any app code), W6 (AZIZ as related project).
