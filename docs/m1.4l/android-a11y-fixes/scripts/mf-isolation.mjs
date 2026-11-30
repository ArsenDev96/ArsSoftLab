// M1.4Z: isolation of the accessibility fixes. The baseline build (707f679, :3111) against the changed build (:3110), in
// headless Chrome on this computer, after hydration:
//   fingerprint  every element's tag, box, display, visibility, opacity, transform and background image, plus the
//                image sources, the scene's element count, canvases and preload links
//   pixels       a reduced-motion screenshot of each, compared pixel for pixel (Lite and resting states are still;
//                Cinematic's arcade screen and light are time-based, so Cinematic is compared on the fingerprint and
//                with the arcade box masked)
//   node mf-isolation.mjs <out.json> [shots-dir]   (adapted from ../../mobile-prototype/scripts/mv-desktop.mjs)
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { launch, sleep } from "../../../../scripts/visual/cdp.mjs";

const [OUT, SHOTS] = process.argv.slice(2);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
// ISO_PROTO=base compares the baseline with itself (run-to-run noise); ISO_ONLY=name,name limits the cases.
const BASE = "http://localhost:3111", PROTO = process.env.ISO_PROTO === "base" ? BASE : "http://localhost:3110";
const CASES = [
  { name: "lab-cinematic-1648", w: 1648, h: 928, path: "/lab-v2" },
  { name: "lab-cinematic-selected-1648", w: 1648, h: 928, path: "/lab-v2?station=engineering&project=sqlorbit" },
  { name: "lab-lite-1648", w: 1648, h: 928, path: "/lab-v2?render=lite" },
  { name: "lab-lite-selected-1648", w: 1648, h: 928, path: "/lab-v2?station=playground&project=aziz&render=lite" },
  { name: "lab-cinematic-1366", w: 1366, h: 768, path: "/lab-v2" },
  { name: "lab-cinematic-1920", w: 1920, h: 945, path: "/lab-v2?station=playground" },
  { name: "lab-landscape-compact-1024x768", w: 1024, h: 768, path: "/lab-v2" },
  { name: "lab-tablet-portrait-768x1024", w: 768, h: 1024, path: "/lab-v2" },
  { name: "lab-portrait-360x691", w: 360, h: 691, path: "/lab-v2?render=lite" },
  { name: "lab-portrait-selected-360x691", w: 360, h: 691, path: "/lab-v2?station=engineering&project=sqlorbit" },
  { name: "lab-portrait-selected-412x915", w: 412, h: 915, path: "/lab-v2?station=experience" },
  // Expected to differ: the landscape-phone dock (M1.4Z).
  { name: "lab-landscape-phone-844x390", w: 844, h: 390, path: "/lab-v2?render=lite" },
  { name: "home-1648", w: 1648, h: 928, path: "/" },
  { name: "home-selected-1648", w: 1648, h: 928, path: "/?station=educational&project=arimap" },
  { name: "home-1366", w: 1366, h: 768, path: "/" },
  { name: "home-390x844", w: 390, h: 844, path: "/" },
  { name: "home-844x390", w: 844, h: 390, path: "/" },
  { name: "project-sqlorbit-1648", w: 1648, h: 928, path: "/lab-v2/projects/sqlorbit" },
  { name: "project-armat-1648", w: 1648, h: 928, path: "/lab-v2/projects/armat" },
  { name: "project-sqlorbit-360x691", w: 360, h: 691, path: "/lab-v2/projects/sqlorbit" },
  { name: "project-aziz-360x691", w: 360, h: 691, path: "/lab-v2/projects/aziz" },
  { name: "project-armat-844x390", w: 844, h: 390, path: "/lab-v2/projects/armat" },
];
const FINGERPRINT = `(() => {
  const els = [...document.querySelectorAll("body *")].filter((e) => !e.closest("script, style, nextjs-portal"));
  const rows = els.map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [e.tagName, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.display, c.visibility, c.opacity, c.transform, c.backgroundImage.slice(0, 80), e.getAttribute("src") ?? ""].join("|"); });
  return { rows, imgs: [...document.images].map((i) => i.getAttribute("src")), canvases: document.querySelectorAll("canvas").length, preloads: [...document.querySelectorAll('link[rel="preload"]')].map((l) => l.getAttribute("href")), renderer: document.querySelector("[data-lab-render]")?.dataset.labRender ?? (document.querySelector(".lab-camera") ? "cinematic" : null), cookie: document.cookie };
})()`;

async function capture(origin, c) {
  const p = await launch({ width: c.w, height: c.h, reducedMotion: true });
  await p.goto(origin + c.path);
  await sleep(1500);
  const fp = await p.eval(FINGERPRINT);
  const arcade = await p.eval(`(() => { const a = document.querySelector("[data-arcade] canvas, canvas"); if (!a) return null; const r = a.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); })()`);
  const shot = await p.send("Page.captureScreenshot", { format: "png" });
  // cdp.mjs's close(): ends Chrome without waiting for its answer (which could hang, M1.4Z final) and removes its
  // temporary profile (M1.4AA: each run left 45 behind).
  await p.close();
  return { fp, arcade, shot: shot.data };
}

/** Pixel difference of two PNGs, computed in a page (only the counts come back). */
const cmp = await launch({ width: 400, height: 300 });
const diff = (a, b, box) => cmp.eval(`(async () => {
  const load = async (d) => { const img = new Image(); img.src = "data:image/png;base64," + d; await img.decode(); const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const x = cv.getContext("2d"); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height); };
  const A = await load("${a}"), B = await load("${b}"), box = ${JSON.stringify(box)};
  let differing = 0, outside = 0, maxDelta = 0;
  for (let i = 0; i < A.data.length; i += 4) {
    const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]));
    if (!d) continue;
    differing++; maxDelta = Math.max(maxDelta, d);
    const x = (i / 4) % A.width, y = Math.floor(i / 4 / A.width);
    if (!box || x < box[0] || y < box[1] || x >= box[0] + box[2] || y >= box[1] + box[3]) outside++;
  }
  return { differing, outside, maxDelta };
})()`);
const out = { cases: [] };
for (const c of CASES.filter((c) => !process.env.ISO_ONLY || process.env.ISO_ONLY.split(",").includes(c.name))) {
  const a = await capture(BASE, c);
  const b = await capture(PROTO, c);
  const diffRows = a.fp.rows.filter((r, i) => r !== b.fp.rows[i]).length + Math.abs(a.fp.rows.length - b.fp.rows.length);
  const { differing, outside: differingOutsideArcade, maxDelta } = await diff(a.shot, b.shot, a.arcade);
  const row = { name: c.name, path: c.path, size: `${c.w}x${c.h}`, renderer: [a.fp.renderer, b.fp.renderer], elements: [a.fp.rows.length, b.fp.rows.length], fingerprintRowsDiffering: diffRows, imagesSame: JSON.stringify(a.fp.imgs) === JSON.stringify(b.fp.imgs), preloadsSame: JSON.stringify(a.fp.preloads) === JSON.stringify(b.fp.preloads), canvases: [a.fp.canvases, b.fp.canvases], pixelsDiffering: differing, pixelsDifferingOutsideArcade: differingOutsideArcade, maxChannelDelta: maxDelta, cookieWritten: b.fp.cookie };
  out.cases.push(row);
  console.log(JSON.stringify(row));
  if (SHOTS) { writeFileSync(join(SHOTS, `${c.name}-baseline.png`), Buffer.from(a.shot, "base64")); writeFileSync(join(SHOTS, `${c.name}-prototype.png`), Buffer.from(b.shot, "base64")); }
}
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
await cmp.close();
process.exit(0);
