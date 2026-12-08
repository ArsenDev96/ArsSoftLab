# Lab V3 Night Lite

Lite on `/lab-v3` (`?render=lite`, `components/lab-v3/LabSceneStaticV3.tsx`) draws the night laboratory from six images in `public/scene/v3/night-lite/`:
- `plate.webp`: the whole scene at rest;
- `on-<station>.webp`: each station's powered pixels, cropped to their box.

They are V3's own. V2's Static Lite (`/?render=lite`) keeps its images in `public/scene/static-lite/`, with its own manifest and scripts (`scripts/static-lite/`); nothing here reads or writes them.

The manifest, `components/lab-v3/night-lite-manifest.json`, records the images' checksums and sprite boxes, the commit they were captured at, and the fingerprints of every source they depend on.

## Is a re-capture needed?

```bash
node scripts/v3-night-lite/check.mjs
```

- **Exit 0:** the images are current.
- **Exit 1:** it lists what changed: an image file, V2 or V3 artwork (`public/scene/v2/`, `public/scene/v3/`), or the code that draws V3's scene (`--list` shows all of it).

It needs Node only, reads files only, and is not part of `next build`. `app/globals.css` is not watched (it is shared site-wide); a change there to a scene class needs a manual re-capture.

## Re-capturing (development only; never automatic)

The source is V3 Cinematic itself, on a production build, so Lite cannot drift from it. There is no separate layered scene.

1. Build and serve:

   ```bash
   npx next build && npx next start -p 3100
   ```

2. Capture `/lab-v3` at 1672 × 941, at rest, with each station hovered, and at rest again. This needs Chrome (`scripts/visual/cdp.mjs`). The capture uses Lite's own rules:
   - reduced motion, so nothing lifts and a connection is powered at once;
   - every animation held at the same time;
   - the live HTML hidden.

   ```bash
   node scripts/v3-night-lite/capture.mjs --captures <dir>
   ```

3. Build the images, then record the sources and the commit:

   ```bash
   node scripts/v3-night-lite/build.mjs --captures <dir>
   node scripts/v3-night-lite/check.mjs --write
   ```

   Then (M2.4B) remake the mobile derivatives, the lossy copies that phones and portrait tablets load (`public/scene/v3/night-lite/mobile/`, `NightStationView`); `check.mjs` reports them if they were made from older images:

   ```bash
   node scripts/v3-night-lite/mobile.mjs
   ```

   `build.mjs` fails if the two rest frames differ by more than 1 level, or if a station changes anything outside its box. It also fails unless each sprite over the plate gives back its powered frame exactly.

4. Review the result against Cinematic before committing: rest, each station hovered, and a selection. New images change Lite's appearance and need the same approval as artwork.

**To test a capture without touching the approved images:** add `--out <temp dir>` to `build.mjs`. The manifest is only updated when writing to `public/scene/v3/night-lite/`. The capture is deterministic: two captures of the same build give byte-identical images.
