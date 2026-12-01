import type { MetadataRoute } from "next";
import { projectsWithPages } from "@/data/projects";
import { projectPath } from "@/lib/lab-v2-pages";
import { siteConfig } from "@/lib/site";

/**
 * M1.5G: sitemap.xml (docs/m1.5g/SEO-DEPLOYMENT-READINESS.md §5). The homepage and the project pages that exist
 * (data/projects.ts `projectsWithPages()`: six today, no Koreez), at their canonical `/projects/<slug>` URLs. Left out:
 * the `/lab-v2` and `/lab-v2/projects/<slug>` redirects, view parameters (`?station=…`), unknown slugs and anything
 * not served as a page.
 *
 * No `lastModified`, `changeFrequency` or `priority`: the repository records no publication dates, and a made-up date
 * is worse than none. Empty unless this is an indexable production build, so a preview never lists itself.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteConfig();
  if (!site.indexable || !site.origin) return [];
  const origin = site.origin;
  // The homepage as its canonical tag writes it: the bare origin (Next drops the trailing slash there).
  return [
    { url: origin.origin },
    ...projectsWithPages().map((p) => ({ url: new URL(projectPath(p.slug), origin).href })),
  ];
}
