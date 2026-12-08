import type { ZoneId } from "@/data/zones";
import { EDU_FOOT_EDGE, EDU_HUB_RUN, EDU_LIFT } from "@/components/lab/EducationalLift";
import { PLATFORM_POWER } from "@/components/lab/platform-power";
import { CONNECTION_LAYERS } from "@/components/lab/scene-25d-data";
import { ENERGY_BOX, SURGE_ARRIVE_MS } from "@/components/lab/scene-fx";
import { GROUND } from "@/components/lab/station-ground-data";
import { SCENE } from "@/lib/scene";

/**
 * M2.2 (Lab V3, /lab-v3 only): the laboratory at night, its lighting configuration. V2's components and artwork are
 * reused unchanged; SceneV3 places V3's elements, and this styles them (docs/m2.2/work/night-refinement/NOTES.md).
 *
 * The room: V2's environment graded for night (scripts/m22-night-environment.mjs). SceneV3 draws it instead of V2's.
 *
 * Each station at rest is V2's own resting station (V2's layers are its powered appearance, its M1.5J resting stone
 * covers the strips) under two night maps (scripts/m22-station-light-maps.mjs), multiplied in:
 *   ambient  the station in the night room: cool moonlight over its whole outline, neutral on the painting
 *   glow     its baked emissives (neon, screens, holograms, the route) held down further
 * Its floor share (ring, reflection, light pools: SceneV3's Floor) is dimmed with a filter on its leaf layers.
 *
 * Powering, the order is V2's: the A's flash, the spark along the line, then on arrival:
 *   glow     lifts as the energy arrives (the station's decorative lights come on with its strips)
 *   ambient  is wiped away from the platform's foot upwards (the light climbs the station), slower, then the station
 *            is exactly V2's powered appearance
 * Leaving, the glow returns after the strips have drained and the ambient comes down over the station.
 *
 * Each station's progress is two numbers on a box-less wrapper around the scene (LabSceneV3's PowerNumbers):
 *   --v3-<key>    the ambient's (0 at rest, 1 powered; also the floor share's)
 *   --v3-<key>-g  the glow's
 */

export const NIGHT_ENVIRONMENT = "/scene/v3/m22/environment-night.webp";
/**
 * The environment's floor behind the A, re-graded (scripts/v3-hub-floor-patch.mjs; its PATCH, in scene px). The night
 * grade kept the dusk render's warm streak there (the sunset's glitter path under the central arch, taken for a lamp's
 * reflection) at nearly its dusk brightness; it ended above the A, inside the hub's rings, as a peach patch. The patch
 * is the same floor, its texture kept, at the night floor's level and colour; drawn directly over the environment.
 */
export const NIGHT_HUB_FLOOR = { src: "/scene/v3/m23/hub-floor.webp", x: 776, y: 456, w: 128, h: 144 };
/**
 * The stray bright dot to the right of the central A, painted into V2's hub artwork (m14e/hub.png; V2 keeps it): a
 * full-scene patch, transparent except over the dot, where it carries the glass around it in
 * (scripts/v3-hub-dot-patch.mjs). Drawn directly over hub.png in the hub's own wrapper, so the same grade and mask apply.
 */
export const NIGHT_HUB_DOT_PATCH = "/scene/v3/a-dot/hub-dot-patch.webp";
/**
 * M2.3.9: the blurry vertical streak under Educational's strip, down to the A (scripts/v3-edu-streak.mjs; V2 keeps it).
 *   channel  the front face's empty channel (x 834-842, the tube to the stone's foot), painted into the powered art
 *            and the resting stone: V2 ran the line up it, and since M1.4AA's foot mask it is empty, read lit as a
 *            hard-edged column. Two full-scene patches of the face's own stone (transparent elsewhere), drawn over the
 *            station as V2 draws its resting stone over the powered art (SceneV3's EducationalChannel)
 *   floor    the floor light's two reflection streaks beside the line (m14h2/educational-floor.png, x 822-858, y
 *            497-556; the dusk plate's glow of the line, cut away where the line was): with the line between them, a
 *            uniform beam. A full-scene mask for Educational's floor share, keeping a residue there, falling off
 *            towards the A and broken up by the night floor's grain
 */
export const NIGHT_EDU_CHANNEL = { powered: "/scene/v3/edu-streak/edu-channel-powered.webp", rest: "/scene/v3/edu-streak/edu-channel-rest.webp" };
export const NIGHT_EDU_FLOOR_MASK = "/scene/v3/edu-streak/edu-floor-mask.webp";
/**
 * M2.3.10: the width (scene px) of the glow stroke of Educational's powered line in V3. V2 draws a flat 7 px glow (BOOST,
 * 34 %) under the 1.8 px core; on this short vertical run from the stone's foot to the A, seen head-on over the dark
 * floor, that band read as a blurred golden column. Narrowed, the core reads as the line, with a thin warm edge.
 */
export const NIGHT_EDU_LINE_GLOW = 3.2;

/**
 * M2.4B: Educational's line under the lifted platform's shadow. V2 hides the line where the stone covers it
 * (eduFootMask: its edge is the stone's foot, moved by the same --dl as the stone, so it meets the stone's underside in
 * every frame), and shows it on the floor uncovered beneath the raised stone. But the line is drawn above the floor's
 * shadows: in the soft shadow that opens under the platform as it climbs (GroundAmbient, m15c/educational-ambient.png),
 * where the floor goes nearly black, the line kept its full brightness and read as painted on the stone's face.
 *
 * Here the line is masked by that shadow as well, with the shadow's own image, placement, lift transform (translate
 * by rise x (--dl - 1), horizontal scale about its centre) and opacity (--dl): it is darkened exactly as the floor
 * under it, so it runs on, continuous and dimmed, into the shadow up to the stone. V2's foot and hub edges are kept.
 * On the floor (--dl 0) the shadow is transparent and the line is V2's. Layers, top first: V2's mask; then
 * 1 - dl x shadow (a full layer excluding dl x the shadow's alpha).
 */
function eduLineShadowMask(): string {
  const box = CONNECTION_LAYERS.educational.box;
  const { ambient: a, centre: c, spread } = GROUND.educational;
  const rise = EDU_LIFT.rise;
  const dl = "var(--dl, 0)";
  const px = (e: string | number) => `calc(var(--u) * (${e}))`;
  const at = (y: number, rises: boolean) => px(`${+(y - box.y).toFixed(2)}${rises ? ` - ${rise} * ${dl}` : ""}`);
  const foot =
    `linear-gradient(to bottom, transparent ${at(EDU_FOOT_EDGE.from, true)}, #000 ${at(EDU_FOOT_EDGE.to, true)}, ` +
    `#000 ${at(EDU_HUB_RUN.edge.from, false)}, transparent ${at(EDU_HUB_RUN.edge.to, false)})`;
  const sx = `(1 - ${spread} * (1 - ${dl}))`;
  const layers = [foot, "linear-gradient(#000,#000)", `linear-gradient(rgb(0 0 0 / ${dl}),rgb(0 0 0 / ${dl}))`, "url(/scene/v2/m15c/educational-ambient.png)"];
  const size = ["100% 100%", "100% 100%", "100% 100%", `${px(`${a.w} * ${sx}`)} ${px(a.h)}`];
  const pos = ["0 0", "0 0", "0 0", `${px(`${+(c.x - box.x).toFixed(2)} + ${+(a.x - c.x).toFixed(2)} * ${sx}`)} ${px(`${a.y - box.y} + ${rise} * (${dl} - 1)`)}`];
  const both = (prop: string, value: string) => `${prop}:${value}!important;-webkit-${prop}:${value}!important;`;
  return (
    both("mask-image", layers.join(",")) +
    both("mask-size", size.join(",")) +
    both("mask-position", pos.join(",")) +
    both("mask-repeat", "no-repeat") +
    "mask-composite:intersect,exclude,intersect,add!important;-webkit-mask-composite:source-in,xor,source-in,source-over!important;"
  );
}
/**
 * The hub's glass rings in front of the energy (scripts/v3-hub-ring-front.mjs, candidate A of M2.3.5, the owner's
 * choice): the rings' front light (core, a narrow luminous edge and a controlled glow; drawn plus-lighter above the
 * energy, in NIGHT_RING_FRONT's box, in scene px) and the energy's ring mask (full scene: opaque except under the
 * rings and their edge). M2.3.6: the whole visible hoops, the arcs above the rim and their lower sections across the
 * platform's glass top (with their struts), to where the platform's stone edge hides them. M2.3.7: each hoop side is
 * one smooth path through the rim (V2's arc and lower line fitted together), so the junctions keep their curvature.
 */
export const NIGHT_RING_OCCLUSION = "/scene/v3/m237/hub-rings-occlusion-a.webp";
export const NIGHT_RING_FRONT = { src: "/scene/v3/m237/hub-rings-front-a.webp", x: 760, y: 508, w: 160, h: 124 };
const MAPS = "/scene/v3/m22";

/** Each station's maps, and its outline's top and foot (scene px; the maps' report) for the ambient's wipe. */
export const STATION_NIGHT: Record<ZoneId, { key: string; maps: { ambient: string; glow: string }; top: number; foot: number }> = {
  engineering: { key: "eng", maps: { ambient: `${MAPS}/engineering-ambient.webp`, glow: `${MAPS}/engineering-glow.webp` }, top: 384, foot: 551 },
  educational: { key: "edu", maps: { ambient: `${MAPS}/educational-ambient.webp`, glow: `${MAPS}/educational-glow.webp` }, top: 272, foot: 496 },
  playground: { key: "pg", maps: { ambient: `${MAPS}/playground-ambient.webp`, glow: `${MAPS}/playground-glow.webp` }, top: 318, foot: 548 },
  creative: { key: "cre", maps: { ambient: `${MAPS}/creative-ambient.webp`, glow: `${MAPS}/creative-glow.webp` }, top: 508, foot: 779 },
  experience: { key: "exp", maps: { ambient: `${MAPS}/experience-ambient.webp`, glow: `${MAPS}/experience-glow.webp` }, top: 513, foot: 784 },
};
export const NIGHT_STATIONS = Object.keys(STATION_NIGHT) as ZoneId[];
/** The wrapper class that carries a station's numbers. */
export const powerClass = (id: ZoneId) => `v3-pw-${STATION_NIGHT[id].key}`;

/** A station's floor share at rest (brightness and saturation, CSS filter). */
export const FLOOR_REST = { k: 0.62, s: 0.82 };
/** Fixed levels of what doesn't follow a station. */
export const FIXED = {
  /** The central A: softly glowing in the dark room. */
  hub: { k: 0.86, s: 0.92 },
  hubLight: { k: 0.9, s: 1 },
  /** The room's own floor light (the lamps' reflections, the hub's rings). */
  floorLight: { k: 0.6, s: 0.85 },
  /** The nearest things: books, mug and table, by the desk lamp at the lower left; the steam over them; the plant. */
  table: { k: 0.66, s: 0.88 },
  front: { k: 0.66, s: 0.88 },
  plant: { k: 0.48, s: 0.75 },
};
export type FixedRole = keyof typeof FIXED;
/**
 * M2.3: the connections (V2's ChargeLines, drawn above the scene) are invisible at rest. V2 draws each as two layers
 * behind one moving front: its unpowered trace ahead of the front (`.lab-charge-unpowered`; Playground's continuous
 * line: its `dim` group) and its powered line behind it (`.lab-charge-powered`; Playground's `boost` group). The front
 * follows the spark from the A to the station (EnergySurge), stays at the station while it is hovered or selected, and
 * drains back to the A on leaving (after 380 ms, over 120-640 ms).
 *   - the unpowered trace is never drawn in V3: the floor is clean at rest and ahead of the front
 *   - the powered line is shown at once on hover / selection (it is empty until the front leaves the A, so it grows
 *     from the A behind the spark) and, on leaving, fades out over LINE_FADE while it drains. The fade is on the
 *     line's wrappers: EnergySurge cancels the windows' own animations (CSS transitions too) when it starts the drain
 * Nothing of a connection is baked into V3's environment, floor or hub layers (V2's environment has no line on its
 * floor; the recovered hub and floor light are cut from the line-free plate): docs/m2.3/work/connections/NOTES.md
 */
const LINE_FADE = { delay: 180, dur: 640 };
/**
 * M2.3: where the connections left the hub. The recovered hub (V2's m14e/hub.png) is opaque beyond its rim where the
 * plate's side lines met it: a block of the dusk plate's floor on each side (rows 596-616, out to x 641 and 1039). Over
 * V3's night floor they read as stubs where a connection starts. V3 masks the hub's own layer (not the file) to its rim
 * there: the hub's top ellipse (fitted to its outline above and below the blocks), within the blocks' rows. The mask
 * image's own <mask> turns white (kept) and black (cut) into alpha, so the default alpha mask mode works in every browser.
 * The A's apex also rises above the rim (x 832-848, y 551-562); it is the A, not a stub, and is not masked.
 */
const HUB_RIM = { cx: 840, cy: 616.8, rx: 199, ry: 54.8 };
const HUB_PORTS = [
  [626, 594, 702, 618],
  [978, 594, 1054, 618],
];
const HUB_MASK =
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${SCENE.width} ${SCENE.height}' preserveAspectRatio='none'>` +
      `<defs><mask id='m'><rect width='${SCENE.width}' height='${SCENE.height}' fill='white'/>` +
      HUB_PORTS.map(([x0, y0, x1, y1]) => `<rect x='${x0}' y='${y0}' width='${x1 - x0}' height='${y1 - y0}' fill='black'/>`).join("") +
      `<ellipse cx='${HUB_RIM.cx}' cy='${HUB_RIM.cy}' rx='${HUB_RIM.rx}' ry='${HUB_RIM.ry}' fill='white'/></mask></defs>` +
      `<rect width='${SCENE.width}' height='${SCENE.height}' fill='white' mask='url(#m)'/></svg>`,
  )}")`;
/**
 * The hub's light (V2's m14ab/hub-light.png, plus-lighter) carries the glass rings above the A in a band cut from the
 * dusk plate: around the outer ring, up to 12 px beyond it, the plate's lit floor (up to about 33 of 255), ending in a
 * hard, stepped edge, widest at the left ring's foot. Over the dusk floor it vanished; over V3's night floor it read as
 * a lighter rim and a box outside the rings. V3 masks the light's own layer (not the file) to the outer ring: an
 * ellipse fitted to its outer edge (DOME; every ring pixel brighter than 60 lies within 1.036 of it), kept whole to
 * DOME_KEEP and feathered to nothing at DOME_FEATHER (about 3 px), above DOME_FLOOR only: the hub's rim. Below it (the
 * plinth's glow and its reflection on the floor) the light is untouched.
 */
const DOME = { cx: 839.5, cy: 570, rx: 60.5, ry: 43 };
const DOME_KEEP = 1.045, DOME_FEATHER = 1.09, DOME_FLOOR = 564;
const DOME_MASK =
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${SCENE.width} ${SCENE.height}' preserveAspectRatio='none'>` +
      `<defs><radialGradient id='g'><stop offset='${+(DOME_KEEP / DOME_FEATHER).toFixed(4)}' stop-color='white'/><stop offset='1' stop-color='black'/></radialGradient>` +
      `<mask id='m'><ellipse cx='${DOME.cx}' cy='${DOME.cy}' rx='${+(DOME.rx * DOME_FEATHER).toFixed(2)}' ry='${+(DOME.ry * DOME_FEATHER).toFixed(2)}' fill='url(#g)'/>` +
      `<rect y='${DOME_FLOOR}' width='${SCENE.width}' height='${SCENE.height - DOME_FLOOR}' fill='white'/></mask></defs>` +
      `<rect width='${SCENE.width}' height='${SCENE.height}' fill='white' mask='url(#m)'/></svg>`,
  )}")`;

const RING_MASK =
  `mask-image:url(${NIGHT_RING_OCCLUSION});-webkit-mask-image:url(${NIGHT_RING_OCCLUSION});mask-repeat:no-repeat;-webkit-mask-repeat:no-repeat;`;
/** A length in scene px, as V2's u() (--u is the scene's px inside the lab). */
const su = (n: number) => `calc(var(--u) * ${n})`;

/** Timing (ms). The glow comes up with the strips (spreadMs: as long as the station's strips take to light). */
const GLOW = { onExtra: 60, offDelay: 260, offDur: 520 };
/** The ambient, after the energy has arrived: a short pause, then as long as the strips and as much again. */
const AMBIENT = { onDelay: 90, onExtra: 460, offDelay: 120, offDur: 760 };
/** The ambient's wipe: the soft edge's height, as a share of the station's. */
const WIPE_EDGE = 0.45;

const num = (v: string) => `@property ${v}{syntax:"<number>";inherits:true;initial-value:0}`;
const grade = ({ k, s }: { k: number; s: number }) => `filter:brightness(${k}) saturate(${s})`;
const pct = (v: number) => `${+v.toFixed(3)}%`;
/** What draws (V3's wrappers hold V2's groups; these are their leaves): images, crops, canvases. */
const LEAVES = ":is(img,svg.lab-scene-image,canvas)";

function stationCss(id: ZoneId): string {
  const { key, top, foot } = STATION_NIGHT[id];
  const a = `--v3-${key}`, g = `--v3-${key}-g`, cls = `.${powerClass(id)}`;
  const on = `:is([data-lab-hover="${id}"],[data-lab-selected="${id}"])`;
  const arrive = SURGE_ARRIVE_MS[id] ?? 0, spread = PLATFORM_POWER[id].spreadMs;
  const station = `[data-v3-station="${id}"]`;
  // the wipe, in % of the frame from its bottom: transparent (map gone) below A, opaque above A + edge
  const b = ((SCENE.height - foot) / SCENE.height) * 100, t = ((SCENE.height - top) / SCENE.height) * 100, edge = (t - b) * WIPE_EDGE;
  const front = `calc(${pct(b - edge)} + ${pct(t - b + edge)} * var(${a}))`;
  return (
    num(a) +
    num(g) +
    `${cls}{${a}:0;${g}:0;transition:${a} ${AMBIENT.offDur}ms var(--ease-camera-out) ${AMBIENT.offDelay}ms,${g} ${GLOW.offDur}ms var(--ease-camera-out) ${GLOW.offDelay}ms}` +
    `${on} ${cls}{${a}:1;${g}:1;transition:${a} ${spread + AMBIENT.onExtra}ms var(--ease-glow) ${arrive + AMBIENT.onDelay}ms,${g} ${spread + GLOW.onExtra}ms var(--ease-glow) ${arrive}ms}` +
    // Selected: no energy to wait for (V2's --arrive-now is 0 then), as a deep link or a click on a lit station.
    `[data-lab-selected="${id}"] ${cls}{transition-delay:0ms}` +
    `.v3-map-glow${station}{opacity:calc(1 - var(${g}))}` +
    `.v3-map-ambient${station}{--front:${front};mask-image:linear-gradient(to top,transparent var(--front),#000 calc(var(--front) + ${pct(edge)}));` +
    `-webkit-mask-image:linear-gradient(to top,transparent var(--front),#000 calc(var(--front) + ${pct(edge)}))}` +
    `.v3-floor${station} ${LEAVES}{filter:brightness(calc(${FLOOR_REST.k} + ${+(1 - FLOOR_REST.k).toFixed(3)} * var(${a}))) saturate(calc(${FLOOR_REST.s} + ${+(1 - FLOOR_REST.s).toFixed(3)} * var(${a})))}`
  );
}

export const NIGHT_CSS =
  NIGHT_STATIONS.map(stationCss).join("") +
  // The maps multiply what is under them; the blend is on the map's own box (its rise, a stacking context).
  `.v3-map{mix-blend-mode:multiply}` +
  (Object.keys(FIXED) as FixedRole[]).map((r) => `.v3-fixed[data-v3-fixed="${r}"] ${LEAVES}{${grade(FIXED[r])}}`).join("") +
  // M2.3: the hub's layer cut to its rim where the lines left it.
  `.v3-fixed[data-v3-fixed="hub"] ${LEAVES}{mask-image:${HUB_MASK};-webkit-mask-image:${HUB_MASK};mask-size:100% 100%;-webkit-mask-size:100% 100%;mask-repeat:no-repeat;-webkit-mask-repeat:no-repeat}` +
  // The hub's light cut to its glass rings above the rim (the dusk floor around them removed).
  `.v3-fixed[data-v3-fixed="hubLight"] ${LEAVES}{mask-image:${DOME_MASK};-webkit-mask-image:${DOME_MASK};mask-size:100% 100%;-webkit-mask-size:100% 100%;mask-repeat:no-repeat;-webkit-mask-repeat:no-repeat}` +
  // M2.3.9: Educational's floor share without the streaks beside its line. The mask makes the share's box (the
  // scene) one group; every layer in it is added (plus-lighter), so the group is added to the floor as they were.
  `.v3-floor[data-v3-station="educational"] [data-v2-floor="educational-floor"]{mask-image:url(${NIGHT_EDU_FLOOR_MASK});-webkit-mask-image:url(${NIGHT_EDU_FLOOR_MASK});` +
  `mask-size:100% 100%;-webkit-mask-size:100% 100%;mask-repeat:no-repeat;-webkit-mask-repeat:no-repeat;mix-blend-mode:plus-lighter}` +
  // M2.3.10: Educational's powered line with a narrow glow (its first stroke; the core is unchanged).
  `[data-lab-v3] [data-charge-window="educational"][data-charge-kind="boost"] [data-v2-line="educational"]>path:first-child{stroke-width:${NIGHT_EDU_LINE_GLOW}px}` +
  // M2.4B: and under the lifted platform's shadow (eduLineShadowMask; it replaces the line's inline foot mask).
  `[data-lab-v3] svg[data-v2-line="educational"]{${eduLineShadowMask()}}` +
  // M2.3: the connections. Unpowered traces never drawn; powered lines shown while hovered or selected, faded on leaving.
  `[data-lab-v3] :is(.lab-charge-unpowered,[data-v2-line-kind="dim"]){opacity:0!important}` +
  // The fade is on each segment's wrapper (.lab-charge-dim) and on Playground's line's <svg>: EnergySurge cancels every
  // animation of the windows and line groups themselves on leaving (CSS transitions included) to start the drain.
  `[data-lab-v3] :is(.lab-charge-dim,[data-v2-line="playground"]>svg){opacity:0;transition:opacity ${LINE_FADE.dur}ms var(--ease-camera-out) ${LINE_FADE.delay}ms}` +
  NIGHT_STATIONS.map(
    (id) =>
      `:is([data-lab-hover="${id}"],[data-lab-selected="${id}"]) [data-lab-v3] :is(.lab-charge-dim[data-zone="${id}"],[data-v2-line="${id}"]>svg){opacity:1;transition:opacity 0s}`,
  ).join("") +
  // M2.3.3: the energy passes behind the hub's glass rings. V2 draws the lines (the `lights` layer) and the spark
  // (EnergySurge's station groups, at ENERGY_BOX) above the whole plate, so Educational's line, which runs under the
  // glass from the A's apex, was painted over both rings. Both are masked by the rings (NIGHT_RING_OCCLUSION, in scene
  // px; the groups' mask placed back at the scene's origin): the plate's own rings show across the energy; elsewhere it
  // is untouched. Not the A's flash, which is the A's own light.
  `[data-lab-v3] [data-layer="lights"]{${RING_MASK}mask-size:100% 100%;-webkit-mask-size:100% 100%}` +
  `[data-lab-v3] .lab-surge>[data-surge]{${RING_MASK}mask-size:${su(SCENE.width)} ${su(SCENE.height)};-webkit-mask-size:${su(SCENE.width)} ${su(SCENE.height)};` +
  `mask-position:${su(-ENERGY_BOX.x)} ${su(-ENERGY_BOX.y)};-webkit-mask-position:${su(-ENERGY_BOX.x)} ${su(-ENERGY_BOX.y)}}` +
  // Reduced motion: no energy to wait for; a short cross-fade both ways.
  `@media (prefers-reduced-motion: reduce){${NIGHT_STATIONS.map((id) => `.${powerClass(id)}`).join(",")}{transition-delay:0ms!important;transition-duration:260ms!important}}`;
