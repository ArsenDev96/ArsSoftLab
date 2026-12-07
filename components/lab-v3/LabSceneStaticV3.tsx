import type { ZoneId } from "@/data/zones";
import { SCENE, u, type SceneRect } from "@/lib/scene";
import { CREATIVE_HOTSPOT_V2 } from "@/components/lab/CreativeLift";
import { EDUCATIONAL_HOTSPOT_V2 } from "@/components/lab/EducationalLift";
import { ENGINEERING_HOTSPOT_V2 } from "@/components/lab/EngineeringLift";
import { EXPERIENCE_HOTSPOT_V2 } from "@/components/lab/ExperienceLift";
import { FocusVignette } from "@/components/lab/LabCamera";
import { LabStations } from "@/components/lab/LabStations";
import { PLAYGROUND_HOTSPOT_V2 } from "@/components/lab/playground-sign-v2";
import type { HotspotShape } from "@/components/lab/scene-layout";
import { SceneLayer } from "@/components/lab/SceneLayer";
import { STATION_BRIDGES_V2 } from "@/components/lab/station-bridges-v2";
import MANIFEST from "./night-lite-manifest.json";

/**
 * M2.4A (Lab V3, `/lab-v3?render=lite`): Night Lite, V3's own Static Lite.
 *
 * V2's Static Lite (components/lab/LabSceneStatic.tsx) for V3's night scene, with V3's own images and manifest; V2's
 * renderer, images and manifest are not touched. The resting scene is one image, and each station's powered state one
 * small sprite: only the pixels its power changes, cropped to their box. They are captured from V3 Cinematic itself
 * (scripts/v3-night-lite/: the production build, reduced motion, every loop held), so they are the approved night
 * scene: its sky and room light, the stations' ambient state, the hub with its rings and without the stray dot,
 * Educational's stone and narrow line, and each station's powered light with its golden connection. The plate plus a
 * sprite gives V3's powered frame exactly; `node scripts/v3-night-lite/check.mjs` reports when they are stale.
 *
 * As in V2's: everything interactive stays live HTML on top, unchanged (the hit regions at their rest outlines, as
 * nothing lifts; bridges, labels, chips, keyboard, the hero and the URL). A sprite shows while its station is hovered,
 * focused or selected, at once. The focus vignette marks a selection. No camera move, lift, spark or animated light.
 */
const STATIC = "/scene/v3/night-lite";
const STATIONS: readonly ZoneId[] = ["engineering", "educational", "playground", "creative", "experience"];

/** Each sprite's box in scene px, as built. */
const POWER = Object.fromEntries(
  STATIONS.map((id) => [id, (MANIFEST.assets as Record<string, { box?: SceneRect }>)[`on-${id}.webp`].box as SceneRect]),
) as Record<ZoneId, SceneRect>;

/** The rest outline only, as nothing lifts. */
const rest = ({ rest }: HotspotShape): HotspotShape => ({ rest, raised: rest });
const HOTSPOTS: Record<ZoneId, HotspotShape> = {
  engineering: rest(ENGINEERING_HOTSPOT_V2),
  educational: rest(EDUCATIONAL_HOTSPOT_V2),
  playground: rest(PLAYGROUND_HOTSPOT_V2),
  creative: rest(CREATIVE_HOTSPOT_V2),
  experience: rest(EXPERIENCE_HOTSPOT_V2),
};

const STATIC_CSS =
  // On while hovered, focused or selected (LabState's per-station numbers), with no transition.
  ".lab-static-power{opacity:max(var(--zone-hover),var(--zone-selected))}" +
  // Immediate feedback: no fades in the stage (vignette, labels, titles, icons, chips).
  '[data-lite-renderer="static"] :is(.lab-focus-vignette,.lab-station,.lab-station-title,.lab-station-icon,.lab-chip){transition:none!important}';

export function LabSceneStaticV3() {
  return (
    <div
      data-lab-render="lite"
      data-lite-renderer="static"
      data-lab-v3-lite=""
      className="absolute overflow-hidden"
      style={{
        ["--u" as string]: "var(--su)",
        // Centred by layout, as V2's: with an odd height (941) a translate(-50%) would draw the plate half a pixel off.
        left: `calc(50% - var(--su) * ${SCENE.width / 2})`,
        top: `calc(50% - var(--su) * ${SCENE.height / 2})`,
        width: `calc(var(--su) * ${SCENE.width})`,
        height: `calc(var(--su) * ${SCENE.height})`,
      }}
    >
      <style>{STATIC_CSS}</style>
      {/* eslint-disable-next-line @next/next/no-img-element -- the flattened scene at its own geometry */}
      <img
        src={`${STATIC}/plate.webp`}
        alt="A cinematic stone laboratory at night: moonlit snow-capped mountains under a deep sapphire sky through tall arched windows, warm lanterns, five stone platforms arranged around a softly glowing A monogram."
        width={SCENE.width}
        height={SCENE.height}
        fetchPriority="high"
        draggable={false}
        className="absolute inset-0 h-full w-full max-w-none select-none"
      />
      {STATIONS.map((id) => {
        const b = POWER[id];
        return (
          // eslint-disable-next-line @next/next/no-img-element -- a station's powered pixels, placed in scene px
          <img
            key={id}
            src={`${STATIC}/on-${id}.webp`}
            alt=""
            aria-hidden="true"
            width={b.w}
            height={b.h}
            draggable={false}
            data-zone={id}
            data-static-power={id}
            className="lab-static-power pointer-events-none absolute max-w-none select-none"
            style={{ left: u(b.x), top: u(b.y), width: u(b.w), height: u(b.h) }}
          />
        );
      })}
      <FocusVignette />
      <SceneLayer name="stations" depth={0.5} className="z-10">
        <LabStations hideIcons={["playground"]} hotspots={HOTSPOTS} bridges={STATION_BRIDGES_V2} stillLabels={STATIONS} />
      </SceneLayer>
    </div>
  );
}
