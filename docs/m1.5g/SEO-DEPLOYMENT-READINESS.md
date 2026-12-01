# M1.5G — SEO and production deployment readiness

**Date:** 1 December 2026
**Branch:** `feat/lab-v2`, from `70c6961`
**Status:** prepared, with the public project URLs finalized in **M1.5G.1** (§1, §9), on the owner's approval of the move. Committed as "feat: prepare public SEO and canonical project routes". Indexing stays off until launch (§3). Nothing was deployed. No domain was chosen, bought or configured, and no DNS was changed.

**M1.5G.1 (owner-approved):**
- **Project URLs:** the project pages moved from `/lab-v2/projects/<slug>` to **`/projects/<slug>`**. The old URLs redirect in one hop, query kept.
- **Cookie:** `lab-layout` gets `Secure` over HTTPS.
- **Unchanged:** the visible design. Project pages at the new URLs are pixel-identical to the old ones (§10).

**M1.5H (owner-approved):** the social-sharing image is installed and wired (§6): `public/social/arssoftlab-og-1200x630.png`, the same on the homepage and the six project pages, emitted only with a configured origin. Committed as "feat: add ArsSoftLab social sharing preview". Details: `docs/m1.5h/SOCIAL-PREVIEW-DESIGN.md`.

**In short:**
- **Metadata:** the site's public metadata is ready. It covers the titles, descriptions, Open Graph and Twitter cards, canonical URLs, `robots.txt` and `sitemap.xml`.
- **Indexing:** all of it stays **switched off** until a production build is given the chosen domain.
- **Launch switch:** two build-time variables. A misconfigured launch build fails instead of falling back to `localhost`.
- **Visitors:** the laboratory, the project pages, the header and contact are pixel-identical to before, and every view requests the same images (§10).

**Sources:**
- `docs/m1.5e/HOMEPAGE-MIGRATION.md`, `docs/m1.5f/PROFESSIONAL-IDENTITY-CONTACT.md`, `next.config.ts`, the App Router files and `data/projects.ts`.
- **M1.5D audit:** `docs/m1.5d/PUBLICATION-READINESS-AUDIT.md` is **not available in this checkout**. Its SEO items are taken from the list M1.5E §9 quotes, and everything else from the repository.

**Evidence:**
- scripts: `docs/m1.5g/scripts/`;
- results: `docs/m1.5g/results/`;
- captures: `docs/m1.5g/work/` (local; PNGs git-ignored).

## 1. Route and indexing inventory

| Route | Response | After launch | Before launch (every build today) |
|---|---|---|---|
| `/` | 200, rendered per request (cookie and client hints pick the renderer) | **Indexed.** Canonical: the origin. | `noindex, nofollow` |
| `/?station=…&project=…`, `/?render=lite`, `?floor=…` | 200, the same page in another view | Not separate pages: canonical is `/` | `noindex, nofollow` |
| `/projects/{sqlorbit, tablerefresh, arimap, armat, aziz, wallpapers}` | 200 | **Indexed.** Canonical: the page itself, with no query. | `noindex, nofollow` |
| `/projects/<slug>?render=…&floor=…` (view parameters) | 200, the same page | Canonical without the query | `noindex, nofollow` |
| `/lab-v2` (and any query) | Redirect to `/`, query kept | **308** (permanent) | **307** (temporary) |
| `/lab-v2/projects/<one of the six>` (and any query) | Redirect to `/projects/<slug>` in one hop, query kept | **308** | **307** |
| `/lab-v2/`, `/projects/<slug>/`, `/lab-v2/projects/<slug>/` | 308 to the URL without the slash (Next's default), then the redirect above if any | unchanged | unchanged |
| `/projects/koreez`, `/lab-v2/projects/koreez` | **404**, directly (no redirect) | No page: Koreez has no approved case study, and none was created | 404 |
| Unknown slugs (either path), `/projects`, `/lab-v2/projects`, any other path | **404**, `noindex`, directly | unchanged | unchanged |
| `/robots.txt` | 200 | Allow all; names the sitemap | Disallow all |
| `/sitemap.xml` | 200 | The homepage and six project pages | Empty |

No internal development route is public:
- `?lite=layered` only works on `next dev`.
- There is no `/lab-v2` page, only the redirect.

## 2. Public metadata

The copy is in `data/seo.ts`; the builders are in `lib/seo.ts`.
- **Sources:** every claim comes from approved repository content: the About text, and each project's summary, status, platforms and overview in `data/projects.ts`.
- **Nothing beyond those:** no adoption, ratings or achievements.
- **Removed:** "Lab v2 (experimental)" and the M1.4L-era `noindex` hard-coded on project pages.

| Page | Title (`<title>`, `og:title`, `twitter:title`) | Description |
|---|---|---|
| `/` | Arsen Manukyan — Software Engineer \| ArsSoftLab | Explore the projects and experiments of Arsen Manukyan, a full-stack software engineer building developer tools, educational platforms and interactive products. |
| SQLOrbit | SQLOrbit — SQL query diagnostics for Node.js \| ArsSoftLab | SQLOrbit is a framework-independent Node.js developer tool, in development, for finding slow, repeated and N+1 SQL queries. A project by Arsen Manukyan. |
| TableRefresh | TableRefresh — TablePress sync for WordPress \| ArsSoftLab | TableRefresh is a WordPress plugin, published on WordPress.org, that keeps TablePress tables in sync with CSV files and Google Sheets. By Arsen Manukyan. |
| AriMap | AriMap — Interactive geography-learning game \| ArsSoftLab | AriMap is a geography-learning game in development for Android and the web: explore maps, find countries and their neighbors, and test what you remember. |
| Armat | Armat — Armenian culture in three languages \| ArsSoftLab | Armat is a multilingual educational website about Armenian history, literature, culture and places, in Eastern Armenian, Western Armenian and English. |
| AZIZ | AZIZ — Three party games on one phone \| ArsSoftLab | AZIZ is a collection of three party games played together on a single phone, in Armenian and English. Available on Google Play for Android. |
| Wallpapers | Wallpapers — Message-led phone wallpapers \| ArsSoftLab | Wallpapers is a collection of phone wallpapers in design, each one built around a short message. A creative project by Arsen Manukyan. |

**Every page also carries:**
- `og:type` website, `og:site_name` ArsSoftLab, `og:locale` en_US;
- with a configured origin (M1.5H): the social image of §6 as `og:image` and `twitter:image`, and `twitter:card` `summary_large_image`; without one, no image and `summary`;
- `author` and `creator` Arsen Manukyan, with `<link rel="author">` to the approved GitHub profile;
- `application-name` ArsSoftLab.

**Limits** (enforced by `site-config.test.ts`):
- titles at most 60 characters with the suffix;
- descriptions 100–160 characters (the homepage's is 160, the candidate as given);
- six distinct titles and descriptions.

**404 pages:**
- They keep the site's default title and carry only `noindex`: Next adds it, and no root tag contradicts it.
- **Pre-existing, unchanged:** a generic 404 (not a project slug) has two `<title>` tags, the site's and Next's built-in "404: This page could not be found." An `app/not-found.tsx` would fix it, but it is a visible page, so it is left as an owner decision (§11).

**No structured data (JSON-LD):** nothing in the repository would add to the meta tags without new claims. A `Person` block (name, job title "Software Engineer", the GitHub profile as `sameAs`) would be accurate if wanted later. No ratings, reviews, organizations or credentials anywhere.

## 3. Production URL configuration

**Two build-time variables** (`lib/site-config.ts`, documented in `.env.example`):

| Variable | Values | Meaning |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://<host>[:port]`, nothing after the host | The one authoritative public origin. Unset until the domain is chosen. |
| `NEXT_PUBLIC_SITE_ENV` | `production`, `preview` or unset | `production` only for the launched site |

**Why `NEXT_PUBLIC_` rather than server-only:**
- Next inlines `NEXT_PUBLIC_` values at `next build` into every route. That includes the static ones (`robots.txt` and `sitemap.xml` are prerendered) and the request-time ones (`/` and the project pages).
- A server-only variable would be frozen into the prerendered files but re-read at request time by the pages. A build started with different variables would then disagree with itself.
- The origin is public anyway: it appears in every canonical URL.
- Only server code reads these values, so nothing is added to the browser bundles.
- **Consequence:** both are **build-time settings**. Changing either needs a rebuild.

**Validation** (`parseSiteUrl`, `resolveSiteConfig`):
- **Accepted:** `https:` only, with no credentials and no path, query or fragment.
- **Refused:** `localhost`, `*.localhost`, `*.local`, `127.x.x.x`, `0.0.0.0` and `[::1]`.
- **Normalized:** to `scheme://host[:port]`, lower-case, with no trailing slash. Next then joins paths with exactly one slash.

**Three stages:**

| Stage | When | Robots meta | `X-Robots-Tag` | `robots.txt` | Sitemap | Canonical / `og:url` | `/lab-v2` and `/lab-v2/projects/<slug>` |
|---|---|---|---|---|---|---|---|
| development | `next dev` (even with `NEXT_PUBLIC_SITE_ENV=production`) | `noindex, nofollow` | — | Disallow all | empty | To `NEXT_PUBLIC_SITE_URL` if set, else none | 307 |
| preview | A production build without `NEXT_PUBLIC_SITE_ENV=production` | `noindex, nofollow` | `noindex, nofollow` on every response, images included | Disallow all | empty | To `NEXT_PUBLIC_SITE_URL` if set, else none | 307 |
| production | `NEXT_PUBLIC_SITE_ENV=production` with a valid origin | none (indexable) | none | Allow all, with the sitemap | 7 URLs | The production origin | **308** |

**The launch gate:** `next.config.ts` checks the configuration when `next build` starts. It **stops the build** on any of these:
- `NEXT_PUBLIC_SITE_ENV=production` without `NEXT_PUBLIC_SITE_URL`;
- an `http:`, local, or path-bearing URL;
- an unknown `NEXT_PUBLIC_SITE_ENV` (a typo like `prod`).

A launch therefore can't silently publish `localhost` or a preview host as canonical. The build log states the result, for example: `Site configuration: stage=preview, origin=(none), indexing=off`.

**Preview hosts:** a preview never advertises its own host:
- **Canonical:** either none, or the production origin (when `NEXT_PUBLIC_SITE_URL` is set for previews).
- **Indexing:** noindexed three ways (meta, header, robots.txt).

**Activate only at launch:** `NEXT_PUBLIC_SITE_ENV=production`, set on the production environment only, never on previews.

## 4. Canonical behaviour

- **`/`:** canonical `https://<origin>` (Next writes the root without a trailing slash; the sitemap uses the same form).
- **Projects:** canonical `https://<origin>/projects/<slug>` (M1.5G.1), each its own URL. The canonical path, every project link, `og:url` and the sitemap all come from one function (`projectPath`, `lib/lab-v2-pages.ts`).
- **Query parameters never appear in a canonical URL.** Station, project, `render` and `floor` views are one page.
- **`/lab-v2` and `/lab-v2/projects/<slug>`:** redirects, never pages. Nothing canonicalizes to them, and the sitemap never lists them (`seo-assert.mjs` checks both).
- **404s:** no canonical URL.
- **Without an origin:** no canonical or `og:url` at all. A relative URL without `metadataBase` would otherwise resolve to `localhost` (in this Next version it is a build error).

## 5. Robots and sitemap

**Files:** `app/robots.ts` and `app/sitemap.ts`, Next's App Router metadata files with no library. Both are prerendered at build.

**Launched production build:**

```
User-Agent: *
Allow: /

Sitemap: https://<origin>/sitemap.xml
```

**Sitemap:** exactly the homepage and the six project pages, from `projectsWithPages()`, so a new approved project page joins automatically:

```
https://<origin>
https://<origin>/projects/arimap
https://<origin>/projects/armat
https://<origin>/projects/sqlorbit
https://<origin>/projects/tablerefresh
https://<origin>/projects/aziz
https://<origin>/projects/wallpapers
```

- **No `lastmod`:** the repository records no publication dates, and a made-up date is worse than none.
- **No `changefreq` or `priority`.**
- **Left out:** the `/lab-v2` and `/lab-v2/projects/<slug>` redirects, query views, unknown slugs and Koreez.

**Every other build:**
- `robots.txt` is `Disallow: /`, with no `Sitemap:` line;
- the sitemap is an empty `urlset`.

## 6. Social-sharing preview

**Status (M1.5H): installed.** The owner approved candidate B (Editorial) of `docs/m1.5h/SOCIAL-PREVIEW-DESIGN.md`. The rest of this section is the M1.5G plan, kept as written; the design changed in M1.5H (the artwork comes from the live Cinematic homepage, not `plate.webp`; the title is centred under the hub, not on a left gradient).

**Now:**
- **File:** `public/social/arssoftlab-og-1200x630.png`: 1200 × 630 PNG, 415,039 bytes, SHA-256 `578321e84f91cdc46b1f35203e86ba0c3fbd429f3f0571d60c7d73709931baea`.
- **Declared once:** `data/seo.ts` `SOCIAL_IMAGE` (path, size, type, alt text).
- **Wired in** `lib/seo.ts` `pageMetadata`, so every public page (the homepage and six project pages) carries it, each keeping its own title, description and canonical.
- **With a configured origin** (production, or a preview given `NEXT_PUBLIC_SITE_URL`): `og:image` on that origin with width 1200, height 630, `image/png` and alt text; `twitter:image` with alt; `twitter:card` `summary_large_image`.
- **Without one:** no image tag and `twitter:card` `summary`, so no `localhost` image URL is ever emitted.
- **Not used:** the file convention `app/opengraph-image.png` (see below). The 404s carry no card.
- **Tests:** §10.

**Before M1.5H:**
- no `og:image` or `twitter:image`;
- the card type was `summary` (text, with the site's icon on some platforms).

**Existing assets:**

| Asset | Size | Verdict |
|---|---|---|
| `public/scene/static-lite/plate.webp` | 1672 × 941, 1.6 MB, WebP | The approved laboratory artwork: the right **source** for the composition, not usable as-is. It has no title or identity, it's too heavy for messaging apps, WebP isn't accepted everywhere (LinkedIn), and its aspect needs cropping to 1.91:1. |
| `public/scene/lab-plate.webp` | 1672 × 941 | The legacy plate (M1.5E §9 lists it for cleanup). Don't use it. |
| `app/apple-icon.png` | 180 × 180 | Meets X's `summary` card minimum (144 × 144). It could serve as an interim square card image unmodified, if the owner wants one before the large image exists. |

**Recommended composition** (to be made, then approved):
- **Size and format:** **1200 × 630 px** (1.91:1), PNG or high-quality JPEG, sRGB, **under 500 KB**.
- **Background:** the approved Cinematic laboratory, from `static-lite/plate.webp`. Scale it to 1200 × 675 and crop 45 px top and bottom, keeping the hub and the stations.
- **Readability:** a restrained dark gradient over the left ~45 %, like the hero's.
- **Text** (Outfit, the site's typeface; left-aligned in the gradient):
  - "Arsen Manukyan" (about 64 px);
  - "Software Engineer" (small caps, about 22 px, letter-spaced like the header);
  - the ArsSoftLab mark (`app/icon.svg`) with "ArsSoftLab".
  - Nothing else: no claims, screenshots or stock imagery.
- **Safe zone:** keep the text inside the central 1080 × 566, since platforms crop the edges.
- **Alt text:** "ArsSoftLab: Arsen Manukyan's laboratory of software projects".
- **Destination:** `public/social/arssoftlab-og-1200x630.png`.

**Wiring** (one change in `lib/seo.ts`, once approved):
- Add `images: [{ url: "/social/arssoftlab-og-1200x630.png", width: 1200, height: 630, alt }]` to `openGraph` and `twitter`, **only when an origin is configured**.
- Switch `twitter.card` to `summary_large_image`.
- A file-convention `app/opengraph-image.png` is **not** recommended. Without an origin, Next would resolve it against `localhost`.
- **Optional, later:** project-specific images from real screenshots. Only AriMap and TableRefresh have them (`public/projects/…`); the other four would share the site image.

## 7. Deployment architecture and hosting

**What the application needs** (verified in the code):

| Question | Answer |
|---|---|
| Node.js runtime | **Required.** `/` reads cookies and request headers (the renderer guess) and `searchParams`; project pages read `searchParams`. Both render per request (`ƒ` in the build output). Node ≥ 22 (`package.json` engines). |
| Static export (`output: "export"`) | **Not supported.** It requires request-time rendering, `redirects()`, `headers()` and the image optimizer. |
| Request-time cookies | `lab-layout` changes the first response (the mobile station view vs the scene, §9). The HTML is therefore `private, no-store`, and a CDN must not cache it. |
| Middleware or proxy | None. Redirects and headers are in `next.config.ts`, and need a host that runs Next's router. |
| Image serving | `next/image` optimizes project screenshots (`/_next/image`, via `sharp`, already installed). The scene artwork is `unoptimized` and served from `public/`. |
| Environment variables | `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_SITE_ENV`, both **at build time** (§3). |
| Fonts | `next/font/google` downloads Outfit **at build time** and self-hosts it. The build needs network access to Google Fonts; visitors make no third-party request. |
| Commands | `npm ci` → `npm run build` → `npm run start` (`next start`, port from `PORT` or `-p`) |

**Hosting options** (no provider assumed or created):

| Option | Fit | Notes |
|---|---|---|
| A managed host with native Next.js support (for example Vercel) | **Best fit, least setup** | Runs everything as-is: request-time rendering, redirects, headers, image optimization. Per-environment variables map directly onto §3: set `NEXT_PUBLIC_SITE_ENV=production` on Production only, and previews stay noindexed. |
| A Node server you run (a small VPS or container, behind Caddy or nginx with HTTPS) | **Good fit, full control** | `next start` as a service. You own TLS, restarts, logs, updates and the CDN. Consider `output: "standalone"` for a smaller container (not configured). Host-level `www`/apex and HTTP→HTTPS redirects go in the proxy. |
| Netlify, AWS Amplify and similar (via their Next.js adapters) | Workable; verify | Adapters support the App Router. Check `headers()`, `redirects()` and image optimization on a preview before relying on them. |
| Cloudflare Workers (OpenNext) | Possible, more friction | No `sharp` on Workers: image optimization needs Cloudflare Images or `unoptimized`. Test the cookie-driven first render. |
| Static hosts (GitHub Pages, plain S3/CDN) | **Not possible** | No request-time rendering or redirects |

**Minimum viable configuration:** a Node 22 runtime running `next start`, with HTTPS and the two variables set at build. Nothing else: no database, secrets, storage or background jobs.

## 8. Asset caching and production safety

Measured on the three builds (`curl`, `next start`):

| Asset | `Cache-Control` | Rule |
|---|---|---|
| Cinematic artwork `/scene/v2/**` | `public, max-age=86400` | M1.4R's one-day rule, unchanged. Paths are versioned; files are never rewritten in place. |
| Static Lite `/scene/static-lite/*.webp` | `public, max-age=0` (revalidate) | Next's default, unchanged: re-baked in place, so it must revalidate |
| Project images `/projects/**`, `/_next/image` | `max-age=0` and `max-age=14400, must-revalidate` | Next's defaults, unchanged |
| Fonts, JS, CSS `/_next/static/**` | `public, max-age=31536000, immutable` | Next's defaults (hashed names) |
| HTML `/`, project pages | `private, no-cache, no-store` | Request-time rendering, unchanged |

**On previews:** `X-Robots-Tag: noindex, nofollow` is added **next to** these headers. It replaces none of them.

**Preserved:**
- the versioned artwork paths;
- the Static Lite manifest (`npm run static-lite:check`: current, 6 images, 224 sources, `56fc21c`, not re-baked);
- the `lab-layout` cookie;
- the mobile first visit: the same two images at 390 × 844, with no Cinematic artwork (§10).

**Metadata adds no download:** browsers never fetch `og:image`, and the icons are the existing ones. The social image (M1.5H) is fetched only by link-preview crawlers; `/social/**` gets Next's default `public, max-age=0` like `/projects/**`. A replacement image gets a new file name, never an overwrite (platforms cache by URL).

**Maintenance, not a launch blocker:** a full Static Lite re-bake drifts from the approved images. An unchanged layered scene re-captures with 10,767 px of differences on raster-tile seams (M1.5C §233, M1.4AC §10). Static Lite is served exactly as approved; only a future re-bake must compare against the manifest first (`docs/performance/STATIC-LITE-INTEGRATION.md` limitation 4).

## 9. Redirect strategy

**Two redirects, both in `next.config.ts`:**

| From | To | Development, previews | Launched production |
|---|---|---|---|
| `/lab-v2` (any query) | `/` | 307 | **308** |
| `/lab-v2/projects/<slug>` (any query), for the six slugs with a page | `/projects/<slug>` | 307 | **308** |

- **Permanence follows the launch gate** (`permanent: launch`). The switch to 308 is part of the launch, not a separate edit, and **only a launch build emits it**. If the owner prefers a manual switch, set `permanent: false` explicitly and change it by hand at launch.
- **Only the six real slugs redirect.** The pattern (`/lab-v2/projects/:slug(sqlorbit|tablerefresh|arimap|armat|aziz|wallpapers)`) is built from `projectsWithPages()`, the same data as the pages, links and sitemap. `/lab-v2/projects/koreez` and unknown slugs return 404 **directly**, not a redirect to a 404.
- **Verified in all three builds** (`results/seo-assert-*.json`):
  - one hop per old URL;
  - the query survives (`/lab-v2/projects/aziz?station=playground&project=aziz&render=lite` → `/projects/aziz?station=playground&project=aziz&render=lite`; `/lab-v2?station=engineering&project=sqlorbit` → `/?station=engineering&project=sqlorbit`);
  - browsers keep a `#fragment`;
  - no loops.
- **The only two-hop case:** a trailing slash on an old URL (`/lab-v2/`, `/lab-v2/projects/<slug>/`). Next's own trailing-slash 308 runs before custom redirects. No link on the site produces these.
- **History** (`project-nav.mjs`, `npm run visual`): an old bookmark lands on the canonical URL, and browser Back then returns to `/projects/<slug>`, not the old URL. A redirect adds no history entry.
- **Duplicate pages:** none. Neither old path renders, and every view canonicalizes to its one page.
- **A 308 is cached by browsers indefinitely.** That is safe here: both old paths will always mean the lab and its project pages. It is also why the 308 waits for launch.

## 10. Test results

| Check | Result |
|---|---|
| `tsc --noEmit` | **PASS** |
| `npm run build` | **PASS** in all three configurations (none; preview with `https://example.com`; production with `https://example.com`). `example.com` is the reserved test domain, used only for testing and not written anywhere as the site's domain. |
| Misconfigured launch builds | **All stop before compiling,** with a clear message, and no output is written: production without a URL; `http://localhost:3000`; `https://localhost`; `https://example.com/portfolio`; `NEXT_PUBLIC_SITE_ENV=prod`. |
| `site-config.test.ts` (unit) | **6 of 6:** URL normalization and refusals, stages, misconfiguration, copy rules (six entries, distinct, lengths, no development labels, no Koreez), and (M1.5G.1) project paths and links at `/projects/<slug>` with only the view parameters |
| `seo-assert.mjs`: metadata, canonical, robots, sitemap, redirects, 404s | **Default 78/78, preview 78/78, production 79/79** (M1.5G.1; M1.5G had 67/67/68). Covers: the six pages at `/projects/<slug>`; each old URL one 307 (308 in production) with its query; Koreez and unknown slugs 404 directly at both paths; no `/lab-v2` URL in the sitemap or any canonical; no `localhost` URL anywhere. |
| `project-nav.mjs` (M1.5G.1, production build) | **19 of 19, phone 390 (touch) and desktop 1648.** The lab's Open project; a related project; Back to the lab (station and project selected); browser Back, Back, Forward; direct visit and refresh; an old `/lab-v2/projects/armat?render=lite` bookmark landing on `/projects/armat?render=lite`, with Back to the lab keeping Lite. **0 console or hydration errors.** |
| `cookie-secure.mjs` (M1.5G.1) | **4 of 4.** On HTTPS (served through Chrome's request interception): `lab-layout` is `Secure`. On HTTP: not. Phone and desktop alike, with the same value (`station` / `scene`), `path=/`, `SameSite=Lax` and one-year lifetime. |
| `next dev` with the production variables (M1.5G) | `Disallow: /`, empty sitemap, `noindex, nofollow`, 307 |
| `npm run static-lite:check` | **PASS:** current, no re-bake (again in M1.5H) |
| M1.5H: the social image (`seo-assert.mjs`, `site-config.test.ts`) | **No origin 87/87, preview 94/94, production 95/95; unit 7/7.** With an origin, all seven pages: one `og:image` at `https://example.com/social/arssoftlab-og-1200x630.png`, 1200 × 630, `image/png`, alt; `twitter:image` and alt; `summary_large_image`. Without one: no image tags, `summary`. The file is served 200 `image/png` with the installed bytes (SHA-256) in all three builds. Every earlier check still passes. Results: `docs/m1.5h/results/`. |
| M1.5F About and contact checks (`af-checks.mjs`, production build, project pages at `/projects/<slug>`) | **44 of 44.** About opens and closes, focus, the email and GitHub destinations, seven responsive sizes, project-page contact at every size. **0 console or hydration errors.** |
| Visual isolation (`seo-isolation.mjs`: before = `70c6961`, project pages then at `/lab-v2/projects/…`) | **0 differing pixels** in all six views on both the default and the production build: Cinematic and Lite at 1672, phone 390, a deep link, AZIZ at 1648 and TableRefresh at 390 (now at `/projects/…`). **Identical image requests** in every view (78 / 7 / 2 / 78 / 1 / 1). **0 errors.** |
| `npm run visual` (homepage suite, default build) | **60 passed, 3 failed** (M1.5G.1 adds route, redirect and old-bookmark checks). The 3 are the machine-specific appearance comparisons documented in M1.5F §12, with exactly M1.5F's counts (28,406 / 15,447 / 7,909 px). Routes, redirects, deep links, navigation, history, Lite, the mobile first visit and the cookie pass. |

**Capture note:** the resting Cinematic view alternates between capture states in the Playground station (x 940–1438, y 267–613: the arcade canvas and the platform below it). It does so between two captures of the **same** build too: one default capture differed by 41,012 px from a second capture of the same build, which matched the baseline exactly. The comparison above uses captures that settled in the baseline's state.
- **M1.5G:** of five production captures, four settled in another state (41,012 or 1,980 px, always inside that box); of two default captures, one did.
- **M1.5G.1:** the default build matched on its third capture and the production build on its second. In the others, only that box differed; the other five views were identical every time, the project pages included.
- **Cause:** timing in that station, unrelated to metadata or routing.
- **Effect on `npm run visual`:** the same variation moves its Cinematic count between runs (35,765 px in M1.5G; 28,406 px, M1.5F's count, in M1.5G.1).

**Not updated, on purpose:** the milestone scripts under `docs/m1.4l/` and `docs/m1.5e/scripts/` still use `/lab-v2/projects/…`. They are records of those milestones and are not run any more. Their old URLs now redirect to the new ones, so a re-run would follow the redirect. The current suites were updated: `npm run visual`, `docs/m1.5f/scripts/af-checks.mjs` and `af-review.mjs`, and `docs/m1.5g/scripts/`.

**Not tested:** a real host, a real domain and HTTPS, the social cards in real platforms' validators, Search Console.

## 11. Remaining owner decisions

1. **The production domain:** the value of `NEXT_PUBLIC_SITE_URL`, and which of apex or `www` is canonical (the host redirects the other).
2. **The hosting provider** (§7).
3. ~~**The social preview image** (§6)~~: resolved in M1.5H (candidate B, installed).
4. **The metadata copy** (§2), especially the homepage description (the candidate as given, 160 characters).
5. **The 308 coupling** (§9): keep it automatic at launch, or switch by hand.
6. **Optional:**
   - a `Person` JSON-LD block (§2);
   - an `app/not-found.tsx` for a single 404 title (a visible page).
7. **Carried over from M1.5F:** re-capture `npm run visual`'s baselines on the machine that keeps running the suite; LinkedIn and a CV, if wanted.

**Resolved in M1.5G.1:**
- **Project URLs:** `/projects/<slug>`, with redirects from the old paths (§1, §9).
- **Cookie:** `Secure` on `lab-layout` over HTTPS (§12).

## 12. Accessibility and privacy

- **Unchanged:** keyboard navigation, focus management, reduced motion, touch targets, mobile contact and the project pages' accessible content. Only `<head>` changed (§10).
- **No accessibility certification is claimed.** TalkBack, iPhone VoiceOver, Android large text and a physical keyboard remain untested (M1.5F §12).
- **No analytics, tracking cookies or third-party scripts.** The pages load nothing from another origin. Their only external URLs are links (GitHub, Google Play, WordPress.org, armat.site).

**The `lab-layout` cookie:**

| | |
|---|---|
| Purpose | Remembers whether this browser's own screen matched the station-mode media query last time, so the server renders the right view first (the mobile station view or the scene) without a flash or an extra round trip |
| Values | `station` or `scene` |
| Scope | First-party, `path=/`, `SameSite=Lax`, one year. Written by the page's script (`LabRendererSwitch`), read by the server (`app/page.tsx`). Not `HttpOnly` (the page writes it). |
| `Secure` (M1.5G.1) | **Set whenever the page is served over HTTPS**, so the cookie is never sent over plain HTTP. Left off on `http://localhost`, where a page-written `Secure` cookie can be refused. Verified on both (`cookie-secure.mjs`, §10). |
| Rewrites | As before, the cookie is written only when its value changes. A browser holding a non-`Secure` copy from before keeps it until the value changes or it expires. No visitor has one yet: the site hasn't launched. |
| Data | No identifier, nothing personal, never sent to a third party. An old `path=/lab-v2` copy is expired on the first write (M1.5E), unchanged. |
| Note | No legal classification is made here. |

## 13. Minimal deployment procedure

1. **Decide** the domain, the canonical host (apex or `www`) and the hosting provider (§11).
2. **Preview first.** Build on the host with `NEXT_PUBLIC_SITE_ENV` unset or `preview`. `NEXT_PUBLIC_SITE_URL` is optional (the production origin, once known).
   - The build log must say `indexing=off`.
   - Check: `robots.txt` is `Disallow: /`; pages say `noindex, nofollow` and send `X-Robots-Tag`; `/lab-v2` and `/lab-v2/projects/<slug>` are 307.
   - Run `node docs/m1.5g/scripts/seo-inspect.mjs <preview-url> out.json`, then `seo-assert.mjs out.json preview <origin>`.
   - Run the M1.5F checks against the preview.
3. **Configure production only:**
   - `NEXT_PUBLIC_SITE_URL=https://<chosen-domain>` and `NEXT_PUBLIC_SITE_ENV=production`;
   - Node 22, `npm ci && npm run build && npm run start`;
   - HTTPS, plus host-level redirects (HTTP → HTTPS, the non-canonical host → the canonical one).
4. **Build:** the log must say `stage=production, origin=https://<chosen-domain>, indexing=on`. A wrong value stops the build.
5. **Verify live:**
   - `robots.txt` allows all and names `https://<domain>/sitemap.xml`;
   - the sitemap lists 7 URLs on the domain: the homepage and `/projects/<slug>` for the six projects;
   - each page's canonical is on the domain, with no robots tag and no `X-Robots-Tag`;
   - `/lab-v2` and each `/lab-v2/projects/<slug>` are one 308, and the 404s are 404;
   - over HTTPS, the `lab-layout` cookie is `Secure`;
   - `https://<domain>/social/arssoftlab-og-1200x630.png` answers 200 `image/png`, and each page's `og:image` and `twitter:image` point to it (M1.5H);
   - repeat with `seo-assert.mjs out.json production https://<domain>`.
6. **Register** the domain in Google Search Console (and Bing Webmaster Tools) and submit the sitemap.
7. **Check the social cards** in Facebook's Sharing Debugger, LinkedIn's Post Inspector and X's composer (M1.5H).

## 14. Rollback plan

- **A bad deployment:** redeploy the previous build (the host's instant rollback), or `git revert` and rebuild.
  - Nothing is stored server-side, so a rollback has no data to migrate.
  - The cookie's two values are understood by every build since M1.4V.
- **Stop indexing quickly:** rebuild with `NEXT_PUBLIC_SITE_ENV=preview`. Every page and file is then `noindex`.
  - **Pages already indexed:** Google must still *crawl* a page to see `noindex`, and the preview `robots.txt` blocks crawling.
  - For a fast removal, use Search Console's Removals tool. For a lasting one, serve `noindex` with crawling allowed (a temporary `robots.ts` allowing all) until the pages drop out, then restore it.
- **The 308s:** browsers may cache them permanently. Rolling back can't undo that.
  - `/lab-v2` → `/` stays correct in every version since M1.5E.
  - `/lab-v2/projects/<slug>` → `/projects/<slug>` needs `/projects/<slug>` to keep existing. Don't roll back to a build before M1.5G.1 after launch. If that's ever unavoidable, add a redirect from `/projects/<slug>` back to the old path in that build.
- **The domain:** changing it later means a rebuild with the new `NEXT_PUBLIC_SITE_URL`, plus host-level 301/308s from the old domain.

## Files changed

| File | Change |
|---|---|
| `lib/site-config.ts` (new) | The origin and stage resolver and validator; no framework imports (used by `next.config.ts`) |
| `lib/site.ts` (new) | This build's configuration, from the inlined `NEXT_PUBLIC_` values. Fails closed on `next dev`. |
| `lib/seo.ts` (new) | `rootMetadata` and `pageMetadata` |
| `data/seo.ts` (new) | The public titles and descriptions (§2) |
| `app/robots.ts`, `app/sitemap.ts` (new) | §5 |
| `app/layout.tsx` | Root metadata from `rootMetadata()` |
| `app/page.tsx` | The homepage's metadata (canonical `/`); comments |
| `app/projects/[slug]/page.tsx` (moved from `app/lab-v2/projects/[slug]/page.tsx`, M1.5G.1) | The same page at its canonical route. Public metadata in place of the experimental title and hard-coded `noindex`. |
| `lib/lab-v2-pages.ts` (M1.5G.1) | `PROJECTS_PATH = "/projects"` and `projectPath()`: the one source for project links (Open project, related projects), canonical URLs and the sitemap |
| `components/lab/LabRendererSwitch.tsx` (M1.5G.1) | `Secure` on the `lab-layout` cookie over HTTPS |
| `data/site.ts` | `SITE.title` and `SITE.description` removed (moved to `data/seo.ts`; nothing else used them) |
| `data/projects.ts` | Comment only (the project page's route) |
| `next.config.ts` | A phase function: the launch gate, the build log line, `X-Robots-Tag` on previews, and the two redirects (`/lab-v2`; M1.5G.1: `/lab-v2/projects/<slug>` for the six real slugs), 307 until launch and 308 at launch. The scene cache rule is unchanged. |
| `.env.example` (new) | The two variables, documented, without values |
| `scripts/visual/homepage.mjs` (M1.5G.1) | `npm run visual` expects `/projects/<slug>`, the old URLs' one-hop redirects, 404s at both paths, and an old bookmark's history |
| `docs/m1.5f/scripts/af-checks.mjs`, `af-review.mjs` (M1.5G.1) | Project pages at `/projects/<slug>` |
| `public/social/arssoftlab-og-1200x630.png` (new, M1.5H) | The approved social image (§6) |
| `data/seo.ts`, `lib/seo.ts` (M1.5H) | `SOCIAL_IMAGE`; `pageMetadata` emits it, with `summary_large_image`, when an origin is configured |
| `docs/m1.5g/scripts/seo-inspect.mjs`, `seo-assert.mjs`, `site-config.test.ts` (M1.5H) | Fetch and check the served image; assert the image tags with and without an origin; check `SOCIAL_IMAGE` against the file |
| `docs/m1.5g/` (new) | This report; `scripts/` (inspect, assert, isolation, unit test, and M1.5G.1's `project-nav.mjs` and `cookie-secure.mjs`); `results/`. Not `work/` (local captures). |

**Not changed:**
- the scene, artwork, renderers, Static Lite and its manifest;
- the project-page component and content, the header and contact;
- station URLs and the lab's selection behaviour;
- the cookie's value, path, lifetime and migration;
- `package.json` (no dependency).
