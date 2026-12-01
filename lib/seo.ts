import type { Metadata } from "next";
import { SITE_SEO, SOCIAL_IMAGE } from "@/data/seo";
import { PROFILES } from "@/data/site";
import { siteConfig } from "./site";

/**
 * M1.5G: the site's metadata (docs/m1.5g/SEO-DEPLOYMENT-READINESS.md §2, §4–§5).
 *
 * rootMetadata (app/layout.tsx): what every route shares, including the 404s. That covers metadataBase (only with a
 * configured origin), the title template, author, and robots: `noindex, nofollow` on every build but the launched
 * production one, which emits no robots tag (indexable is the default).
 *
 * pageMetadata (each public page): its canonical URL, Open Graph and Twitter card. Next merges metadata shallowly, so a
 * page that sets `openGraph` must set all of it; this builds it whole. URL fields are emitted only when an origin is
 * configured: a relative URL without metadataBase would otherwise resolve against localhost.
 *
 * The canonical URL never carries a query string. `/?station=…&project=…` and a project page's view parameters
 * (`?station=…&project=…&render=…`) are views of the same page, not separate pages.
 *
 * M1.5H: every public page shares one social image (data/seo.ts SOCIAL_IMAGE), as `og:image` and `twitter:image` with a
 * `summary_large_image` card. Like the canonical URL, it is emitted only with a configured origin, so metadataBase
 * makes it absolute and it can never point to localhost. Without one, the card stays `summary` with no image.
 */

export function rootMetadata(): Metadata {
  const site = siteConfig();
  return {
    ...(site.origin ? { metadataBase: site.origin } : null),
    title: { default: SITE_SEO.homeTitle, template: `%s | ${SITE_SEO.name}` },
    description: SITE_SEO.homeDescription,
    applicationName: SITE_SEO.name,
    authors: [{ name: SITE_SEO.author, url: PROFILES.github }],
    creator: SITE_SEO.author,
    // Indexable is the default, so a production build emits no robots tag: a 404 then carries only Next's own
    // `noindex`, not a contradictory `index, follow` beside it.
    ...(site.indexable ? null : { robots: { index: false, follow: false } }),
  };
}

export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
}: {
  /** The page's title; suffixed with "| ArsSoftLab" unless `absoluteTitle`. */
  title: string;
  description: string;
  /** The page's own path, without a query string. */
  path: string;
  absoluteTitle?: boolean;
}): Metadata {
  const site = siteConfig();
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_SEO.name}`;
  const image = { url: SOCIAL_IMAGE.path, alt: SOCIAL_IMAGE.alt };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    ...(site.origin ? { alternates: { canonical: path } } : null),
    openGraph: {
      type: "website",
      siteName: SITE_SEO.name,
      locale: SITE_SEO.locale,
      title: fullTitle,
      description,
      ...(site.origin
        ? { url: path, images: [{ ...image, width: SOCIAL_IMAGE.width, height: SOCIAL_IMAGE.height, type: SOCIAL_IMAGE.type }] }
        : null),
    },
    twitter: site.origin
      ? { card: "summary_large_image", title: fullTitle, description, images: [image] }
      : { card: "summary", title: fullTitle, description },
  };
}
