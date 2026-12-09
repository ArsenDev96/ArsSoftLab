import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { userAgent } from "next/server";
import { ExploreCue } from "@/components/lab/ExploreCue";
import { HeaderStationLinks } from "@/components/lab/HeaderStationLinks";
import { LabHero } from "@/components/lab/LabHero";
import { LabStateProvider } from "@/components/lab/LabState";
import { LabCompactHeader, LabStationDock } from "@/components/lab/MobileLab";
import { RenderModeSelector } from "@/components/lab/RenderModeSelector";
import { LabRendererSwitchV3 } from "@/components/lab-v3/LabRendererSwitchV3";
import { LabSceneStaticV3 } from "@/components/lab-v3/LabSceneStaticV3";
import { LabSceneV3 } from "@/components/lab-v3/LabSceneV3";
import { MOBILE_NIGHT_CSS, stillForViewport, V3_LAYOUT_COOKIE } from "@/components/lab-v3/mobile-night";
import { NightStationScene } from "@/components/lab-v3/NightStationScene";
import { V3BrandHome } from "@/components/lab-v3/V3BrandHome";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { PROJECT_PARAM, resolveLabLocation, STATION_PARAM } from "@/lib/lab-url";
import { labViewQuery } from "@/lib/lab-v2-pages";
import { labV3CompactNav, labV3Href, labV3Nav, labV3ProjectPages } from "@/lib/lab-v3-pages";

// M2.1 (Lab V3, experimental): the laboratory at night, beside the homepage (`/`, unchanged). The same page as `/`
// (app/page.tsx: deep links resolved on the server, the mobile station view, About, the header) over LabSceneV3.
// Never indexed: `noindex, nofollow` on every build (here and an X-Robots-Tag in next.config.ts), no canonical URL, no
// social card, not in the sitemap, and not linked from production navigation. docs/m2.1/work/night-prototype/NOTES.md
export const metadata: Metadata = {
  title: { absolute: "ArsSoftLab — Lab V3 night prototype" },
  description: "Experimental nighttime version of the ArsSoftLab laboratory.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

// M2.4B: the night artwork reaches the screen's edges, under a notch or the home indicator; the header, the dock, the
// sheets and the hero keep clear of them with env(safe-area-inset-*) (globals.css "M1.4N.2", mobile-night.ts). Merged
// with the root layout's viewport (theme colour, colour scheme); `/` keeps its own.
export const viewport: Viewport = { viewportFit: "cover" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * M2.4B: whether this request probably wants the night still view (components/lab-v3/mobile-night.ts): portrait and
 * near-square screens, and landscape phones. Only a guess (LabRendererSwitchV3 follows the media query once the page
 * runs), but it decides what the first response references: the scene's artwork only when the scene is rendered.
 *   1. This browser's own last answer on `/lab-v3` (V3_LAYOUT_COOKIE), written by the client on every load and before
 *      it asks the server for the scene, so the server never disagrees with the client's latest decision.
 *   2. On a first visit, the viewport itself: Sec-CH-Viewport-Width and -Height (Chromium; requested for `/lab-v3` with
 *      Accept-CH and Critical-CH, next.config.ts), decided as the media query would be. A portrait tablet then gets the
 *      still view without loading the scene first.
 *   3. Otherwise the request's mobile flag, as app/page.tsx: the Sec-CH-UA-Mobile hint (Chromium).
 *   4. M2.5: without any hint (Safari, Firefox), the user agent: phones and tablets, and also a Mac, because an iPad
 *      reports itself as a Mac and Safari sends no viewport hints. The still view is light (two images, 220 KiB); on a
 *      wide screen the client finds the scene missing and fetches it once (LabRendererSwitchV3), and from then on the
 *      cookie decides. So a portrait iPad never downloads the scene, and a Mac's first visit costs one extra request.
 */
async function guessStillView(): Promise<boolean> {
  const layout = (await cookies()).get(V3_LAYOUT_COOKIE)?.value;
  if (layout === "still" || layout === "scene") return layout === "still";
  const requestHeaders = await headers();
  const width = Number(requestHeaders.get("sec-ch-viewport-width"));
  const height = Number(requestHeaders.get("sec-ch-viewport-height"));
  if (width > 0 && height > 0) return stillForViewport(width, height);
  const mobileHint = requestHeaders.get("sec-ch-ua-mobile");
  if (mobileHint) return mobileHint === "?1";
  const ua = userAgent({ headers: requestHeaders });
  return ua.device.type === "mobile" || ua.device.type === "tablet" || /\bMacintosh\b/.test(ua.ua);
}

export default async function LabV3Page({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const initial = resolveLabLocation(query[STATION_PARAM], query[PROJECT_PARAM]);
  const view = labViewQuery(query);
  // M2.4A: Lite is V3's own Night Lite (LabSceneStaticV3: images captured from V3 Cinematic, scripts/v3-night-lite/).
  const lite = query.render === "lite";
  const stillGuess = await guessStillView();
  const scene = lite ? <LabSceneStaticV3 /> : <LabSceneV3 />;
  const home = labV3Href({ station: null, project: null }, view);

  return (
    <>
      <a
        href="#lab-stations"
        className="sr-only z-50 rounded-md bg-lab-ink px-3 py-2 text-sm focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Skip to lab stations
      </a>
      <div className="lab-desktop-header contents" data-lab-header-stations="">
        <SiteHeader activeHref={home} nav={labV3Nav(view)} utilities={<RenderModeSelector mode={lite ? "lite" : "full"} />} />
      </div>
      <LabCompactHeader mode={lite ? "lite" : "full"} activeHref={home} nav={labV3CompactNav(view)} />
      <style>{MOBILE_NIGHT_CSS}</style>
      <main data-lab-mobile="" data-lab-version="v3" className="relative h-svh w-full overflow-clip bg-lab-ink">
        <LabStateProvider initial={initial}>
          {/* M2.4B: phones and portrait tablets get the night still view (V3's artwork; V2's daytime one before). */}
          <LabRendererSwitchV3 serverStill={stillGuess} scene={stillGuess ? null : scene} still={<NightStationScene />} />
          <LabHero projectPages={labV3ProjectPages(view)} />
          <ExploreCue />
          <LabStationDock />
          <HeaderStationLinks />
          <V3BrandHome />
        </LabStateProvider>
      </main>
    </>
  );
}
