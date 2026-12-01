# M1.5E — The approved laboratory becomes the homepage

**Date:** 1 December 2026
**Branch:** `feat/lab-v2`, from `a028b94`.

**Owner approval (1 December 2026), covering:**
- `/` as the laboratory homepage;
- `/lab-v2` as a temporary 307 compatibility redirect;
- the six project routes kept as they are;
- the updated internal navigation and history behaviour (§3);
- the cookie migration to `/`;
- the existing Cinematic, Lite and mobile renderers.

The implementation was committed as reviewed. The finalization added only the test updates in §8 and this record.

**Scope:** a routing migration. No scene, artwork, animation, Static Lite asset or project content changed. No deployment or DNS change.

**Result:**
- `/` now serves the approved laboratory, until now at `/lab-v2`. It is the same code, moved, not rebuilt.
- `/lab-v2` is a compatibility redirect to `/` that keeps its query.
- The six project pages keep their `/lab-v2/projects/…` URLs, and every way back from them leads to `/`.
- **Desktop:** in 17 paired cases, `/` is pixel-identical to the approved `/lab-v2`. Images, preloads and animation timing are identical too.
- **Mobile first visit:** unchanged (desktop Chrome with device emulation).

**Evidence:**
- Scripts: `docs/m1.5e/scripts/`.
- Results: `docs/m1.5e/results/`.
- Screenshots: `docs/m1.5e/work/` (git-ignored).

## 1. Route structure

| Route | Before (`a028b94`) | Now |
|---|---|---|
| `/` | The earlier homepage: `LabScene`'s `plate` variant (M1.1–M1.3). Every Open project said *Coming soon*. No mobile layout. | **The approved laboratory**, previously `app/lab-v2/page.tsx`: Cinematic, Static Lite (`?render=lite`) and the mobile station view, with project pages linked |
| `/?station=…&project=…` | Deep links into the earlier homepage | Deep links into the laboratory. The same normalization (`lib/lab-url.ts`). |
| `/lab-v2` | The approved laboratory, `noindex`, titled "Lab v2 (experimental)" | **307 to `/`, query unchanged** |
| `/lab-v2/projects/{sqlorbit, tablerefresh, arimap, armat, aziz, wallpapers}` | 200 | 200, unchanged URLs |
| `/lab-v2/projects/koreez` and unknown slugs | 404 | 404 (Koreez keeps *Coming soon* in the lab) |

## 2. Files changed

| File | Change |
|---|---|
| `app/page.tsx` | Now holds the laboratory page from `app/lab-v2/page.tsx`, unchanged in substance. Differences: it has no `metadata` export, so it keeps the root layout's title and description, as `/` always had. Lab, the active entry and the compact header get the view-aware destinations below. |
| `app/lab-v2/page.tsx` | **Deleted** (moved to `app/page.tsx`). Its URL is now the redirect. |
| `next.config.ts` | `redirects()`: `/lab-v2` → `/`, `permanent: false` (307) |
| `lib/lab-v2-pages.ts` | `LAB_V2_PATH = "/lab-v2"` becomes `LAB_PATH = "/"`. New helpers: `labHomeHref(view)` (`/` or `/?render=lite`) and `labCompactNav(view)`. `labV2Nav`'s Lab is now `labHomeHref(view)` (before: `"/"`, which led to the earlier homepage). The project-page helpers are unchanged. |
| `components/project/ProjectDetail.tsx` | Uses `LAB_PATH`. The header's Projects and About are now `/#lab-stations` and `/#lab-intro`. *Back to the lab*, Lab and Experience come from the same helpers, so they now lead to `/…`. |
| `components/lab/HeaderStationLinks.tsx` | Two changes; see §3. |
| `components/lab/MobileLab.tsx` | `LabCompactHeader` takes an optional `nav` (default `NAV_ITEMS`), and carries `data-lab-header-stations`, so its Lab and brand are handled in place like the desktop header's. |
| `components/lab/LabRendererSwitch.tsx`, `components/lab/lab-layout.ts` | Cookie `path=/` and expiry of the old cookie (§4); comments |
| `app/lab-v2/projects/[slug]/page.tsx` | Comment only. Metadata unchanged: still `noindex` and "— Lab v2 (experimental)" (§9). |
| `scripts/static-lite/bake.mjs`, `scripts/static-lite/README.md` | The bake source is now `/?render=lite&lite=layered`. On a development server it still renders the layered Lite scene at scale 1 (checked). No bake was run. |
| `README.md` | A routes note: `/` is the laboratory, and the M1.1-baseline checks (now `npm run visual:retired-home`, M1.2–M1.3 evidence scripts) describe the earlier homepage |
| `scripts/visual/homepage.mjs` (new) | The focused check behind `npm run visual` (§8) |
| `docs/m1.5e/baseline/*.png` (new, 3 files) | Its references: the approved laboratory, captured from `/lab-v2` at `a028b94` before the migration |
| `package.json` | `visual` now runs `homepage.mjs`. The retired homepage's suite is `visual:retired-home`. |
| `scripts/visual/check.mjs` | Header comment only: it describes the retired homepage, and how to run it now |
| `.gitignore` | Keeps the three baselines (`docs/**/*.png` is otherwise local) |

**Not changed:**
- the scene (`SceneV2`, `ChargeLine`, `EnergySurge`, every station component), `LabScene.tsx`, `globals.css`;
- every file under `public/`;
- the Static Lite images and manifest;
- `data/`.

`npm run static-lite:check` confirms that none of the Lite sources changed.

**Legacy code kept, not deleted:**
- `LabScene`'s `plate` variant and the components and artwork only it uses (the earlier homepage, under `public/scene/` outside `v2/` and `static-lite/`) are no longer reachable from any route.
- Removing them needs a reference review of what the v2 scene still imports from those modules and folders. That is left to a separate cleanup.

## 3. Internal links

| Link | Before | Now |
|---|---|---|
| Brand, on the lab and on project pages | `/`, the earlier homepage | `/`, the lab |
| Header Lab, on the lab | `/`, the earlier homepage | `/` or `/?render=lite` (the view is kept), **handled in place** |
| Header Lab, on project pages | `/lab-v2…` | `/…` with the view parameters |
| Header Experience | `/lab-v2?station=experience` | `/?station=experience` (selected in place, M1.4P) |
| Header Projects and About on project pages | `/lab-v2#lab-stations`, `/lab-v2#lab-intro` | `/#lab-stations`, `/#lab-intro` |
| *Back to the lab* on project pages (top and footer) | `/lab-v2?station=…&project=…` | `/?station=…&project=…` |
| Related project without a page | `/lab-v2?station=…&project=…` | `/?station=…&project=…` |
| Open project | `/lab-v2/projects/<slug>` | unchanged |
| Compact (phone) menu: Lab | `/`, the earlier homepage | `/` with the view, **handled in place** |
| Compact menu: Experience, Projects | `#station-experience`, `#lab-stations` (the dock's handling) | unchanged |

**In place: `HeaderStationLinks`.**
- **The bug it fixes.** With the lab now at `/`, a click on Lab (or the brand) while a station is selected was a router navigation to the same page. That changes the URL to `/` but leaves the station selected, because the state is only read from the URL on mount and on Back/Forward.
- **The fix.** A plain click on a header link to the lab itself (no station, same view parameters) now returns to the lab through the lab's own state, as *Back to Lab* does. That pushes one history entry, so browser Back re-selects the station. With no station selected, nothing happens.
- **Anchors (`#…`) are now left to the browser and the dock.** They resolve against the current URL, so a station's query would otherwise make them read as that station. That is what made the compact menu's Experience unusable while another station was selected.
- **A side effect of the anchor rule.** On desktop, Projects (`#lab-stations`) while a station is selected now behaves as a normal anchor. Before, it was swallowed by re-selecting the current station.
- **Unchanged behaviour:** modified clicks (new tab), project pages, and links outside the two headers.

## 4. The layout cookie

| | Before | Now |
|---|---|---|
| Name, values | `lab-layout`, `station` or `scene` | unchanged |
| Path | `/lab-v2` | **`/`** |
| Lifetime, SameSite | one year, Lax | unchanged |
| Written by | `LabRendererSwitch`, when the value isn't already set | unchanged |

**Migration strategy: the smallest safe one.**
- The new cookie is written at `path=/`.
- Whenever it is written, the old one is expired (`lab-layout=; path=/lab-v2; max-age=0`).
- No other cookie, no copying of the old value, nothing new stored.

**Why not copy the old value:**
- A page at `/` can neither read nor receive a `path=/lab-v2` cookie.
- The old value only spared a returning visitor the server's first guess. That guess (the user agent's mobile flag) is right for portrait phones and desktops anyway.

**What returning visitors see:**
- **Phones and desktops:** nothing different.
- **A returning landscape phone or portrait tablet:** one re-render on its first visit to `/`, exactly as on a first visit, and the cookie is then correct.

**Measured** (`results/mobile-cookie.json`; one cookie jar per profile shared by both servers, as on one site):

| Scenario | Cookies afterwards | Renderer |
|---|---|---|
| Fresh phone, first visit to `/` | `lab-layout=station; path=/` | Station view, no refresh |
| Same phone, reload | unchanged | Station view: the server reads the cookie. 0 RSC requests. |
| Fresh landscape phone, first visit (server guesses station, client corrects) | `lab-layout=scene; path=/` | Cinematic after one refresh, as before |
| Same landscape phone, reload | unchanged | Cinematic from the server, 0 refreshes |
| Phone that visited `/lab-v2` on `a028b94` (old cookie), then `/lab-v2?station=educational` on the new build | **Only** `lab-layout=station; path=/`. Chrome removed the old cookie. | Station view, Educational selected |
| Desktop that visited `/lab-v2?render=lite` on `a028b94`, then the same URL on the new build | **Only** `lab-layout=scene; path=/` | Lite, at `/?render=lite` |

Cinematic and Lite remain a URL parameter (`render=lite`), not a cookie, so they are unaffected.

## 5. Mobile first visit

Desktop Chrome with device emulation, fresh profiles, production builds. **Desktop-emulated: no physical phone was connected.** The M1.4V figures are a reference only; these are new measurements of both builds side by side.

| Case | Server | HTML | `/scene/` refs | Image preloads | Images on load | Renderer | Canvases | Running animations | Dock tap loads |
|---|---|---|---|---|---|---|---|---|---|
| Phone 390 × 844 (Android user agent) | `/lab-v2` (`a028b94`) | 60,449 B | 1 | 0 | 1 file, 1,616 KB (the plate) | station | 0 | 0 | 1 sprite, 168 KB |
| | **`/` (new)** | 59,849 B | 1 | 0 | 1 file, 1,616 KB | station | 0 | 0 | 1 sprite, 168 KB |
| Phone 360 × 691 | `/lab-v2` | 60,449 B | 1 | 0 | 1 file, 1,616 KB | station | 0 | 0 | 1 sprite, 245 KB |
| | **`/`** | 59,849 B | 1 | 0 | 1 file, 1,616 KB | station | 0 | 0 | 1 sprite, 245 KB |
| Landscape phone 844 × 390 | `/lab-v2` | 60,449 B | 1 | 0 | 103 files, 6,748 KB (the scene, by design) | cinematic | 1 | 0 | — |
| | **`/`** | 59,849 B | 1 | 0 | 103 files, 6,748 KB | cinematic | 1 | 0 | — |
| Tablet 768 × 1024 (desktop user agent) | `/lab-v2` | 696,317 B | 796 | 14 | 103 files, 6,748 KB, then station view | station | 0 | 0 | 1 sprite, 269 KB |
| | **`/`** | 695,661 B | 796 | 14 | 103 files, 6,748 KB, then station view | station | 0 | 0 | 1 sprite, 269 KB |
| Desktop 1672 × 941 | `/lab-v2` | 696,317 B | 796 | 14 | 102 files, 5,132 KB | cinematic | 1 | 0 | — |
| | **`/`** | 695,661 B | 796 | 14 | 102 files, 5,132 KB | cinematic | 1 | 0 | — |

**Findings:**
- **Identical in every case.** The HTML is ~600 bytes smaller: the title and robots tags differ. The full Cinematic renderer doesn't mount on portrait phones. Station sprites still load only when a station is chosen. Nothing runs continuously.
- **One difference: fewer RSC requests on `/`** (0–1 on the new build vs 2–3 on the baseline). These are link prefetches. On `/lab-v2`, the header's Lab and brand pointed at another route (`/`) and were prefetched; on `/` they point at the page itself.
- **Tablet first visit (pre-existing).** A tablet sending a desktop user agent still downloads the scene before switching (M1.5D, P2-3).

## 6. Desktop visual comparison

`hm-compare.mjs` compares `results/compare.json`, as follows:
- **Baseline:** `a028b94`'s production build serving `/lab-v2…`.
- **Candidate:** this tree's production build serving `/…`.
- Both are Turbopack builds over the same `public/`.
- Each case uses a fresh profile per server.
- Reduced motion is used for deterministic frames. The two "motion" cases run full motion with every animation paused at 2 s.

| Case | Renderer | Pixels differing | Images, preloads, animation timing | Fingerprint rows differing |
|---|---|---|---|---|
| Desktop Cinematic, at rest | cinematic | **0** | identical | 3* |
| Engineering selected | cinematic | **0** | identical | 3* |
| Creative Studio + Wallpapers selected | cinematic | **0** | identical | 3* |
| Cinematic, full motion (paused at 2 s) | cinematic | **0** | identical | 3* |
| Engineering + SQLOrbit, full motion | cinematic | **0** | identical (1 animation each) | 3* |
| Lite, at rest | lite | **0** | identical | 0 |
| Lite, Playground + AZIZ | lite | **0** | identical | 0 |
| 1366 × 768, Experience | cinematic | **0** | identical | 3* |
| 1024 × 768 (compact header) | cinematic | **0** | identical | 3* |
| Tablet 768 × 1024 | station | **0** | identical | 0 |
| Phone 390 × 844, at rest | station | **0** | identical | 0 |
| Phone, Engineering + SQLOrbit | station | **0** | identical | 0 |
| Phone, Lite, Creative Studio | station | **0** | identical | 0 |
| Landscape phone 844 × 390 | cinematic | **0** | identical | 3* |
| Landscape phone, Lite, Playground | lite | **0** | identical | 0 |
| Project page SQLOrbit, desktop | — | **0** | identical | 0 |
| Project page AZIZ, phone | — | **0** | identical | 0 |

\* **The 3 fingerprint rows:** the computed `background-image` of three hidden light layers. The URL is resolved to absolute, so it carries the server's port (`:3121` vs `:3120`); the files are the same.

**Every case:**
- **Layout, camera framing, station positions, connections, M1.5C shadows and powered artwork:** identical (0 differing pixels, none of them in the arcade's time-based canvas).
- **Animation timing:** identical. Every CSS animation and transition was compared by name, duration, delay, easing and iterations.

**Intended differences:**
- the document title, now the site's own instead of "Lab v2 (experimental)";
- the `noindex` robots tag, which `/` never had;
- link `href`s (§3).

## 7. Redirects and deep links

From `curl` against the production build. `npm run visual` re-checks the first five redirects, every project route and the 404s (`results/visual-home.txt`).

| Request | Response |
|---|---|
| `/lab-v2` | 307 → `/` |
| `/lab-v2?station=engineering` | 307 → `/?station=engineering` |
| `/lab-v2?station=engineering&project=sqlorbit` | 307 → `/?station=engineering&project=sqlorbit` |
| `/lab-v2?render=lite&floor=original&station=creative&project=wallpapers` | 307 → the same query on `/` |
| `/lab-v2?station=ENGINEERING&project=bogus&utm_source=x` | 307 → the same query on `/`. The page then normalizes it in place, as before. |
| `/lab-v2?render=lite&lite=layered` | 307 → the same query on `/`. In production the parameter is ignored, as before. |
| `/lab-v2#lab-stations` (browser) | `/#lab-stations`: the browser keeps the fragment |
| `/lab-v2/` | 308 → `/lab-v2`, then 307 → `/` (Next's trailing-slash redirect first: the only two-hop case) |
| `/lab-v2/projects/<six slugs>` | 200 |
| `/lab-v2/projects/koreez`, `/lab-v2/projects/unknown` | 404 |

**Redirect behaviour:**
- One hop for every `/lab-v2` URL without a trailing slash.
- The redirect is **temporary (307)** while the migration awaits approval, so no browser caches it. At launch it can become permanent (308) with `permanent: true`.

## 8. Verification

| Check | Result |
|---|---|
| `npm run typecheck` | **PASS** |
| `npm run build` | **PASS.** Routes: `ƒ /`, `ƒ /lab-v2/projects/[slug]`, the icons, `/_not-found`. Before the build, the stale route types left in `.next/dev/types` by an earlier development server had to be regenerated: they still listed the deleted `app/lab-v2/page.tsx`. A development server started briefly did that. |
| `npm run static-lite:check` | **PASS:** 6 images, 224 sources, baked at `56fc21c`. No source changed and no re-bake. |
| Visitor journey (`hm-journey.mjs`, `results/journey.json`): desktop, desktop Lite, phone 390 × 844, landscape phone 844 × 390 | **PASS:** 70 steps, 0 failures, 0 console errors or exceptions (see the list below) |
| Keyboard and reduced motion (`hm-keyboard.mjs`, `results/keyboard.json`) | **PASS** (see below) |
| Keyboard: Enter on header Lab with a station selected (`hm-keyboard-lab.mjs`) | **PASS:** returns to `/`, focus stays on Lab with a visible ring, one history entry |
| Desktop and mobile visual comparison (`hm-compare.mjs`) | **PASS:** 17 of 17 cases with 0 differing pixels |
| Mobile first visit and cookie (`hm-mobile-cookie.mjs`) | **PASS** (§4, §5) |
| Console and hydration errors | **0** across every script above |
| Unintended image or asset changes | **None.** `git status` shows no change under `public/` or to the Static Lite manifest. |
| **Finalization:** `npm run typecheck`, `npm run build`, `npm run static-lite:check` | **PASS.** TypeScript is clean, the build succeeds (same routes as above), and Static Lite is current (6 images, 224 sources, `56fc21c`). |
| **Finalization:** `npm run visual`, the new focused check (`results/visual-home.txt`) | **PASS:** 52 of 52 checks, 0 console errors. The three appearance comparisons show **max delta 0** against the approved `a028b94` references. |
| **Finalization:** the M1.4L project-navigation scripts (`results/project-nav.txt`) | **193 pass.** The 13 failures are all expected; see below. |

**Updated test expectations.**

- **`npm run visual` targeted the retired homepage.** It was `scripts/visual/check.mjs`, which compares `/` with the M1.1 baseline (`docs/m1.1/homepage-1648x928.png`). It also probes that homepage's own DOM: the plate scene's lights and the orbit, and every Open project being *Coming soon*.
  - **It is kept** as `npm run visual:retired-home`, with a header note. No route serves that homepage any more.
  - **Porting its interaction checks** to the laboratory would be broad work, left to a later milestone (§9).
- **`npm run visual` is now `scripts/visual/homepage.mjs`.** It is focused and takes about two minutes against a production build.
  - **Appearance:** `/` Cinematic, `/?render=lite`, and `/` on a portrait phone, at rest with reduced motion. The arcade canvas is excluded because it is time-based.
  - **References:** the approved laboratory as captured from `/lab-v2` at `a028b94`, before the migration (`docs/m1.5e/baseline/`, lossless). These are the approved appearance, **not regenerated from the new code**. No other baseline was touched.
  - **Routes:** the redirects, the six project routes, and the Koreez and unknown 404s.
  - **Deep links:** the 13 M1.3B normalization cases, reused from `urls.mjs`.
  - **Navigation:** Open project, *Back to the lab*, browser Back and Forward, Lab and brand returning to the resting lab in place, direct visits and refresh.
  - **Lite:** kept through the redirect and through Lab.
  - **Mobile first visit:** no Cinematic artwork, the cookie at `path=/` with the old cookie removed.
  - **Errors:** console errors and exceptions.
- **Project-page tests are kept intact.**
  - The M1.4L scripts (`docs/m1.4l/work/<project>-nav.mjs`) and their tracked results were not modified.
  - To check them, scratch copies were run with only the lab's path moved (`/lab-v2` → `/`; project URLs untouched).
  - **All five pages' content, links, round trips, history, view parameters, 404s and keyboard checks pass** (193).
  - **10 failures are expected by the migration:** each script asserts that the retired homepage `/` still shows *Coming soon* and its old header.
  - **3 were stale before this milestone:** SQLOrbit's M1.4L.2 script predates TableRefresh's page.
  - Unmodified, the AZIZ and Armat scripts pass 25 and 23 checks, then stop at *Back to the lab*, which they expect at `/lab-v2?…`.

**What the journey checked:**
- All five stations and all six project pages: Open project, *Back to the lab*, Related.
- Browser Back and Forward across pages.
- A direct visit to a project page, a refresh of it, and Back/Forward from it.
- `/lab-v2?station=creative&project=wallpapers` landing selected on `/`.
- `/lab-v2#lab-stations` keeping its fragment.
- Koreez still *Coming soon*.
- Header Lab and brand with a station selected: in place, and Back re-selects the station.
- **Lite kept through every route:** `/lab-v2?render=lite`, then a project page, then Lab, then in-place Lab.
- **Phone:** the dock, the compact menu's Lab in place, its Experience opening the station, and *Let's Talk*.
- **Landscape:** dock navigation, a project page and back.

**What the keyboard run checked:**
- With reduced motion, on `/`: Tab to Engineering (13 Tabs, as on `/lab-v2` in M1.5D), Enter, the project, Open project, the project page, Back, Escape.
- Focus visible throughout; 0 running animations once selected.

**Screenshots** (review only: git-ignored under `docs/m1.5e/work/` and not committed. The committed references are the three baselines above):

| # | Capture | Path |
|---|---|---|
| 1 | Homepage, desktop | `sheets/desktop-cinematic.png`; raw: `compare/desktop-cinematic-root-new.png` |
| 2 | Homepage, portrait phone | `sheets/phone-390x844.png`; raw: `compare/phone-390x844-root-new.png` |
| 3 | Engineering selected | `sheets/desktop-cinematic-engineering.png`, `sheets/desktop-cinematic-engineering-motion.png` |
| 4 | Creative Studio selected | `sheets/desktop-cinematic-creative.png` |
| 5 | Landscape-phone navigation | `sheets/5-landscape-dock.png`; raw: `review/05a…05c` |
| 6 | Project page returning to `/` | `sheets/6-project-return.png`; raw: `review/06a…06d` |
| — | Lite, and the landscape phone at rest | `sheets/desktop-lite.png`, `sheets/landscape-phone-844x390.png` |
| — | Every paired capture (baseline and new) | `compare/<case>-lab-v2-a028b94.png`, `compare/<case>-root-new.png` |

Each comparison sheet shows the approved `/lab-v2` (`a028b94`), the new `/`, and a map of differing pixels. All of them are empty.

## 9. SEO boundaries and launch dependencies

**SEO state after this milestone:**
- **`/`** keeps the root layout's title and description, and has no robots restriction, as the earlier homepage had. No canonical URL, Open Graph, Twitter metadata, `robots.txt` or sitemap was added, and no domain was invented.
- **Project pages** keep their M1.4L metadata: `noindex, nofollow`, titles "<Project> — Lab v2 (experimental)".

**Before launch.** The publication audit (M1.5D, kept locally, not yet in Git) lists these items. M1.5G covers the SEO ones.

**SEO:**
1. **Project-page indexing:** remove `noindex, nofollow` from `/lab-v2/projects/[slug]` and drop "Lab v2 (experimental)" from their titles. If the project URLs move to `/projects/[slug]`, add redirects from `/lab-v2/projects/…` in the same way.
2. **Domain metadata:** `metadataBase` from the chosen domain, canonical URLs, Open Graph and Twitter metadata with an approved image, `robots.ts` and `sitemap.ts`. No domain has been chosen yet.
3. **The redirect:** make `/lab-v2` permanent (308) at launch.

**Contact and content:**

4. **Contact:** a *Let's Talk* action on project pages below 1024 px, where there is none today.
5. **Content:** the About text and profile links, the Koreez representation, and the placeholder search. These need owner content or decisions.

**Maintenance (optional, after launch):**

6. **Legacy cleanup:** the `plate` variant of `LabScene` and its artwork, after a reference review.
7. **Tests:** port the retired suite's interaction checks (`visual:retired-home`: hover, keyboard, touch, invariants, camera framing at other sizes) to the laboratory. Then update the M1.4L project scripts' lab path and their stale expectations.

## 10. Limitations

- **Devices and browsers:** all browser checks were headless Chrome with device emulation. No physical phone, no Safari or Firefox.
- **Assistive technology:** TalkBack, VoiceOver, Android large text and a physical keyboard are still untested (unchanged from M1.5D).
- **Real hosting:** not tested. Next's `redirects()` run in `next start` and on hosts that run Next.js; a host that bypasses Next's routing would need its own rule.
