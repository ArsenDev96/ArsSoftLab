import type { CSSProperties, ReactNode } from "react";
import { SCENE, u, type ScenePoint, type SceneRect } from "@/lib/scene";
import { STATION_LAYOUT, type HotspotShape } from "./scene-layout";
import { SceneImage } from "./SceneImage";
import { GroundAmbient, GroundOcclusion } from "./station-ground";
import { contactOnly, liftCss, liftReducedCss, type LiftSpec } from "./station-lift";

/**
 * M1.4J.3 (/lab-v2 only): Creative Studio's lift. The stone, the easel and the
 * painting, the brushes, the small frames, the strips and every layer of their
 * activation rise as one (.cre-rise) once the energy has arrived; what lies on
 * the floor or stands in front (books, mug, steam) stays. One number, --cl
 * (station-lift.ts), moves and answers everything:
 *   CreativeGround   the contact shadow eases off, a soft shadow spreads
 *   CreativeFront    the mug's steam, whole, and the books' edges
 *   CreativeV2       the station; OFF_FLOOR lets in what the lift uncovers
 *
 * The recovered station ends where the books hid it and holds a little of them
 * and of the steam (scripts/m14j3-creative.py). On the floor it is drawn as it
 * was; off the floor it is drawn with the stone continued and those parts left
 * where they are. On the floor the two are the same picture.
 *
 * The connection ends at the stone's right side, which is upright there: the
 * lift uncovers nothing of it, so it is left alone.
 */

const ID = "creative";
const M14G = "/scene/v2/m14g";
const M14E = "/scene/v2/m14e";
export const M14J3 = "/scene/v2/m14j3";
/**
 * M1.5J.7 (scripts/m14j3-creative.py --whole-steam): M1.4J.3's raised fill and steam, re-split so that all of the steam on
 * the stone is in the steam, which stays: M1.4J.3's fill kept part of it (the top of the plume and its foot), and that
 * part rose with the station. On the floor neither is drawn, so the resting picture is as before.
 * M1.5J.7.1: only its fill is still drawn (for the stone behind the books); over the steam, M15J71's stone covers it.
 */
export const M15J7 = "/scene/v2/m15j7";
/**
 * M1.5J.7.1 (scripts/m15j71-creative-steam.mjs): one split of the plate into the stone under the steam (it rises, and
 * holds none of the steam) and the steam (it stays), drawn in every state, so nothing of the steam changes with the
 * station. Lite (which never lifts) keeps the plate's own split.
 */
export const M15J71 = "/scene/v2/m15j71";
/**
 * M1.5J.7.4 (scripts/m15j74-creative-steam.mjs; M1.5J.7.1's layers stay in m15j71/ for rollback): the stone under the
 * steam with the stone's grain throughout, and the resting layer without the steam. M1.5J.7.1's added-light steam
 * carried the stone's foot (a horizontal cut) and the plate's lit floor (a lighter slab below it). 7.4's own steam, a
 * matte from the plate, was visually rejected and is not kept; M1.5J.7.5's plume is drawn over these two.
 */
export const M15J74 = "/scene/v2/m15j74";
/**
 * M1.5J.7.5 (scripts/m15j75-creative-steam.mjs; M1.5J.7.1's steam stays in m15j71/ for rollback): the steam is drawn
 * procedurally (rising wisps, a soft haze and noise, smooth in y), with no pixel of the plate in it, so the stone's
 * foot can't come with it as a cut. Only the steam is new: M1.5J.7.4's steam-free stone and resting layer stay.
 */
export const M15J75 = "/scene/v2/m15j75";

export const CRE_LIFT: LiftSpec = {
  rise: 10,
  delay: 90,
  ms: 680,
  /** A soft start under load, then a long, restrained stop; never past the target. */
  ease: "cubic-bezier(0.3, 0.02, 0.15, 1)",
  offMs: 420,
  offEase: "cubic-bezier(0.4, 0, 0.2, 1)",
};
const L = CRE_LIFT;

/** 0 on the floor, 1 as soon as the station has left it (within half a px). */
export const OFF_FLOOR = "clamp(0, (var(--cl) - 0.012) * 25, 1)";

/**
 * .cre-aloft: what is only seen off the floor. Out of the picture altogether
 * until the station is used, and after it has come down (with room to spare),
 * so at rest and for the other stations it costs nothing.
 */
const ON = `:is([data-lab-hover="${ID}"],[data-lab-selected="${ID}"])`;
const ALOFT_REDUCED_CSS = `.cre-aloft{visibility:hidden!important}`;
const ALOFT_CSS = `.cre-aloft{visibility:hidden;transition:visibility 0s linear ${L.offMs + 200}ms}${ON} .cre-aloft{visibility:visible;transition:visibility 0s}@media (prefers-reduced-motion: reduce){${ALOFT_REDUCED_CSS}}`;

export const CRE_LIFT_CSS = liftCss({ id: ID, cls: "cre", v: "--cl", spec: L }) + ALOFT_CSS;
/** M1.4K.5A lite mode: reduced motion's lift (it stays on the floor, and what shows only aloft stays hidden). */
export const CRE_LIFT_REDUCED_CSS = liftReducedCss("cre", "--cl") + ALOFT_REDUCED_CSS;

/** The scope that carries --cl (box-less: geometry and stacking stay as they are). */
export function CreativeLift({ children }: { children: ReactNode }) {
  return (
    <div data-zone={ID} className="cre-lift-cycle contents">
      <div data-zone={ID} className="cre-lift contents">
        {children}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   The floor under it
-------------------------------------------------------------------------- */

/** Creative Studio's share of M1.4G's contact shadows: nothing else of them lies in here. */
export const CRE_CONTACT: SceneRect = { x: 85, y: 728, w: 425, h: 72 };
/** Most of it (LEAVES) goes with the platform's edge as that leaves the floor (STEP_OFF) and is gone at full height. */
const LEAVES = 0.7;
const STEP_OFF = "min(1, var(--cl) * 4)";

/* M1.5C: where the platform stands (its ground contour) is in scripts/m15c-ground.py, which draws its grounding. */

/**
 * Under the platform. The tight contact shadow (M1.4G's own) gives way as the
 * platform leaves the floor; M1.5C: Playground's soft shadow (GroundAmbient), on
 * this platform's own foot and rise, takes over.
 */
export function CreativeGround() {
  return (
    <CreativeLift>
      <SceneImage
        src={`${M14G}/contact.png`}
        data-v2-floor="contact-creative"
        className="pointer-events-none absolute inset-0 h-full w-full max-w-none select-none"
        style={{ ...contactOnly(CRE_CONTACT), opacity: `calc(1 - ${LEAVES} * ${STEP_OFF})` }}
      />
      <SceneImage
        src={`${M14G}/contact.png`}
        data-v2-floor="contact-creative-edge"
        className="cre-rise cre-aloft pointer-events-none absolute inset-0 h-full w-full max-w-none select-none"
        style={{ ...contactOnly(CRE_CONTACT), opacity: `calc(${LEAVES} * ${STEP_OFF} * (1 - var(--cl)))` }}
      />
      {/* M1.5C: Playground's soft shadow, on this platform's own foot and rise. */}
      <GroundAmbient id={ID} rise={L.rise} v="--cl" className="cre-aloft" />
    </CreativeLift>
  );
}

/** M1.5C: the floor's sheen dimmed in front of its foot (Playground's occlusion), under the floor's light (SceneV2). */
export function CreativeOcclusion() {
  return (
    <CreativeLift>
      <GroundOcclusion id={ID} rise={L.rise} v="--cl" />
    </CreativeLift>
  );
}

/* --------------------------------------------------------------------------
   In front of it
-------------------------------------------------------------------------- */

/**
 * In the foreground (SceneV2), which never moves.
 *
 * The mug's steam (M1.5J.7.1): one layer, the same in every state. M1.5J.7.5: a
 * procedural plume (m15j75/creative-steam), drawn over the stone
 * CreativeV2 draws under it (m15j74/creative-stone, which rises and holds none of
 * it) and over the floor, with normal blending. Nothing about it
 * follows the station: no opacity, no transform, no layer that comes or goes.
 * It is clipped to where it is: full-frame, it would cost the page one more
 * composited layer.
 *
 * Lite never lifts: there the plate's own split (the station holds part of the
 * steam, M1.4E's layer the rest), as before.
 *
 * The books' pixels in the station stay with the books.
 */
const STEAM: SceneRect = { x: 236, y: 704, w: 106, h: 102 };
const STEAM_CLIP = `inset(${u(STEAM.y)} ${u(SCENE.width - STEAM.x - STEAM.w)} ${u(SCENE.height - STEAM.y - STEAM.h)} ${u(STEAM.x)})`;
export function CreativeFront({ className, lite = false }: { className: string; lite?: boolean }) {
  const add: CSSProperties = { mixBlendMode: "plus-lighter" };
  return (
    <CreativeLift>
      {lite ? (
        <SceneImage src={`${M14E}/fg-steam.png`} data-v2-recovered="steam" className={className} style={add} />
      ) : (
        <SceneImage src={`${M15J75}/creative-steam.png`} data-v2-recovered="steam" className={className} style={{ clipPath: STEAM_CLIP }} />
      )}
      <SceneImage src={`${M14J3}/creative-books.png`} data-cre="books" className={`cre-aloft ${className}`} style={{ opacity: OFF_FLOOR }} />
    </CreativeLift>
  );
}

/* --------------------------------------------------------------------------
   The hotspot
-------------------------------------------------------------------------- */

/**
 * Its upper points rise with the artwork; its sides and foot stay, so raised it
 * holds every point it held at rest. The canvas's right corner stays too: above
 * it is Engineering's target.
 */
const STAYS = new Set(["92,700", "332,548", "508,748", "470,780", "100,780"]);
const rest = STATION_LAYOUT[ID].hotspot;
const raise = (p: ScenePoint): ScenePoint => (STAYS.has(`${p.x},${p.y}`) ? p : { x: p.x, y: p.y - L.rise });
export const CREATIVE_HOTSPOT_V2: HotspotShape = {
  rest,
  raised: rest.map(raise),
  follows: { cls: "cre", v: "--cl" },
};
