import type { ZoneId } from "@/data/zones";
import type { SceneRect } from "@/lib/scene";
import { MobileStationView } from "./MobileStationView";
import MANIFEST from "./static-lite-manifest.json";

const STATIONS: readonly ZoneId[] = ["engineering", "educational", "playground", "creative", "experience"];

/**
 * M1.4V (`/lab-v2`, station mode): the mobile station view. Server side only to read the sprites' boxes from the
 * Static Lite manifest (as LabSceneStatic does), so the manifest itself never reaches the browser.
 */
export function MobileStationScene() {
  const sprites = Object.fromEntries(
    STATIONS.map((id) => [id, (MANIFEST.assets as Record<string, { box?: SceneRect }>)[`on-${id}.webp`].box as SceneRect]),
  ) as Record<ZoneId, SceneRect>;
  return <MobileStationView sprites={sprites} />;
}
