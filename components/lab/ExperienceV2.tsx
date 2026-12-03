import type { CSSProperties } from "react";
import { SCENE, u, type SceneRect } from "@/lib/scene";
import { EXP_BOX, EXP_CLOCK, EXP_GRID, EXP_STEPS } from "./experience-v2";
import { PLATFORM_POWER, POWER_FRONT } from "./platform-power";
import { EXP_LIFT_REDUCED_CSS, ExperienceLift, M14J4 } from "./ExperienceLift";
import { bandShapes, partFrame, polyline, PowerPart, powerCss, powerLiteCss } from "./PlatformPower";
import { SceneImage } from "./SceneImage";
import { cycleCss, cycleReducedCss } from "./station-cycle";

/**
 * M1.4H.4 (/lab-v2 only): Experience's activation: the energy travels the
 * painted mountain route. M1.4F's recovered station is always drawn,
 * unmodified; every other layer is its own pixels or light
 * (scripts/m14h4-experience.py), and at the end none of them is left over it.
 *
 *   rest         strips unpowered; the route present but dim, and the light it
 *                throws on the stone and ridge wires around it taken back (an
 *                overlay of the artwork's own pixels); floor ring and
 *                reflections faint. Flags, code panel and plant as approved
 *   arrival      (+0) the strips light along their own paths (the existing power
 *                fronts, PLATFORM_POWER), the floor light following; the paving's
 *                front edge, where the route starts, brightens once (+30)
 *   journey      (+120 to +750) the overlay is removed along the route's own arc
 *                length, a short light at its head; the stone and ridges next to
 *                the head catch it, the lower flag as it passes
 *   destination  (+712 to +930) the route's last stretch brightens once, then the
 *                ridge wires that meet it, then the upper flag
 *   stable       (+980) the approved artwork; nothing keeps moving
 *
 * One registered number, --xs, is the sprites' clock (EXP_CLOCK), so the reveal,
 * the travelling light and the destination can't drift apart, and whatever
 * interrupts it they stop, reverse or resume together. All state is CSS, as
 * M1.4H.1 to H.3: it transitions from the energy's arrival (--arrive-now), so
 * leaving before that cancels natively, quick switching leaves nothing lit, and a
 * selection or deep link is powered at once with no replay. Leaving: the added
 * light is gated off at once, the trail drains back to its start, the strips drain.
 * Reduced motion: a 150 ms cross-fade; nothing travels.
 *
 * M1.4J.4: it rises (ExperienceLift). Every layer of the station carries the same
 * translation (.exp-rise) itself: a wrapper would isolate their blending. What
 * the strips cast on the floor stays, under the station.
 */

const M14H4 = "/scene/v2/m14h4";
const M14F = "/scene/v2/m14f";
/**
 * M1.4AC's unpowered strip (0.18 darker than the stone, and the edge cover that keeps the lit LED row from showing
 * under it; scripts/m14ac-stone-refine.py), under its own path: files under /scene/v2 are cached for a day in
 * production and never replaced in place (M1.4R). M1.4AA's version stays at m14aa/, the original at m14h4/.
 */
const M14AC = "/scene/v2/m14ac";
/**
 * M1.5J.6 (scripts/m15j6-layered-platforms.mjs, docs/m1.5j/LAYERED-PLATFORMS.md): the strips' resting layer, in place of
 * M1.4AC's unpowered strips (M14AC, no longer drawn). It is the stone's own pixels with the strips' light divided out,
 * and the strips and the ledge they light replaced by the platform's own unlit foot (its dark recess and edge, as where
 * no strip runs): at rest the front is continuous stone, with no cover and no light pool. The station's artwork under
 * it is the powered state, so each part's own front uncovers the light as the energy runs along the strips, and
 * powered nothing changes.
 */
const M15J6 = "/scene/v2/m15j6";
const REST = `${M15J6}/experience-rest.png`;
/** Each strip part draws the resting stone in its box (scene px): larger than its own, so the light pool goes with it. */
const REST_BOXES: Readonly<Partial<Record<number, SceneRect>>> = {
  0: { x: 1188, y: 708, w: 247, h: 78 },
  3: { x: 1562, y: 717, w: 107, h: 68 },
};
/**
 * The rows the generator rebuilt at the foot (the band) start on these lines (scene px), down to the silhouette. The
 * band keeps the part's own front, so the strip lights exactly as before; the stone above takes a front widened by
 * REST_SOFTEN px each way (narrowing to the part's own as the run ends), so the pool brightens softly round the strip's
 * tip rather than as a column with the strip's edge (as Educational's, M1.5J.5).
 */
const BAND_TOP: Readonly<Partial<Record<number, (x: number) => number>>> = {
  0: polyline([[1206, 724], [1218, 737.5], [1230, 742.5], [1242, 746.5], [1254, 748.5], [1266, 751], [1278, 753.5], [1290, 755.5], [1302, 759.5], [1314, 761], [1326, 762.5], [1338, 764.5], [1350, 766], [1362, 767.5], [1374, 768.5], [1386, 770], [1398, 771.5], [1410, 771.5], [1422, 772.5], [1434, 772.5]]),
  3: polyline([[1562, 773], [1574, 771.5], [1586, 769.5], [1598, 768], [1610, 766], [1622, 764], [1634, 761], [1646, 752], [1658, 741.5]]),
};
const REST_SOFTEN = 24;
/** The band's share reaches past the silhouette (nothing of the layer lies below it), so a part draws two shares. */
const REST_SHARES = Object.fromEntries(Object.entries(REST_BOXES).map(([k, box]) => [k, bandShapes(box!, BAND_TOP[+k]!, 1.5, 40)]));
const ID = "experience";
const ON = `:is([data-lab-hover="${ID}"],[data-lab-selected="${ID}"])`;

/** At rest the floor keeps this much of the ring and strip reflections, and of the mirrored landscape. */
const FLOOR_STANDBY = 0.2;
const FLOOR_TOP_STANDBY = 0.6;

/** M1.4J.4: raised, the strips' spill on the floor is this much weaker. */
const SPILL_SOFTEN = 0.25;

/** Timing (ms): the clock after the energy's arrival, the strips' floor light's hand-over, and leaving. */
export const EXP_TIMING = {
  clockDelay: EXP_CLOCK[0],
  clockMs: EXP_CLOCK[1] - EXP_CLOCK[0],
  stableDelay: EXP_CLOCK[1],
  settleMs: 160,
  drainDelay: 100,
  drainMs: 420,
} as const;
const T = EXP_TIMING;

/**
 * The floor's strip light follows the strips' fronts, outwards from where the
 * connection arrives (x 1192): the front strip 14-217 ms, the ring's left arc
 * beside it, the right strip 318-408 ms.
 */
const FLOOR_PARTS = [
  { angle: 90, box: { x: 1192, y: 655, w: 250, h: 257 }, on: { delay: 10, dur: 219 }, off: { delay: 150, dur: 190 } },
  { angle: -90, box: { x: 1032, y: 655, w: 160, h: 257 }, on: { delay: 20, dur: 190 }, off: { delay: 150, dur: 190 } },
  { angle: 90, box: { x: 1442, y: 655, w: 230, h: 257 }, on: { delay: 225, dur: 186 }, off: { delay: 0, dur: 160 } },
];

const box = (r: SceneRect): CSSProperties => ({ left: u(r.x), top: u(r.y), width: u(r.w), height: u(r.h) });
/** Moving layers repaint only their own box (on the blended element itself, so it still adds to the room). */
const clipTo = (r: SceneRect): CSSProperties => ({ clipPath: `inset(${u(r.y)} ${u(SCENE.width - r.x - r.w)} ${u(SCENE.height - r.y - r.h)} ${u(r.x)})` });
const CLIP = clipTo(EXP_BOX);
/**
 * M1.4J.4: 0 on the floor, 1 off it, nothing between: there the approved light
 * gives way to its two parts. It is moved out of the frame, not faded: its
 * opacity is the sequence's, and a group around it would resample it.
 */
const LEFT_FLOOR = "min(1, var(--xl) * 100000)";
/** The strips' light on the floor. */
const SPILL_CLIP = clipTo({ x: 1032, y: 655, w: 640, h: 257 });

const prop = (name: string) => `@property ${name}{syntax:"<number>";inherits:true;initial-value:0}`;
const floorSel = (k: number) => `.exp-floor[data-floor-part="${k}"]`;

/**
 * Reduced motion: the powered appearance, cross-faded whole; nothing travels. M1.4K.5A: also lite mode's
 * (EXP_LITE_CSS), without the media query.
 */
export const EXP_REDUCED_CSS =
  `.exp-seq,${ON} .exp-seq{transition:--xr 150ms ease}` +
  `[data-exp="standby"]{mask-image:none!important;-webkit-mask-image:none!important;opacity:calc(1 - var(--xr))}` +
  `.exp-floor-top{opacity:calc(${FLOOR_TOP_STANDBY} + ${1 - FLOOR_TOP_STANDBY} * var(--xr))}` +
  `[data-exp-swap],${ON} [data-exp-swap]{transition:opacity 150ms linear}` +
  `.exp-gate,.exp-pulse{display:none}` +
  `.exp-floor{mask-image:none!important;-webkit-mask-image:none!important;opacity:0!important;transition:opacity 150ms ease!important}` +
  `${ON} .exp-floor{opacity:calc(1 - var(--exp-standby, 0))!important}`;

/**
 * M1.4K.5A lite mode: reduced motion's response for this station alone, whatever the preference: its own rules
 * (EXP_REDUCED_CSS), its cycle's, its lift's and its strips'.
 */
const EXP_LITE_CSS = EXP_REDUCED_CSS + cycleReducedCss("exp") + EXP_LIFT_REDUCED_CSS + powerLiteCss(ID);

const EXP_CSS =
  prop("--xr") +
  powerCss(ID) +
  // The clock, on the station's root and on its floor light, and the strips' pulse (M1.4I.1D: station-cycle.ts).
  // Leaving: it stops, then runs back (it passes the destination's part quickly: that light is gated off).
  cycleCss({
    id: ID,
    cls: "exp",
    key: "x",
    numbers: [{ v: "--xs", on: `${T.clockMs}ms linear calc(var(--arrive-now) + ${T.clockDelay}ms)`, off: `${T.drainMs}ms cubic-bezier(0.12,0.4,0.5,1) ${T.drainDelay}ms` }],
    doneMs: T.stableDelay,
    pulse: 0.8,
  }) +
  `.exp-seq{--xr:0}${ON} .exp-seq{--xr:1}` +
  // Light that only exists while the sequence runs forward: nothing before the energy is there, gone at once on leaving.
  `.exp-gate{opacity:0;transition:opacity 0s}${ON} .exp-gate{opacity:1;transition:opacity 0ms linear var(--arrive-now)}` +
  `.exp-light{opacity:calc(min(1, var(--xs) * 1000) * min(1, (1 - var(--xs)) * 1000))}` +
  // The strips' floor light: behind the fronts while they move, then the approved layer itself (a masked layer draws
  // its 1 px edges a little differently). Both add, so fading one into the other changes nothing else.
  `[data-exp-swap="stable"]{opacity:0;transition:opacity 80ms linear}[data-exp-swap="anim"]{opacity:1;transition:opacity 80ms linear}` +
  `${ON} [data-exp-swap="stable"]{opacity:1;transition:opacity ${T.settleMs}ms linear calc(var(--arrive-now) + ${T.stableDelay - T.settleMs}ms)}` +
  `${ON} [data-exp-swap="anim"]{opacity:0;transition:opacity ${T.settleMs}ms linear calc(var(--arrive-now) + ${T.stableDelay - T.settleMs}ms)}` +
  `.exp-floor{opacity:calc((1 - var(--exp-standby, 0)) * (1 - var(--exp-soften, 0) * var(--xl)))}` +
  FLOOR_PARTS.map(
    (p, k) =>
      `${floorSel(k)}{--pw:0;transition:--pw ${p.off.dur}ms linear ${p.off.delay}ms}` +
      `${ON} ${floorSel(k)}{--pw:1;transition:--pw ${p.on.dur}ms linear calc(var(--arrive-now) + ${p.on.delay}ms)}`,
  ).join("") +
  `.exp-floor-top{opacity:calc(${FLOOR_TOP_STANDBY} + ${1 - FLOOR_TOP_STANDBY} * min(1, max(0, var(--xs) - 0.1) * 1.5))}` +
  // Reduced motion: the powered appearance, cross-faded whole; nothing travels.
  `@media (prefers-reduced-motion: reduce){${EXP_REDUCED_CSS}}`;

function Full({ src, name, add, swap, className = "", style }: { src: string; name: string; add?: boolean; swap?: "stable"; className?: string; style?: CSSProperties }) {
  return (
    <SceneImage
      src={src}
      data-exp={name}
      data-exp-swap={swap}
      className={`pointer-events-none absolute inset-0 h-full w-full max-w-none select-none ${className}`}
      style={add || style ? { mixBlendMode: add ? "plus-lighter" : undefined, ...style } : undefined}
    />
  );
}

/** A full-frame image placed in a box (the box clips it). */
function Frame({ src, box }: { src: string; box: SceneRect }) {
  return <SceneImage src={src} className="absolute max-w-none select-none" style={partFrame(box)} />;
}

/** The sprites' frame at the clock --xs: the grid's size, and its position when frame 0 lies at `at`. */
function frame(at: { x: number; y: number }) {
  const b = EXP_BOX;
  const [cols, rows] = EXP_GRID;
  const k = `round(nearest, var(--xs) * ${EXP_STEPS}, 1)`;
  return {
    size: `${u(b.w * cols)} ${u(b.h * rows)}`,
    position: `calc(var(--u) * (${at.x} - ${b.w} * mod(${k}, ${cols}))) calc(var(--u) * (${at.y} - ${b.h} * round(down, ${k} / ${cols}, 1)))`,
  };
}

/** How much of the standby overlay is left: the reveal sprite as a mask on a full-frame layer inside EXP_BOX. */
function revealMask(): CSSProperties {
  const f = frame(EXP_BOX);
  const sprite = `url(${M14H4}/experience-reveal.png)`;
  return {
    maskImage: sprite,
    WebkitMaskImage: sprite,
    maskSize: f.size,
    WebkitMaskSize: f.size,
    maskPosition: f.position,
    WebkitMaskPosition: f.position,
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
  };
}

/** The power pulse: the strips' own light, through a narrow window riding just behind the part's front (as Creative Studio's). */
function Pulse({ index }: { index: number }) {
  const p = PLATFORM_POWER[ID].parts[index];
  const at = (offset: number) => `calc(var(--u) * ${+offset.toFixed(2)} + var(--u) * ${p.span} * var(--pw))`;
  const mask = `linear-gradient(${p.angle}deg, transparent ${at(p.f0 - 34)}, #000 ${at(p.f0 - 12)}, #000 ${at(p.f0 - 3)}, transparent ${at(p.f0 + 1)})`;
  const clip = `polygon(${p.poly.map(([x, y]) => `calc(var(--u) * ${x}) calc(var(--u) * ${y})`).join(", ")})`;
  return (
    <div
      aria-hidden="true"
      data-zone={ID}
      data-power={ID}
      data-part={index}
      className="lab-power exp-pulse exp-rise pointer-events-none absolute overflow-hidden"
      style={{ ...box(p.box), clipPath: clip, maskImage: mask, WebkitMaskImage: mask, mixBlendMode: "plus-lighter" }}
    >
      <Frame src={`${M14H4}/experience-strip-light.png`} box={p.box} />
    </div>
  );
}

/** The strips' pieces on the stone (the reflection parts are the floor's: ExperienceFloor). */
const STRIP_PARTS = PLATFORM_POWER[ID].parts.flatMap((p, k) => (p.kind === "strip" ? [k] : []));

/**
 * The station in this cycle's wrapper (station-cycle.ts).
 *
 * M1.4K.5A `lite` (/lab-v2?render=lite): the station answers as with reduced motion (EXP_LITE_CSS): it powers on at
 * once, nothing travels or lifts. The layers only the sequence draws (the strips' pulse, the light travelling the route) are not mounted.
 */
export const ExperienceV2 = ({ lite = false }: { lite?: boolean } = {}) => (
  <div data-zone={ID} className="exp-cycle contents">
    <Station lite={lite} />
  </div>
);

function Station({ lite }: { lite: boolean }) {
  const light = frame({ x: 0, y: 0 });
  return (
    <div aria-hidden="true" data-zone={ID} data-v2-station={ID} data-v2-station-source="approved" className="exp-v2 exp-seq pointer-events-none absolute inset-0">
      <style>{EXP_CSS}</style>
      {lite ? <style>{EXP_LITE_CSS}</style> : null}
      <ExperienceLift>
      {/* M1.4J.4: what the strips throw on the floor stays, under the station (M1.4F's experience-light but for its edge). */}
      <div data-exp-swap="anim" className="absolute inset-0" style={{ ...SPILL_CLIP, mixBlendMode: "plus-lighter" }}>
        <FloorParts src={`${M14J4}/experience-light-spill.png`} name="strip-spill" standby={0} full soften={SPILL_SOFTEN} />
      </div>
      <div className="exp-aloft absolute inset-0" style={{ ...SPILL_CLIP, opacity: `calc(${LEFT_FLOOR} * (1 - ${SPILL_SOFTEN} * var(--xl)))`, mixBlendMode: "plus-lighter" }}>
        <Full src={`${M14J4}/experience-light-spill.png`} name="light-stable-spill" add swap="stable" />
      </div>
      {/* The recovered station itself (M1.4F's file), always. */}
      <Full src={`${M14F}/experience.png`} name="station" className="exp-rise" />
      {/* Its edge, on the strips themselves, rises with them: behind the fronts, then whole. On the floor, the approved
          light itself (M1.4F's experience-light). */}
      <div data-exp-swap="anim" className="absolute inset-0" style={{ ...SPILL_CLIP, mixBlendMode: "plus-lighter" }}>
        <FloorParts src={`${M14J4}/experience-light-edge.png`} name="strip-edge" standby={0} full rise />
      </div>
      <Full src={`${M14F}/experience-light.png`} name="light-stable" add swap="stable" style={{ translate: `calc(var(--u) * ${-2 * SCENE.width} * ${LEFT_FLOOR})` }} />
      <div className="exp-rise exp-aloft absolute inset-0" style={{ ...SPILL_CLIP, opacity: LEFT_FLOOR, mixBlendMode: "plus-lighter" }}>
        <Full src={`${M14J4}/experience-light-edge.png`} name="light-stable-edge" add swap="stable" />
      </div>
      {/* The strips: unpowered ahead of each front (PowerPart, the established fronts), a pulse riding it. */}
      {/* M1.5J.6: the resting stone, its band over the stone above. */}
      {STRIP_PARTS.map((k) => {
        const outer = REST_BOXES[k], shares = REST_SHARES[k];
        if (!outer || !shares)
          return (
            <PowerPart key={`off-${k}`} id={ID} index={k} side="dim" className="exp-rise">
              <Frame src={`${M14AC}/experience-strip-off.png`} box={PLATFORM_POWER[ID].parts[k].box} />
            </PowerPart>
          );
        return (["above", "band"] as const).map((share) => (
          <PowerPart key={`off-${k}-${share}`} id={ID} index={k} side="dim" outer={outer} shape={shares[share]} soften={share === "band" ? 0 : REST_SOFTEN} className="exp-rise">
            <Frame src={REST} box={outer} />
          </PowerPart>
        ));
      })}
      {lite ? null : STRIP_PARTS.map((k) => <Pulse key={`pulse-${k}`} index={k} />)}
      {/* Standby: the dim route and the terrain without its light, removed along the route by the journey. */}
      <div data-exp="standby" className="exp-rise absolute inset-0" style={{ ...revealMask(), ...CLIP }}>
        <Full src={`${M14H4}/experience-standby.png`} name="standby-image" />
      </div>
      {lite ? null : (
        <>
          {/* The light that travels: the start, the head, the terrain and flags it passes, the destination. */}
          <div data-exp="light" className="exp-gate exp-rise absolute inset-0" style={{ ...CLIP, mixBlendMode: "plus-lighter" }}>
            <div
              className="exp-light absolute"
              style={{ ...box(EXP_BOX), backgroundImage: `url(${M14H4}/experience-light.png)`, backgroundSize: light.size, backgroundPosition: light.position, backgroundRepeat: "no-repeat" }}
            />
          </div>
        </>
      )}
      </ExperienceLift>
    </div>
  );
}

/**
 * Floor light following the strips' fronts (FLOOR_PARTS), over its standby.
 * `full`: each part is the full-frame image with its front as a placed mask,
 * so it draws pixel for pixel like the plain image it gives way to.
 * `lit`: what the fronts add, where it isn't the standby's own image.
 * M1.4J.4: `rise`, the part of it that belongs to the station; `soften`, how
 * much weaker it is when the station is raised.
 */
function FloorParts({ src, lit = src, name, standby, full, rise, soften = 0 }: { src: string; lit?: string; name: string; standby: number; full?: boolean; rise?: boolean; soften?: number }) {
  const moves = rise ? "exp-rise " : "";
  return (
    <>
      {standby > 0 ? (
        // plus-lighter on the fading element itself (its opacity would isolate a blended child)
        <div data-exp={`${name}-standby`} className="absolute inset-0" style={{ opacity: standby, mixBlendMode: "plus-lighter" }}>
          <Full src={src} name={name} />
        </div>
      ) : null}
      {FLOOR_PARTS.map((p, k) => {
        const span = p.box.w + POWER_FRONT;
        const front = `calc(var(--u) * ${span} * var(--pw))`;
        const behind = `calc(var(--u) * ${-POWER_FRONT} + var(--u) * ${span} * var(--pw))`;
        const mask = `linear-gradient(${p.angle}deg, #000 ${behind}, transparent ${front})`;
        const placed: CSSProperties = full
          ? {
              ...clipTo(p.box),
              maskSize: `${u(p.box.w)} ${u(p.box.h)}`,
              WebkitMaskSize: `${u(p.box.w)} ${u(p.box.h)}`,
              maskPosition: `${u(p.box.x)} ${u(p.box.y)}`,
              WebkitMaskPosition: `${u(p.box.x)} ${u(p.box.y)}`,
              maskRepeat: "no-repeat",
              WebkitMaskRepeat: "no-repeat",
            }
          : box(p.box);
        return (
          <div
            key={k}
            data-zone={ID}
            data-floor-part={k}
            className={full ? `exp-floor ${moves}absolute inset-0` : `exp-floor ${moves}absolute overflow-hidden`}
            style={{ ["--exp-standby" as string]: standby, ["--exp-soften" as string]: soften, ...placed, maskImage: mask, WebkitMaskImage: mask, mixBlendMode: "plus-lighter" }}
          >
            {full ? <Full src={lit} name={`${name}-${k}`} /> : <Frame src={lit} box={p.box} />}
          </div>
        );
      })}
    </>
  );
}

/**
 * Experience's share of the floor light (M1.4G.1), on the floor under every
 * station (SceneV2): the ring, spill and strip reflections follow its strips;
 * what mirrors the lit landscape follows the journey.
 */
/** Its floor light in this cycle's wrapper (station-cycle.ts). */
export const ExperienceFloor = () => (
  <div data-zone={ID} className="exp-cycle contents">
    <ExperienceLift>
      <Floor />
    </ExperienceLift>
  </div>
);

function Floor() {
  return (
    <div aria-hidden="true" data-zone={ID} data-v2-floor="experience-floor" className="exp-seq pointer-events-none absolute inset-0">
      {/* The fronts' image holds back the bright floor disc left of the platform (the standby's is unchanged). */}
      <FloorParts src={`${M14J4}/experience-floor-rest.png`} lit={`${M14J4}/experience-floor-lit-rest.png`} name="floor" standby={FLOOR_STANDBY} />
      {/* M1.4J.4: what is left of the strips along the platform's outline rises with it. */}
      <FloorParts src={`${M14J4}/experience-floor-edge.png`} name="floor-edge" standby={FLOOR_STANDBY} rise />
      <div className="exp-floor-top absolute inset-0" style={{ ...clipTo({ x: 1032, y: 816, w: 640, h: 96 }), mixBlendMode: "plus-lighter" }}>
        <Full src={`${M14H4}/experience-floor-top.png`} name="floor-top" />
      </div>
    </div>
  );
}
