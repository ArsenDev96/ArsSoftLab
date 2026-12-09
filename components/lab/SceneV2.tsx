import type { CSSProperties } from "react";
import { preload } from "react-dom";
import { SCENE, u } from "@/lib/scene";
import { ArcadeScreen } from "./ArcadeScreen";
import { BOOST_STROKES } from "./ChargeLine";
import { CRE_CONTACT, CRE_LIFT_CSS, CreativeFront, CreativeGround, CreativeOcclusion } from "./CreativeLift";
import { CreativeFloor, CreativeV2 } from "./CreativeV2";
import { EDU_CONTACT, EDU_LIFT_CSS, EducationalGround, EducationalOcclusion } from "./EducationalLift";
import { EducationalFloor, EducationalV2 } from "./EducationalV2";
import { ENG_CONTACT, ENG_LIFT_CSS, EngineeringGround, EngineeringLift, EngineeringOcclusion } from "./EngineeringLift";
import { EngineeringFloor, EngineeringV2 } from "./EngineeringV2";
import { EXP_CONTACT, EXP_LIFT_CSS, ExperienceGround, ExperienceOcclusion } from "./ExperienceLift";
import { ExperienceFloor, ExperienceV2 } from "./ExperienceV2";
import { SceneImage } from "./SceneImage";
import { contactWithout } from "./station-lift";
import { V2_ENVIRONMENT, V2_OBJECTS, V2_PLAYGROUND_SCREEN, type V2Object } from "./scene-v2-data";

/**
 * M1.4D (experimental, /lab-v2 only): the lab assembled from independent
 * layers instead of the approved plate.
 *
 *   environment   public/scene/v2/environment/lab-background.png (no stations); served as its
 *                 pixel-identical lossless WebP where supported (M1.4S.3, V2_ENVIRONMENT_WEBP)
 *   shadows       one soft contact ellipse under each base (.lab-v2-shadow);
 *                 floor-anchored, so Playground's stays put when it lifts
 *   objects       the five stations and the central A, back to front, each
 *                 the full-frame PNG with one uniform scale and a translation
 *                 fitted to the approved base (scripts/v2-fit.py). M1.4E: the
 *                 central A is the approved one, recovered from the plate
 *   foreground    M1.4E: books, mug and table, steam and the lower-right plant,
 *                 recovered from the plate, in front of everything, static
 *
 * Playground sits in the existing lift wrapper (.lab-lift[data-lift]), so the
 * existing hover lift (18 px, x1.01, after the energy's arrival) and the
 * reduced-motion rules apply unchanged; its arcade screen rides with it,
 * aimed at the new cabinet's screen. Nothing here is used by the homepage.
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

/**
 * M1.4G: the floor's own lighting and grounding (scripts/m14g-floor.py), all
 * floor-anchored and under every station, so each station occludes its ring
 * and reflection as the approved artwork does:
 *   floor-light   the approved floor rings around the five bases (extracted
 *                 along fitted ellipses) and the four static stations'
 *                 reflections in the polished floor (plus-lighter)
 *   contact       a restrained contact shadow along each recovered station's
 *                 own bottom edge (replaces M1.4D's generic ellipses)
 *   tone          optional (?floor=approved): the v2 floor brought towards the
 *                 approved one's darker, warmer atmosphere (multiply, floor
 *                 mask only: no architecture, windows or mountains)
 * Playground's reflection (PlaygroundReflection) drops with its lift.
 *
 * M1.4G.1 (scripts/m14g-floor.py, /scene/v2/m14g1): Playground's floor light
 * follows its power. Its reflection at rest has no strip in it (the strip's
 * reflection only comes with the powered strips), its ring is unlit metal
 * until the energy arrives (PlaygroundRing), and the room's lamp reflection
 * just in front of its base is occluded by the station (playground-occlusion).
 * Floor light keeps the approved hue (no cyan subtraction residue): the
 * floor-light layer, and Creative Studio's own light layer at its strip end.
 */
const M14G = "/scene/v2/m14g";
const M14G1 = "/scene/v2/m14g1";
/**
 * M1.4H.1: Engineering powers on (EngineeringV2). Its share of the floor light
 * (ring, spill, reflections) follows its strips (EngineeringFloor), so the
 * floor light is M1.4G.1's without that share (every other pixel identical).
 * M1.4H.2: Educational powers on (EducationalV2). Its share of the floor light
 * follows its strips and globe (EducationalFloor), so the floor light is
 * M1.4H.1's without that share (every other pixel identical).
 * M1.4H.3: Creative Studio likewise (CreativeV2, CreativeFloor): M1.4H.2's
 * without its share.
 * M1.4H.4: Experience likewise (ExperienceV2, ExperienceFloor): M1.4H.3's
 * without its share.
 */
const M14H4 = "/scene/v2/m14h4";
const FLOOR_TONE = "rgb(236 222 212)";
/** M1.4J: M1.4G's contact shadows without the lifted stations' own (EngineeringGround, EducationalGround, CreativeGround, ExperienceGround). */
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

/**
 * M1.4G.1: what follows Playground's power uses the strips' own timing (the
 * unpowered-strip overlay): up when the energy arrives (--arrive-now), down
 * 160 ms after the pointer leaves.
 *
 * M1.4K.7 (D1): one number, --pgl (0 dark, 1 powered), drives the ring, its
 * reflection's lit share (.lab-v2-power-lit) and the strips (.lab-v2-strip-off,
 * inverted). Plain opacity transitions held whatever level a quick return
 * interrupted through the new spark's whole travel. So, as station-cycle.ts
 * (M1.4I.1D) does for the other four, it is two numbers:
 *   --pgl-on (.pg-cycle, an ancestor that carries Playground's --arrive-now)
 *            this cycle's progress: 0 until the energy arrives, back to 0 at once
 *   --pgl    (on the lit layers themselves) what is shown: follows --pgl-on; on
 *            leaving it runs back with the old timing, and a return doesn't touch
 *            that (--pgl-on is still 0), so the new spark always lights from dark
 * --pglh: fully powered; keeps the light through Escape / Back's instant with
 * neither hover nor selection (LabState `returning`), as station-cycle.ts.
 * Reduced motion: no spark to wait for, so the previous cross-fade (260 ms in,
 * 240 ms out after 160 ms). Lite: PG_LITE_CSS.
 */
const PG_RETURN_HOLD = 20;
const PG_ON = ':is([data-lab-hover="playground"],[data-lab-selected="playground"])';

/**
 * M1.4K.9: the arcade screen's light, the same two numbers with its own timing (ACTIVATION_CSS and globals.css): on
 * 160 ms from the arrival + GAME_DELAY_MS, off 340 ms at once. Its plain opacity transition, like the ring's, held a
 * quick return's level through the new spark's travel, lit on a dark station. Only the light: ArcadeScreen keeps its
 * game (clock, loop, progress) while the station is hovered whatever the opacity, so a quick return still continues
 * the same game, now dark until the new spark arrives. Here, not in the shared files, so the homepage's plate scene
 * (StationActivation) keeps its own. Reduced motion and lite keep their 150 ms cross-fade of the opacity
 * (globals.css, PG_LITE_CSS); the numbers just follow at once.
 *   --pga-on (.pga-cycle, inside Playground's .lab-activation)  --pga, --pgah  as --pgl-on, --pgl, --pglh
 */
const PG_SCREEN = '.lab-activation[data-zone="playground"] .lab-arcade[data-arcade="playground"]';
const PG_SCREEN_ON_MS = 160;
/** ArcadeScreen's GAME_DELAY_MS. ArcadeScreen.tsx is a client module: imported here (a server component) its constants
 *  arrive as client references, not numbers, so the value is repeated; keep the two equal. */
const GAME_DELAY_MS = 50;
const PG_SCREEN_CSS =
  ["--pga-on", "--pgah", "--pga"].map((v) => `@property ${v}{syntax:"<number>";inherits:true;initial-value:0}`).join("") +
  ".pga-cycle{--pga-on:0;--pgah:0;transition:none}" +
  `[data-lab-returning="playground"] .pga-cycle{transition:--pgah 0ms linear ${PG_RETURN_HOLD}ms}` +
  `${PG_ON} .pga-cycle{--pga-on:1;--pgah:1;transition:--pga-on ${PG_SCREEN_ON_MS}ms var(--ease-glow) calc(var(--arrive-now) + ${GAME_DELAY_MS}ms),--pgah 0ms linear calc(var(--arrive-now) + ${GAME_DELAY_MS + PG_SCREEN_ON_MS}ms)}` +
  `${PG_SCREEN}{--pga:max(var(--pga-on),var(--pgah));opacity:var(--pga);transition:--pga 340ms var(--ease-camera-out)}` +
  // Over ACTIVATION_CSS's hovered rule (one class more). Follows at once; naming the property lets a fade in progress finish.
  `${PG_ON} ${PG_SCREEN}{opacity:var(--pga);transition:--pga 0s}` +
  "@media (prefers-reduced-motion: reduce){.pga-cycle{transition:none!important}}";
const PG_POWER_CSS =
  ["--pgl-on", "--pglh", "--pgl"].map((v) => `@property ${v}{syntax:"<number>";inherits:true;initial-value:0}`).join("") +
  ".pg-cycle{--pgl-on:0;--pglh:0;transition:none}" +
  `[data-lab-returning="playground"] .pg-cycle{transition:--pglh 0ms linear ${PG_RETURN_HOLD}ms}` +
  `${PG_ON} .pg-cycle{--pgl-on:1;--pglh:1;transition:--pgl-on 260ms var(--ease-glow) var(--arrive-now),--pglh 0ms linear calc(var(--arrive-now) + 260ms)}` +
  ":is(.lab-v2-power-lit,.lab-v2-strip-off){--pgl:max(var(--pgl-on),var(--pglh));transition:--pgl 240ms var(--ease-glow) 160ms}" +
  // Follows at once; naming the property (not `none`) lets a run-back in progress finish.
  `${PG_ON} :is(.lab-v2-power-lit,.lab-v2-strip-off){transition:--pgl 0s}` +
  ".lab-v2-power-lit{opacity:var(--pgl)}.lab-v2-strip-off{opacity:calc(1 - var(--pgl))}" +
  `@media (prefers-reduced-motion: reduce){.pg-cycle{transition:none!important}${PG_ON} :is(.lab-v2-power-lit,.lab-v2-strip-off){transition:--pgl 260ms var(--ease-glow)}}` +
  PG_SCREEN_CSS;

/**
 * M1.4G: Playground's reflection, on the floor under the station. A point h px
 * above the floor is mirrored h px below it, so as the station rises the
 * reflection drops by the same amount (18 px at full lift, on the lift's own
 * progress --lp) and fades a little with the distance. The strips' share
 * (-lit) comes up with the strips themselves (when the energy arrives) and
 * goes with them. The whole group adds its light (plus-lighter).
 */
const PG_REFLECTION_MOTION: CSSProperties = { transform: "translateY(calc(var(--u) * 18 * var(--lp)))", opacity: "calc(1 - 0.3 * var(--lp))" };

function PlaygroundReflection() {
  return (
    <>
      <style>{PG_POWER_CSS}</style>
      {/* M1.4G.1: the station's mirrored silhouette dims the room's lamp reflection just in front of its base. */}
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
        {/* plus-lighter on the fading span itself (its opacity isolates it), so it adds to the rest reflection */}
        {/* M1.4K.7: the light's cycle (PG_POWER_CSS) without a box: .lab-depth already transitions --lp. */}
        <span className="pg-cycle contents">
          <span className="lab-v2-power-lit absolute inset-0" style={{ mixBlendMode: "plus-lighter" }}>
            <FloorLayer src={`${M14G1}/playground-reflection-lit.png`} name="playground-reflection-lit" />
          </span>
        </span>
      </div>
    </>
  );
}

/**
 * M1.4G.1: Playground's floor ring, fixed to the floor (it never lifts): unlit
 * metal at rest, its amber added when the energy arrives, with the strips.
 */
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

/**
 * M1.4E: recovered from the approved artwork (scripts/m14e-extract.py), full
 * frame at the plate's own geometry, so no transform. `light` layers hold
 * light only (rings, glows, reflection, steam) and are added to what is
 * beneath them (plus-lighter), so no plate floor is pasted onto the v2 floor.
 * No connection is in any of them (cut from the line-free plate).
 */
const M14E = "/scene/v2/m14e";
// M1.4AB: the light with its rings whole where Educational's connection now runs under them (scripts/m14ab-scene-cleanup.py);
// under its own path, as files under /scene/v2 are never replaced in place (M1.4R). The original stays at m14e/.
const HUB = [
  { src: `${M14E}/hub.png`, light: false },
  { src: "/scene/v2/m14ab/hub-light.png", light: true },
];
/**
 * M1.5J.7.6 (scripts/m15j76-mug-rim.mjs): the same mug layer, with its top following the rim. M1.4E's is opaque from
 * a straight line 2-9 px above the rim, a strip of the plate (floor, faint steam) that cut the steam's base off in a
 * horizontal line. Only that strip's alpha differs. Lite keeps M1.4E's: its steam is the plate's own, which the strip
 * matches.
 * M1.5J.7.8 (scripts/m15j78-mug-left.mjs; M1.5J.7.6's layer stays in m15j76/ for rollback): the same, and the block of
 * baked fill left of the mug's outline, between the rim's tip and the handle (x 227-236, y 800-814), cleared. 7.6 had
 * left it with a flat top: a small horizontal fragment beside the rim.
 */
const MUG_RIM_TABLE = "/scene/v2/m15j78/fg-table.png";
const FOREGROUND = [
  { id: "table", src: `${M14E}/fg-table.png`, cinematic: MUG_RIM_TABLE, light: false },
  { id: "plant", src: `${M14E}/fg-plant.png`, light: false },
];

/**
 * M1.4F: Creative Studio and Experience recovered from the approved artwork
 * (scripts/m14f-extract.py): the approved camera angle, platform depth,
 * stone, objects and lit strips, full frame at the plate's geometry like the
 * hub. `-light` is the strips' approved light on the floor, added
 * (plus-lighter). They replace the generated station images (files untouched)
 * in the same depth order; the generic contact ellipse stays under each.
 */
const M14F = "/scene/v2/m14f";
/**
 * M1.4F.1: Engineering and Educational, recovered the same way
 * (scripts/m14f1-extract.py). Their holograms (the chart and cube, the globe,
 * its glow and the orbit) are split into a solid part (in the station layer)
 * and their light (in `-light`, with the strips' floor light), so the v2 room
 * shows through the glass. The recovered Engineering has no baked code icon:
 * the HTML icon is the only one.
 */
const M14F1 = "/scene/v2/m14f1";
const RECOVERED_STATIONS: Partial<Record<V2Object["id"], string>> = {
  creative: `${M14F}/creative`,
  experience: `${M14F}/experience`,
  engineering: `${M14F1}/engineering`,
};
/** M1.4G.1: Creative Studio's light layer with its strip end's cyan subtraction residue re-hued (M1.4F's file untouched). */
const RECOVERED_LIGHT: Partial<Record<V2Object["id"], string>> = { creative: `${M14G1}/creative-light.png` };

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

/**
 * M1.4E.1: Playground's grounding, on the floor (never lifted). Both ellipses
 * are the base's measured footprint (its ground contour fitted as an ellipse,
 * scripts/m14e1-playground.py: centre 1217.5, 522.8; radii 157, 23.7; mean
 * error 0.3 px) and follow the lift's own progress --lp (0 at rest, 1 lifted;
 * the lift's curve and arrival delay; held at 0 with reduced motion):
 *   contact   a thin dark rim just under the base's ground edge; eases off
 *             as the station leaves the floor
 *   ambient   soft occlusion under the platform that spreads (wider, deeper)
 *             and darkens with height, densest under the base, so the open
 *             gap darkens towards the platform and the floor stays visible
 */
const PG_FOOT = { cx: 1217.5, cy: 522.8, rx: 157, ry: 23.7 };

function PlaygroundGround({ lite = false }: { lite?: boolean }) {
  const f = PG_FOOT;
  const ell = (rx: number, ry: number, cy: number): CSSProperties => ({ left: u(f.cx - rx), top: u(cy - ry), width: u(2 * rx), height: u(2 * ry) });
  return (
    <div aria-hidden="true" data-zone="playground" data-depth="playground" className="lab-depth pointer-events-none absolute inset-0" data-v2-ground="playground">
      {/* M1.4K.4 lite: no lift, so the ambient shadow (transparent on the floor) is not mounted. */}
      {lite ? null : (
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
      )}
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

/**
 * M1.4E.1: Playground's strips as they look unpowered (derived from the
 * station asset itself), over the lit strips; they fade out only once the
 * energy has arrived (--arrive-now, set on the lift wrapper), so the order is
 * A -> spark -> line charges -> strips light -> station rises. On leave the
 * station lowers first, then the strips go dark. M1.4K.7: their timing is
 * the ring's (--pgl, PG_POWER_CSS).
 */
/**
 * M1.5J.5 (scripts/m15j5-layered-platforms.mjs, docs/m1.5j/LAYERED-PLATFORMS.md): the resting layer. On the front
 * face it is the station's own stone with the tube's light divided out, and the tube rebuilt as the stone and course
 * joint under it: at rest the face is continuous stone, with no band and no light pool. Elsewhere it is M1.4E.1's
 * overlay (m14e1/playground-strip-off.png, unchanged). The station under it is the powered state; the same cross-fade
 * (1 - --pgl) uncovers the light once the energy arrives.
 */
const PG_STRIP_OFF = "/scene/v2/m15j5/playground-rest.png";

/**
 * M1.4K.4 lite mode (/lab-v2?render=lite): Playground answers as with reduced motion, whatever the preference: it
 * stays on the floor (the lift's transform and --lp held, as globals.css does for reduced motion), its strips, ring
 * and reflection light at once in a short cross-fade, and its game shows one still frame (ArcadeScreen `still`).
 */
const PG_LITE_CSS =
  `.lab-lift[data-lift="playground"]{transform:none!important}` +
  `.lab-depth[data-depth="playground"]{--lp:0!important;transition:none!important}` +
  // M1.4K.7: the light's number (PG_POWER_CSS) follows at once and cross-fades both ways, as the opacity did.
  `.pg-cycle{transition:none!important}:is(.lab-v2-strip-off,.lab-v2-power-lit){transition:--pgl 150ms var(--ease-glow)!important}` +
  // M1.4K.9: the screen's number (PG_SCREEN_CSS) follows at once; its opacity keeps this cross-fade.
  `.pga-cycle{transition:none!important}.lab-arcade[data-arcade="playground"]{transition:opacity 150ms ease!important}`;

/**
 * M1.4S.3: the environment as lossless WebP, decoded pixel-identical to V2_ENVIRONMENT (the original PNG, kept with its
 * C2PA credentials) and 25 % smaller (docs/m1.4l/BACKGROUND-OPTIMIZATION-ADOPTION.md). A browser that cannot decode
 * WebP skips the <source> and loads the PNG through the <img>, which the gate awaits either way.
 */
const V2_ENVIRONMENT_WEBP = "/scene/v2/environment/lab-background.webp";

/**
 * M1.4K.4 / M1.4K.5A `lite`: all five stations in lite mode (each station's own lite CSS, and PG_LITE_CSS).
 */
export function SceneV2({ floorTone = false, lite = false }: { floorTone?: boolean; lite?: boolean } = {}) {
  // React preloads a plain <img>, but not one inside <picture> (the browser picks the file). Preloaded here instead,
  // typed: a browser without WebP skips this preload, so neither browser downloads the background twice.
  preload(V2_ENVIRONMENT_WEBP, { as: "image", type: "image/webp" });
  return (
    <div className="absolute inset-0" data-scene-variant="v2">
      {/* display: contents, so the <img> keeps its own box exactly as before. */}
      <picture className="contents">
        <source type="image/webp" srcSet={V2_ENVIRONMENT_WEBP} />
        {/* eslint-disable-next-line @next/next/no-img-element -- the environment at the scene's own geometry */}
        <img
          src={V2_ENVIRONMENT}
          alt="A cinematic stone laboratory at dusk: snow-capped mountains through tall arched windows, five stone platforms arranged around a glowing A monogram."
          draggable={false}
          data-gate=""
          className="absolute inset-0 h-full w-full max-w-none select-none"
        />
      </picture>
      {/* M1.4G: the floor's tone (optional), rings and reflections, contact shadows. The hub carries its approved contact. */}
      {floorTone && <FloorTone />}
      {/* M1.5C: the recovered stations' occlusion of the floor's sheen (Playground's), under the floor's own light. */}
      <EngineeringOcclusion />
      <EducationalOcclusion />
      <CreativeOcclusion />
      <ExperienceOcclusion />
      <FloorLayer src={`${M14H4}/floor-light.png`} name="light" blend="plus-lighter" />
      <style>{ENG_LIFT_CSS + EDU_LIFT_CSS + CRE_LIFT_CSS + EXP_LIFT_CSS}</style>
      {lite ? <style>{PG_LITE_CSS}</style> : null}
      <EngineeringLift>
        <EngineeringFloor />
      </EngineeringLift>
      <EducationalFloor />
      <CreativeFloor lite={lite} />
      <ExperienceFloor />
      <PlaygroundRing />
      <PlaygroundReflection />
      <FloorLayer src={`${M14G}/contact.png`} name="contact" clip={CONTACT_OTHERS} />
      {/* M1.4J.1: Engineering's grounding, which answers its lift, and its connection beneath it. */}
      <EngineeringGround line={BOOST_STROKES} lite={lite} />
      {/* M1.4J.2: Educational's grounding, which answers its lift. */}
      <EducationalGround />
      {/* M1.4J.3: Creative Studio's grounding, which answers its lift. */}
      <CreativeGround />
      {/* M1.4J.4: Experience's grounding, which answers its lift. */}
      <ExperienceGround />
      {/* M1.4E.1: Playground's own height-responsive grounding. */}
      <PlaygroundGround lite={lite} />
      {V2_OBJECTS.map((o) =>
        o.id === "hub" ? (
          // M1.4E: the approved central A replaces the generated one, in the same depth order.
          <div key={o.id} className="pointer-events-none absolute inset-0" data-v2-hub="recovered">
            {HUB.map((l, i) => (
              <Recovered key={i} src={l.src} light={l.light} name={l.light ? "hub-light" : "hub"} />
            ))}
          </div>
        ) : o.id === "playground" ? (
          <div
            key={o.id}
            className="lab-lift pointer-events-none absolute inset-0"
            data-lift="playground"
            style={{ transformOrigin: `${u(o.base.cx)} ${u(o.base.bottom)}` }}
          >
            <Layer o={o} />
            {/* M1.4K.7: the strips' cycle (PG_POWER_CSS) without a box: the lift itself transitions its transform. */}
            <span className="pg-cycle contents">
              {/* eslint-disable-next-line @next/next/no-img-element -- the station's own frame, placed like the station */}
              <img src={PG_STRIP_OFF} alt="" draggable={false} data-gate="" className="lab-v2-strip-off absolute max-w-none select-none" style={place(o)} />
            </span>
            <div aria-hidden="true" data-zone="playground" className="lab-activation pointer-events-none absolute inset-0">
              {/* M1.4K.9: the screen light's cycle (PG_SCREEN_CSS) without a box. */}
              <span className="pga-cycle contents">
                <ArcadeScreen id="playground" quad={V2_PLAYGROUND_SCREEN} box={FRAME} still={lite} />
              </span>
            </div>
          </div>
        ) : o.id === "engineering" ? (
          // M1.4H.1: the recovered Engineering, split so it can power on.
          <EngineeringV2 key={o.id} lite={lite} />
        ) : o.id === "educational" ? (
          // M1.4H.2: the recovered Educational, split so its globe can awaken.
          <EducationalV2 key={o.id} lite={lite} />
        ) : o.id === "creative" ? (
          // M1.4H.3: the recovered Creative Studio, its painting awakening.
          <CreativeV2 key={o.id} lite={lite} />
        ) : o.id === "experience" ? (
          // M1.4H.4: the recovered Experience, the energy travelling its mountain route.
          <ExperienceV2 key={o.id} lite={lite} />
        ) : RECOVERED_STATIONS[o.id] ? (
          <div key={o.id} className="pointer-events-none absolute inset-0" data-v2-station={o.id} data-v2-station-source="approved">
            <Recovered src={`${RECOVERED_STATIONS[o.id]}.png`} light={false} name={o.id} />
            <Recovered src={RECOVERED_LIGHT[o.id] ?? `${RECOVERED_STATIONS[o.id]}-light.png`} light name={`${o.id}-light`} />
          </div>
        ) : (
          <Layer key={o.id} o={o} />
        ),
      )}
      {/* M1.4E: foreground details from the approved artwork, in front of every station; they never move. */}
      <div className="pointer-events-none absolute inset-0" data-v2-foreground="">
        {/* M1.4J.3: the steam and the books stand before Creative Studio's stone, which holds some of them. */}
        <CreativeFront lite={lite} className="pointer-events-none absolute inset-0 h-full w-full max-w-none select-none" />
        {FOREGROUND.map((l) => (
          <Recovered key={l.id} src={(!lite && l.cinematic) || l.src} light={l.light} name={l.id} />
        ))}
      </div>
    </div>
  );
}
