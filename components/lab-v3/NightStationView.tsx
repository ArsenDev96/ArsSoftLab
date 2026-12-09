"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { getZone, type ZoneId } from "@/data/zones";
import { SCENE, u, type SceneRect } from "@/lib/scene";
import { stationPanelId, useLabState } from "@/components/lab/LabState";
import { STATION_FRAMES } from "@/components/lab/MobileStationView";
import { LANDSCAPE_STILL_QUERY, NIGHT_MOBILE } from "./mobile-night";

/**
 * M2.4B (`/lab-v3`, the night still view): V3's laboratory on phones and portrait tablets, one still picture at a time.
 *
 * V2's mobile station view (components/lab/MobileStationView.tsx: the same views, cross-fade, framing, CSS classes and
 * STATION_FRAMES) over V3's night: the Night Lite plate (V3 at rest: every station in its ambient night light) and the
 * selected station's powered sprite over it, so the selection is lit exactly as V3 Cinematic lights it. The images are
 * the mobile derivatives of Night Lite's lossless masters (NIGHT_MOBILE, scripts/v3-night-lite/mobile.mjs).
 *
 * Framing (CSS: globals.css "M1.4V" in portrait, components/lab-v3/mobile-night.ts on landscape phones):
 *   portrait   as V2: the station between the header and the sheet above the dock (--mv-reserve, measured).
 *   landscape  the station beside the sheet, between the header and the dock (--nv-l or --nv-r, measured: the sheet
 *              opens on the left, or on the right for Engineering and Creative Studio).
 * The server can't know the sheet's size, so a first render uses an estimate; the view measures the sheet when a
 * station is selected and refits whenever the sheet or the screen changes size, only if the station would be covered.
 *
 * Nothing moves but the cross-fade (none with reduced motion): no camera, lift, energy, screen, spark or loop.
 */

const PLATE = `${NIGHT_MOBILE}/plate.webp`;
const spriteSrc = (id: ZoneId) => `${NIGHT_MOBILE}/on-${id}.webp`;
const PLATE_ALT =
  "A cinematic stone laboratory at night: moonlit snow-capped mountains under a deep sapphire sky through tall arched windows, warm lanterns, five stone platforms arranged around a softly glowing A monogram.";

/** The cross-fade (globals.css .lab-mv-view). */
const FADE_MS = 220;
/** The longest a new view waits for its images before fading in anyway. */
const READY_WAIT_MS = 400;
/** A refit only when the measured space differs by more than this (px), so a framing that can't fit doesn't loop. */
const REFIT_PX = 4;
/** Landscape: the gap between the sheet and the framed station (px). */
const SIDE_GAP = 12;

/** The space the sheet takes: below the station in portrait (reserve), beside it on landscape phones (l or r). */
interface Fit {
  reserve?: number;
  l?: number;
  r?: number;
}

interface View {
  key: number;
  station: ZoneId | null;
  /** Measured; null: the CSS estimate. */
  fit: Fit | null;
  shown: boolean;
}

/** Where the selected station's sheet is, or null outside the still view's layouts. */
function measureFit(root: HTMLElement, id: ZoneId): Fit | null {
  const portrait = window.matchMedia("(max-aspect-ratio: 5/4)").matches;
  const landscape = !portrait && window.matchMedia(LANDSCAPE_STILL_QUERY).matches;
  const panel = document.getElementById(stationPanelId(id));
  const hero = document.getElementById("lab-intro");
  if ((!portrait && !landscape) || !panel || !hero) return null;
  const r = root.getBoundingClientRect();
  const h = hero.getBoundingClientRect();
  // Layout sizes, not the panel's box: it is mid-transition (a small translate) when this runs.
  if (portrait) return { reserve: Math.max(0, Math.round(r.bottom - (h.bottom - panel.offsetHeight))) };
  const left = h.left + panel.offsetLeft;
  const right = left + panel.offsetWidth;
  return left - r.left < r.width / 2 ? { l: Math.round(right - r.left + SIDE_GAP) } : { r: Math.round(r.right - left + SIDE_GAP) };
}

const sameFit = (a: Fit | null, b: Fit) =>
  a != null &&
  (["reserve", "l", "r"] as const).every((k) => (a[k] == null) === (b[k] == null) && Math.abs((a[k] ?? 0) - (b[k] ?? 0)) <= REFIT_PX);

/** Whether the view's station box is clear of the sheet and inside the screen. */
function fits(root: HTMLElement, view: Element, fit: Fit): boolean {
  const box = view.querySelector(".lab-mv-box")?.getBoundingClientRect();
  if (!box) return true;
  const r = root.getBoundingClientRect();
  const left = r.left + (fit.l ?? 0) - REFIT_PX;
  const right = r.right - (fit.r ?? 0) + REFIT_PX;
  const bottom = r.bottom - (fit.reserve ?? 0) + REFIT_PX;
  return box.left >= left && box.right <= right && box.bottom <= bottom;
}

export function NightStationView({ sprites }: { sprites: Record<ZoneId, SceneRect> }) {
  const { station } = useLabState();
  const root = useRef<HTMLDivElement>(null);
  const nextKey = useRef(1);
  const [views, setViews] = useState<View[]>(() => [{ key: 0, station, fit: null, shown: true }]);
  const viewsRef = useRef(views);
  useLayoutEffect(() => {
    viewsRef.current = views;
  }, [views]);

  /** Add a view on top; it fades in once ready. A view that was still waiting is dropped (never seen). */
  const show = useCallback((s: ZoneId | null, fit: Fit | null) => {
    setViews((vs) => [...vs.filter((v) => v.shown).slice(-2), { key: nextKey.current++, station: s, fit, shown: false }]);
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
    show(station, station ? measureFit(root.current, station) : null);
  }, [station, show]);

  // The sheet or the screen changed size (a project chosen, a rotation, the first render's estimate): refit only if
  // the station would be covered or cut.
  useEffect(() => {
    const el = root.current;
    if (!el || !station) return;
    const check = () => {
      const top = viewsRef.current.at(-1);
      if (!top || top.station !== station || !top.shown) return;
      const fit = measureFit(el, station);
      if (fit == null) return;
      const view = el.querySelector(`[data-mv-key="${top.key}"]`);
      if (!view || fits(el, view, fit) || sameFit(top.fit, fit)) return;
      show(station, fit);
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
    <div ref={root} data-lab-render="station" data-lab-v3-still="" className="lab-mv">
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
  const { key, station, fit, shown } = view;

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
        ...(fit?.reserve != null ? { "--mv-reserve": `${fit.reserve}px` } : null),
        ...(fit?.l != null ? { "--nv-l": `${fit.l}px` } : null),
        ...(fit?.r != null ? { "--nv-r": `${fit.r}px` } : null),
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
        {/* eslint-disable-next-line @next/next/no-img-element -- the flattened night scene at its own geometry */}
        <img
          src={PLATE}
          alt={station ? `${getZone(station).title}, lit, in the stone laboratory at night.` : PLATE_ALT}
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
