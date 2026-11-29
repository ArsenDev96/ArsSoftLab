"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { getZone, type ZoneId } from "@/data/zones";
import { SCENE, u, type SceneRect } from "@/lib/scene";
import { stationPanelId, useLabState } from "./LabState";
import { STATION_MODE_QUERY } from "./MobileLab";

/**
 * M1.4V (`/lab-v2`, station mode): the lab on portrait screens, one still picture at a time.
 *
 * Built only from the approved Static Lite images (public/scene/static-lite, read only): the resting plate, and the
 * selected station's powered sprite over it (the plate plus a sprite is that station's powered frame, as in Lite).
 *
 *   no station   the plate in today's portrait composition: cover-scaled and centred (Educational, the A).
 *   a station    the plate framed on that station (STATION_FRAMES) in the free area between the compact header and the
 *                station's sheet, with its sprite and a soft static shade around it.
 *
 * A change of view is one opacity cross-fade (FADE_MS; none with reduced motion) from the old view to the new one,
 * started once the new view's images are decoded; the old view is then removed, so at most two views exist, and only
 * during a fade. Nothing else moves: no camera, lift, energy, screen, spark or looping light, no timers or frame loops.
 *
 * Images: the plate once (one URL, shared by every view), and a sprite only when its station is selected (fetched
 * from the dock button's pointerdown, a little before the click selects it). The same URLs as Static Lite, so nothing
 * is downloaded twice.
 *
 * Framing is CSS (globals.css, "M1.4V"): from the container's size and the space the dock and the sheet take
 * (--mv-reserve). The server can't know the sheet's height, so a first render uses an estimate; the view measures the
 * sheet when a station is selected and checks the fit whenever the sheet or the screen changes size (a project chosen,
 * a rotation), cross-fading to a refitted view only when the station would otherwise be covered.
 */

const STATIC = "/scene/static-lite";
const PLATE = `${STATIC}/plate.webp`;
const spriteSrc = (id: ZoneId) => `${STATIC}/on-${id}.webp`;
const PLATE_ALT =
  "A cinematic stone laboratory at dusk: snow-capped mountains through tall arched windows, five stone platforms arranged around a glowing A monogram.";

/**
 * Each station's framing, in scene px: `box` is what must be in view (the station's platform and everything on it,
 * with a margin), fitted to the free area; `ay` places it vertically there (0.5 centred; lower keeps it nearer the
 * header, so more floor than back wall shows). `top` (optional, CSS px) starts the free area that far below the compact
 * header instead of below the "Inside my lab" eyebrow (28 px, globals.css --mv-top), for a station whose top content
 * stays clear of the eyebrow, at the left. `underlap` (optional, CSS px, default 24, --mv-underlap) is how far under the
 * sheet's top edge the plate must reach; less lets a station near the artwork's bottom edge sit higher (the plate's
 * last 64 px already fade to the page colour, so the sheet's edge looks the same).
 */
export const STATION_FRAMES: Record<ZoneId, { box: SceneRect; ay: number; top?: number; underlap?: number }> = {
  // The laptop, the charts and the platform, with the server rack behind them.
  engineering: { box: { x: 206, y: 326, w: 408, h: 240 }, ay: 0.5 },
  // The floating island in its glass sphere, on its platform.
  educational: { box: { x: 656, y: 258, w: 358, h: 252 }, ay: 0.5 },
  // The arcade cabinet, its sign, the gamepad and the platform.
  playground: { box: { x: 1046, y: 302, w: 346, h: 266 }, ay: 0.5 },
  // The easel, brushes and photographs on the platform.
  creative: { box: { x: 80, y: 528, w: 446, h: 264 }, ay: 0.5 },
  // The mountain model, its path and the holographic screen on the platform, the box tight to them. M1.4V refinement:
  // held as high as the artwork allows, so less of Playground's cabinet (just above it in the room) shows: at the top
  // of the free area (ay 0), which starts 8 px below the header (`top`; the screen is centre-right, clear of the
  // eyebrow), and with the plate ending at the sheet's top edge (`underlap` 0), since the platform is near the
  // artwork's bottom edge. On taller phones (390 x 844, 430 x 932) that bottom edge still holds the view lower, and the
  // cabinet's side shows at the top left.
  experience: { box: { x: 1200, y: 510, w: 466, h: 282 }, ay: 0, top: 8, underlap: 0 },
};

/** The cross-fade (globals.css .lab-mv-view). */
const FADE_MS = 220;
/** The longest a new view waits for its images before fading in anyway. */
const READY_WAIT_MS = 400;
/** A refit only when the measured space differs by more than this (px), so a framing that can't fit doesn't loop. */
const REFIT_PX = 4;

interface View {
  key: number;
  station: ZoneId | null;
  /** px from the view's bottom edge to the sheet's top (dock and sheet), measured; null: the CSS estimate. */
  reserve: number | null;
  shown: boolean;
}

const stationMode = () => window.matchMedia(STATION_MODE_QUERY).matches;

/** The space the dock and the station's sheet take at the bottom of `root`, or null outside station mode. */
function measureReserve(root: HTMLElement, id: ZoneId): number | null {
  if (!stationMode()) return null;
  const panel = document.getElementById(stationPanelId(id));
  const hero = document.getElementById("lab-intro");
  if (!panel || !hero) return null;
  // Layout sizes, not the panel's box: it is mid-transition (a small translate) when this runs.
  const sheetTop = hero.getBoundingClientRect().bottom - panel.offsetHeight;
  return Math.max(0, Math.round(root.getBoundingClientRect().bottom - sheetTop));
}

/** Whether the view's station box is clear of the sheet and inside the screen's width. */
function fits(root: HTMLElement, view: Element, reserve: number): boolean {
  const box = view.querySelector(".lab-mv-box")?.getBoundingClientRect();
  if (!box) return true;
  const r = root.getBoundingClientRect();
  return box.bottom <= r.bottom - reserve + REFIT_PX && box.left >= r.left - REFIT_PX && box.right <= r.right + REFIT_PX;
}

export function MobileStationView({ sprites }: { sprites: Record<ZoneId, SceneRect> }) {
  const { station } = useLabState();
  const root = useRef<HTMLDivElement>(null);
  const nextKey = useRef(1);
  const [views, setViews] = useState<View[]>(() => [{ key: 0, station, reserve: null, shown: true }]);
  const viewsRef = useRef(views);
  useLayoutEffect(() => {
    viewsRef.current = views;
  }, [views]);

  /** Add a view on top; it fades in once ready. A view that was still waiting is dropped (never seen). */
  const show = useCallback((s: ZoneId | null, reserve: number | null) => {
    setViews((vs) => [...vs.filter((v) => v.shown).slice(-2), { key: nextKey.current++, station: s, reserve, shown: false }]);
  }, []);

  /** The view's images are decoded: fade it in, then remove the views under it. */
  const ready = useCallback((key: number) => {
    setViews((vs) => vs.map((v) => (v.key === key ? { ...v, shown: true } : v)));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(
      () =>
        setViews((vs) => {
          const i = vs.findIndex((v) => v.key === key);
          return i > 0 && vs[i].shown ? vs.slice(i) : vs;
        }),
      reduced ? 0 : FADE_MS + 40,
    );
  }, []);

  // A selection (or a return to the lab): a new view, framed for the sheet that has just opened.
  useLayoutEffect(() => {
    const top = viewsRef.current.at(-1);
    if (!root.current || top?.station === station) return;
    show(station, station ? measureReserve(root.current, station) : null);
  }, [station, show]);

  // The sheet or the screen changed size (a project chosen, a rotation, the first render's estimate): refit only if
  // the station would be covered or cut.
  useEffect(() => {
    const el = root.current;
    if (!el || !station) return;
    const check = () => {
      const top = viewsRef.current.at(-1);
      if (!top || top.station !== station || !top.shown) return;
      const reserve = measureReserve(el, station);
      if (reserve == null) return;
      const view = el.querySelector(`[data-mv-key="${top.key}"]`);
      if (!view || fits(el, view, reserve)) return;
      if (top.reserve != null && Math.abs(top.reserve - reserve) <= REFIT_PX) return;
      show(station, reserve);
    };
    const ro = new ResizeObserver(check);
    const panel = document.getElementById(stationPanelId(station));
    if (panel) ro.observe(panel);
    ro.observe(el);
    return () => ro.disconnect();
  }, [station, show]);

  // A dock button pressed: start its sprite now, so the click that follows usually finds it loaded.
  useEffect(() => {
    const warm = new Set<string>();
    const onDown = (e: PointerEvent) => {
      const id = (e.target as Element | null)?.closest?.("[data-dock-station]")?.getAttribute("data-dock-station");
      if (!id || warm.has(id) || !(id in sprites)) return;
      warm.add(id);
      const img = new Image();
      img.src = spriteSrc(id as ZoneId);
      img.decode().catch(() => undefined);
    };
    document.addEventListener("pointerdown", onDown, { capture: true, passive: true });
    return () => document.removeEventListener("pointerdown", onDown, { capture: true });
  }, [sprites]);

  return (
    <div ref={root} data-lab-render="station" className="lab-mv">
      {views.map((v, i) => (
        <SceneView key={v.key} view={v} sprite={v.station ? sprites[v.station] : null} front={i === views.length - 1} onReady={ready} />
      ))}
    </div>
  );
}

function SceneView({
  view,
  sprite,
  front,
  onReady,
}: {
  view: View;
  sprite: SceneRect | null;
  front: boolean;
  onReady: (key: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { key, station, reserve, shown } = view;

  // A new view: wait for its images (the plate is normally decoded already), then fade in. Reading the opacity
  // first commits its transparent start, so the fade runs even when the images are ready at once.
  useEffect(() => {
    const el = ref.current;
    if (shown || !el) return;
    void getComputedStyle(el).opacity;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      onReady(key);
    };
    Promise.all([...el.querySelectorAll("img")].map((img) => img.decode().catch(() => undefined))).then(finish);
    const t = window.setTimeout(finish, READY_WAIT_MS);
    return () => {
      done = true;
      window.clearTimeout(t);
    };
    // Once per view: `shown` only ever turns true, and the view's images never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const frame = station ? STATION_FRAMES[station] : null;
  const style = frame
    ? ({
        "--bx": frame.box.x,
        "--by": frame.box.y,
        "--bw": frame.box.w,
        "--bh": frame.box.h,
        "--ay": frame.ay,
        ...(frame.top != null ? { "--mv-top": `calc(var(--lab-top, 60px) + ${frame.top}px)` } : null),
        ...(frame.underlap != null ? { "--mv-underlap": `${frame.underlap}px` } : null),
        ...(reserve != null ? { "--mv-reserve": `${reserve}px` } : null),
      } as CSSProperties)
    : undefined;

  return (
    <div
      ref={ref}
      data-mv-key={key}
      data-mv-station={station ?? "lab"}
      data-mv-focus={station ? "" : undefined}
      data-shown={shown ? "" : undefined}
      aria-hidden={front ? undefined : true}
      className="lab-mv-view"
      style={style}
    >
      <div className="lab-mv-stage">
        {/* eslint-disable-next-line @next/next/no-img-element -- the flattened scene at its own geometry */}
        <img
          src={PLATE}
          alt={station ? `${getZone(station).title}, lit, in the stone laboratory.` : PLATE_ALT}
          width={SCENE.width}
          height={SCENE.height}
          fetchPriority="high"
          draggable={false}
          className="lab-mv-plate"
        />
        {station && sprite ? (
          // eslint-disable-next-line @next/next/no-img-element -- the station's powered pixels, placed in scene px
          <img
            src={spriteSrc(station)}
            alt=""
            aria-hidden="true"
            width={sprite.w}
            height={sprite.h}
            draggable={false}
            data-mv-sprite={station}
            className="lab-mv-sprite"
            style={{ left: u(sprite.x), top: u(sprite.y), width: u(sprite.w), height: u(sprite.h) }}
          />
        ) : null}
        {frame ? (
          <span
            aria-hidden="true"
            className="lab-mv-box"
            style={{ left: u(frame.box.x), top: u(frame.box.y), width: u(frame.box.w), height: u(frame.box.h) }}
          />
        ) : null}
      </div>
      {frame ? <span aria-hidden="true" className="lab-mv-shade" /> : null}
    </div>
  );
}
