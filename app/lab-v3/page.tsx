import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { userAgent } from "next/server";
import { ExploreCue } from "@/components/lab/ExploreCue";
import { HeaderStationLinks } from "@/components/lab/HeaderStationLinks";
import { LabHero } from "@/components/lab/LabHero";
import { LAB_LAYOUT_COOKIE } from "@/components/lab/lab-layout";
import { LabRendererSwitch } from "@/components/lab/LabRendererSwitch";
import { LabStateProvider } from "@/components/lab/LabState";
import { LabCompactHeader, LabStationDock } from "@/components/lab/MobileLab";
import { MobileStationScene } from "@/components/lab/MobileStationScene";
import { RenderModeSelector } from "@/components/lab/RenderModeSelector";
import { LabSceneStaticV3 } from "@/components/lab-v3/LabSceneStaticV3";
import { LabSceneV3 } from "@/components/lab-v3/LabSceneV3";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { PROJECT_PARAM, resolveLabLocation, STATION_PARAM } from "@/lib/lab-url";
import { labV2ProjectPages, labViewQuery } from "@/lib/lab-v2-pages";
import { labV3CompactNav, labV3Href, labV3Nav } from "@/lib/lab-v3-pages";

// M2.1 (Lab V3, experimental): the laboratory at night, beside the homepage (`/`, unchanged). The same page as `/`
// (app/page.tsx: deep links resolved on the server, the mobile station view, About, the header) over LabSceneV3.
// Never indexed: `noindex, nofollow` on every build (here and an X-Robots-Tag in next.config.ts), no canonical URL, no
// social card, not in the sitemap, and not linked from production navigation. docs/m2.1/work/night-prototype/NOTES.md
export const metadata: Metadata = {
  title: { absolute: "ArsSoftLab — Lab V3 night prototype" },
  description: "Experimental nighttime version of the ArsSoftLab laboratory.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** As app/page.tsx: whether this request is probably in station mode (portrait). */
async function guessStationMode(): Promise<boolean> {
  const layout = (await cookies()).get(LAB_LAYOUT_COOKIE)?.value;
  if (layout === "station" || layout === "scene") return layout === "station";
  const requestHeaders = await headers();
  const mobileHint = requestHeaders.get("sec-ch-ua-mobile");
  if (mobileHint) return mobileHint === "?1";
  return userAgent({ headers: requestHeaders }).device.type === "mobile";
}

export default async function LabV3Page({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const initial = resolveLabLocation(query[STATION_PARAM], query[PROJECT_PARAM]);
  const view = labViewQuery(query);
  // M2.4A: Lite is V3's own Night Lite (LabSceneStaticV3: images captured from V3 Cinematic, scripts/v3-night-lite/).
  const lite = query.render === "lite";
  const stationGuess = await guessStationMode();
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
      <main data-lab-mobile="" data-lab-version="v3" className="relative h-svh w-full overflow-clip bg-lab-ink">
        <LabStateProvider initial={initial}>
          <LabRendererSwitch serverStationMode={stationGuess} scene={stationGuess ? null : scene} station={<MobileStationScene />} />
          <LabHero projectPages={labV2ProjectPages(view)} />
          <ExploreCue />
          <LabStationDock />
          <HeaderStationLinks />
        </LabStateProvider>
      </main>
    </>
  );
}
