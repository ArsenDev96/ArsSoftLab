import type { CSSProperties } from "react";
import { SCENE, u } from "@/lib/scene";
import { GROUND, type GroundStation } from "./station-ground-data";

/**
 * M1.5C (/lab-v2 only): one grounding for the four recovered stations, measured from Playground's (the approved
 * reference: SceneV2's PlaygroundGround and PlaygroundReflection). Playground stands on the floor through three things:
 *   contact     a tight dark rim at its foot, easing off with the lift (M1.4G's contact shadows play this part for
 *               the other four, and stay as they are)
 *   occlusion   m14g1/playground-occlusion.png: in the polished floor the area just in front of the base reflects the
 *               dark station, not the room's lamps, so the floor's sheen is dimmed there; it drops and fades with the
 *               lift, like a reflection
 *   ambient     the soft shadow that opens under the platform as it rises: dense under the base, falling off past its
 *               edge, advancing from under the base as it climbs
 * The other four had the contact only, plus a soft shadow of at most 0.3 when raised: on the floor their sheen ran up
 * to the stone, and raised they seemed to float.
 *
 * Here each has Playground's occlusion and ambient, drawn from its own foot (its ground contour in the artwork) by
 * scripts/m15c-ground.py: the occlusion with the reference's profile in scene px (the same floor, the same gloss),
 * less what the station's own contact band already gives; the ambient with the reference's profile in units of the
 * station's rise (a shadow's spread grows with height). Each is one image, composited once (a stack of low-alpha SVG
 * shapes rounds towards black in 8 bits, about a level per shape on a dark floor).
 */

const M15C = "/scene/v2/m15c";

/** An image at its scene rectangle, in a frame-sized SVG (as SceneImageInSvg), so it resamples as the scene does. */
function Placed({ src, rect, name, className = "", style }: { src: string; rect: { x: number; y: number; w: number; h: number }; name: string; className?: string; style: CSSProperties }) {
  return (
    <svg
      aria-hidden="true"
      data-v2-ground={name}
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      preserveAspectRatio="none"
      className={`${className} pointer-events-none absolute inset-0 h-full w-full overflow-visible`.trim()}
      style={style}
    >
      <image href={src} x={rect.x} y={rect.y} width={rect.w} height={rect.h} preserveAspectRatio="none" data-gate="" data-full={src} />
    </svg>
  );
}

/**
 * On the floor: the station's mirrored body dimming the floor's sheen in front of its foot (Playground's occlusion).
 * Drawn under the floor's light (SceneV2), so the rings, the reflections and the strips' light keep all of theirs.
 * As Playground's (SceneV2 PG_REFLECTION_MOTION): raised `rise` px, it lies that much lower and is 30 % lighter.
 * `v` is the station's lift number.
 */
export function GroundOcclusion({ id, rise, v }: { id: GroundStation; rise: number; v: string }) {
  return (
    <Placed
      name={`${id}-occlusion`}
      src={`${M15C}/${id}-occlusion.png`}
      rect={GROUND[id].occlusion}
      style={{ transform: `translateY(calc(var(--u) * ${rise} * var(${v})))`, opacity: `calc(1 - 0.3 * var(${v}))` }}
    />
  );
}

/**
 * Off the floor: the soft shadow under the platform (Playground's ambient), on the station's own rise. Transparent on
 * the floor; as the station climbs it darkens and spreads out from under the base, as Playground's does: its front
 * edge moves up with the image (rise x (v - 0.25), Playground's 18 x (v - 0.2)) and its sides out with the scale
 * (`spread`, scripts/m15c-ground.py).
 */
export function GroundAmbient({ id, rise, v, className }: { id: GroundStation; rise: number; v: string; className?: string }) {
  const { centre, spread } = GROUND[id];
  return (
    <Placed
      name={id}
      className={className}
      src={`${M15C}/${id}-ambient.png`}
      rect={GROUND[id].ambient}
      style={{
        transformOrigin: `${u(centre.x)} ${u(centre.y)}`,
        transform: `translateY(calc(var(--u) * ${rise} * (var(${v}) - 1))) scale(calc(1 - ${spread} * (1 - var(${v}))), 1)`,
        opacity: `var(${v})`,
      }}
    />
  );
}
