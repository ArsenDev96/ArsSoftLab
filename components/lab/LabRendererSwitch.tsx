"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { LAB_LAYOUT_COOKIE, type LabLayout } from "./lab-layout";
import { STATION_MODE_QUERY } from "./MobileLab";

/**
 * M1.4V (the lab, `/`; developed as `/lab-v2`): mounts exactly one renderer. In station mode (portrait and near-square
 * screens, the dock's own media query) it is `station`, the mobile station view; otherwise `scene`, the approved
 * Cinematic or Static Lite scene. The other one is never mounted, so its images, animations and loops don't exist.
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
      // M1.5G.1: `Secure` whenever the page is served over HTTPS (production), so the cookie is never sent over plain
      // HTTP. Left off on `http://localhost`, where a Secure cookie written by the page would be refused in some
      // browsers. Value, path, lifetime and SameSite are unchanged.
      const secure = window.location.protocol === "https:" ? "; secure" : "";
      document.cookie = `${LAB_LAYOUT_COOKIE}=${layout}; path=/; max-age=31536000; samesite=lax${secure}`;
      // M1.5E: the lab moved from `/lab-v2` to `/`, and so did the cookie. A browser that visited `/lab-v2` before
      // keeps that one at path=/lab-v2, which `/` never receives (or sees here); expire it whenever this one is
      // written, so the two never coexist for long. docs/m1.5e/HOMEPAGE-MIGRATION.md
      document.cookie = `${LAB_LAYOUT_COOKIE}=; path=/lab-v2; max-age=0; samesite=lax`;
    }
    if (sceneMissing) router.refresh();
  }, [stationMode, sceneMissing, router]);

  return stationMode || scene == null ? station : scene;
}
