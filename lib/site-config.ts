/**
 * M1.5G: the public site's origin and whether it may be indexed. One place decides both, for metadata (canonical URLs,
 * Open Graph), robots.txt, sitemap.xml and the launch-time redirect (next.config.ts).
 *
 * Two build-time variables (docs/m1.5g/SEO-DEPLOYMENT-READINESS.md §3):
 *   NEXT_PUBLIC_SITE_URL  the production origin, `https://` and nothing after the host: no path, query or fragment.
 *                         Never a local or preview host. Unset until the domain is chosen.
 *   NEXT_PUBLIC_SITE_ENV  `production` only for the launched site; `preview` (or unset) for anything else.
 *
 * Both are `NEXT_PUBLIC_` on purpose, though only server code reads them: Next inlines them at `next build`, into the
 * static routes (robots.txt, sitemap.xml) and the request-time ones (the lab, the project pages) alike, so one build
 * can't disagree with itself. A server-only variable would be frozen in the static routes but re-read by the others
 * at request time. The values are public anyway (they end up in every page's canonical URL).
 *
 * Stages:
 *   development  `next dev`: never indexable.
 *   preview      a production build without NEXT_PUBLIC_SITE_ENV=production: never indexable (noindex everywhere,
 *                robots.txt disallows all, an empty sitemap). Canonical URLs point to NEXT_PUBLIC_SITE_URL if it is set,
 *                and are left out if not.
 *   production   NEXT_PUBLIC_SITE_ENV=production: indexable. NEXT_PUBLIC_SITE_URL is then required, and next.config.ts
 *                fails the build without a valid one, so a launch can never fall back to localhost or a preview host.
 *
 * No path aliases or framework imports: next.config.ts imports this file.
 */

export type SiteStage = "development" | "preview" | "production";

export interface SiteConfig {
  stage: SiteStage;
  /** The canonical origin (no trailing slash in `origin.origin`), or null when none is configured. */
  origin: URL | null;
  /** Whether search engines may index the site: only a production build with a valid origin. */
  indexable: boolean;
  /** Configuration problems. A production build stops on any of them (next.config.ts); elsewhere they fail closed. */
  errors: string[];
}

export interface SiteEnv {
  NODE_ENV?: string;
  NEXT_PUBLIC_SITE_URL?: string;
  NEXT_PUBLIC_SITE_ENV?: string;
}

/** Hosts that can never be the public site: loopback, unspecified, `.localhost` and `.local` names. */
const LOCAL_HOST = /^(?:localhost|.+\.localhost|.+\.local|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[::1?\])$/i;

/** Parses NEXT_PUBLIC_SITE_URL: an `https://` origin, normalized to `scheme://host[:port]` (no trailing slash). */
export function parseSiteUrl(raw: string | undefined): { origin: URL | null; error?: string } {
  const value = raw?.trim();
  if (!value) return { origin: null };
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { origin: null, error: `NEXT_PUBLIC_SITE_URL is not a valid URL: "${value}".` };
  }
  if (url.protocol !== "https:") return { origin: null, error: `NEXT_PUBLIC_SITE_URL must use https: "${value}".` };
  if (url.username || url.password) return { origin: null, error: "NEXT_PUBLIC_SITE_URL must not contain credentials." };
  if (url.pathname !== "/" || url.search || url.hash || value.includes("?") || value.includes("#")) {
    return { origin: null, error: `NEXT_PUBLIC_SITE_URL must be an origin only, with no path, query or fragment: "${value}".` };
  }
  if (LOCAL_HOST.test(url.hostname)) return { origin: null, error: `NEXT_PUBLIC_SITE_URL must be the public host, not "${url.hostname}".` };
  return { origin: new URL(url.origin) };
}

export function resolveSiteConfig(env: SiteEnv): SiteConfig {
  const errors: string[] = [];
  const declared = env.NEXT_PUBLIC_SITE_ENV?.trim().toLowerCase() ?? "";
  if (declared !== "" && declared !== "preview" && declared !== "production") {
    errors.push(`NEXT_PUBLIC_SITE_ENV must be "production", "preview" or unset, not "${env.NEXT_PUBLIC_SITE_ENV}".`);
  }
  const stage: SiteStage = env.NODE_ENV === "development" ? "development" : declared === "production" ? "production" : "preview";
  const { origin, error } = parseSiteUrl(env.NEXT_PUBLIC_SITE_URL);
  if (error) errors.push(error);
  if (stage === "production" && !origin && !error) {
    errors.push("NEXT_PUBLIC_SITE_ENV=production needs NEXT_PUBLIC_SITE_URL, the https origin of the launched site.");
  }
  return { stage, origin, indexable: stage === "production" && origin !== null && errors.length === 0, errors };
}

/** Human-readable summary, logged by `next build`. */
export function describeSiteConfig(c: SiteConfig): string {
  return `stage=${c.stage}, origin=${c.origin ? c.origin.origin : "(none)"}, indexing=${c.indexable ? "on" : "off"}`;
}
