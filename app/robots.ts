import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

/**
 * M1.5G: robots.txt (docs/m1.5g/SEO-DEPLOYMENT-READINESS.md §5). A production build with a configured origin allows
 * everything and points to the sitemap. Every other build (`next dev`, previews, a production build before launch)
 * disallows everything, so a preview can't be crawled even if its URL leaks. Fixed at build time, like the rest of the
 * site configuration (lib/site-config.ts).
 */
export default function robots(): MetadataRoute.Robots {
  const site = siteConfig();
  if (!site.indexable || !site.origin) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: new URL("/sitemap.xml", site.origin).href,
  };
}
