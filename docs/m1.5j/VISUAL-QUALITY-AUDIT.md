# M1.5J.3 — Visual quality audit

**Date:** 2 December 2026
**Branch:** `feat/lab-v2` at `6fcb950`, equal to `origin/feat/lab-v2`
**Static Lite:** current (6 images, 231 sources)
**Build audited:** a local production build (`next build` / `next start`), headless Chrome over CDP

**Status:** investigation only. No production code, artwork or Static Lite file was changed, and nothing was committed.

Evidence and scripts are in `docs/m1.5j/work/visual-audit/` (not for committing):
- `captures/`: the screenshots;
- `evidence/`: annotated sheets, and `00-top-findings.png`, the comparison sheet;
- `results/`: measurements;
- `motion/`: frame sequences.

Screenshots stay local by repository policy (`.gitignore`: `docs/**/*.png`). The comparison sheet of the top four findings is `work/visual-audit/evidence/00-top-findings.png`.

## 1. Executive summary

The laboratory is in good shape on desktop:
- **Clean everywhere:** no broken images, failed requests, console errors, layout shift or horizontal overflow, in any of 47 captured views.
- **Desktop composition:** no text collides with the scene at any width from 1024 to 1920 px.
- **Motion:** sampled at about 100 ms per frame, no one-frame flashes, gaps or layer-order pops.
- **Static Lite:** matches Cinematic in artwork, positions and platforms.
- **Project pages:** consistent and clean on desktop and mobile.
- **The M1.5J.2 corrections** hold in every renderer.

Seven findings remain. Five of them are worth fixing before launch; four are about how text and labels meet the scene on particular screens, and one is inherited artwork:

| Priority | Count | Findings |
|---|---|---|
| P0 Blocking | 0 | — |
| P1 High | 3 | VQA-01 landscape headline collision; VQA-02 mobile headline contrast; VQA-03 Playground title click miss |
| P2 Medium | 2 | VQA-04 square tips on the powered base light; VQA-05 landscape phones get the full Cinematic scene |
| P3 Low | 2 | VQA-06 Lite floor tone (intentional); VQA-07 About links row beside the Engineering label |

## 2. Screenshot coverage

All in `captures/`. Each is a fresh browser (cold cache), the page as a visitor sees it, full motion, after load, every image decoded, fonts ready and a 4.5 s settle. On desktop, the pointer is parked in the corner.

| Area | Views | Files |
|---|---|---|
| Desktop, Cinematic, rest | 1672 × 941, 1366 × 768; also 1920 × 1080, 1440 × 900, 1280 × 720, 1024 × 768 | `d1672-cine-rest`, `d1366-cine-rest`, `d1920x1080-*`, `d1440x900-*`, `d1280x720-*`, `d1024x768-*` |
| Desktop, Static Lite, rest | 1672 × 941, 1366 × 768, 1280 × 720 | `d1672-lite-rest`, `d1366-lite-rest`, `d1280x720-lite-rest` |
| Selected, Cinematic | all five stations, 1672 × 941 | `d1672-cine-sel-<station>` |
| Selected, Lite | Educational, Creative Studio, Experience | `d1672-lite-sel-<station>` |
| About open | 1672 × 941, 1366 × 768, 1280 × 720 | `d1672-cine-about`, `d1366-cine-about`, `d1280x720-cine-about` |
| Phones, portrait | 390 × 844, 360 × 800, 320 × 700: rest, Educational and Experience opened, About. At 390: also Engineering, Playground and Creative Studio | `m<w>x<h>-rest`, `-sel-<station>`, `-about` |
| Phones, landscape | 844 × 390: rest, two stations, About; also 932 × 430 and 740 × 360 at rest | `m844x390-*`, `m932x430-rest`, `m740x360-rest` |
| Tablet | 768 × 1024 | `t768x1024-rest` |
| Project pages | AriMap 1672 desktop and 390 phone; Wallpapers 1366; SQLOrbit 360; AZIZ 844 landscape (full page, plus viewport); AriMap's gallery under a real scroll | `*-project-*` |
| Motion | each of the five stations: rest → hover → powered → select (camera) → Escape → leave | `motion/<station>/` |

## 3. Issue inventory

### VQA-01 — Landscape phones: the hero headline is printed over the Engineering label (P1)

- **Location:** the resting lab, the top-left hero headline ("Explore my world of products, tools and ideas.") against Engineering's title, icon and chips.
- **Viewports:** phones in landscape, 667–932 px wide, Cinematic (the scene landscape phones get).
  - Every landscape size measured collides: 932 × 430, 915 × 412, 844 × 390, 740 × 360, 667 × 375 (`results/overlap-rest.txt`).
  - Desktop from 1024 px up is clear, with the nearest gap 35–91 px.
- **Description:** "of products, tools" lies across `</>`, "Engineering", SQLOrbit and TableRefresh. Both texts are white and the same size, so neither reads.
- **Evidence:** `evidence/VQA-01.png`.
- **Likely cause:**
  - Landscape phones use the desktop Cinematic layout, with the scene cover-scaled to the short viewport.
  - The intro keeps its desktop position, and at about 390 px tall Engineering's in-scene label lands inside the headline's box.
  - `LANDSCAPE_PHONE_QUERY` (`components/lab/landscape-dock.ts`) adds the dock, but doesn't move the intro or the in-scene labels.
- **Proposed correction:** under `LANDSCAPE_PHONE_QUERY`, either
  - hide the in-scene station titles and chips (the dock already lists every station), or
  - reduce or relocate the intro.

  The first also helps VQA-05. CSS only.
- **Risk to approved artwork:** none. The scene is unchanged; the change is scoped to one media query and leaves desktop and portrait untouched.
- **Scope:** small (CSS, one breakpoint), plus a check at four landscape sizes.

### VQA-02 — Phones in portrait: the hero headline has 1.4–2.5 : 1 contrast over the sunset sky (P1)

- **Location:** the resting mobile lab, first screen: the headline over the Educational arch's sky.
- **Viewports:** 390 × 844, 360 × 800, 320 × 700. Mobile always draws the same static plate.
  - The tablet portrait layout (768 × 1024) shows the same pattern: 2.1–4.1 : 1 where the headline crosses the sky.
  - Not affected: desktop at 1024 × 768 and wider, where the window behind the text is dark (about 14 : 1).
- **Description:**
  - White text lies on pale peach sky, and "ideas." (amber) on orange.
  - The lines cross the dark arch edge, so each word changes contrast partway through.
  - Measured (`contrast.mjs`): 1.4–2.5 : 1 across the sky part of each line. The same headline on desktop measures 8.6–15 : 1.
  - WCAG asks for 3 : 1 for large text.
  - It is the first thing a phone visitor reads.
- **Evidence:** `evidence/VQA-02.png`.
- **Likely cause:** mobile frames the Educational arch, the brightest part of the plate, directly behind the intro. The text shadow that works over the dark desktop wall isn't enough over the sky.
- **Proposed correction:** a soft local scrim behind the intro on portrait phones only, such as a top-down gradient of the ink colour to about 45–55 % behind the headline block. Alternatively, a stronger multi-layer text shadow.
  - The scrim is preferred, because it fixes "ideas." too.
  - Target: at least 4.5 : 1, measured with the same script.
- **Risk:** low. It darkens the top of the arch's sky on phones only; no artwork or desktop change.
- **Scope:** small (CSS).

### VQA-03 — Playground's title rises out from under the pointer, and a click there does nothing (P1)

- **Location:** the Playground station title, desktop Cinematic, full motion.
- **Viewports:**
  - 1366 × 768: always.
  - 1672 × 941: intermittent (it missed in 3 of 3 probes, then hit once in `title-drift.mjs`).
- **Description:**
  - Hovering the title powers Playground, which lifts, and its title rises with it: 17 px at 1366, 20 px at 1672.
  - The still pointer ends up on the chip row's gap, below the risen title. A click there selects nothing.
  - The other four stations' titles don't move, and their clicks always select.
  - Keyboard, the platform hotspot and the dock still work.
- **Evidence:** `evidence/VQA-03.png` (before / after, with the pointer marked) and `results/title-drift.txt`.
- **Likely cause:**
  - M1.4I.1E gives a hovered title a strip below it (`button:hover::after`, `LABEL_RISE` = 20 scene px, `LabStations.tsx`), so it keeps its hover and click while it rises.
  - The chip row's `<li>` rises with the label and comes later in the DOM, so it paints and hit-tests above that strip. The click lands on the `<li>`, which has no handler.
  - Hypothesis; confirm in the fix.
- **Proposed correction:** let the title's strip win at the pointer: give it a stacking order above the chip row while hovered, or keep the chip row's `<li>` out of hit-testing outside the chip pills. Then re-run `title-drift.mjs` at both sizes.
- **Risk:** low. No visual change; the interaction code is shared with chips, so verify chip hover and click too.
- **Scope:** small (CSS, or one component).

### VQA-04 — Creative Studio and Experience: the powered base light ends in flat, full-brightness tips (P2)

- **Location:** the lit ring along each platform's base, at its two inner ends.
  - Experience: scene x ≈ 1390 and 1575, as drawn selected.
  - Creative: x ≈ 248 and 425.
- **Viewports:** hover, powered and selected; every renderer (Cinematic, Static Lite, mobile station view); every size.
- **Description:** the strip stops mid-front in a square end at full brightness, with nothing in front to hide it. It reads as a pasted strip: the same signature M1.5J.2 removed from the resting fronts.
  - Not visible at rest (the ring is off).
  - Visible in every hover and selection of these two stations.
- **Evidence:** `evidence/VQA-04.png`, including the approved source plate with the same ends.
- **Likely cause:** inherited from the approved plate (`docs/m1.3k/package/01-source/lab-plate.png`). The powered strip layers (`creative-strip-light`, Experience's equivalent) and the Lite sprites copy it.
- **Proposed correction:** taper each of the four tips over about 8–12 px, both alpha and brightness. Do it in the powered strip-light layers only, with new versioned files. Then a targeted Static Lite splice of the two powered sprites, as in M1.5J.2.
- **Risk:** medium.
  - It changes approved powered artwork, which needs the owner's explicit go-ahead.
  - It touches both renderers and the mobile view.
  - It doesn't change the resting state.
- **Scope:** medium (four small masks, two layers, two sprites, verification as in M1.5J.2).

### VQA-05 — Landscape phones get the full Cinematic scene: 6.8 MB and 10–13 px labels (P2)

- **Location:** the whole lab on phones in landscape.
- **Viewports:** 844 × 390, 932 × 430, 740 × 360, touch.
- **Description, measured** (`results/capture-*.json`):

  | View | Image requests | Image data |
  |---|---|---|
  | Landscape phone | 105 | 6,836 KB, the most of any view |
  | Desktop Cinematic | 104 | 5,197 KB |
  | Desktop Lite | 6 | 2,620 KB |
  | Portrait phones | 1–2 | 1,639–1,908 KB |

  The in-scene titles and chips render 10–13 px tall (6–7 px text), well under the 40 px touch guideline. The dock at the bottom already offers all five stations at a usable size.
- **Evidence:** `evidence/VQA-05.png`.
- **Likely cause:** landscape phones are routed to the Cinematic layered scene (the desktop path) plus the mobile assets, and the scene's labels scale with the cover-fitted stage.
- **Proposed correction:** a product decision, either
  - serve Static Lite (one plate plus sprites) to `LANDSCAPE_PHONE_QUERY`, or
  - keep Cinematic but hide the in-scene labels there (the VQA-01 fix).

  Measure bytes and frame rate before and after.
- **Risk:** low to medium. Changing the renderer for a device class needs the owner's choice. Hiding labels is low risk.
- **Scope:** small (labels) to medium (renderer routing).

### VQA-06 — Static Lite's floor is cooler and brighter than Cinematic's (P3, intentional)

- **Location:** the floor, 1672 × 941 and 1366 × 768, at rest.
- **Description:** Lite's floor is bluer and a little brighter. Floor means (R/G/B), Cinematic against Lite:
  - 70/69/74 against 76/79/89;
  - 49/51/57 against 53/59/69.

  It is noticeable only when switching Cinematic ↔ Lite with the header toggle.
- **Evidence:** `evidence/VQA-06.png`.
- **Cause:** documented: Lite is baked from the untoned floor (`static-lite-manifest.json`, `floorTone = !lite`).
- **Proposed correction:** none now. If parity is wanted later, apply the floor tone in the next planned Lite re-bake; there is no reason for a re-bake on its own.
- **Risk:** none (no change). **Scope:** none.

### VQA-07 — About on laptop sizes: the links row shares a line with the Engineering label (P3)

- **Location:** About open; "Email me · GitHub" and Engineering's `</>` label.
- **Viewports:** 1366 × 768, 1280 × 720 and 1536 × 864, where they share a baseline about 50 px apart. At 1440 × 900 and 1280 × 800, the About text comes within 8–9 px of the label.
- **Description:** nothing overlaps at any desktop size (`results/overlap-about.txt`), but the two clusters read as one row.
- **Evidence:** `evidence/VQA-07.png`.
- **Cause:** the approved About block's height, against Engineering's label position at 16:9 and 16:10 sizes.
- **Proposed correction:** none required, since the About layout is approved. If wanted, fade Engineering's label while About is open, as other station labels dim on selection.
- **Risk:** low. **Scope:** small.

## 4. Priorities

- **P0:** none.
- **P1:**
  - VQA-01 (landscape collision);
  - VQA-02 (mobile headline contrast);
  - VQA-03 (Playground title click).
- **P2:**
  - VQA-04 (powered tips, inherited artwork);
  - VQA-05 (landscape gets Cinematic).
- **P3:**
  - VQA-06 (Lite floor tone, intentional);
  - VQA-07 (About row beside Engineering).

## 5. Top five recommended corrections

1. **VQA-03:** make Playground's title keep its click while it rises. No visual change; small.
2. **VQA-02:** a local scrim behind the mobile hero headline, to at least 4.5 : 1. Phones only; small.
3. **VQA-01:** hide the in-scene station labels on landscape phones (the dock replaces them). Small.
4. **VQA-05:** decide the landscape-phone renderer: Static Lite, or Cinematic without labels. Small to medium.
5. **VQA-04:** taper the four powered base-light tips (Creative Studio, Experience). Medium; needs the owner's approval to touch powered artwork.

## 6. Root-cause hypotheses

- **Layout tuned for one aspect band:** the intro and the in-scene labels are positioned for desktop proportions. The two phone layouts inherit them differently:
  - landscape keeps the desktop scene and intro together (VQA-01, VQA-05);
  - portrait puts the brightest part of the plate behind the intro (VQA-02).
- **Stacking inside a station's label:** the rising-label hit strip is correct in intent, but outranked by the chip row (VQA-03).
- **Inherited plate artwork:** the generated plate's lit strips end without occlusion (VQA-04). It's the same family of defect as M1.5J.2, but in the powered state.

## 7. Cinematic versus Static Lite

- **Same:** artwork, station positions and sizes, platform fronts (including the M1.5J.2 corrections), shadows and energy connections match.
  - Labels differ by at most 1 px.
  - The difference map (`zoom/diff-1672.png`) shows only the floor and the animated details (arcade screen, steam, orbit shimmer).
- **Intentional differences:** Lite's camera doesn't move and its station doesn't lift on selection; the floor is untoned (VQA-06).
- **Shared defect:** VQA-04's tips appear in both. Lite's powered sprites copy the plate.
- **No missing elements** in Lite.

## 8. Mobile and responsive

- **Portrait (390, 360, 320):**
  - no horizontal overflow;
  - the dock fits all five stations with labels at 320, and its buttons meet the 40 px guideline;
  - the About sheet and the station panels clear the dock;
  - the station views are well framed (neighbouring stations cropped at the edges are intentional).
  - The one defect is VQA-02.
- **Landscape (667–932 × 360–430):** VQA-01 and VQA-05. The About and station panels are opaque cards over the scene, so they don't collide.
- **Tablet (768 × 1024):** the portrait mobile layout. The headline crosses the arch's sky as on phones (VQA-02); nothing else found.
- **Project pages:** no overflow at 360, 390 or 844 landscape. The hero, facts card, sections, gallery, related card and contact footer are consistent with desktop.
  - The gallery images are lazy-loaded and arrive before they enter view, even with throttling (`scroll-check.mjs`).
  - Touch targets under 40 px exist on project pages: "Back to the lab" at 23 px tall, and the email and GitHub links at 24 px. They're spaced apart, so this is not listed as a finding. Revisit in an accessibility pass.

## 9. Motion

- **Covered:** each station, rest → hover → powered and lifted → select (camera move) → Escape → leave, at about 90–120 ms per frame (`motion/`, `results/motion.json`).
- **Flicker:** no frame was unlike both its neighbours while they were alike, so no one-frame flash, gap or layer-order pop was found. The largest frame-to-frame changes are the camera moves (mean 16–24 levels per frame on a 0–255 scale), as intended.
- **Station lifting:** smooth. The only issue it causes is VQA-03's title moving away from the pointer.
- **Observation, not a defect:** after a mouse selection and Escape, the title keeps a visible keyboard focus ring. That's standard `:focus-visible` behaviour after a key press.

## 10. Performance observations

**Measured** (local production server, no throttling; times aren't representative of real networks):

| View | Image requests | Image data | Largest contentful paint (local) | Layout shift |
|---|---|---|---|---|
| Desktop Cinematic | 104 | 5,197 KB | 0.8–1.9 s | 0 |
| Desktop Lite | 6 | 2,620 KB | 1.0–2.1 s | 0 |
| Portrait phones | 1–2 | 1,639–1,908 KB | 0.7–1.0 s | 0 |
| Landscape phones | 105–106 | 6,836–7,105 KB | 0.8–1.0 s | 0 (see VQA-05) |

- **No failures:** no missing-image placeholders, no failed or 4xx requests, no console errors, no layout shift anywhere.
- **Project gallery:** loads ahead of scrolling, including on a throttled connection.

**Subjective:** no loading flash was seen. The scene appears whole once decoded (the plate gate). Station interactions respond without delay beyond their designed timing.

## 11. Approved elements that should stay unchanged

- **Platforms:** the natural stone block joints and Educational's central channel.
  - **Superseded (3 December 2026):** after this audit, the owner rejected the M1.5J.2 resting fronts (`6fcb950`), including Educational's darker recess. They are no longer "approved elements to keep".
  - **What replaces them:** a layered rest/powered platform-front design (`docs/m1.5j/HANDOFF.md`).
- **Composition:** the five stations' artwork, silhouettes, positions and lift distances; all animation timing; the camera moves; the energy connections.
- **Static Lite:** its images and approach (no re-bake), including the untoned floor unless parity is wanted.
- **Pages:** the About and Contact layout and copy; the project pages' structure; the header and dock design; SEO and the social preview.

## 12. Proposed implementation sequence

1. **VQA-03:**
   - **Change:** interaction only.
   - **Verify:** `title-drift.mjs` at 1366 and 1672; chip hover and click; keyboard.
2. **VQA-01 with VQA-05's label half:**
   - **Change:** one landscape media query.
   - **Verify:** `overlap.mjs` across the landscape sizes; dock still works.
3. **VQA-02:**
   - **Change:** a phone-only scrim.
   - **Verify:** `contrast.mjs` at 390, 360, 320 and 768 × 1024; the opened-station and About views unchanged.
4. **VQA-05, the renderer decision:** owner's choice. If Static Lite, compare bytes and frame rate.
5. **VQA-04, only with explicit approval to modify powered artwork:**
   - **Change:** versioned layers, plus a targeted Lite splice of `on-creative` and `on-experience`.
   - **Verify:** as in M1.5J.2.
6. **VQA-06 and VQA-07:** leave unless the owner asks.

## 13. Risks and limitations

- **Rendering:** headless Chrome with software compositing. GPU compositing on real devices can differ in sub-pixel detail, never in layout.
- **Not tested:** iOS Safari, Firefox and real phones. Touch was emulated with an Android user agent.
- **Motion sampling:** about every 90–120 ms. A flash shorter than one frame interval could be missed. Frame-rate smoothness was not measured.
- **Timings:** load times are from a local server and only indicate relative cost.
- **Known capture variability:** Playground's station resamples into one of several states between loads, so comparisons don't rely on exact Playground pixels.
- **Contrast method:** contrast is estimated from rendered pixels: the brightest 8 % of a line's pixels against the median of the rows just above and below. Treat the numbers as ±0.3.
- **False positives ruled out:**
  - blank gallery cards in full-page captures (lazy loading, which a full-page screenshot never triggers);
  - "clipped text" flags on screen-reader-only text;
  - an About/Engineering "overlap" that was only screen-reader text;
  - Lite labels 1 px off.
