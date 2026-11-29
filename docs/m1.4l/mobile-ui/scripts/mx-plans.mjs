// M1.4X experiment plans: test-only stylesheets (injected by mx-cost.mjs through DevTools) and the in-page check that
// each one actually applied. Selectors and values are copied from app/globals.css, StationPanel, StationIcon and LabHero
// at 3aa5c96; nothing here is a source change.
const cs = (sel, prop) => `getComputedStyle(document.querySelector(${JSON.stringify(sel)}))[${JSON.stringify(prop)}]`;
const check = (expr) => `(() => { const v = ${expr}; return { ok: !!v.ok, ...v }; })()`;

// Station mode only, as the dock and sheet styles (the media query of MobileLab's STATION_MODE_QUERY).
const SM = (css) => `@media (max-aspect-ratio: 5/4){${css}}`;

const SHEET_INSETS = "inset 0 0 0 1px rgb(255 255 255 / 0.09), inset 0 1px 0 rgb(255 214 160 / 0.08)";
const DOCK_INSETS = "inset 0 0 0 1px rgb(255 255 255 / 0.09), inset 0 1px 0 rgb(255 214 160 / 0.07)";

/** Diagnostics: one effect removed at a time, to attribute the cost. Never candidates for adoption. */
const attribution = [
  { name: "sheetBlur-off", css: SM("[data-lab-mobile] .lab-station-info{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}"), verify: check(`({ ok: ${cs(".lab-station-info", "backdropFilter")} === "none", v: ${cs(".lab-station-info", "backdropFilter")} })`) },
  { name: "sheetShadow-off", css: SM(`[data-lab-mobile] .lab-station-info{box-shadow:${SHEET_INSETS}!important}`), verify: check(`({ ok: !/40px/.test(${cs(".lab-station-info", "boxShadow")}) })`) },
  { name: "sheetAccent-off", css: ".lab-station-info span.block.rounded-full{box-shadow:none!important}", verify: check(`({ ok: [...document.querySelectorAll(".lab-station-info span.block.rounded-full")].length > 0 && [...document.querySelectorAll(".lab-station-info span.block.rounded-full")].every((e) => getComputedStyle(e).boxShadow === "none") })`) },
  { name: "dockBlur-off", css: ".lab-dock-list{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}", verify: check(`({ ok: ${cs(".lab-dock-list", "backdropFilter")} === "none" })`) },
  { name: "dockShadow-off", css: `.lab-dock-list{box-shadow:${DOCK_INSETS}!important}`, verify: check(`({ ok: !/34px/.test(${cs(".lab-dock-list", "boxShadow")}) })`) },
  { name: "iconGlow-off", css: "[data-dock-station] svg{filter:none!important}", verify: check(`({ ok: [...document.querySelectorAll("[data-dock-station] svg")].every((e) => getComputedStyle(e).filter === "none") })`) },
  { name: "markGlow-off", css: ".lab-dock-mark{box-shadow:none!important}", verify: check(`({ ok: [...document.querySelectorAll(".lab-dock-mark")].every((e) => getComputedStyle(e).boxShadow === "none") })`) },
  { name: "buttonTransition-off", css: ".lab-dock-button{transition:none!important}", verify: check(`({ ok: ${cs(".lab-dock-button", "transitionDuration")} === "0s" })`) },
  { name: "iconTransition-off", css: ".lab-dock-icon{transition:none!important}", verify: check(`({ ok: ${cs(".lab-dock-icon", "transitionDuration")} === "0s" })`) },
  { name: "headingGlow-off", css: '#lab-intro h1 [style*="drop-shadow"]{filter:none!important}', verify: check(`({ ok: ${cs('#lab-intro h1 [style*="drop-shadow"]', "filter")} === "none" })`) },
  { name: "headingFade-off", css: SM("[data-lab-mobile] .lab-hero-heading{transition:none!important}"), verify: check(`({ ok: ${cs(".lab-hero-heading", "transitionDuration")}.split(",").every((d) => parseFloat(d) === 0) })`) },
];

/** Candidates: the same look, implemented more cheaply. Each scoped to station mode, and each measured on its own. */
const RING = "inset 0 0 0 1px rgb(247 178 92 / 0.4)";
const candidates = [
  // A. The icons (with their two drop-shadow glows) on their own compositing layer, so a repaint of the button under
  // them doesn't re-rasterize the glows. Same pixels; the icon's opacity change becomes a compositor change.
  { name: "A-iconLayer", css: SM(".lab-dock-icon{will-change:opacity}"), verify: check(`({ ok: [...document.querySelectorAll(".lab-dock-icon")].every((e) => getComputedStyle(e).willChange === "opacity") })`) },
  // A'. The same with a transform layer.
  { name: "A2-iconLayerTransform", css: SM(".lab-dock-icon{will-change:transform}"), verify: check(`({ ok: [...document.querySelectorAll(".lab-dock-icon")].every((e) => getComputedStyle(e).willChange === "transform") })`) },
  // B. The selected button's amber ring drawn by a pseudo-element that fades in by opacity (compositor) instead of a
  // box-shadow transition (repaint every frame). The background gradient (not transitionable) and the colour
  // transition stay as they are; the ring's end state is identical, and it still eases in over 220 ms.
  {
    name: "B-ringPseudo",
    css: SM(`.lab-dock-button{transition:background-color 220ms ease,color 220ms ease!important}.lab-dock-button::before{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:${RING};opacity:0;transition:opacity 220ms ease;pointer-events:none}.lab-dock-button[aria-expanded="true"]{box-shadow:none!important}.lab-dock-button[aria-expanded="true"]::before{opacity:1}`),
    verify: check(`(() => { const b = document.querySelector('[data-dock-station="engineering"]'); const p = getComputedStyle(b, "::before"); return { ok: p.content !== "none" && p.boxShadow.includes("inset") && !getComputedStyle(b).transitionProperty.includes("box-shadow") }; })()`),
  },
  // C. No backdrop blur on the dock in station mode (its surface is 86-92 % opaque over the plate's dark fade).
  { name: "C-dockBlurOff", css: SM(".lab-dock-list{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}"), verify: check(`({ ok: ${cs(".lab-dock-list", "backdropFilter")} === "none" })`) },
];

const NEUTRAL = { name: "A-undone", css: SM(".lab-dock-icon{will-change:auto!important}"), verify: check(`({ ok: [...document.querySelectorAll(".lab-dock-icon")].every((e) => getComputedStyle(e).willChange === "auto") })`) };

export const PLANS = {
  // Each candidate twice, in separate blocks (repeatability), each block between fresh baselines.
  candidates: { interaction: "labToStation", experiments: [...candidates, ...candidates] },
  // Visual comparison (mx-visual.mjs): the candidates that improved (B made it slower and is rejected).
  visual: { experiments: candidates.filter((c) => c.name !== "B-ringPseudo") },
  // A' on the other interactions of the brief, each between fresh baselines (mx-cost.mjs reads `interactions`).
  // A and A' again on lab -> station (runs 3 and 4 of each), then on the brief's other interactions.
  repeat: { interaction: "labToStation", experiments: [candidates[0], candidates[1], candidates[0], candidates[1]] },
  ...Object.fromEntries(["labToEngineering", "engineeringToPlayground", "backToLab", "headerMenu", "projectSelect"].map((i) => [`i-${i}`, { interaction: i, experiments: [candidates[0], candidates[1]] }])),
  // After A is applied in the source: the built page is the reference ("baseline" blocks), and this injected rule
  // restores the original behaviour. Expect it to be slower by A's gain, and pixel-identical (mx-visual.mjs).
  built: { interaction: "labToStation", experiments: [NEUTRAL, NEUTRAL, NEUTRAL] },
  builtVisual: { experiments: [NEUTRAL] },
  // Final verification (one pair): the final build, the rule undone, the final build.
  final: { interaction: "labToStation", experiments: [NEUTRAL] },
  // Smoothness of the station transition (run with MX_FRAMES=1): rAF intervals after the tap.
  smooth: { interaction: "labToStation", experiments: [candidates[0], candidates[1]] },
  attribution: { interaction: "labToStation", experiments: attribution },
  // Smoke test of the harness: two blocks of two experiments.
  smoke: { interaction: "labToStation", experiments: attribution.slice(0, 1) },
};
