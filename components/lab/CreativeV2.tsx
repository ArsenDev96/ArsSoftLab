import type { CSSProperties } from "react";
import { SCENE, u, type SceneRect } from "@/lib/scene";
import { CRE_LIFT_REDUCED_CSS, CreativeLift, M14J3, M15J7, M15J74, OFF_FLOOR } from "./CreativeLift";
import { CRE_BOX, CRE_GLINT_GRID, CRE_GLINT_STEPS, CRE_GRID, CRE_SUNRISE_STEPS } from "./creative-v2";
import { PLATFORM_POWER, POWER_FRONT } from "./platform-power";
import { bandShapes, partFrame, polyline, PowerPart, powerCss, powerLiteCss } from "./PlatformPower";
import { SceneImage } from "./SceneImage";
import { cycleCss, cycleReducedCss } from "./station-cycle";

/**
 * M1.4H.3 (/lab-v2 only): Creative Studio's activation: the painting awakens
 * with the light of its own sunrise. M1.4F's recovered station is always drawn,
 * unmodified; every other layer is its own pixels or light
 * (scripts/m14h3-creative.py), and at the end none of them is left over it.
 *
 *   rest      strips unpowered; the painting (and the two small framed ones) a
 *             little subdued, its highlights most (an overlay of its own pixels
 *             through a tone curve); floor ring and reflections faint
 *   arrival   (+0) the strips light along their own paths (the existing power
 *             fronts, PLATFORM_POWER), the floor light following
 *   response  (+100) the warm painted details along its lower edge, and the
 *             ledge it stands on, brighten once
 *   sunrise   (+150) the overlay is removed from the painted sun outwards: fast
 *             along the bright clouds and ridges, slow through the dark (the
 *             sprite frames hold each pixel's time), the painting's own
 *             highlights brighter at its front; the small paintings last
 *   glints    (+350) a short light along the sunlit ridge to the summit, bright
 *             cloud edges, the small paintings' lit peaks
 *   stable    (+780) the approved artwork; nothing keeps moving
 *
 * All state is CSS (CRE_CSS): registered numbers transition from the energy's
 * arrival (--arrive-now, ACTIVATION_CSS), as M1.4H.1 and H.2: leaving before the
 * energy arrives cancels natively, quick switching leaves nothing lit, a
 * selection or deep link is powered at once with no replay. Leaving: the added
 * light stops at once, the sunrise draws back to the sun, the strips drain.
 * Reduced motion: a 150 ms cross-fade; nothing travels.
 *
 * M1.4J.3: it rises (CreativeLift). Every layer of the station carries the same
 * translation (.cre-rise) itself: a wrapper would isolate their blending. What
 * the strips cast on the floor stays.
 */

const M14H3 = "/scene/v2/m14h3";
const M14F = "/scene/v2/m14f";
const M14G1 = "/scene/v2/m14g1";
/**
 * M1.4AA's repaired unpowered strip, under its own path (moved there in M1.4AB: files under /scene/v2 are cached for a
 * day in production and never replaced in place, M1.4R); the original is back at m14h3/creative-strip-off.png.
 */
const M14AA = "/scene/v2/m14aa";
/**
 * M1.5J.6 (scripts/m15j6-layered-platforms.mjs, docs/m1.5j/LAYERED-PLATFORMS.md): the strips' resting layer, in place of
 * M1.4AA's unpowered strips (M14AA, no longer drawn). It is the stone's own pixels with the strips' light divided out,
 * and the strips themselves replaced by the platform's own unlit foot: at rest the front is continuous stone, with no
 * bar and no light pool. The station's artwork under it is the powered state, so each part's own front uncovers the
 * light as the energy runs along the strips, and powered nothing changes. REST_FILL is the same for the left strip's
 * end the books hide, seen only while the station is raised (it replaces M1.4J.3's creative-fill-off).
 */
const M15J6 = "/scene/v2/m15j6";
const REST = `${M15J6}/creative-rest.png`;
const REST_FILL = `${M15J6}/creative-fill-rest.png`;
/**
 * M1.5J.7.1 (scripts/m15j71-creative-steam.mjs): REST holds the steam the station holds over the left strip's stone
 * (x 243-262). This is REST with that steam divided out as the stone's (STONE), in every state: the mug's steam is all
 * in CreativeFront's one layer. Lite keeps REST (it draws the plate's own split).
 */
const REST_STEAMLESS = `${M15J74}/creative-rest.png`; // M1.5J.7.4: over M15J74's stone
/**
 * M1.5J.7.1: the station's stone under the mug's steam, without it. Over the station (and M1.5J.7's fill) always.
 * M1.5J.7.4: with the stone's grain throughout (the steam over it no longer carries the plate's).
 */
const STONE = `${M15J74}/creative-stone.png`;
/** Each strip part draws the resting stone in its box (scene px): larger than its own, so the light pool goes with it. */
const REST_BOXES: Readonly<Partial<Record<number, SceneRect>>> = {
  0: { x: 366, y: 674, w: 147, h: 101 },
  2: { x: 176, y: 704, w: 87, h: 77 },
};
/**
 * The rows the generator rebuilt at the foot (the band) start on these lines (scene px), down to the silhouette. The
 * band keeps the part's own front, so the strip lights exactly as before; the stone above takes a front widened by
 * REST_SOFTEN px each way (narrowing to the part's own as the run ends), so the pool brightens softly round the strip's
 * tip rather than as a column with the strip's edge (as Educational's, M1.5J.5).
 */
const BAND_TOP: Readonly<Partial<Record<number, (x: number) => number>>> = {
  0: polyline([[366, 768.5], [378, 768], [390, 767], [402, 765], [414, 763], [426, 760.5], [438, 758.5], [450, 756], [462, 753.5], [474, 750.5], [486, 746], [498, 738]]),
  2: polyline([[188, 774], [200, 774.5], [224, 774.5], [236, 773], [248, 772.5], [260, 772]]),
};
const REST_SOFTEN = 24;
/** The band's share reaches past the silhouette (nothing of the layer lies below it), so a part draws two shares. */
const REST_SHARES = Object.fromEntries(Object.entries(REST_BOXES).map(([k, box]) => [k, bandShapes(box!, BAND_TOP[+k]!, 1.5, 40)]));
const ID = "creative";
const ON = `:is([data-lab-hover="${ID}"],[data-lab-selected="${ID}"])`;

/** At rest the floor keeps this much of the ring and strip reflections, and of the mirrored objects on top. */
const FLOOR_STANDBY = 0.2;
const FLOOR_TOP_STANDBY = 0.75;

/** M1.4J.3: raised, the strips' spill on the floor is this much weaker. */
const SPILL_SOFTEN = 0.25;
/** M1.4J.3: and the strip's end round the right corner: raised, it lies over the lit ring, and the two add. */
const END_SOFTEN = 0.45;

/** Timing after the energy's arrival (ms). */
export const CRE_TIMING = {
  warmDelay: 100,
  warmMs: 280,
  sunriseDelay: 150,
  sunriseMs: 440,
  glintDelay: 350,
  glintMs: 380,
  stableDelay: 780,
  settleMs: 160,
} as const;
const T = CRE_TIMING;

/**
 * The floor's strip light follows the strips' fronts, right to left from where
 * the connection arrives (the front strip 19-209 ms, the left one 327-412 ms).
 */
const FLOOR_PARTS = [
  { box: { x: 365, y: 668, w: 211, h: 150 }, on: { delay: 0, dur: 225 }, off: { delay: 130, dur: 200 } },
  { box: { x: 26, y: 668, w: 339, h: 150 }, on: { delay: 215, dur: 355 }, off: { delay: 0, dur: 180 } },
];

const box = (r: SceneRect): CSSProperties => ({ left: u(r.x), top: u(r.y), width: u(r.w), height: u(r.h) });
/** Moving layers repaint only their own box (on the blended element itself, so it still adds to the room). */
const clipTo = (r: SceneRect): CSSProperties => ({ clipPath: `inset(${u(r.y)} ${u(SCENE.width - r.x - r.w)} ${u(SCENE.height - r.y - r.h)} ${u(r.x)})` });
const CLIP = clipTo(CRE_BOX);
/**
 * M1.4J.3: 0 on the floor, 1 off it, nothing between: there the approved light
 * gives way to its two parts. It is moved out of the frame, not faded: its
 * opacity is the sequence's, and a group around it would resample it.
 */
const LEFT_FLOOR = "min(1, var(--cl) * 100000)";
/** The strips' light on the floor. */
const SPILL_CLIP = clipTo({ x: 26, y: 668, w: 550, h: 150 });

const prop = (name: string) => `@property ${name}{syntax:"<number>";inherits:true;initial-value:0}`;

/**
 * Reduced motion: the powered appearance, cross-faded whole; nothing travels. M1.4K.5A: also lite mode's
 * (CRE_LITE_CSS), without the media query.
 */
export const CRE_REDUCED_CSS =
  `.cre-seq,${ON} .cre-seq{transition:--cr 150ms ease}` +
  `[data-cre="standby"]{mask-image:none!important;-webkit-mask-image:none!important;opacity:calc(1 - var(--cr))}` +
  `.cre-floor-top{opacity:calc(${FLOOR_TOP_STANDBY} + ${1 - FLOOR_TOP_STANDBY} * var(--cr))}` +
  `[data-cre-swap],${ON} [data-cre-swap]{transition:opacity 150ms linear}` +
  `.cre-gate,.cre-pulse{display:none}` +
  `.cre-floor{mask-image:none!important;-webkit-mask-image:none!important;opacity:0!important;transition:opacity 150ms ease!important}` +
  `${ON} .cre-floor{opacity:calc(1 - var(--cre-standby, 0))!important}`;

/**
 * M1.4K.5A lite mode: reduced motion's response for this station alone, whatever the preference: its own rules
 * (CRE_REDUCED_CSS), its cycle's, its lift's and its strips'.
 */
const CRE_LITE_CSS = CRE_REDUCED_CSS + cycleReducedCss("cre") + CRE_LIFT_REDUCED_CSS + powerLiteCss(ID);

const CRE_CSS =
  prop("--cr") +
  powerCss(ID) +
  // The sequence's numbers, on the station's root and on its floor light, and the strips' pulse (M1.4I.1D:
  // station-cycle.ts). Leaving: the added light is gated off at once, its numbers reset a moment later.
  cycleCss({
    id: ID,
    cls: "cre",
    key: "c",
    numbers: [
      { v: "--cw", on: `${T.warmMs}ms linear calc(var(--arrive-now) + ${T.warmDelay}ms)`, off: "0ms linear 300ms" },
      { v: "--cs", on: `${T.sunriseMs}ms cubic-bezier(0.35,0.25,0.65,0.85) calc(var(--arrive-now) + ${T.sunriseDelay}ms)`, off: "320ms ease-in-out 100ms" },
      { v: "--cg", on: `${T.glintMs}ms linear calc(var(--arrive-now) + ${T.glintDelay}ms)`, off: "0ms linear 300ms" },
    ],
    doneMs: T.stableDelay,
    pulse: 0.8,
  }) +
  `.cre-seq{--cr:0}${ON} .cre-seq{--cr:1}` +
  // Light that only exists while the sequence runs forward: nothing before the energy is there, gone at once on leaving.
  `.cre-gate{opacity:0;transition:opacity 0s}${ON} .cre-gate{opacity:1;transition:opacity 0ms linear var(--arrive-now)}` +
  `.cre-warm{opacity:calc(min(1, var(--cw) * 2.6) * min(1, (1 - var(--cw)) * 1.7))}` +
  `.cre-crest{opacity:calc(min(1, var(--cs) * 1000) * min(1, (1 - var(--cs)) * 1000))}` +
  `.cre-glints{opacity:calc(min(1, var(--cg) * 1000) * min(1, (1 - var(--cg)) * 1000))}` +
  // The strips' floor light: behind the fronts while they move, then the approved layer itself (a masked layer draws
  // its 1 px edges a little differently). Both add, so fading one into the other changes nothing else.
  `[data-cre-swap="stable"]{opacity:0;transition:opacity 80ms linear}[data-cre-swap="anim"]{opacity:1;transition:opacity 80ms linear}` +
  `${ON} [data-cre-swap="stable"]{opacity:1;transition:opacity ${T.settleMs}ms linear calc(var(--arrive-now) + ${T.stableDelay - T.settleMs}ms)}` +
  `${ON} [data-cre-swap="anim"]{opacity:0;transition:opacity ${T.settleMs}ms linear calc(var(--arrive-now) + ${T.stableDelay - T.settleMs}ms)}` +
  `.cre-floor{opacity:calc((1 - var(--cre-standby, 0)) * (1 - var(--cre-soften, 0) * var(--cl)))}` +
  FLOOR_PARTS.map(
    (p, k) =>
      `.cre-floor[data-floor-part="${k}"]{--pw:0;transition:--pw ${p.off.dur}ms linear ${p.off.delay}ms}` +
      `${ON} .cre-floor[data-floor-part="${k}"]{--pw:1;transition:--pw ${p.on.dur}ms linear calc(var(--arrive-now) + ${p.on.delay}ms)}`,
  ).join("") +
  `.cre-floor-top{opacity:calc(${FLOOR_TOP_STANDBY} + ${1 - FLOOR_TOP_STANDBY} * var(--cs))}` +
  // Reduced motion: the powered appearance, cross-faded whole; nothing travels.
  `@media (prefers-reduced-motion: reduce){${CRE_REDUCED_CSS}}`;

function Full({ src, name, add, swap, className = "", style }: { src: string; name: string; add?: boolean; swap?: "stable"; className?: string; style?: CSSProperties }) {
  return (
    <SceneImage
      src={src}
      data-cre={name}
      data-cre-swap={swap}
      className={`pointer-events-none absolute inset-0 h-full w-full max-w-none select-none ${className}`}
      style={add || style ? { mixBlendMode: add ? "plus-lighter" : undefined, ...style } : undefined}
    />
  );
}

/** A full-frame image placed in a box (the box clips it). */
function Frame({ src, box }: { src: string; box: SceneRect }) {
  return <SceneImage src={src} className="absolute max-w-none select-none" style={partFrame(box)} />;
}

/** Frame k (0 to `steps`, following `value`) of a grid sprite: its size, and its position when frame 0 lies at `at`. */
function frame(value: string, steps: number, [cols, rows]: readonly [number, number], at: { x: number; y: number }) {
  const b = CRE_BOX;
  const k = `round(nearest, var(${value}) * ${steps}, 1)`;
  return {
    size: `${u(b.w * cols)} ${u(b.h * rows)}`,
    position: `calc(var(--u) * (${at.x} - ${b.w} * mod(${k}, ${cols}))) calc(var(--u) * (${at.y} - ${b.h} * round(down, ${k} / ${cols}, 1)))`,
  };
}

/** A mask on a full-frame layer whose content lies inside CRE_BOX: the sunrise's frames, following --cs. */
function sunriseMask(sprite: string): CSSProperties {
  const f = frame("--cs", CRE_SUNRISE_STEPS, CRE_GRID, CRE_BOX);
  return {
    maskImage: `url(${sprite})`,
    WebkitMaskImage: `url(${sprite})`,
    maskSize: f.size,
    WebkitMaskSize: f.size,
    maskPosition: f.position,
    WebkitMaskPosition: f.position,
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
  };
}

/** The power pulse: the strips' own light, through a narrow window riding just behind the part's front (as Engineering's). */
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
      className="lab-power cre-pulse cre-rise pointer-events-none absolute overflow-hidden"
      style={{ ...box(p.box), clipPath: clip, maskImage: mask, WebkitMaskImage: mask, mixBlendMode: "plus-lighter" }}
    >
      <Frame src={`${M14H3}/creative-strip-light.png`} box={p.box} />
    </div>
  );
}

/** The strips' pieces on the stone (the reflection part is the floor's: CreativeFloor). */
const STRIP_PARTS = PLATFORM_POWER[ID].parts.flatMap((p, k) => (p.kind === "strip" ? [k] : []));
/** The left strip (the one the books reach). */
const LEFT_STRIP = STRIP_PARTS[STRIP_PARTS.length - 1];

/**
 * The station in this cycle's wrapper (station-cycle.ts).
 *
 * M1.4K.5A `lite` (/lab-v2?render=lite): the station answers as with reduced motion (CRE_LITE_CSS): it powers on at
 * once, nothing travels or lifts. The layers only the sequence draws (the strips' pulse, the warm details, the sunrise's crest, the glints) are not mounted.
 */
export const CreativeV2 = ({ lite = false }: { lite?: boolean } = {}) => (
  <div data-zone={ID} className="cre-cycle contents">
    <Station lite={lite} />
  </div>
);

function Station({ lite }: { lite: boolean }) {
  const glint = frame("--cg", CRE_GLINT_STEPS, CRE_GLINT_GRID, { x: 0, y: 0 });
  return (
    <div aria-hidden="true" data-zone={ID} data-v2-station={ID} data-v2-station-source="approved" className="cre-v2 cre-seq pointer-events-none absolute inset-0">
      <style>{CRE_CSS}</style>
      {lite ? <style>{CRE_LITE_CSS}</style> : null}
      <CreativeLift>
      {/* The recovered station itself (M1.4F's file), always. M1.4J.3: off the floor, its stone continued behind the books
          and without the steam. */}
      <Full src={`${M14F}/creative.png`} name="station" className="cre-rise" />
      <Full src={`${M15J7}/creative-fill.png`} name="fill" className="cre-rise cre-aloft" style={{ opacity: OFF_FLOOR }} />
      {/* M1.5J.7.1: the stone under the mug's steam, without it, on the floor and off it (CreativeFront: the steam). */}
      {lite ? null : <Full src={STONE} name="stone" className="cre-rise" />}
      {/* The strips' light on the floor (M1.4G.1's creative-light), behind the fronts, then whole. M1.4J.3: off the
          floor, its edge, on the strips themselves, rises with them; the spill stays. */}
      <div data-cre-swap="anim" className="absolute inset-0" style={{ ...SPILL_CLIP, mixBlendMode: "plus-lighter" }}>
        <FloorParts src={`${M14J3}/creative-light-spill.png`} name="strip-spill" standby={0} full soften={SPILL_SOFTEN} />
        <FloorParts src={`${M14J3}/creative-light-edge.png`} name="strip-edge" standby={0} full rise />
      </div>
      <Full src={`${M14G1}/creative-light.png`} name="light-stable" add swap="stable" style={{ translate: `calc(var(--u) * ${-2 * SCENE.width} * ${LEFT_FLOOR})` }} />
      <div className="cre-aloft absolute inset-0" style={{ ...SPILL_CLIP, opacity: `calc(${LEFT_FLOOR} * (1 - ${SPILL_SOFTEN} * var(--cl)))`, mixBlendMode: "plus-lighter" }}>
        <Full src={`${M14J3}/creative-light-spill.png`} name="light-stable-spill" add swap="stable" />
      </div>
      <div className="cre-rise cre-aloft absolute inset-0" style={{ ...SPILL_CLIP, opacity: LEFT_FLOOR, mixBlendMode: "plus-lighter" }}>
        <Full src={`${M14J3}/creative-light-edge.png`} name="light-stable-edge" add swap="stable" />
      </div>
      {/* The strips: at rest ahead of each front (PowerPart, the established fronts), a pulse riding it. M1.5J.6: the
          resting stone, its band over the stone above. */}
      {STRIP_PARTS.map((k) => {
        const outer = REST_BOXES[k], shares = REST_SHARES[k];
        if (!outer || !shares)
          return (
            <PowerPart key={`off-${k}`} id={ID} index={k} side="dim" className="cre-rise">
              <Frame src={`${M14AA}/creative-strip-off.png`} box={PLATFORM_POWER[ID].parts[k].box} />
            </PowerPart>
          );
        return (["above", "band"] as const).map((share) => (
          <PowerPart key={`off-${k}-${share}`} id={ID} index={k} side="dim" outer={outer} shape={shares[share]} soften={share === "band" ? 0 : REST_SOFTEN} className="cre-rise">
            <Frame src={lite ? REST : REST_STEAMLESS} box={outer} />
          </PowerPart>
        ));
      })}
      {/* M1.4J.3: the left strip's end, which the second book hides at rest, at rest until the front is there. */}
      <div className="cre-aloft absolute inset-0">
        <div data-zone={ID} data-power={ID} data-part={LEFT_STRIP} className="lab-power cre-rise absolute inset-0" style={{ ...clipTo({ x: 166, y: 742, w: 21, h: 39 }), opacity: `calc(${OFF_FLOOR} * min(1, (1 - var(--pw)) * 8))` }}>
          <Full src={REST_FILL} name="fill-off" />
        </div>
      </div>
      {lite ? null : STRIP_PARTS.map((k) => <Pulse key={`pulse-${k}`} index={k} />)}
      {/* Standby: the subdued painting, removed by the sunrise. */}
      <div data-cre="standby" className="cre-rise absolute inset-0" style={{ ...sunriseMask(`${M14H3}/creative-sunrise.png`), ...CLIP }}>
        <Full src={`${M14H3}/creative-standby.png`} name="standby-image" />
      </div>
      {lite ? null : (
        <>
          {/* The first response: its warm lower details, once. */}
          <div data-cre="warm" className="cre-gate cre-rise absolute inset-0" style={{ ...CLIP, mixBlendMode: "plus-lighter" }}>
            <div className="cre-warm absolute inset-0">
              <Full src={`${M14H3}/creative-warm.png`} name="warm-image" />
            </div>
          </div>
          {/* The sunrise's front: the painting's own highlights, brighter where it is passing. */}
          <div data-cre="crest" className="cre-gate cre-rise absolute inset-0" style={{ ...CLIP, mixBlendMode: "plus-lighter" }}>
            <div className="cre-crest absolute inset-0" style={sunriseMask(`${M14H3}/creative-crest.png`)}>
              <Full src={`${M14H3}/creative-highlights.png`} name="highlights" />
            </div>
          </div>
          {/* The ridge's glint, cloud edges, the small paintings' peaks. */}
          <div data-cre="glints" className="cre-gate cre-rise absolute inset-0" style={{ ...CLIP, mixBlendMode: "plus-lighter" }}>
            <div
              className="cre-glints absolute"
              style={{ ...box(CRE_BOX), backgroundImage: `url(${M14H3}/creative-glints.png)`, backgroundSize: glint.size, backgroundPosition: glint.position, backgroundRepeat: "no-repeat" }}
            />
          </div>
        </>
      )}
      </CreativeLift>
    </div>
  );
}

/**
 * Floor light following the strips' fronts (FLOOR_PARTS), over its standby.
 * `full`: each part is the full-frame image with its front as a placed mask,
 * so it draws pixel for pixel like the plain image it gives way to.
 * M1.4J.3: `rise`, the part of it that belongs to the station; `soften`, how
 * much weaker it is when the station is raised.
 */
function FloorParts({ src, name, standby, full, rise, soften = 0 }: { src: string; name: string; standby: number; full?: boolean; rise?: boolean; soften?: number }) {
  const moves = rise ? "cre-rise " : "";
  return (
    <>
      {standby > 0 ? (
        // plus-lighter on the fading element itself (its opacity would isolate a blended child)
        <div data-cre={`${name}-standby`} className={`${moves}absolute inset-0`} style={{ opacity: standby, mixBlendMode: "plus-lighter" }}>
          <Full src={src} name={name} />
        </div>
      ) : null}
      {FLOOR_PARTS.map((p, k) => {
        const span = p.box.w + POWER_FRONT;
        const front = `calc(var(--u) * ${span} * var(--pw))`;
        const behind = `calc(var(--u) * ${-POWER_FRONT} + var(--u) * ${span} * var(--pw))`;
        const mask = `linear-gradient(-90deg, #000 ${behind}, transparent ${front})`;
        if (full) {
          const size = `${u(p.box.w)} ${u(p.box.h)}`;
          const at = `${u(p.box.x)} ${u(p.box.y)}`;
          return (
            <div
              key={k}
              data-zone={ID}
              data-floor-part={k}
              className={`cre-floor ${moves}absolute inset-0`}
              style={{
                ["--cre-standby" as string]: standby,
                ["--cre-soften" as string]: soften,
                ...clipTo(p.box),
                maskImage: mask,
                WebkitMaskImage: mask,
                maskSize: size,
                WebkitMaskSize: size,
                maskPosition: at,
                WebkitMaskPosition: at,
                maskRepeat: "no-repeat",
                WebkitMaskRepeat: "no-repeat",
                mixBlendMode: "plus-lighter",
              }}
            >
              <Full src={src} name={`${name}-${k}`} />
            </div>
          );
        }
        return (
          <div
            key={k}
            data-zone={ID}
            data-floor-part={k}
            className={`cre-floor ${moves}absolute overflow-hidden`}
            style={{ ...box(p.box), ["--cre-standby" as string]: standby, ["--cre-soften" as string]: soften, maskImage: mask, WebkitMaskImage: mask, mixBlendMode: "plus-lighter" }}
          >
            <Frame src={src} box={p.box} />
          </div>
        );
      })}
    </>
  );
}

/**
 * Creative Studio's share of the floor light (M1.4G.1), on the floor under every
 * station (SceneV2): the ring, spill and strip reflections follow its strips;
 * what mirrors the lit objects on the platform follows the painting.
 */
/**
 * M1.5J.7.7 (scripts/m15j77-floor-reflection.mjs): the floor's reflection of the strip's left end ran out in a
 * vertical edge at x 229, immediately left of the mug's rim, where the plate's own steam had covered the floor (none of
 * the floor's light was recovered under it). M1.5J.7.5's plume no longer covers that end, so outside lite the
 * reflection is continued and fades out by x 254. Lite keeps M1.4J.3's layer (the plate's steam still covers it there).
 */
const FLOOR_REFLECTION_TAPERED = "/scene/v2/m15j77/creative-floor-rest.png";

/** Its floor light in this cycle's wrapper (station-cycle.ts). */
export const CreativeFloor = ({ lite = false }: { lite?: boolean } = {}) => (
  <div data-zone={ID} className="cre-cycle contents">
    <CreativeLift>
      <Floor lite={lite} />
    </CreativeLift>
  </div>
);

function Floor({ lite }: { lite: boolean }) {
  return (
    <div aria-hidden="true" data-zone={ID} data-v2-floor="creative-floor" className="cre-seq pointer-events-none absolute inset-0">
      <FloorParts src={lite ? `${M14J3}/creative-floor-rest.png` : FLOOR_REFLECTION_TAPERED} name="floor" standby={FLOOR_STANDBY} />
      {/* M1.4J.3: the strip's end round the right corner, and what is left of the strips along the stone's outline. */}
      <FloorParts src={`${M14J3}/creative-floor-edge.png`} name="floor-edge" standby={FLOOR_STANDBY} rise soften={END_SOFTEN} />
      <div className="cre-floor-top absolute inset-0" style={{ ...clipTo({ x: 26, y: 800, w: 550, h: 104 }), mixBlendMode: "plus-lighter" }}>
        <Full src={`${M14H3}/creative-floor-top.png`} name="floor-top" />
      </div>
    </div>
  );
}
