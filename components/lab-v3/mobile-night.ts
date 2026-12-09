/**
 * M2.4B (Lab V3, `/lab-v3` only): the night laboratory on phones and tablets.
 *
 * Where the scene doesn't fit, V3 shows the night still view (NightStationView): V3's Night Lite artwork, one picture
 * at a time, with the station dock. It is V2's mobile station view (components/lab/MobileStationView.tsx, its CSS in
 * globals.css "M1.4V") with V3's images, and it also serves landscape phones, where V2 keeps the scene:
 *
 *   portrait and near-square (max-aspect-ratio: 5/4)  phones and portrait tablets: V2's framing, unchanged.
 *   landscape phones (LANDSCAPE_STILL_QUERY)          the dock along the bottom, the station's sheet on one side and
 *                                                     the station framed in the space beside it; no in-scene labels.
 *   everything wider                                  the approved scene, Cinematic or Night Lite, unchanged.
 *
 * Cinematic and Lite show the same still view there (the mode stays in the URL and applies again where the scene
 * returns), as V2's station mode does. Nothing in V2 changes: these are V3's own components, cookie and rules.
 *
 * Plain module (no React): read by the server (page.tsx) and the client.
 */

/** V2's landscape-phone query (components/lab/landscape-dock.ts, LANDSCAPE_PHONE_QUERY). Keep in step. */
export const LANDSCAPE_STILL_QUERY = "(max-width: 1023.98px) and (max-height: 500px) and (min-aspect-ratio: 5001/4000)";
/** Where V3 shows the still view: V2's station mode (MobileLab's STATION_MODE_QUERY) and landscape phones. */
export const NIGHT_STILL_QUERY = `(max-aspect-ratio: 5/4), ${LANDSCAPE_STILL_QUERY}`;

/** The same decision from a viewport size in CSS px (the server's Sec-CH-Viewport-* hints). */
export function stillForViewport(width: number, height: number): boolean {
  return width / height <= 5 / 4 || (width < 1024 && height <= 500);
}

/**
 * This browser's own last answer on `/lab-v3` ("still" or "scene"), written by LabRendererSwitchV3. Its own name and
 * path, so V2's `lab-layout` cookie (path=/, read by `/`) is never written from V3.
 */
export const V3_LAYOUT_COOKIE = "lab-v3-layout";
export type V3Layout = "still" | "scene";

/** The mobile derivatives of the Night Lite images (scripts/v3-night-lite/mobile.mjs). */
export const NIGHT_MOBILE = "/scene/v3/night-lite/mobile";

const LANDSCAPE = `@media ${LANDSCAPE_STILL_QUERY}`;
const PORTRAIT = "@media (max-aspect-ratio: 5/4)";
const V3 = '[data-lab-version="v3"]';
const PAGE = 'body:has(main[data-lab-version="v3"])';
/** A station's sheet (globals.css "The station sheet"), not About's; specific enough to follow V2's rules. */
const SHEET = `${V3}[data-lab-mobile] .lab-station-info[data-station-panel]`;

/**
 * V3's mobile rules, on `/lab-v3` only (a <style> in its page). Portrait uses V2's rules as they are. Landscape phones:
 *   - the station's framing: the free area is beside the sheet (left or right, measured as --nv-l / --nv-r), between
 *     the header and the dock, and the plate covers the whole screen;
 *   - at rest the plate is cover-scaled and placed so the stations sit between the header and the dock;
 *   - the hero: a compact heading in the dark wall above Engineering, its eyebrow at a readable size;
 *   - the Cinematic / Lite choice is hidden, as in station mode (the same still view either way);
 *   - (M2.4B.1) a more compact station sheet: narrower, tighter spacing, the same 44 px targets.
 * Portrait (M2.4B.1): the station sheet's top edge meets the bright platform below the station (the A hub's rings);
 * a soft shade above the edge and a lighter top let the scene fade into the sheet instead of ending at a hard line.
 */
export const MOBILE_NIGHT_CSS = `
${PORTRAIT} {
  ${SHEET} {
    background: linear-gradient(180deg, rgb(20 18 17 / 0.72), rgb(19 17 16 / 0.88) 44px, rgb(13 12 11 / 0.93) 100%);
    box-shadow:
      inset 0 0 0 1px rgb(255 255 255 / 0.07),
      inset 0 1px 0 rgb(255 214 160 / 0.07),
      0 -10px 22px -4px rgb(4 5 7 / 0.7),
      0 -30px 56px -14px rgb(4 5 7 / 0.6),
      0 18px 40px rgb(0 0 0 / 0.5);
  }
}
${LANDSCAPE} {
  ${SHEET} {
    width: min(350px, 43vw) !important;
    padding: 10px 16px 4px;
  }
  ${SHEET} > h2 {
    font-size: 21px !important;
    line-height: 25px !important;
  }
  ${SHEET} > p {
    margin-top: 2px !important;
    font-size: 14px !important;
    line-height: 19px !important;
  }
  ${SHEET} > div.flex-wrap {
    margin-top: 1px !important;
  }
  ${SHEET} p.lab-project-detail {
    margin-top: 0 !important;
    font-size: 13.5px !important;
    line-height: 18px !important;
  }
  ${SHEET} > span[aria-hidden] {
    margin-top: 8px !important;
  }
  ${SHEET} > button {
    margin-top: 0 !important;
  }

  ${V3} .lab-mv-view {
    --k: max(calc(100cqw / 1672), calc(100cqh / 941));
    --tx: calc(50cqw - var(--k) * 836);
    --ty: clamp(calc(100cqh - var(--k) * 941), calc(var(--lab-top) - 8px - var(--k) * 200), 0px);
  }
  ${V3} .lab-mv-view[data-mv-focus] {
    --nv-top: calc(var(--lab-top) + 4px);
    --nv-fh: calc(100cqh - var(--nv-top) - var(--lab-dock-space));
    /* Until measured: the sheet (at --lab-start or --lab-end, min(350px, 43vw) wide: below) and a gap. */
    --nv-sheet: calc(max(10px, env(safe-area-inset-left, 0px)) + min(350px, 43vw) + 12px);
    --nv-edge-l: max(12px, env(safe-area-inset-left, 0px));
    --nv-edge-r: max(12px, env(safe-area-inset-right, 0px));
    --nv-fl: var(--nv-l, var(--nv-sheet));
    --nv-fr: var(--nv-r, var(--nv-edge-r));
    --nv-fw: calc(100cqw - var(--nv-fl) - var(--nv-fr));
    --k: clamp(
      max(calc(100cqw / 1672), calc(100cqh / 941)),
      min(calc(var(--nv-fw) / var(--bw)), calc(var(--nv-fh) / var(--bh))),
      1.5px
    );
    --tx: clamp(calc(100cqw - var(--k) * 1672), calc(var(--nv-fl) + var(--nv-fw) / 2 - var(--k) * (var(--bx) + var(--bw) / 2)), 0px);
    --ty: clamp(calc(100cqh - var(--k) * 941), calc(var(--nv-top) + var(--nv-fh) / 2 - var(--k) * (var(--by) + var(--bh) / 2)), 0px);
  }
  ${V3} .lab-mv-view:is([data-mv-station="engineering"], [data-mv-station="creative"]) {
    --nv-fl: var(--nv-l, var(--nv-edge-l));
    --nv-fr: var(--nv-r, var(--nv-sheet));
  }
  ${V3} .lab-mv-view[data-mv-focus] .lab-mv-stage::after {
    display: none;
  }

  ${V3} #lab-intro {
    --u: 0.5px;
    padding: calc(var(--lab-top) + 4px) 0 0 max(28px, calc(env(safe-area-inset-left, 0px) + 16px));
  }
  ${V3} #lab-intro > p {
    font-size: 10px !important;
    letter-spacing: 0.26em !important;
  }
  ${V3} #lab-intro .lab-hero-heading {
    max-width: 285px;
  }
  ${V3} #lab-intro .lab-hero-heading h1 {
    font-size: 21px !important;
    line-height: 25px !important;
  }
  /* Two lines instead of three ("Explore my world of products, / tools and ideas."), so the heading stays in the dark
     wall above Engineering's racks. */
  ${V3} #lab-intro-title > span {
    display: inline;
  }
  ${V3} #lab-intro-title > span:not(:last-child)::after {
    content: " ";
  }
  /* At rest, a soft shade behind the heading, from the top-left corner. */
  ${V3} .lab-mv-view:not([data-mv-focus])::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(ellipse 430px 190px at 0 90px, rgb(4 5 7 / 0.62), rgb(4 5 7 / 0) 100%);
  }
  ${V3} #lab-intro > div {
    margin-top: 8px !important;
  }
  ${PAGE} .lab-compact-header .lab-compact-mode {
    display: none;
  }
}
`;
