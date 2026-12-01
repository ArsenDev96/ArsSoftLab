import { resolveSiteConfig, type SiteConfig } from "./site-config";

/**
 * M1.5G: this build's site configuration (lib/site-config.ts). The literal `process.env.NEXT_PUBLIC_…` references are
 * what Next inlines at build time; keep them literal. A misconfiguration stops a production build (next.config.ts), so
 * errors only reach here on `next dev`, where they fail closed (no origin, not indexable) with one warning.
 */
const config: SiteConfig = resolveSiteConfig({
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SITE_ENV: process.env.NEXT_PUBLIC_SITE_ENV,
});

if (config.errors.length) {
  console.warn(`[site] ${config.errors.join(" ")} Canonical URLs are left out and indexing is off.`);
}

export const siteConfig = (): SiteConfig => (config.errors.length ? { ...config, origin: null, indexable: false } : config);
