"use client";

import { useEffect } from "react";
import { LAB_HOME, labSearch, locationFromSearch } from "@/lib/lab-url";
import { useLabState } from "./LabState";

/**
 * Marks the headers whose links are handled in place: the desktop SiteHeader's wrapper in app/page.tsx and (M1.5E)
 * LabCompactHeader.
 */
const HEADER_STATION_LINKS = "data-lab-header-stations";

/**
 * M1.4P (the lab, `/`): a plain click on a header link to a station of this page (`/?station=…`, labV2Nav) selects that
 * station through the lab's own state, as a station title does. M1.5E: a plain click on a link to this page with no
 * station (Lab, the brand; same view parameters) returns to the lab the same way, as Back to Lab does, instead of a
 * router navigation to the same page, which would change the URL but leave the station selected. In-page anchors
 * (`#lab-stations`, `#station-experience`, `#lab-intro`) are left to the browser and the dock (MobileLab): they resolve
 * against the current URL, so they would otherwise read as the selected station. No second state and no router
 * navigation: LabState pushes the history entry (`?station=…`) and follows Back / Forward, so the panel, the URL and
 * history behave exactly as for an in-scene selection. Nothing is followed, so nothing scrolls.
 *
 * Capture phase on the document, as the mobile dock's anchor handling (MobileLab): it runs before next/link's own
 * click handler, which then sees the event handled and does nothing. Modified clicks (new tab or window), other
 * buttons and links elsewhere on the page are left alone. Only links inside [data-lab-header-stations] are handled.
 */
export function HeaderStationLinks() {
  const { selectStation, backToLab } = useLabState();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || !link.closest(`[${HEADER_STATION_LINKS}]`)) return;
      if (link.target && link.target !== "_self") return;
      if (link.getAttribute("href")?.startsWith("#")) return;
      const url = new URL(link.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || url.hash) return;
      const { station, project } = locationFromSearch(url.search);
      if (station) {
        e.preventDefault();
        selectStation(station, project);
        return;
      }
      // The lab itself, in the same view (Lite stays Lite): back to the lab, or nothing to do if already there.
      if (labSearch(LAB_HOME, url.search) !== labSearch(LAB_HOME, window.location.search)) return;
      e.preventDefault();
      backToLab(); // nothing happens if no station is selected (LabState's "back")
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [selectStation, backToLab]);

  return null;
}
