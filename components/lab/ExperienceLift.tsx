import type { ReactNode } from "react";
import { type ScenePoint, type SceneRect } from "@/lib/scene";
import { STATION_LAYOUT, type HotspotShape } from "./scene-layout";
import { SceneImage } from "./SceneImage";
import { GroundAmbient, GroundOcclusion } from "./station-ground";
import { contactOnly, liftCss, liftReducedCss, type LiftSpec } from "./station-lift";

/**
 * M1.4J.4 (/lab-v2 only): Experience's lift. The stone, the terrain, the
 * mountain route, the ridges, the flags, the code panel, the plant on the
 * stone, the strips and every layer of their activation rise as one (.exp-rise)
 * once the energy has arrived; what lies on the floor stays. One number, --xl
 * (station-lift.ts), moves and answers everything:
 *   ExperienceGround   the contact shadow eases off, a soft shadow spreads
 *   ExperienceV2       the station; the strips' light on the floor softens
 *
 * The code panel is part of it: both its posts stand in the terrain, the ridges
 * and the upper flag stand before it, and it is one opaque piece with them in
 * the recovered station (the floor behind the glass is in it, too).
 *
 * The connection ends at the stone's left side, which is upright there: the
 * lift uncovers nothing of it, so it is left alone. Nothing in the foreground
 * overlaps the station, so it rises as it is.
 */

const ID = "experience";
const M14G = "/scene/v2/m14g";
export const M14J4 = "/scene/v2/m14j4";

export const EXP_LIFT: LiftSpec = {
  rise: 10,
  delay: 90,
  ms: 700,
  /** A soft start under load, then a long, restrained stop; never past the target. */
  ease: "cubic-bezier(0.3, 0.02, 0.15, 1)",
  offMs: 420,
  offEase: "cubic-bezier(0.4, 0, 0.2, 1)",
};
const L = EXP_LIFT;

/** .exp-aloft: what is only seen off the floor (as Creative Studio's). */
const ON = `:is([data-lab-hover="${ID}"],[data-lab-selected="${ID}"])`;
const ALOFT_REDUCED_CSS = `.exp-aloft{visibility:hidden!important}`;
const ALOFT_CSS = `.exp-aloft{visibility:hidden;transition:visibility 0s linear ${L.offMs + 200}ms}${ON} .exp-aloft{visibility:visible;transition:visibility 0s}@media (prefers-reduced-motion: reduce){${ALOFT_REDUCED_CSS}}`;

export const EXP_LIFT_CSS = liftCss({ id: ID, cls: "exp", v: "--xl", spec: L }) + ALOFT_CSS;
/** M1.4K.5A lite mode: reduced motion's lift (it stays on the floor, and what shows only aloft stays hidden). */
export const EXP_LIFT_REDUCED_CSS = liftReducedCss("exp", "--xl") + ALOFT_REDUCED_CSS;

/** The scope that carries --xl (box-less: geometry and stacking stay as they are). */
export function ExperienceLift({ children }: { children: ReactNode }) {
  return (
    <div data-zone={ID} className="exp-lift-cycle contents">
      <div data-zone={ID} className="exp-lift contents">
        {children}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   The floor under it
-------------------------------------------------------------------------- */

/** Experience's share of M1.4G's contact shadows: nothing else of them lies in here. */
export const EXP_CONTACT: SceneRect = { x: 1190, y: 722, w: 482, h: 80 };
/** Most of it (LEAVES) goes with the platform's edge as that leaves the floor (STEP_OFF) and is gone at full height. */
const LEAVES = 0.7;
const STEP_OFF = "min(1, var(--xl) * 4)";

/* M1.5C: where the platform stands (its ground contour) is in scripts/m15c-ground.py, which draws its grounding. */

/**
 * Under the platform. The tight contact shadow (M1.4G's own) gives way as the
 * platform leaves the floor; M1.5C: Playground's soft shadow (GroundAmbient), on
 * this platform's own foot and rise, takes over.
 */
export function ExperienceGround() {
  return (
    <ExperienceLift>
      <SceneImage
        src={`${M14G}/contact.png`}
        data-v2-floor="contact-experience"
        className="pointer-events-none absolute inset-0 h-full w-full max-w-none select-none"
        style={{ ...contactOnly(EXP_CONTACT), opacity: `calc(1 - ${LEAVES} * ${STEP_OFF})` }}
      />
      <SceneImage
        src={`${M14G}/contact.png`}
        data-v2-floor="contact-experience-edge"
        className="exp-rise exp-aloft pointer-events-none absolute inset-0 h-full w-full max-w-none select-none"
        style={{ ...contactOnly(EXP_CONTACT), opacity: `calc(${LEAVES} * ${STEP_OFF} * (1 - var(--xl)))` }}
      />
      {/* M1.5C: Playground's soft shadow, on this platform's own foot and rise. */}
      <GroundAmbient id={ID} rise={L.rise} v="--xl" className="exp-aloft" />
    </ExperienceLift>
  );
}

/** M1.5C: the floor's sheen dimmed in front of its foot (Playground's occlusion), under the floor's light (SceneV2). */
export function ExperienceOcclusion() {
  return (
    <ExperienceLift>
      <GroundOcclusion id={ID} rise={L.rise} v="--xl" />
    </ExperienceLift>
  );
}

/* --------------------------------------------------------------------------
   The hotspot
-------------------------------------------------------------------------- */

/**
 * Its upper points rise with the artwork; its left corner and its foot stay, so
 * raised it holds every point it held at rest. It meets no other target: its
 * panel is 12 px right of Playground's, its label and chip lie above it.
 */
const rest = STATION_LAYOUT[ID].hotspot;
const STAYS = new Set(["1206,690", "1664,782", "1206,782"]);
const raise = (p: ScenePoint): ScenePoint => (STAYS.has(`${p.x},${p.y}`) ? p : { x: p.x, y: p.y - L.rise });
export const EXPERIENCE_HOTSPOT_V2: HotspotShape = {
  rest,
  raised: rest.map(raise),
  follows: { cls: "exp", v: "--xl" },
};
