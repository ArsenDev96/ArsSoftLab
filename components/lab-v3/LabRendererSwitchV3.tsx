"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { NIGHT_STILL_QUERY, V3_LAYOUT_COOKIE, type V3Layout } from "./mobile-night";

/**
 * M2.4B (`/lab-v3` only): V2's LabRendererSwitch (components/lab/LabRendererSwitch.tsx) for V3. Mounts exactly one
 * renderer: the night still view where NIGHT_STILL_QUERY matches (portrait and near-square screens, as V2, and also
 * landscape phones), the scene (Cinematic or Night Lite) everywhere else. The other one is never mounted.
 *
 * The server renders its guess (app/lab-v3/page.tsx) and leaves the scene out when it guesses the still view; the
 * media query then decides. If the scene is needed and missing, the cookie is updated and the page re-rendered on the
 * server (router.refresh(): the lab's state and the URL are kept). V3's own cookie (V3_LAYOUT_COOKIE, path=/lab-v3),
 * so V2's `lab-layout` is never written from here.
 */
function subscribe(onChange: () => void) {
  const mq = window.matchMedia(NIGHT_STILL_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const stillNow = () => window.matchMedia(NIGHT_STILL_QUERY).matches;

export function LabRendererSwitchV3({ serverStill, scene, still }: { serverStill: boolean; scene: ReactNode | null; still: ReactNode }) {
  const stillView = useSyncExternalStore(subscribe, stillNow, () => serverStill);
  const router = useRouter();
  const sceneMissing = !stillView && scene == null;

  useEffect(() => {
    const layout: V3Layout = stillView ? "still" : "scene";
    if (!document.cookie.split("; ").includes(`${V3_LAYOUT_COOKIE}=${layout}`)) {
      const secure = window.location.protocol === "https:" ? "; secure" : "";
      document.cookie = `${V3_LAYOUT_COOKIE}=${layout}; path=/lab-v3; max-age=31536000; samesite=lax${secure}`;
    }
    if (sceneMissing) router.refresh();
  }, [stillView, sceneMissing, router]);

  return stillView || scene == null ? still : scene;
}
