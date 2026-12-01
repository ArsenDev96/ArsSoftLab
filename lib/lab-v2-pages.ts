import { projectsWithPages, type ProjectId } from "@/data/projects";
import { NAV_ITEMS, type NavItem } from "@/data/site";
import { LAB_HOME, labSearch, type LabLocation } from "./lab-url";

/**
 * M1.4L.2: links between the lab and its project pages. Pure functions, used on the server. M1.5E: the lab, developed
 * as `/lab-v2`, is now the homepage `/` (`/lab-v2` redirects there, next.config.ts). M1.5G.1: the project pages are at
 * `/projects/[slug]`; the old `/lab-v2/projects/[slug]` redirects there (next.config.ts). Every project link, canonical
 * URL and sitemap entry comes from projectPath. The `labV2…` names are kept from M1.4L.2.
 *
 * The lab's view parameters travel with the visitor: `render=lite` (M1.4K.5B)
 * and an explicit `floor` (M1.4K.10) go to the project page and come back to
 * the lab with it. Only known values are kept; station and project are the
 * lab's own and are set by the link itself.
 */

/** M1.5E: the lab's route (was `/lab-v2`, LAB_V2_PATH). */
export const LAB_PATH = "/";
/** M1.5G.1: the project pages' public route (was `/lab-v2/projects`). */
export const PROJECTS_PATH = "/projects";

/** A project page's canonical path, without query: `/projects/<slug>`. */
export const projectPath = (slug: string): string => `${PROJECTS_PATH}/${slug}`;

type Query = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** The lab's view parameters from a page's query, as a search string without "?" ("" if none). */
export function labViewQuery(query: Query): string {
  const q = new URLSearchParams();
  if (first(query.render) === "lite") q.set("render", "lite");
  const floor = first(query.floor);
  if (floor === "approved" || floor === "original") q.set("floor", floor);
  return q.toString();
}

/** The lab at `loc` (station first, then project), with the view parameters kept. */
export function labV2Href(loc: LabLocation, view: string): string {
  return LAB_PATH + labSearch(loc, view);
}

/** M1.5E: the lab with no station selected, view parameters kept (`/`, `/?render=lite`). */
export function labHomeHref(view: string): string {
  return labV2Href(LAB_HOME, view);
}

/**
 * M1.4P: the desktop header's navigation on the lab itself. As the site's (NAV_ITEMS), except that Experience is the
 * Experience station's deep link (`/?station=experience`, view parameters kept) instead of the in-scene anchor
 * `#station-experience`, which only pointed at the label and opened nothing. M1.5E: Lab is the lab with its view
 * parameters, so Lite stays Lite. A plain click on either is handled in place by HeaderStationLinks (selects the
 * station, or returns to the lab, through the lab's own state); a new tab, or a click before hydration, follows the
 * link.
 */
export function labV2Nav(view: string): NavItem[] {
  const experience = labV2ExperienceHref(view);
  const home = labHomeHref(view);
  return NAV_ITEMS.map((item) =>
    item.icon === "experience" ? { ...item, href: experience } : item.icon === "home" ? { ...item, href: home } : item,
  );
}

/**
 * M1.5E: the compact header's navigation on the lab (narrow and portrait screens). The site's, with Lab as in
 * labV2Nav; Experience stays the in-scene anchor, which the station dock turns into opening the station (MobileLab).
 */
export function labCompactNav(view: string): NavItem[] {
  const home = labHomeHref(view);
  return NAV_ITEMS.map((item) => (item.icon === "home" ? { ...item, href: home } : item));
}

/** The header's Experience destination on the lab: the Experience station's deep link, view parameters kept (M1.4P). */
export function labV2ExperienceHref(view: string): string {
  return labV2Href({ station: "experience", project: null }, view);
}

/** A project page, with the view parameters kept. */
export function projectPageHref(slug: string, view: string): string {
  return `${projectPath(slug)}${view ? `?${view}` : ""}`;
}

/** "Open project" destinations on the lab: only projects that have a page. */
export function labV2ProjectPages(view: string): Partial<Record<ProjectId, string>> {
  return Object.fromEntries(projectsWithPages().map((p) => [p.id, projectPageHref(p.slug, view)]));
}
