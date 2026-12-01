# M1.5H — Social preview artwork

**Date:** 1 December 2026
**Branch:** `feat/lab-v2`, from `bc92977`
**Status:** **integrated.** The owner approved **candidate B — Editorial**. It is installed unmodified at `public/social/arssoftlab-og-1200x630.png` and referenced by the homepage and all six project pages (§6). Committed as "feat: add ArsSoftLab social sharing preview". Not deployed. The laboratory, the pages and the indexing safeguards are unchanged.

**Installed image:**

| | |
|---|---|
| File | `public/social/arssoftlab-og-1200x630.png` (from `docs/m1.5h/work/review/og-b-editorial.png`, copied byte for byte) |
| Dimensions | 1200 × 630, PNG, 8-bit RGB, no alpha, sRGB |
| Size | 415,039 bytes (405 KB) |
| SHA-256 | `578321e84f91cdc46b1f35203e86ba0c3fbd429f3f0571d60c7d73709931baea` (source and destination identical) |

**Evidence:**
- scripts: `docs/m1.5h/scripts/` (the artwork), `docs/m1.5g/scripts/` (the metadata checks, extended here);
- results: `docs/m1.5h/results/` (the metadata and image checks of §6);
- candidates and captures: `docs/m1.5h/work/` (local, not committed: the PNGs are git-ignored, and the HTML and JSON there are scratch). Candidates A and C stay there for reference only.

## 1. Source assets

| Asset | Source | Use |
|---|---|---|
| The laboratory | **The live Cinematic homepage**, `/` at the reference size 1672 × 941 (production build of `bc92977`, reduced motion, fully loaded and settled). The website's interface is hidden: header, hero copy, explore cue, and the stations' HTML labels, icons and project chips. | The whole background. Nothing added, painted or regenerated: the scene is only cropped at the output's aspect and scaled down (Lanczos). |
| The mark | `components/ui/Monogram.tsx`, the header's "A" (apex cap, split right leg, crossbar with drip, node), with its own amber gradient `#ffbf6a → #ef9440` | Same geometry and proportions, at 30–42 px |
| Typography | **Outfit**, the site's typeface: the very file the build self-hosts (`.next/static/media`, latin subset, variable 100–900) | All text. No fallback was used (`document.fonts` reported Outfit loaded for every render). |
| Colours | The site's tokens: heading `#e4e4e6`, muted `#d2d3d5`, ink `#07080a`, amber `#f4a24c` | Name, role, gradients, the separator dot |
| Motifs | The hero's amber rule (`HeroRule.tsx`) and the in-scene copy's halo (`.lab-copy-shadow`) | The rule under the name in A; the halo on all text |

**Why Cinematic and not the Static Lite plate:**
- `public/scene/static-lite/plate.webp` is also approved and naturally label-free. But it is Lite's untoned floor and flattened lighting, not what most visitors see on `/`.
- The Cinematic scene carries the approved floor tone, the lit energy paths and the stations' glows.

**Capture stability** (`og-capture-scene.mjs`):
- four captures, **byte-identical**;
- every image loaded;
- the pointer parked outside the scene (no hover);
- no loading placeholder, debug overlay or partial animation frame.

The scene capture is `docs/m1.5h/work/source/cinematic-scene-1672.png`.

**Fidelity:**
- The stations, the central hub, the energy paths, the stone platforms, the lighting and the colours are the website's own pixels.
- Gradients only *darken* behind the text.
- Nothing is stretched: each crop is exactly 1200:630 before scaling (1672 × 878 → 1200 × 630, a uniform 0.7177).

## 2. Design direction

**Style:** minimal cinematic × interactive engineering laboratory.
- The laboratory is the image: all five stations and the A hub stay visible in every candidate.
- The type is the site's own (Outfit, light-to-regular weights, tracked uppercase for the secondary lines), small next to the scene, with a single halo and no glow effects.
- **Text, exactly:** "ARS SOFT LAB", "Arsen Manukyan", "Software Engineer" (set as tracked capitals, as the site's header sets the role). No slogan or claim.
- **Avoided:** stock imagery, code screenshots, neon gradients, extra glow, fake 3D, any artwork not on the website.

## 3. Candidates

All three use the same capture.

### A — Cinematic Minimal

`docs/m1.5h/work/review/og-a-cinematic-minimal.png`

- **Crop:** the full scene (source y 55–933).
- **Text:** a three-level lockup top-left, where the website's own hero copy sits:
  - the mark with ARS SOFT LAB (15 px, tracked);
  - **Arsen Manukyan** (50 px);
  - the hero's amber rule;
  - SOFTWARE ENGINEER (16 px, tracked).
- **Separation:** a soft elliptical shade behind the lockup over the dark arch wall, plus light top and bottom fades.
- **Character:** the closest to the homepage itself.

### B — Editorial

`docs/m1.5h/work/review/og-b-editorial.png`

- **Crop:** raised (source y 63–941), so the hub sits higher and the dark floor between the Creative and Experience stations is free below it.
- **Text:** a centred title under the hub:
  - the mark with ARS SOFT LAB;
  - **Arsen Manukyan** at 62 px;
  - SOFTWARE ENGINEER (17 px).
- **Separation:** a compact elliptical shade behind the title and a light floor fade. A first version used a full-width bottom band, which dimmed the Creative and Experience stations; it was replaced.
- **Character:** the strongest typography, like a title card.

### C — Laboratory First

`docs/m1.5h/work/review/og-c-laboratory-first.png`

- **Crop:** the full scene, as A.
- **Text:** a compact signature top-left: the mark beside **Arsen Manukyan** (34 px) and one line, SOFTWARE ENGINEER · ARS SOFT LAB (13 px, the dot in amber).
- **Separation:** only a faint corner shade.
- **Character:** the artwork dominates; the identity reads like a credit.

**Comparison sheet:** `docs/m1.5h/work/review/og-comparison-sheet.png` (1968 wide, 1,305 KB). It shows each candidate at 600 × 315 side by side, with its 300 × 158 version below.

## 4. Output

| Candidate | Dimensions | Size | Encoding |
|---|---|---|---|
| A | **1200 × 630** | **403 KB** (412,405 B) | PNG, lossless, 8-bit RGB (no alpha), sRGB |
| B | **1200 × 630** | **405 KB** (415,039 B) | same |
| C | **1200 × 630** | **412 KB** (422,316 B) | same |

- **Under the 500 KB target without any loss.** The renderer would only have fallen back to a 256-colour palette if lossless had been over 500 KB, and then only at PSNR ≥ 38 dB. That wasn't needed.
- **Checked for each** (`work/review/og-report.json`):
  - the PNG signature;
  - exact dimensions;
  - Outfit loaded;
  - no clipped text;
  - all text inside the platform safe zone (60 px from the sides, 32 px from top and bottom);
  - spelling ("ARS SOFT LAB", "Arsen Manukyan", "Software Engineer").
- **Rendering:** headless Chrome at device scale 1, page content only: no browser UI or development indicator can appear.

## 5. Thumbnail readability

Reduced with Lanczos to `…-600.png` (600 × 315) and `…-300.png` (300 × 158):

| | 600 × 315 | 300 × 158 |
|---|---|---|
| A | All three lines readable; the mark clear | The name readable (12.5 px); the tracked lines not |
| B | All three lines readable; the name strongest | **The name clearly readable (15.5 px)**; the tracked lines not |
| C | All lines readable; the second line small | The name just readable (8.5 px); the second line not |

At 300 px, no tracked secondary line in any candidate is readable. That is expected at that size; the name and the laboratory carry the preview.

**Square crops:** some apps show a centre-square crop. Only **B** keeps its whole title inside a centred 630 × 630 square (x 373–827 within 285–915). A and C lose their text there.

## 6. SEO integration (done)

**Implementation:**
- **`data/seo.ts` `SOCIAL_IMAGE`:** the image's path, 1200 × 630, `image/png` and its alt text, in one place.
- **`lib/seo.ts` `pageMetadata`:** every public page (the homepage and the six project pages) gets the same image. Each keeps its own title, description, canonical URL and `og:url`.
- **The gate is the one `og:url` and the canonical already use:** the image is emitted **only when an origin is configured**. `metadataBase` then makes it absolute on that origin.
  - With an origin: `og:image` (with width, height, type and alt), `twitter:image` (with alt), and `twitter:card` `summary_large_image`.
  - Without an origin: no image tag, and the card stays `summary`. A build without the domain can never advertise a `localhost` image URL.
- **No domain is written anywhere.** The tests use the reserved `example.com`.
- **Unchanged:** `rootMetadata` (so the 404s carry no card), `robots.ts`, `sitemap.ts`, `next.config.ts` and its headers and redirects, and every visible page. Browsers never download `og:image`, so visitors (including the mobile first visit) download nothing new.

**Alt text:** "ArsSoftLab — Arsen Manukyan, Software Engineer. An illustrated laboratory of project stations around a central hub." It reads the image's own text, then describes the scene. It replaces the earlier proposal ("ArsSoftLab: Arsen Manukyan's laboratory of software projects"), which didn't say what the image shows.

**Change from the plan:** the plan's test list said "default and preview: no image tags". A preview build **with** `NEXT_PUBLIC_SITE_URL` already emits its canonical and `og:url` on that origin (M1.5G §3), so it emits the image there too, on the same origin. That is never `localhost` (the URL is validated) and the build stays `noindex`. A preview without the variable emits none.

**Emitted tags** (production build with `https://example.com`; the same on all seven pages, `/projects/armat` shown):

```html
<meta property="og:url" content="https://example.com/projects/armat" />
<meta property="og:image" content="https://example.com/social/arssoftlab-og-1200x630.png" />
<meta property="og:image:type" content="image/png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="ArsSoftLab — Arsen Manukyan, Software Engineer. An illustrated laboratory of project stations around a central hub." />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="https://example.com/social/arssoftlab-og-1200x630.png" />
<meta name="twitter:image:alt" content="ArsSoftLab — Arsen Manukyan, Software Engineer. An illustrated laboratory of project stations around a central hub." />
```

**Verification:**

| Check | Result |
|---|---|
| Installed file | 1200 × 630 PNG, RGB, no alpha, sRGB, 415,039 bytes; SHA-256 identical to the approved candidate |
| `tsc --noEmit` | **PASS** |
| `site-config.test.ts` (unit) | **7 of 7.** New: `SOCIAL_IMAGE` matches the installed file (PNG signature, 1200 × 630 read from the file, `image/png`, under 500 KB) and has alt text |
| `next build`, three configurations | **PASS:** no origin; preview with `https://example.com`; production with `https://example.com` |
| Misconfigured launch build (`NEXT_PUBLIC_SITE_ENV=production`, no URL) | **Stops before compiling**, as before |
| `seo-assert.mjs` | **No origin 87/87, preview 94/94, production 95/95** (M1.5G.1: 78/78/79). All M1.5G checks still pass; new ones below |
| — with an origin | On all seven pages: exactly one `og:image`, `https://example.com/social/arssoftlab-og-1200x630.png`, width 1200, height 630, `image/png`, the alt text; one `twitter:image` with the same URL and alt; `twitter:card` `summary_large_image` |
| — without an origin | On all seven pages: no `og:image*` or `twitter:image*` tag, `twitter:card` `summary` |
| — the image, as served | In all three builds: `/social/arssoftlab-og-1200x630.png` answers 200 `image/png`, 415,039 bytes, the same SHA-256, a 1200 × 630 PNG |
| — safeguards | No origin and preview: `noindex, nofollow` (tag and header), `robots.txt` disallows all, empty sitemap. Production: indexable, the sitemap lists the homepage and six project pages. No `localhost` URL anywhere. Redirects and 404s unchanged |
| `npm run static-lite:check` | **PASS:** current (6 images, 224 sources, `56fc21c`), no re-bake |

Results: `docs/m1.5h/results/seo-{default,preview,production}.json` (`seo-inspect.mjs`, now also fetching the image) and `seo-assert-*.json`. The visual suites weren't run: the change adds only `<head>` tags and one file under `public/`, no visible element.

**Caching:** `/social/…` gets Next's default `Cache-Control: public, max-age=0` (revalidated), as `/projects/…` images do. On preview builds it also carries `X-Robots-Tag: noindex, nofollow` like every path. Social platforms cache previews by URL, often for days. **If the image is ever replaced, give it a new file name** (for example `…-v2.png`, updating `SOCIAL_IMAGE.path` and `seo-assert.mjs`) rather than overwriting it.

**Previews:** the preview `robots.txt` disallows all, so link scrapers that honour it (X's) won't fetch the image from a preview. Expected: previews aren't for sharing. Production allows it.

**After launch:** check the card with the platforms' own tools (Facebook Sharing Debugger, LinkedIn Post Inspector, X's composer).

## 7. Recommendation and decision

**Decision: the owner approved B — Editorial.** It is installed as the site's social image (§6). A and C are not installed.

The recommendation, as made: **B — Editorial**, with A as a close alternative.
- **Why B:** it is the most robust at real sizes.
  - The name is the largest and stays readable at 300 × 158.
  - The title survives a centre-square crop.
  - Its centred lockup under the hub gives a distinctive, title-card composition that still leaves all five stations lit and recognizable.
- **Why A:** it mirrors the homepage's own composition (copy top-left), so it is the most continuous with the site, at the cost of a smaller name and no square-crop safety.
- **C:** best if the laboratory alone should speak, but the identity is too small for most feeds.

## 8. Remaining

**Resolved:** the candidate (B), the installation, the metadata wiring with its tests, the alt text (§6).

**At launch** (with M1.5G §13):
1. Build with the chosen domain: the image URL follows `NEXT_PUBLIC_SITE_URL` automatically.
2. Check `https://<domain>/social/arssoftlab-og-1200x630.png` answers 200, and run `seo-assert.mjs … production https://<domain>`.
3. Check the real cards in Facebook's Sharing Debugger, LinkedIn's Post Inspector and X's composer.

**Optional, later:** project-specific previews (real screenshots exist only for AriMap and TableRefresh).

**Limitations:**
- Not yet seen in real platform cards (that needs the public domain).
- The thumbnails approximate platform downscaling (Lanczos), not each platform's exact resampling.
