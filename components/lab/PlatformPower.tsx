import type { CSSProperties, ReactNode } from "react";
import { LAB_ZONES, type ZoneId } from "@/data/zones";
import { SCENE, u, type ScenePoint, type SceneRect } from "@/lib/scene";
import { PLATFORM_POWER, POWER_FRONT } from "./platform-power";
import { MOVED_REFLECTIONS } from "./scene-25d";

/**
 * M1.3F / M1.3F.1 platform power: every station's amber platform strips are
 * part of the hover power sequence.
 *
 *   idle ──▶ energy travels from the A ──▶ reaches the platform (--arrive-now)
 *        ──▶ the strips light along their own paths ──▶ station active
 *
 * At rest an "unpowered" overlay (scripts/make-platform-power.mjs) shows each
 * platform's strips switched off: a crisp unlit fixture line where the
 * painted core is, the strip's light removed from the stone around it (its
 * texture kept), its floor reflection dimmed. Every changed pixel is opaque
 * at full resolution, so nothing is blurred.
 *
 * Each station's strips are pieces (a strip, a wrap, a side segment) that
 * the energy runs along in turn, starting where the connection reaches the
 * platform. Every polygon of a piece (a part) is clipped to itself and
 * uncovered by a narrow front moving along the piece: a linear-gradient mask
 * whose stop follows --pw (0 → 1). The hover light (StationLights, or a
 * lifted station's own light) is shown through the complementary mask, so
 * it lights exactly where the front has passed. Leaving runs the fronts
 * back, the farthest first: the strips drain toward the connection.
 *
 * Sustained state is CSS only (POWER_CSS): each part's --pw transitions with
 * the station's --arrive-now delay plus its place along the path, so leaving
 * before the energy arrives cancels natively and fast switching can't leave
 * strips lit. Reduced motion: no fronts, a short cross-fade.
 *
 * Lifted stations (Engineering, Playground): this static overlay sits under
 * the station layer, which covers it while lifted; the lift carries its own
 * copy (StationLayers), so the strips stay on the rising platform and are
 * never drawn twice.
 */

export const UNPOWERED = "/scene/power/unpowered.png";
export const UNPOWERED_LIFT = "/scene/power/unpowered-lift.png";
/** Hover light: the sharp core plus a restrained halo (white, alpha). */
export const POWER_LIGHT = "/scene/power/light.png";

const part = (id: ZoneId, k: number) => `.lab-power[data-power="${id}"][data-part="${k}"]`;

/** One station's part of POWER_CSS (M1.4H.1: /lab-v2 powers Engineering's recovered strips with it). */
/** Reduced motion: the unpowered overlay fades out while the station is lit. */
const powerReducedCss = (id: ZoneId) => `:is([data-lab-hover="${id}"],[data-lab-selected="${id}"]) .lab-power-dim[data-power="${id}"]{opacity:0}`;

/**
 * M1.4K.4 / M1.4K.5A lite mode: reduced motion's strips for one station, whatever the preference (powerCss's rule and
 * globals.css's, for its parts): the unpowered overlay cross-fades away, unmasked, so no front spreads.
 */
export const powerLiteCss = (id: ZoneId): string =>
  powerReducedCss(id) + `.lab-power[data-power="${id}"]{mask-image:none!important;-webkit-mask-image:none!important;transition:opacity 150ms ease!important}`;

export function powerCss(id: ZoneId): string {
  const on = `:is([data-lab-hover="${id}"],[data-lab-selected="${id}"])`;
  return (
    PLATFORM_POWER[id].parts
      .map(
        (p, k) =>
          `${part(id, k)}{transition:--pw ${p.off.dur}ms linear ${p.off.delay}ms}` +
          `${on} ${part(id, k)}{--pw:1;transition:--pw ${p.on.dur}ms linear calc(var(--arrive-now) + ${p.on.delay}ms)}`,
      )
      .join("") + `@media (prefers-reduced-motion: reduce){${powerReducedCss(id)}}`
  );
}

export const POWER_CSS = LAB_ZONES.map(({ id }) => powerCss(id)).join("");

/** Box `r` placed inside a container whose box starts at scene point `origin`. */
const rel = (r: SceneRect, origin: ScenePoint): CSSProperties => ({ left: u(r.x - origin.x), top: u(r.y - origin.y), width: u(r.w), height: u(r.h) });

/** Placement of a full-frame image (the plate's exact rect) inside a part's box. */
export const partFrame = (box: SceneRect): CSSProperties => ({ left: u(-box.x), top: u(-box.y), width: u(SCENE.width), height: u(SCENE.height) });

/**
 * M1.3I: a part's box widened by `pad` px up and down (an independent
 * reflection layer covers more than the strip's own polygon).
 */
export const partBox = (box: SceneRect, pad = 0): SceneRect => (pad ? { x: box.x, y: box.y - pad, w: box.w, h: box.h + 2 * pad } : box);

/**
 * M1.5J.5: a resting layer's box (scene px) split about a tube's centre line yc(x): the band (the tube's rows, `up`
 * and `down` px about yc) and the stone above and below it. The stone's shares reach `overlap` px into the band, so
 * their antialiased edges leave no gap: the band is drawn over them. Clip-paths in the box's own px.
 */
export function bandShapes(box: SceneRect, yc: (x: number) => number, up: number, down: number, overlap = 1.5) {
  const x0 = box.x - 2, x1 = box.x + box.w + 2, y0 = box.y - 2, y1 = box.y + box.h + 2;
  const xs = [x0];
  for (let x = box.x; x < box.x + box.w; x += 6) xs.push(x);
  xs.push(box.x + box.w, x1);
  const pt = (x: number, y: number) => `calc(var(--u) * ${+(x - box.x).toFixed(2)}) calc(var(--u) * ${+(y - box.y).toFixed(2)})`;
  const line = (d: number, order: number[]) => order.map((x) => pt(x, yc(x) + d));
  const back = [...xs].reverse();
  const poly = (pts: string[]) => `polygon(${pts.join(", ")})`;
  return {
    band: poly([...line(-up, xs), ...line(down, back)]),
    above: poly([pt(x0, y0), pt(x1, y0), ...line(-up + overlap, back)]),
    below: poly([...line(down - overlap, xs), pt(x1, y1), pt(x0, y1)]),
  };
}

/** M1.5J.6: a line through [x, y] knots (scene px, x ascending), straight between them and level beyond its ends. */
export function polyline(pts: readonly (readonly [number, number])[]) {
  return (x: number) => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (x - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0]);
    return pts[pts.length - 1][1];
  };
}

/**
 * One part of a station's strips: clipped to its polygon, and masked to the
 * unpowered side ("dim") or the powered side ("powered") of its front.
 * M1.3I: with `pad`, its box is widened up and down and not clipped (the
 * front is the same: its angle is near vertical, so the box's height hardly
 * moves it).
 */
/**
 * M1.5J.2: where a part's front lies, along its gradient, in another box. A linear gradient's line runs through its
 * box's centre in direction d = (sin a, -cos a), with length L = |w sin a| + |h cos a|, so a point at distance p along
 * it in the part's own box lies at p + (L1 - L0) / 2 + d . (c0 - c1) in `outer`.
 */
function frontShift(angle: number, b0: SceneRect, b1: SceneRect): number {
  const a = (angle * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a);
  const len = (b: SceneRect) => Math.abs(b.w * dx) + Math.abs(b.h * dy);
  return (len(b1) - len(b0)) / 2 + dx * (b0.x + b0.w / 2 - (b1.x + b1.w / 2)) + dy * (b0.y + b0.h / 2 - (b1.y + b1.h / 2));
}

export function PowerPart({
  id,
  index,
  side,
  origin = { x: 0, y: 0 },
  pad = 0,
  outer,
  soften = 0,
  shape,
  className = "",
  children,
}: {
  id: ZoneId;
  index: number;
  side: "dim" | "powered";
  origin?: ScenePoint;
  pad?: number;
  /**
   * M1.5J.2: draw in this box (scene px) instead of the part's, unclipped, with the part's own front exactly where it
   * is in the part's box. What lies beyond the part's two ends follows the run's ends: all on the unpowered side at
   * rest (--pw 0), all on the powered side once the run is over (--pw 1); between them, the front as for the part.
   */
  outer?: SceneRect;
  /**
   * M1.5J.5: widen the front by this many px each way, narrowing to the part's own front as the run ends (--pw 1):
   * light spread over stone arrives softly round the tube's tip instead of as a column with the tube's edge.
   */
  soften?: number;
  /** M1.5J.5: a clip-path for the box (with `outer`: the share of the box this layer draws, see bandShapes). */
  shape?: string;
  className?: string;
  children: ReactNode;
}) {
  const p = PLATFORM_POWER[id].parts[index];
  const box = outer ?? partBox(p.box, pad);
  const shift = outer ? frontShift(p.angle, p.box, outer) : 0;
  // Further than anything in `outer` can lie along the gradient: -m at --pw 0, +m at --pw 1, 0 in between.
  const m = outer ? Math.ceil(outer.w + outer.h) : 0;
  const ends = m ? ` + ${m} * min(1, var(--pw) * 1000) - ${m} + ${m} * max(0, var(--pw) * 1000 - 999)` : "";
  const at = (offset: number, extra = "") =>
    m
      ? `calc(var(--u) * (${+(offset + shift).toFixed(2)} + ${p.span} * var(--pw)${ends}${extra}))`
      : extra
        ? `calc(var(--u) * (${+offset.toFixed(2)} + ${p.span} * var(--pw)${extra}))`
        : `calc(var(--u) * ${+offset.toFixed(2)} + var(--u) * ${p.span} * var(--pw))`;
  const front = at(p.f0, soften ? ` + ${soften} * (1 - var(--pw))` : "");
  const behind = at(p.f0 - POWER_FRONT, soften ? ` - ${soften} * (1 - var(--pw))` : "");
  const mask = `linear-gradient(${p.angle}deg, ${side === "powered" ? `#000 ${behind}, transparent ${front}` : `transparent ${behind}, #000 ${front}`})`;
  const clip = `polygon(${p.poly.map(([x, y]) => `calc(var(--u) * ${x}) calc(var(--u) * ${y})`).join(", ")})`;
  return (
    <div
      aria-hidden="true"
      data-zone={id}
      data-power={id}
      data-part={index}
      className={`lab-power ${side === "dim" ? "lab-power-dim" : "lab-power-on"} pointer-events-none absolute overflow-hidden${className && ` ${className}`}`}
      style={{ ...rel(box, origin), clipPath: shape ?? (pad || outer ? undefined : clip), maskImage: mask, WebkitMaskImage: mask }}
    >
      {children}
    </div>
  );
}

/** Every platform's unpowered strips, at the plate's position (directly over the plate). */
export function PlatformPower() {
  return (
    <>
      <style>{POWER_CSS}</style>
      {LAB_ZONES.flatMap(({ id }) =>
        PLATFORM_POWER[id].parts.map((p, k) =>
          // M1.3I (experimental): a reflection drawn as its own moving layer (StationReflections).
          MOVED_REFLECTIONS.has(`${id}:${k}`) ? null : (
            <PowerPart key={`${id}-${k}`} id={id} index={k} side="dim">
              {/* eslint-disable-next-line @next/next/no-img-element -- full-frame overlay at the plate's geometry */}
              <img src={UNPOWERED} alt="" draggable={false} data-gate="" className="absolute max-w-none select-none" style={partFrame(p.box)} />
            </PowerPart>
          ),
        ),
      )}
    </>
  );
}
