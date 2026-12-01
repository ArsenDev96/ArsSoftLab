import type { ProjectId } from "./projects";

/**
 * M1.5G: what search results and link previews say about the site and each project page. Every claim is taken from
 * content already approved in this repository: the About text (data/site.ts ABOUT) and each project's own summary,
 * status, platforms and overview (data/projects.ts). No release status, adoption or achievement beyond those.
 * Titles are followed by "| ArsSoftLab" (lib/seo.ts); descriptions stay under about 160 characters.
 */

export const SITE_SEO = {
  /** The site's name, in titles and Open Graph's site_name. */
  name: "ArsSoftLab",
  author: "Arsen Manukyan",
  /** The homepage's full title (not suffixed). */
  homeTitle: "Arsen Manukyan — Software Engineer | ArsSoftLab",
  homeDescription:
    "Explore the projects and experiments of Arsen Manukyan, a full-stack software engineer building developer tools, educational platforms and interactive products.",
  locale: "en_US",
} as const;

/**
 * M1.5H: the social-sharing image, the same on every public page: candidate B (Editorial), approved by the owner and
 * installed unmodified (docs/m1.5h/SOCIAL-PREVIEW-DESIGN.md). Served by the site itself from public/. Platforms cache
 * previews by URL, so a replacement image gets a new file name rather than overwriting this one.
 */
export const SOCIAL_IMAGE = {
  path: "/social/arssoftlab-og-1200x630.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "ArsSoftLab — Arsen Manukyan, Software Engineer. An illustrated laboratory of project stations around a central hub.",
} as const;

/**
 * One entry per project with a page (data/projects.ts `projectsWithPages()`); seo.test in docs/m1.5g/scripts checks
 * that every such project has one. Koreez has no page and no entry.
 */
export const PROJECT_SEO: Partial<Record<ProjectId, { title: string; description: string }>> = {
  sqlorbit: {
    title: "SQLOrbit — SQL query diagnostics for Node.js",
    // summary, tagline ("Framework-independent"), status "In development".
    description:
      "SQLOrbit is a framework-independent Node.js developer tool, in development, for finding slow, repeated and N+1 SQL queries. A project by Arsen Manukyan.",
  },
  tablerefresh: {
    title: "TableRefresh — TablePress sync for WordPress",
    // summary; status "Published", milestone "Version 1.0.1 on WordPress.org".
    description:
      "TableRefresh is a WordPress plugin, published on WordPress.org, that keeps TablePress tables in sync with CSV files and Google Sheets. By Arsen Manukyan.",
  },
  arimap: {
    title: "AriMap — Interactive geography-learning game",
    // summary; platforms Android and Web; status "In development"; overview (maps, countries, neighbors, challenges).
    description:
      "AriMap is a geography-learning game in development for Android and the web: explore maps, find countries and their neighbors, and test what you remember.",
  },
  armat: {
    title: "Armat — Armenian culture in three languages",
    // tagline; summary; overview (Eastern Armenian, Western Armenian and English); status "Public website".
    description:
      "Armat is a multilingual educational website about Armenian history, literature, culture and places, in Eastern Armenian, Western Armenian and English.",
  },
  aziz: {
    title: "AZIZ — Three party games on one phone",
    // tagline; overview (three games, a single phone, Armenian and English); status "Available on Google Play".
    description:
      "AZIZ is a collection of three party games played together on a single phone, in Armenian and English. Available on Google Play for Android.",
  },
  wallpapers: {
    title: "Wallpapers — Message-led phone wallpapers",
    // summary; overview (phone wallpapers, each built around a short message); status "In design".
    description:
      "Wallpapers is a collection of phone wallpapers in design, each one built around a short message. A creative project by Arsen Manukyan.",
  },
};
