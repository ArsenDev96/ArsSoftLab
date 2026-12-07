import type { CSSProperties, ReactNode } from "react";
import type { ZoneId } from "@/data/zones";
import { SCENE, u } from "@/lib/scene";
import { ArcadeScreen } from "@/components/lab/ArcadeScreen";
import { BOOST_STROKES } from "@/components/lab/ChargeLine";
import { CRE_CONTACT, CRE_LIFT_CSS, CreativeFront, CreativeGround, CreativeLift, CreativeOcclusion } from "@/components/lab/CreativeLift";
import { CreativeFloor, CreativeV2 } from "@/components/lab/CreativeV2";
import { EDU_CONTACT, EDU_LIFT_CSS, EducationalGround, EducationalLift, EducationalOcclusion } from "@/components/lab/EducationalLift";
import { EducationalFloor, EducationalV2 } from "@/components/lab/EducationalV2";
import { ENG_CONTACT, ENG_LIFT_CSS, EngineeringGround, EngineeringLift, EngineeringOcclusion } from "@/components/lab/EngineeringLift";
import { EngineeringFloor, EngineeringV2 } from "@/components/lab/EngineeringV2";
import { EXP_CONTACT, EXP_LIFT_CSS, ExperienceGround, ExperienceLift, ExperienceOcclusion } from "@/components/lab/ExperienceLift";
import { ExperienceFloor, ExperienceV2 } from "@/components/lab/ExperienceV2";
import { bandShapes, partFrame, PowerPart } from "@/components/lab/PlatformPower";
import { SceneImage } from "@/components/lab/SceneImage";
import { contactWithout } from "@/components/lab/station-lift";
import { V2_OBJECTS, V2_PLAYGROUND_SCREEN, type V2Object } from "@/components/lab/scene-v2-data";
import type { SceneRect } from "@/lib/scene";
import { NIGHT_EDU_CHANNEL, NIGHT_ENVIRONMENT, NIGHT_HUB_DOT_PATCH, NIGHT_HUB_FLOOR, STATION_NIGHT, type FixedRole } from "./night";

/**
 * M2.2 (Lab V3, /lab-v3 only): the scene at night.
 *
 * V2's scene (components/lab/SceneV2.tsx), layer for layer and in the same order, with two differences:
 *   - the environment is the night one only. SceneV2 draws V2's dusk environment itself (a <picture>), which M2.1
 *     hid under the night one, so every visit downloaded both (1.7 MB more). SceneV2 can't take an option without
 *     changing V2 (and Static Lite's watched sources, scripts/static-lite/check.mjs), so V3 composes the same layers
 *   - V3's lighting is explicit: every group V3 lights is wrapped here, in V3's own elements (night.ts)
 *       NightMaps    each station's ambient and glow maps, over the station, rising with it (V2's lift scope)
 *       Floor        a station's floor share (its ring, reflection and light pools), following its power
 *       Fixed        what doesn't follow a station: the hub, the room's floor light, the foreground
 * Everything else is V2's own: its components, its asset files and their paths, its lift and power sequences. The
 * markup and CSS below that SceneV2 keeps to itself (Playground's layers, the floor tone, the hub and foreground
 * lists) are repeated from it. Keep them equal; docs/m2.2/work/night-refinement/NOTES.md
 */

const FRAME = { x: 0, y: 0, w: SCENE.width, h: SCENE.height };

function place(o: V2Object): CSSProperties {
  return {
    left: 0,
    top: 0,
    width: u(SCENE.width),
    height: u(SCENE.height),
    transformOrigin: "0 0",
    transform: `translate(${u(o.tx)}, ${u(o.ty)}) scale(${o.scale})`,
  };
}

function Layer({ o }: { o: V2Object }) {
  // eslint-disable-next-line @next/next/no-img-element -- full-frame layer, placed in scene px, no optimisation
  return <img src={o.src} alt="" draggable={false} data-gate="" data-v2-object={o.id} className="absolute max-w-none select-none" style={place(o)} />;
}

// ---------------------------------------------------------------------------------------------------------------------
// V3's lighting wrappers (night.ts styles them)

/** A station's floor share, which follows its power (box-less). */
function Floor({ id, children }: { id: ZoneId; children: ReactNode }) {
  return (
    <div className="v3-floor contents" data-v3-station={id}>
      {children}
    </div>
  );
}

/** A group lit at a fixed night level (box-less). */
function Fixed({ role, children }: { role: FixedRole; children: ReactNode }) {
  return (
    <div className="v3-fixed contents" data-v3-fixed={role}>
      {children}
    </div>
  );
}

/** One map: a full-frame image multiplied into what is under it. The blend is on this box (a stacking context). */
function NightMap({ id, kind, rise, style }: { id: ZoneId; kind: "ambient" | "glow"; rise: string; style?: CSSProperties }) {
  return (
    <div aria-hidden="true" className={`${rise} v3-map v3-map-${kind} pointer-events-none absolute inset-0`} data-v3-station={id} style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element -- full-frame map at the scene's geometry */}
      <img src={STATION_NIGHT[id].maps[kind]} alt="" draggable={false} data-gate="" className="absolute inset-0 h-full w-full max-w-none select-none" />
    </div>
  );
}

/**
 * A station's two night maps, over the station and under whatever stands in front of it. They rise with it: inside
 * V2's own lift scope (its exported wrapper, which carries the lift's number), on the station's own rise class.
 * Playground's lift is the wrapper itself (.lab-lift[data-lift], globals.css), so each map is one.
 */
function NightMaps({ id }: { id: ZoneId }) {
  const maps = (rise: string) => (
    <>
      <NightMap id={id} kind="ambient" rise={rise} />
      <NightMap id={id} kind="glow" rise={rise} />
    </>
  );
  switch (id) {
    case "engineering":
      return <EngineeringLift>{maps("eng-rise")}</EngineeringLift>;
    case "educational":
      return <EducationalLift>{maps("edu-rise")}</EducationalLift>;
    case "creative":
      return <CreativeLift>{maps("cre-rise")}</CreativeLift>;
    case "experience":
      return <ExperienceLift>{maps("exp-rise")}</ExperienceLift>;
    case "playground": {
      const o = V2_OBJECTS.find((v) => v.id === "playground")!;
      const lift = (kind: "ambient" | "glow") => (
        <div
          aria-hidden="true"
          className={`lab-lift v3-map v3-map-${kind} pointer-events-none absolute inset-0`}
          data-lift="playground"
          data-v3-station="playground"
          style={{ transformOrigin: `${u(o.base.cx)} ${u(o.base.bottom)}` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- full-frame map at the scene's geometry */}
          <img src={STATION_NIGHT.playground.maps[kind]} alt="" draggable={false} data-gate="" className="absolute inset-0 h-full w-full max-w-none select-none" />
        </div>
      );
      return (
        <>
          {lift("ambient")}
          {lift("glow")}
        </>
      );
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Repeated from SceneV2 (module-private there). Same files, same markup, same CSS.

const M14G = "/scene/v2/m14g";
const M14G1 = "/scene/v2/m14g1";
const M14H4 = "/scene/v2/m14h4";
const FLOOR_TONE = "rgb(236 222 212)";
const CONTACT_OTHERS = contactWithout(ENG_CONTACT, EDU_CONTACT, CRE_CONTACT, EXP_CONTACT);

function FloorLayer({ src, name, blend, clip }: { src: string; name: string; blend?: CSSProperties["mixBlendMode"]; clip?: CSSProperties }) {
  return (
    <SceneImage
      src={src}
      data-v2-floor={name}
      className="pointer-events-none absolute inset-0 h-full w-full max-w-none select-none"
      style={blend || clip ? { mixBlendMode: blend, ...clip } : undefined}
    />
  );
}

function FloorTone() {
  const mask = `url(${M14G}/floor-mask.png)`;
  return (
    <div
      aria-hidden="true"
      data-v2-floor="tone"
      className="pointer-events-none absolute inset-0"
      style={{ background: FLOOR_TONE, mixBlendMode: "multiply", maskImage: mask, WebkitMaskImage: mask, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }}
    />
  );
}

const PG_RETURN_HOLD = 20;
const PG_ON = ':is([data-lab-hover="playground"],[data-lab-selected="playground"])';
const PG_SCREEN = '.lab-activation[data-zone="playground"] .lab-arcade[data-arcade="playground"]';
const PG_SCREEN_ON_MS = 160;
/** ArcadeScreen's GAME_DELAY_MS (repeated, as SceneV2 does: a client module's constants arrive here as references). */
const GAME_DELAY_MS = 50;
const PG_SCREEN_CSS =
  ["--pga-on", "--pgah", "--pga"].map((v) => `@property ${v}{syntax:"<number>";inherits:true;initial-value:0}`).join("") +
  ".pga-cycle{--pga-on:0;--pgah:0;transition:none}" +
  `[data-lab-returning="playground"] .pga-cycle{transition:--pgah 0ms linear ${PG_RETURN_HOLD}ms}` +
  `${PG_ON} .pga-cycle{--pga-on:1;--pgah:1;transition:--pga-on ${PG_SCREEN_ON_MS}ms var(--ease-glow) calc(var(--arrive-now) + ${GAME_DELAY_MS}ms),--pgah 0ms linear calc(var(--arrive-now) + ${GAME_DELAY_MS + PG_SCREEN_ON_MS}ms)}` +
  `${PG_SCREEN}{--pga:max(var(--pga-on),var(--pgah));opacity:var(--pga);transition:--pga 340ms var(--ease-camera-out)}` +
  `${PG_ON} ${PG_SCREEN}{opacity:var(--pga);transition:--pga 0s}` +
  "@media (prefers-reduced-motion: reduce){.pga-cycle{transition:none!important}}";
const PG_POWER_CSS =
  ["--pgl-on", "--pglh", "--pgl"].map((v) => `@property ${v}{syntax:"<number>";inherits:true;initial-value:0}`).join("") +
  ".pg-cycle{--pgl-on:0;--pglh:0;transition:none}" +
  `[data-lab-returning="playground"] .pg-cycle{transition:--pglh 0ms linear ${PG_RETURN_HOLD}ms}` +
  `${PG_ON} .pg-cycle{--pgl-on:1;--pglh:1;transition:--pgl-on 260ms var(--ease-glow) var(--arrive-now),--pglh 0ms linear calc(var(--arrive-now) + 260ms)}` +
  ":is(.lab-v2-power-lit,.lab-v2-strip-off){--pgl:max(var(--pgl-on),var(--pglh));transition:--pgl 240ms var(--ease-glow) 160ms}" +
  `${PG_ON} :is(.lab-v2-power-lit,.lab-v2-strip-off){transition:--pgl 0s}` +
  ".lab-v2-power-lit{opacity:var(--pgl)}.lab-v2-strip-off{opacity:calc(1 - var(--pgl))}" +
  `@media (prefers-reduced-motion: reduce){.pg-cycle{transition:none!important}${PG_ON} :is(.lab-v2-power-lit,.lab-v2-strip-off){transition:--pgl 260ms var(--ease-glow)}}` +
  PG_SCREEN_CSS;

const PG_REFLECTION_MOTION: CSSProperties = { transform: "translateY(calc(var(--u) * 18 * var(--lp)))", opacity: "calc(1 - 0.3 * var(--lp))" };

function PlaygroundReflection() {
  return (
    <>
      <style>{PG_POWER_CSS}</style>
      <div aria-hidden="true" data-zone="playground" data-depth="playground" data-v2-occlusion="playground" className="lab-depth pointer-events-none absolute inset-0" style={PG_REFLECTION_MOTION}>
        <FloorLayer src={`${M14G1}/playground-occlusion.png`} name="playground-occlusion" />
      </div>
      <div
        aria-hidden="true"
        data-zone="playground"
        data-depth="playground"
        data-v2-reflection="playground"
        className="lab-depth pointer-events-none absolute inset-0"
        style={{ ...PG_REFLECTION_MOTION, mixBlendMode: "plus-lighter" }}
      >
        <FloorLayer src={`${M14G1}/playground-reflection.png`} name="playground-reflection" />
        <span className="pg-cycle contents">
          <span className="lab-v2-power-lit absolute inset-0" style={{ mixBlendMode: "plus-lighter" }}>
            <FloorLayer src={`${M14G1}/playground-reflection-lit.png`} name="playground-reflection-lit" />
          </span>
        </span>
      </div>
    </>
  );
}

function PlaygroundRing() {
  return (
    <div aria-hidden="true" data-zone="playground" data-v2-ring="playground" className="pg-cycle pointer-events-none absolute inset-0">
      <FloorLayer src={`${M14G1}/playground-ring.png`} name="playground-ring" blend="plus-lighter" />
      <span className="lab-v2-power-lit absolute inset-0" style={{ mixBlendMode: "plus-lighter" }}>
        <FloorLayer src={`${M14G1}/playground-ring-lit.png`} name="playground-ring-lit" />
      </span>
    </div>
  );
}

const M14E = "/scene/v2/m14e";
const HUB = [
  { src: `${M14E}/hub.png`, light: false },
  { src: "/scene/v2/m14ab/hub-light.png", light: true },
];
const MUG_RIM_TABLE = "/scene/v2/m15j78/fg-table.png";
const FOREGROUND = [
  { id: "table", src: MUG_RIM_TABLE },
  { id: "plant", src: `${M14E}/fg-plant.png` },
] as const;

function Recovered({ src, light, name }: { src: string; light: boolean; name: string }) {
  return (
    <SceneImage
      src={src}
      data-v2-recovered={name}
      className="pointer-events-none absolute inset-0 h-full w-full max-w-none select-none"
      style={light ? { mixBlendMode: "plus-lighter" } : undefined}
    />
  );
}

const PG_FOOT = { cx: 1217.5, cy: 522.8, rx: 157, ry: 23.7 };

function PlaygroundGround() {
  const f = PG_FOOT;
  const ell = (rx: number, ry: number, cy: number): CSSProperties => ({ left: u(f.cx - rx), top: u(cy - ry), width: u(2 * rx), height: u(2 * ry) });
  return (
    <div aria-hidden="true" data-zone="playground" data-depth="playground" className="lab-depth pointer-events-none absolute inset-0" data-v2-ground="playground">
      <div
        className="lab-v2-shadow lab-v2-shadow-ambient absolute"
        style={{
          ...ell(f.rx, f.ry, f.cy),
          transformOrigin: "50% 50%",
          transform: "translateY(calc(var(--u) * 3 * var(--lp))) scale(calc(0.96 + 0.12 * var(--lp)), calc(0.85 + 0.62 * var(--lp)))",
          opacity: "calc(0.9 * var(--lp))",
          background: "radial-gradient(closest-side, rgb(6 4 3 / 0.9), rgb(6 4 3 / 0.8) 40%, rgb(6 4 3 / 0.5) 68%, rgb(6 4 3 / 0.2) 86%, transparent)",
        }}
      />
      <div
        className="lab-v2-shadow lab-v2-shadow-contact absolute"
        style={{
          ...ell(f.rx + 3, f.ry + 2.5, f.cy + 1.5),
          opacity: "calc(0.9 - 0.6 * var(--lp))",
          background: "radial-gradient(closest-side, transparent 86%, rgb(5 3 2 / 0.6) 92%, rgb(5 3 2 / 0.35) 96%, transparent)",
        }}
      />
    </div>
  );
}

const PG_STRIP_OFF = "/scene/v2/m15j5/playground-rest.png";

// ---------------------------------------------------------------------------------------------------------------------
// M2.3.9: Educational's front face without its empty channel (night.ts NIGHT_EDU_CHANNEL)

/**
 * Repeated from EducationalV2 (module-private there): the boxes its resting stone is drawn in over the face, one per
 * strip part (split where the energy arrives), the tube's centre line, and how far the stone's front is widened.
 * Keep them equal.
 */
const EDU_REST_BOXES: readonly SceneRect[] = [
  { x: 729, y: 437, w: 110, h: 62 },
  { x: 839, y: 437, w: 102, h: 62 },
];
const EDU_TUBE_YC = (x: number) => 460.26 + 1.5007e-3 * (x - 837.5) - 3.6093e-4 * (x - 837.5) ** 2;
const EDU_REST_SOFTEN = 24;

/**
 * Over the station, as V2 composes the face: each strip part's front (V2's own --pw, through the same boxes and
 * shares as its resting stone) shows the powered stone behind it and the resting stone ahead of it, so the patch
 * powers, drains and rises (edu-rise, inside V2's lift scope) exactly with the face under it. Both sides are placed
 * the same way (in the part's box), so they snap to the same device pixels through the lift: a full-frame powered
 * patch under them showed its top row as a lit line over the resting stone while the platform came down. Only the
 * tube's band and the stone below it reach the channel; above the band the patches are empty and are not drawn.
 */
function EducationalChannel() {
  return (
    <EducationalLift>
      <div aria-hidden="true" data-v3-edu-channel="" className="contents">
        {(["powered", "dim"] as const).flatMap((side) =>
          EDU_REST_BOXES.flatMap((outer, k) => {
            const shapes = bandShapes(outer, EDU_TUBE_YC, 7.5, 7.5);
            const src = side === "powered" ? NIGHT_EDU_CHANNEL.powered : NIGHT_EDU_CHANNEL.rest;
            return (["below", "band"] as const).map((share) => (
              <PowerPart key={`${side}-${k}-${share}`} id="educational" index={k} side={side} outer={outer} shape={shapes[share]} soften={share === "band" ? 0 : EDU_REST_SOFTEN} className="edu-rise">
                <SceneImage src={src} data-v3-edu-channel={side === "powered" ? "powered" : "rest"} className="absolute max-w-none select-none" style={partFrame(outer)} />
              </PowerPart>
            ));
          }),
        )}
      </div>
    </EducationalLift>
  );
}

// ---------------------------------------------------------------------------------------------------------------------

/** Cinematic only (`?render=lite` shows Night Lite, captured from this scene), with SceneV2's floor tone on, as M2.1's. */
export function SceneV3() {
  return (
    <div className="absolute inset-0" data-scene-variant="v2" data-v3-scene="">
      {/* eslint-disable-next-line @next/next/no-img-element -- the environment at the scene's own geometry */}
      <img
        src={NIGHT_ENVIRONMENT}
        alt="A cinematic stone laboratory at night: moonlit snow-capped mountains under a deep sapphire sky through tall arched windows, warm lanterns, five stone platforms arranged around a softly glowing A monogram."
        draggable={false}
        data-gate=""
        className="absolute inset-0 h-full w-full max-w-none select-none"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- the environment's re-graded floor behind the A, in place */}
      <img
        src={NIGHT_HUB_FLOOR.src}
        alt=""
        aria-hidden="true"
        draggable={false}
        data-v3-hub-floor=""
        className="pointer-events-none absolute max-w-none select-none"
        style={{ left: u(NIGHT_HUB_FLOOR.x), top: u(NIGHT_HUB_FLOOR.y), width: u(NIGHT_HUB_FLOOR.w), height: u(NIGHT_HUB_FLOOR.h) }}
      />
      <FloorTone />
      <EngineeringOcclusion />
      <EducationalOcclusion />
      <CreativeOcclusion />
      <ExperienceOcclusion />
      <Fixed role="floorLight">
        <FloorLayer src={`${M14H4}/floor-light.png`} name="light" blend="plus-lighter" />
      </Fixed>
      <style>{ENG_LIFT_CSS + EDU_LIFT_CSS + CRE_LIFT_CSS + EXP_LIFT_CSS}</style>
      <EngineeringLift>
        <Floor id="engineering">
          <EngineeringFloor />
        </Floor>
      </EngineeringLift>
      <Floor id="educational">
        <EducationalFloor />
      </Floor>
      <Floor id="creative">
        <CreativeFloor />
      </Floor>
      <Floor id="experience">
        <ExperienceFloor />
      </Floor>
      <Floor id="playground">
        <PlaygroundRing />
        <PlaygroundReflection />
      </Floor>
      <FloorLayer src={`${M14G}/contact.png`} name="contact" clip={CONTACT_OTHERS} />
      <EngineeringGround line={BOOST_STROKES} />
      <EducationalGround />
      <CreativeGround />
      <ExperienceGround />
      <PlaygroundGround />
      {V2_OBJECTS.map((o) =>
        o.id === "hub" ? (
          <div key={o.id} className="pointer-events-none absolute inset-0" data-v2-hub="recovered">
            {HUB.map((l, i) => (
              <Fixed key={i} role={l.light ? "hubLight" : "hub"}>
                <Recovered src={l.src} light={l.light} name={l.light ? "hub-light" : "hub"} />
                {/* V3: V2's stray dot beside the A, covered by its own glass (night.ts NIGHT_HUB_DOT_PATCH) */}
                {!l.light && <Recovered src={NIGHT_HUB_DOT_PATCH} light={false} name="hub-dot-patch" />}
              </Fixed>
            ))}
          </div>
        ) : (
          <StationAtNight key={o.id} o={o} />
        ),
      )}
      <div className="pointer-events-none absolute inset-0" data-v2-foreground="">
        <Fixed role="front">
          <CreativeFront className="pointer-events-none absolute inset-0 h-full w-full max-w-none select-none" />
        </Fixed>
        {FOREGROUND.map((l) => (
          <Fixed key={l.id} role={l.id}>
            <Recovered src={l.src} light={false} name={l.id} />
          </Fixed>
        ))}
      </div>
    </div>
  );
}

/** A station as SceneV2 draws it, then its night maps. */
function StationAtNight({ o }: { o: V2Object }) {
  const id = o.id as ZoneId;
  let station: ReactNode;
  switch (o.id) {
    case "playground":
      station = (
        <div className="lab-lift pointer-events-none absolute inset-0" data-lift="playground" style={{ transformOrigin: `${u(o.base.cx)} ${u(o.base.bottom)}` }}>
          <Layer o={o} />
          <span className="pg-cycle contents">
            {/* eslint-disable-next-line @next/next/no-img-element -- the station's own frame, placed like the station */}
            <img src={PG_STRIP_OFF} alt="" draggable={false} data-gate="" className="lab-v2-strip-off absolute max-w-none select-none" style={place(o)} />
          </span>
          <div aria-hidden="true" data-zone="playground" className="lab-activation pointer-events-none absolute inset-0">
            <span className="pga-cycle contents">
              <ArcadeScreen id="playground" quad={V2_PLAYGROUND_SCREEN} box={FRAME} />
            </span>
          </div>
        </div>
      );
      break;
    case "engineering":
      station = <EngineeringV2 />;
      break;
    case "educational":
      station = (
        <>
          <EducationalV2 />
          <EducationalChannel />
        </>
      );
      break;
    case "creative":
      station = <CreativeV2 />;
      break;
    case "experience":
      station = <ExperienceV2 />;
      break;
    default:
      return <Layer o={o} />;
  }
  return (
    <>
      {station}
      <NightMaps id={id} />
    </>
  );
}
