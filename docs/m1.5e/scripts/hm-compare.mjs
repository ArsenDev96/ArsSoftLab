// M1.5E: the lab at `/` (this working tree, production build, :3120) against the approved lab at `/lab-v2` (the
// a028b94 production build, :3121), in equivalent scene states. Both builds are Turbopack production builds and serve
// the same public/ artwork. For each case, a fresh profile on each server:
//   fingerprint  every element's tag, box, display, visibility, opacity, transform and background image, plus the image
//                sources, canvases and preload links (M1.4Z / M1.5C method)
//   links        every link's href (the intended differences: Lab, project-page ways back)
//   timing       every CSS animation and transition: name or property, duration, delay, easing, iterations
//   pixels       a screenshot of each, compared pixel for pixel; the arcade canvas (time-based) reported apart
// Reduced-motion cases are deterministic; "motion" cases run with full motion and every animation paused at the same
// time (`freezeAnimations`), transitions finished.
//   node docs/m1.5e/scripts/hm-compare.mjs <out.json> [shots-dir]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");

const [OUT, SHOTS] = process.argv.slice(2);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const BASE = "http://localhost:3121", NEW = "http://localhost:3120";
const D = { w: 1672, h: 941 };
// [name, query (both servers), size, options]; the baseline path is /lab-v2<query>, the new one /<query>.
const CASES = [
  { name: "desktop-cinematic", q: "", ...D },
  { name: "desktop-cinematic-engineering", q: "?station=engineering", ...D },
  { name: "desktop-cinematic-creative", q: "?station=creative&project=wallpapers", ...D },
  { name: "desktop-cinematic-motion", q: "", ...D, motion: true },
  { name: "desktop-cinematic-engineering-motion", q: "?station=engineering&project=sqlorbit", ...D, motion: true },
  { name: "desktop-lite", q: "?render=lite", ...D },
  { name: "desktop-lite-playground", q: "?render=lite&station=playground&project=aziz", ...D },
  { name: "laptop-1366-experience", q: "?station=experience", w: 1366, h: 768 },
  { name: "compact-1024x768", q: "", w: 1024, h: 768 },
  { name: "tablet-768x1024", q: "", w: 768, h: 1024 },
  { name: "phone-390x844", q: "", w: 390, h: 844 },
  { name: "phone-390x844-engineering", q: "?station=engineering&project=sqlorbit", w: 390, h: 844 },
  { name: "phone-390x844-lite-creative", q: "?render=lite&station=creative", w: 390, h: 844 },
  { name: "landscape-phone-844x390", q: "", w: 844, h: 390 },
  { name: "landscape-phone-844x390-lite-playground", q: "?render=lite&station=playground", w: 844, h: 390 },
  // Project pages: the same URL on both; only their ways back to the lab should differ (links, not pixels).
  { name: "project-sqlorbit-desktop", path: "/lab-v2/projects/sqlorbit", ...D },
  { name: "project-aziz-phone", path: "/lab-v2/projects/aziz", w: 390, h: 844 },
];

const FINGERPRINT = `(() => {
  const els = [...document.querySelectorAll("body *")].filter((e) => !e.closest("script, style, nextjs-portal, next-route-announcer"));
  const rows = els.map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [e.tagName, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.display, c.visibility, c.opacity, c.transform, c.backgroundImage.slice(0, 80), e.getAttribute("src") ?? ""].join("|"); });
  const timing = document.getAnimations().map((a) => { const t = a.effect?.getTiming?.() ?? {}; return [a.animationName ?? a.transitionProperty ?? a.constructor.name, t.duration, t.delay, t.easing, t.iterations].join("|"); }).sort();
  return { rows, links: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")), imgs: [...document.images].map((i) => i.getAttribute("src")), canvases: document.querySelectorAll("canvas").length,
    preloads: [...document.querySelectorAll('link[rel="preload"]')].map((l) => l.getAttribute("href")), timing,
    renderer: document.querySelector("[data-lab-render]")?.dataset.labRender ?? (document.querySelector(".lab-camera") ? "cinematic" : null), title: document.title };
})()`;

async function capture(origin, c) {
  const p = await launch({ width: c.w, height: c.h, reducedMotion: !c.motion });
  await p.goto(origin + (c.path ?? (origin === BASE ? "/lab-v2" : "/") + c.q));
  await sleep(c.motion ? 3000 : 1500);
  if (c.motion) { await p.freezeAnimations(2000); await p.finishTransitions(); await sleep(300); }
  const fp = await p.eval(FINGERPRINT);
  const url = await p.eval("location.pathname + location.search");
  const arcade = await p.eval(`(() => { const a = document.querySelector("canvas"); if (!a) return null; const r = a.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); })()`);
  const shot = await p.send("Page.captureScreenshot", { format: "png" });
  await p.close();
  return { fp, url, arcade, shot: shot.data };
}

const cmp = await launch({ width: 400, height: 300 });
const diff = (a, b, box) => cmp.eval(`(async () => {
  const load = async (d) => { const img = new Image(); img.src = "data:image/png;base64," + d; await img.decode(); const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const x = cv.getContext("2d"); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height); };
  const A = await load("${a}"), B = await load("${b}"), box = ${JSON.stringify(box)};
  let differing = 0, outside = 0, maxDelta = 0, bb = [1e9, 1e9, -1, -1];
  for (let i = 0; i < A.data.length; i += 4) {
    const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]));
    if (!d) continue;
    differing++; maxDelta = Math.max(maxDelta, d);
    const x = (i / 4) % A.width, y = Math.floor(i / 4 / A.width);
    if (!box || x < box[0] || y < box[1] || x >= box[0] + box[2] || y >= box[1] + box[3]) { outside++; bb = [Math.min(bb[0], x), Math.min(bb[1], y), Math.max(bb[2], x), Math.max(bb[3], y)]; }
  }
  return { differing, outside, maxDelta, outsideBox: outside ? bb : null };
})()`);

const out = { baseline: BASE + " (a028b94, /lab-v2)", candidate: NEW + " (working tree, /)", cases: [] };
for (const c of CASES.filter((c) => !process.env.ONLY || process.env.ONLY.split(",").includes(c.name))) {
  const a = await capture(BASE, c);
  const b = await capture(NEW, c);
  const rowsDiffer = a.fp.rows.map((r, i) => (r !== b.fp.rows[i] ? i : -1)).filter((i) => i >= 0);
  const d = await diff(a.shot, b.shot, a.arcade);
  const linkChanges = a.fp.links.map((l, i) => (l !== b.fp.links[i] ? `${l} -> ${b.fp.links[i]}` : null)).filter(Boolean);
  const row = {
    name: c.name, size: `${c.w}x${c.h}`, urls: [a.url, b.url], renderer: [a.fp.renderer, b.fp.renderer], titles: [a.fp.title, b.fp.title],
    elements: [a.fp.rows.length, b.fp.rows.length], fingerprintRowsDiffering: rowsDiffer.length + Math.abs(a.fp.rows.length - b.fp.rows.length),
    fingerprintSamples: rowsDiffer.slice(0, 3).map((i) => [a.fp.rows[i], b.fp.rows[i]]),
    imagesSame: JSON.stringify(a.fp.imgs) === JSON.stringify(b.fp.imgs), preloadsSame: JSON.stringify(a.fp.preloads) === JSON.stringify(b.fp.preloads),
    timingSame: JSON.stringify(a.fp.timing) === JSON.stringify(b.fp.timing), animations: [a.fp.timing.length, b.fp.timing.length], canvases: [a.fp.canvases, b.fp.canvases],
    linkChanges: [...new Set(linkChanges)], pixelsDiffering: d.differing, pixelsDifferingOutsideArcade: d.outside, maxChannelDelta: d.maxDelta, outsideBox: d.outsideBox,
  };
  out.cases.push(row);
  console.log(JSON.stringify(row));
  if (SHOTS) { writeFileSync(join(SHOTS, `${c.name}-lab-v2-a028b94.png`), Buffer.from(a.shot, "base64")); writeFileSync(join(SHOTS, `${c.name}-root-new.png`), Buffer.from(b.shot, "base64")); }
}
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
await cmp.close();
process.exit(0);
