import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { projectsWithPages } from "./data/projects";
import { describeSiteConfig, resolveSiteConfig } from "./lib/site-config";

/**
 * M1.5G.1: the project pages that exist, as a path pattern (`sqlorbit|tablerefresh|…`), so only their old URLs
 * redirect and any other `/lab-v2/projects/<slug>` (Koreez, unknown) stays a direct 404 instead of a redirect to one.
 * From the same data as the pages, the links and the sitemap.
 */
function projectSlugPattern(): string {
  const slugs = projectsWithPages().map((p) => p.slug);
  for (const s of slugs) if (!/^[a-z0-9-]+$/.test(s)) throw new Error(`Project slug "${s}" can't be used in a redirect pattern.`);
  return slugs.join("|");
}

export default function config(phase: string): NextConfig {
  // M1.5G: the public origin and the indexing stage (lib/site-config.ts), fixed at `next build`. A production build
  // stops on a misconfiguration (an invalid NEXT_PUBLIC_SITE_URL, an unknown NEXT_PUBLIC_SITE_ENV, or production
  // without an origin), so a launch can never fall back to localhost or a preview host for its canonical URLs.
  // docs/m1.5g/SEO-DEPLOYMENT-READINESS.md §3
  const site = resolveSiteConfig({ ...process.env, NODE_ENV: phase === PHASE_PRODUCTION_BUILD ? "production" : process.env.NODE_ENV });
  if (phase === PHASE_PRODUCTION_BUILD) {
    if (site.errors.length) throw new Error(`Site configuration: ${site.errors.join(" ")} (docs/m1.5g/SEO-DEPLOYMENT-READINESS.md §3)`);
    console.log(`Site configuration: ${describeSiteConfig(site)}`);
  }
  const launch = site.stage === "production" && site.indexable;

  return {
    reactStrictMode: true,
    // A separate build directory lets an experimental build (M1.3H:
    // NEXT_PUBLIC_PLAYGROUND_LAYERED=on) be served next to the default one.
    distDir: process.env.NEXT_DIST_DIR || ".next",
    // M1.5E: the lab developed as `/lab-v2` is the homepage `/`. `/lab-v2` stays a compatibility redirect: Next passes the
    // query through unchanged (`/lab-v2?station=engineering&project=sqlorbit` -> `/?station=engineering&project=sqlorbit`),
    // and browsers keep a `#fragment`. docs/m1.5e/HOMEPAGE-MIGRATION.md
    // M1.5G.1: the project pages moved from `/lab-v2/projects/<slug>` to `/projects/<slug>`. Each old URL redirects in
    // one hop, query kept (`?render=lite`, `?station=…`), to the new one; only the six real slugs (projectSlugPattern).
    // M1.5G: both redirects are temporary (307) in development and previews, so no browser caches them, and permanent
    // (308) only in the launched production build (NEXT_PUBLIC_SITE_ENV=production with its origin): the switch to 308
    // is part of the launch, not a separate edit. docs/m1.5g/SEO-DEPLOYMENT-READINESS.md §9
    async redirects() {
      return [
        { source: "/lab-v2", destination: "/", permanent: launch },
        { source: `/lab-v2/projects/:slug(${projectSlugPattern()})`, destination: "/projects/:slug", permanent: launch },
      ];
    },
    async headers() {
      if (process.env.NODE_ENV !== "production") return [];
      return [
        // M1.4R: Cinematic scene artwork may be reused from the browser cache for a day instead of being
        // revalidated on every visit. Safe only while a changed image gets a new path and files under
        // public/scene/v2 are never overwritten in place (docs/m1.4l/SCENE-CACHE-PROTOTYPE.md). Static Lite
        // (public/scene/static-lite, re-baked in place) and every other path keep Next's default.
        // Production only: `next dev` keeps the default, so artwork rewritten during iteration shows on reload.
        {
          source: "/scene/v2/:path*",
          headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
        },
        // M1.5G: a production build that isn't the launched site (a preview) asks search engines not to index any
        // response, images and other files included, on top of the pages' robots meta and robots.txt.
        ...(launch ? [] : [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]),
        // M2.1: the Lab V3 night prototype is never indexed, the launched build included (its page also says so in its
        // robots meta). Last, so nothing above can replace it. docs/m2.1/work/night-prototype/NOTES.md
        // M2.4B: Lab V3 asks for the viewport's size (Chromium's Sec-CH-Viewport-Width/-Height), so a first visit is
        // served the renderer that fits it (app/lab-v3/page.tsx, guessStillView): the night still view, or the scene.
        // Critical-CH: a browser that didn't send them retries the navigation once with them. `/lab-v3` only.
        {
          source: "/lab-v3",
          headers: [
            { key: "X-Robots-Tag", value: "noindex, nofollow" },
            { key: "Accept-CH", value: "Sec-CH-Viewport-Width, Sec-CH-Viewport-Height" },
            { key: "Critical-CH", value: "Sec-CH-Viewport-Width, Sec-CH-Viewport-Height" },
          ],
        },
      ];
    },
  };
}
