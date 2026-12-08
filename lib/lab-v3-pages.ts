import { projectsWithPages, type ProjectId } from "@/data/projects";
import { NAV_ITEMS, type NavItem } from "@/data/site";
import { projectPageHref } from "./lab-v2-pages";
import { LAB_HOME, labSearch, type LabLocation } from "./lab-url";

/**
 * M2.1 (Lab V3, experimental): links on `/lab-v3`. As lib/lab-v2-pages.ts does for the homepage, except that the lab is
 * `/lab-v3`, so its Lab and Experience entries stay on the prototype (handled in place by HeaderStationLinks, which
 * compares paths). Project pages are the site's own (`/projects/<slug>`). M2.5: V3's links to them carry `lab=v3`
 * (LAB_ORIGIN_PARAM), and a project page reached that way leads back to `/lab-v3` instead of the homepage, at the
 * project's station (components/project/ProjectDetail.tsx). Without it, a project page is unchanged.
 *
 * Nothing in production navigation links here (docs/m2.1/work/night-prototype/NOTES.md).
 */
export const LAB_V3_PATH = "/lab-v3";

/** M2.5: the query parameter that marks a project page as reached from Lab V3 (`lab=v3`). */
export const LAB_ORIGIN_PARAM = "lab";

/** Whether a project page's query says the visitor came from Lab V3. */
export function fromLabV3(query: Record<string, string | string[] | undefined>): boolean {
  const v = query[LAB_ORIGIN_PARAM];
  return (Array.isArray(v) ? v[0] : v) === "v3";
}

/** A view query (render, floor) with the Lab V3 origin added: for links to project pages. */
export function withLabV3Origin(view: string): string {
  const q = new URLSearchParams(view);
  q.set(LAB_ORIGIN_PARAM, "v3");
  return q.toString();
}

/** "Open project" destinations on `/lab-v3`: the project pages, marked as reached from Lab V3. */
export function labV3ProjectPages(view: string): Partial<Record<ProjectId, string>> {
  return Object.fromEntries(projectsWithPages().map((p) => [p.id, projectPageHref(p.slug, withLabV3Origin(view))]));
}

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
