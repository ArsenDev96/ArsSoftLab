"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { LAB_LAYOUT_COOKIE, type LabLayout } from "./lab-layout";
import { STATION_MODE_QUERY } from "./MobileLab";

/**
 * M1.4V (`/lab-v2` only): mounts exactly one renderer. In station mode (portrait and near-square screens, the dock's
 * own media query) it is `station`, the mobile station view; otherwise `scene`, the approved Cinematic or Static Lite
 * scene. The other one is never mounted, so its images, animations and loops don't exist.
 *
 * The server renders its guess (`serverStationMode`, see lab-layout.ts); hydration keeps it, then the media query
 * decides, and keeps deciding when the screen turns or the window is resized. The server leaves `scene` out when it
 * guesses station mode, so that response references none of the scene's artwork. If the scene is then needed (a
 * landscape phone's first visit, or turning to landscape later), the cookie is updated and the page re-rendered on
 * the server (router.refresh(): the lab's state and the URL are kept), and the station view shows meanwhile.
 */
function subscribe(onChange: () => void) {
  const mq = window.matchMedia(STATION_MODE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const stationModeNow = () => window.matchMedia(STATION_MODE_QUERY).matches;

export function LabRendererSwitch({
  serverStationMode,
  scene,
  station,
}: {
  serverStationMode: boolean;
  scene: ReactNode | null;
  station: ReactNode;
}) {
  const stationMode = useSyncExternalStore(subscribe, stationModeNow, () => serverStationMode);
  const router = useRouter();
  const sceneMissing = !stationMode && scene == null;

  useEffect(() => {
    const layout: LabLayout = stationMode ? "station" : "scene";
    if (!document.cookie.split("; ").includes(`${LAB_LAYOUT_COOKIE}=${layout}`)) {
      document.cookie = `${LAB_LAYOUT_COOKIE}=${layout}; path=/lab-v2; max-age=31536000; samesite=lax`;
    }
    if (sceneMissing) router.refresh();
  }, [stationMode, sceneMissing, router]);

  return stationMode || scene == null ? station : scene;
}
