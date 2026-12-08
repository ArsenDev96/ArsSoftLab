import type { ZoneId } from "@/data/zones";
import type { SceneRect } from "@/lib/scene";
import { NightStationView } from "./NightStationView";
import MANIFEST from "./night-lite-manifest.json";

const STATIONS: readonly ZoneId[] = ["engineering", "educational", "playground", "creative", "experience"];

/**
 * M2.4B (`/lab-v3`, the night still view): V2's MobileStationScene for V3. Server side only to read the sprites' boxes
 * from the Night Lite manifest (the mobile derivatives keep the masters' boxes), so the manifest never reaches the
 * browser.
 */
export function NightStationScene() {
  const sprites = Object.fromEntries(
    STATIONS.map((id) => [id, (MANIFEST.assets as Record<string, { box?: SceneRect }>)[`on-${id}.webp`].box as SceneRect]),
  ) as Record<ZoneId, SceneRect>;
  return <NightStationView sprites={sprites} />;
}
