"use client";

import { useEffect, useRef, useState } from "react";
import { ContactLinks } from "@/components/ui/ContactLinks";
import { ABOUT } from "@/data/site";
import { u } from "@/lib/scene";
import { HeroRule } from "./HeroRule";
import { useLabState } from "./LabState";

/**
 * M1.5F: About, in the hero's slot, as a station's information is: the same typography, amber rule and Back to Lab,
 * and (through `lab-station-info`) the same fade, the same sheet above the dock in station mode and beside the scene
 * on landscape phones. No card or modal over the scene on desktop, no camera move, nothing animated beyond that fade.
 *
 * Opened by any link to `#about` on this page (the header's About, desktop and compact menu), handled here in the
 * capture phase as the dock handles its anchors, and by arriving at `/#about` (About on a project page). It's a view
 * of the resting lab, not a place: opening it adds no history entry (a selected station is first returned from, as
 * Back to Lab does), and a station selected meanwhile, browser Back / Forward, Escape or Back to Lab close it.
 *
 * Focus: opening moves it to the heading; closing returns it to the link that opened About when that is still on
 * screen (otherwise, in station mode, the compact header's menu button).
 */
const HASH = "#about";

export function AboutPanel() {
  const { station, backToLab } = useLabState();
  const [open, setOpen] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const stationRef = useRef(station);
  useEffect(() => {
    stationRef.current = station;
  }, [station]);

  // Arriving at /#about (a project page's About): open, unless a station is selected too.
  useEffect(() => {
    const fromHash = () => {
      if (window.location.hash === HASH && !stationRef.current) setOpen(true);
    };
    fromHash();
    // A client-side navigation may write the hash just after this page mounts.
    const frame = requestAnimationFrame(fromHash);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Links to #about on this page open the panel.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href);
      if (url.hash !== HASH || url.origin !== window.location.origin || url.pathname !== window.location.pathname) return;
      e.preventDefault();
      opener.current = link;
      if (stationRef.current) backToLab();
      setOpen(true);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [backToLab]);

  // A station selected (title, dock, chip, header Experience) or browser Back / Forward closes it.
  useEffect(() => {
    if (station) setOpen(false);
  }, [station]);
  useEffect(() => {
    const onPop = () => setOpen(false);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const close = () => setOpen(false);

  // Escape closes it (the compact menu handles its own Escape first).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Focus in on open; back to the opener on close. The `#about` arrival hash goes once About is closed, so a reload
  // doesn't reopen it.
  const wasOpen = useRef(open);
  useEffect(() => {
    const was = wasOpen.current;
    wasOpen.current = open;
    if (open && !was) headingRef.current?.focus({ preventScroll: true });
    if (!open && was) {
      if (window.location.hash === HASH) {
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      }
      const active = document.activeElement;
      if (stationRef.current || (active && active !== document.body && !active.closest("[data-about-panel]"))) return;
      const target = [opener.current, document.querySelector<HTMLElement>(".lab-compact-menu-button")].find((el) => el?.getClientRects().length);
      target?.focus({ preventScroll: true });
    }
  }, [open]);

  return (
    <>
      {/* Desktop scene only (globals.css): a soft shadow behind the text, over the window and the servers. */}
      <div aria-hidden="true" className="lab-about-scrim" />
      <section
        id="about"
        aria-labelledby="about-title"
        data-about-panel=""
        data-open={open || undefined}
        inert={!open}
        className="lab-station-info lab-about absolute top-0 left-0"
        style={{ width: u(430) }}
      >
        <h2
          ref={headingRef}
          id="about-title"
          tabIndex={-1}
          className="font-[390] text-lab-heading outline-none"
          style={{ fontSize: u(40.5), lineHeight: u(43.5), letterSpacing: u(-0.1) }}
        >
          {ABOUT.title}
        </h2>
        {/* Desktop: the wide lines end above the Engineering label (the camera is at rest); everything below the rule is
            narrow enough to stay left of it. The desktop sizes and spacing are in globals.css (.lab-about-intro and
            .lab-about-products); these inline values are the sheet's on phones and landscape phones. */}
        <p className="lab-about-intro text-lab-text" style={{ fontSize: u(16), lineHeight: u(22.5), marginTop: u(8), maxWidth: u(425) }}>
          {ABOUT.intro}
        </p>
        <p className="lab-about-products text-lab-muted" style={{ fontSize: u(14.5), lineHeight: u(20.5), marginTop: u(6), maxWidth: u(410) }}>
          {ABOUT.products}
        </p>

        <HeroRule marginTop={14} />

        <ContactLinks
          className="lab-about-links flex flex-wrap items-center"
          style={{ marginTop: u(10), columnGap: u(22) }}
          linkClassName="lab-transition pointer-events-auto flex items-center rounded-md whitespace-nowrap text-amber-glow hover:text-lab-text"
          linkStyle={{ gap: u(7), fontSize: u(15), paddingBlock: u(3) }}
          iconStyle={{ width: u(16), height: u(16) }}
        />

        <button
          type="button"
          onClick={close}
          aria-keyshortcuts="Escape"
          className="lab-transition pointer-events-auto flex cursor-pointer items-center rounded-md text-lab-muted hover:text-amber-glow"
          style={{ marginTop: u(8), gap: u(10), fontSize: u(15) }}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ width: u(18), height: u(18) }}
          >
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          Back to Lab
          <kbd
            className="rounded font-sans text-lab-subtle"
            style={{ fontSize: u(11.5), padding: `${u(1)} ${u(6)}`, boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.14)" }}
          >
            Esc
          </kbd>
        </button>
      </section>
    </>
  );
}
