// M1.4Z: shared measurement code (runs in the page). The effective touch target of each visible interactive element is
// measured by hit testing, not by its box: the extent, through the element's centre, over which
// document.elementFromPoint() lands on the element (so a hit area enlarged with a pseudo-element counts, and an area
// covered by something else does not). Width is measured along the horizontal line through the centre, height along the
// vertical line; both in CSS px, sampled in 0.25 px steps (+/- 0.25 px). `beforeBox`: the computed size of an
// absolutely positioned ::before (the M1.4Z touch-area extension), where there is one.

/** Expression: every visible interactive element in the document (scrolling each into view), with box and hit extents. */
export const HIT_TARGETS = (opts = {}) => `(async () => {
  const all = ${JSON.stringify(!!opts.wholePage)};
  const sel = "a[href], button, input:not([type=hidden]), label, summary, [role=button], [tabindex]:not([tabindex='-1'])";
  const visible = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.display !== "none" && !e.closest("[inert], [hidden], .sr-only, [aria-hidden=true]") && !(e.tagName === "INPUT" && e.closest("label")) && !(e.tagName === "INPUT" && (e.type === "radio" || e.type === "checkbox") && r.width < 3); };
  const owner = (e) => e.closest(sel);
  const extent = (e, x, y, dx, dy) => { let n = 0; for (let i = 0.25; i < 200; i += 0.25) { const px = x + dx * i, py = y + dy * i; if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) break; const h = document.elementFromPoint(px, py); if (!h || owner(h) !== e) break; n = i; } return n; };
  const out = [];
  for (const e of [...document.querySelectorAll(sel)]) {
    if (!visible(e)) continue;
    if (all) { e.scrollIntoView({ block: "center", inline: "nearest" }); await new Promise((r) => requestAnimationFrame(() => r())); }
    const r = e.getBoundingClientRect();
    if (!all && (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth)) continue;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hitAtCentre = owner(document.elementFromPoint(x, y) ?? document.body) === e;
    // The sampled span plus one step (the last sample inside is up to a step short of the edge): +/- 0.25 px.
    const w = hitAtCentre ? extent(e, x, y, -1, 0) + extent(e, x, y, 1, 0) + 0.25 : 0;
    const h = hitAtCentre ? extent(e, x, y, 0, -1) + extent(e, x, y, 0, 1) + 0.25 : 0;
    const before = getComputedStyle(e, "::before");
    out.push({ name: (e.getAttribute("aria-label") || e.textContent || e.getAttribute("title") || "").trim().replace(/\\s+/g, " ").slice(0, 40), tag: e.tagName.toLowerCase(), box: [Math.round(r.width), Math.round(r.height)], hit: [w, h], ...(before.content !== "none" && before.position === "absolute" ? { beforeBox: [before.width, before.height] } : null), hitAtCentre, ok: w >= 44 && h >= 44 });
  }
  if (all) scrollTo(0, 0);
  return out;
})()`;

/** Expression: pairs of visible interactive elements whose hit areas overlap (checked by hit testing each one's box). */
export const STATE = `(() => ({ url: location.pathname + location.search, station: document.querySelector("[data-lab-selected]")?.dataset.labSelected ?? null, sheet: document.querySelector(".lab-station-info[data-open] h2")?.textContent ?? null, project: document.querySelector(".lab-station-info[data-open] [aria-pressed=true]")?.textContent ?? null, dock: getComputedStyle(document.querySelector(".lab-dock") ?? document.body).display, hscroll: document.documentElement.scrollWidth > innerWidth + 1, size: [innerWidth, innerHeight] }))()`;
