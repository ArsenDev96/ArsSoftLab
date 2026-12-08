"use client";

import { useEffect } from "react";
import { useLabState } from "@/components/lab/LabState";

/**
 * M2.4B (`/lab-v3` only): the header brand (SiteHeader's and LabCompactHeader's, both `href="/"`) returns to V3's own
 * lab in place, as the header's Lab entry does (HeaderStationLinks), instead of leaving the night prototype for the
 * daytime homepage. A plain click only, in a header marked [data-lab-header-stations]: a modified click (new tab or
 * window) still opens `/`. Capture phase, so next/link sees the click handled and does nothing.
 */
export function V3BrandHome() {
  const { backToLab } = useLabState();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.getAttribute("href") !== "/" || !link.closest("[data-lab-header-stations]")) return;
      e.preventDefault();
      backToLab();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [backToLab]);
  return null;
}
