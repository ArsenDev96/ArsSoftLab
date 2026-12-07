import type { ReactNode } from "react";
import { preload } from "react-dom";
import { ChargeLines } from "@/components/lab/ChargeLine";
import { CREATIVE_HOTSPOT_V2 } from "@/components/lab/CreativeLift";
import { EDUCATIONAL_HOTSPOT_V2 } from "@/components/lab/EducationalLift";
import { ENGINEERING_HOTSPOT_V2 } from "@/components/lab/EngineeringLift";
import { EnergySurge } from "@/components/lab/EnergySurge";
import { EXPERIENCE_HOTSPOT_V2 } from "@/components/lab/ExperienceLift";
import { FocusVignette, LabCamera } from "@/components/lab/LabCamera";
import { LabStations } from "@/components/lab/LabStations";
import { PlateGate } from "@/components/lab/PlateGate";
import { PLAYGROUND_HOTSPOT_V2 } from "@/components/lab/playground-sign-v2";
import { SCENE_IMAGE_CSS } from "@/components/lab/SceneImage";
import { SceneLayer } from "@/components/lab/SceneLayer";
import { STATION_BRIDGES_V2 } from "@/components/lab/station-bridges-v2";
import { SCENE } from "@/lib/scene";
import { NIGHT_CSS, NIGHT_ENVIRONMENT, NIGHT_RING_FRONT, NIGHT_RING_OCCLUSION, NIGHT_STATIONS, powerClass } from "./night";
import { SceneV3 } from "./SceneV3";

/**
 * M2.1 (Lab V3, /lab-v3 only): the cinematic laboratory at night.
 *
 * The same stage as the homepage's (LabScene variant "v2": camera, hotspots, labels, connections, energy timing, lifts
 * and selection), composed here so that no V2 file changes. M2.2: the scene is SceneV3 (V2's layers over the night
 * environment only, with V3's lighting elements), lit by NIGHT_CSS. Cinematic only: for `?render=lite` the page shows
 * V3's Night Lite (LabSceneStaticV3, M2.4A), captured from this scene.
 *
 * Each station's numbers (night.ts) are carried by a box-less wrapper around the scene, so every V3 element of it can
 * follow; the energy and labels, above the scene, are outside them.
 */

function PowerNumbers({ children }: { children: ReactNode }) {
  return NIGHT_STATIONS.reduceRight<ReactNode>(
    (inner, id) => (
      <div className={`${powerClass(id)} contents`}>{inner}</div>
    ),
    children,
  );
}

export function LabSceneV3() {
  preload(NIGHT_ENVIRONMENT, { as: "image", type: "image/webp" });
  // M2.3.3: the energy's ring mask, ready before the first hover.
  preload(NIGHT_RING_OCCLUSION, { as: "image", type: "image/webp" });
  return (
    <div
      data-lab-v3=""
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden"
      style={{
        ["--u" as string]: "var(--su)",
        width: `calc(var(--su) * ${SCENE.width})`,
        height: `calc(var(--su) * ${SCENE.height})`,
      }}
    >
      <style>{SCENE_IMAGE_CSS + NIGHT_CSS}</style>
      <LabCamera>
        <SceneLayer name="plate" depth={0} className="lab-plate-gate">
          <PowerNumbers>
            <SceneV3 />
          </PowerNumbers>
        </SceneLayer>
        <SceneLayer name="lights" depth={0.3} className="lab-plate-gate">
          <ChargeLines variant="v2" />
        </SceneLayer>
        <PlateGate svgImages />
        <SceneLayer name="fx" depth={0.4}>
          <EnergySurge variant="v2" />
        </SceneLayer>
        {/* M2.3.5: the hub's glass rings in front of the energy: their front light, added over everything below it. */}
        <SceneLayer name="rings" depth={0} className="lab-plate-gate" style={{ mixBlendMode: "plus-lighter" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, tiny additive layer at scene px */}
          <img
            src={NIGHT_RING_FRONT.src}
            alt=""
            aria-hidden="true"
            draggable={false}
            data-v3-hub-rings=""
            className="pointer-events-none absolute max-w-none select-none"
            style={{
              left: `calc(var(--u) * ${NIGHT_RING_FRONT.x})`,
              top: `calc(var(--u) * ${NIGHT_RING_FRONT.y})`,
              width: `calc(var(--u) * ${NIGHT_RING_FRONT.w})`,
              height: `calc(var(--u) * ${NIGHT_RING_FRONT.h})`,
            }}
          />
        </SceneLayer>
        <FocusVignette />
        <SceneLayer name="stations" depth={0.5} className="z-10">
          <LabStations
            hideIcons={["playground"]}
            hotspots={{ playground: PLAYGROUND_HOTSPOT_V2, engineering: ENGINEERING_HOTSPOT_V2, educational: EDUCATIONAL_HOTSPOT_V2, creative: CREATIVE_HOTSPOT_V2, experience: EXPERIENCE_HOTSPOT_V2 }}
            bridges={STATION_BRIDGES_V2}
            stillLabels={["engineering"]}
          />
        </SceneLayer>
      </LabCamera>
    </div>
  );
}
