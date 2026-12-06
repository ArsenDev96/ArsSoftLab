import { NAV_ITEMS, type NavItem } from "@/data/site";
import { LAB_HOME, labSearch, type LabLocation } from "./lab-url";

/**
 * M2.1 (Lab V3, experimental): links on `/lab-v3`. As lib/lab-v2-pages.ts does for the homepage, except that the lab is
 * `/lab-v3`, so its Lab and Experience entries stay on the prototype (handled in place by HeaderStationLinks, which
 * compares paths). Project pages are the site's own (`/projects/<slug>`, unchanged), so "Open project" leaves the
 * prototype, and a project page's way back leads to the homepage.
 *
 * Nothing in production navigation links here (docs/m2.1/work/night-prototype/NOTES.md).
 */
export const LAB_V3_PATH = "/lab-v3";

export function labV3Href(loc: LabLocation, view: string): string {
  return LAB_V3_PATH + labSearch(loc, view);
}

/** The desktop header's navigation on `/lab-v3` (labV2Nav's, on this route). */
export function labV3Nav(view: string): NavItem[] {
  const home = labV3Href(LAB_HOME, view);
  const experience = labV3Href({ station: "experience", project: null }, view);
  return NAV_ITEMS.map((item) =>
    item.icon === "experience" ? { ...item, href: experience } : item.icon === "home" ? { ...item, href: home } : item,
  );
}

/** The compact header's navigation on `/lab-v3` (labCompactNav's, on this route). */
export function labV3CompactNav(view: string): NavItem[] {
  const home = labV3Href(LAB_HOME, view);
  return NAV_ITEMS.map((item) => (item.icon === "home" ? { ...item, href: home } : item));
}
