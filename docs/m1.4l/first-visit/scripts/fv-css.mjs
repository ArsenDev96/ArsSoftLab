// M1.4S.1: the scene files Cinematic draws through CSS (backgrounds and masks), and whether they show at rest.
//   node fv-css.mjs <base> <out.json>
// Desktop 1648 x 928, unthrottled. For every element whose computed background-image or mask-image uses a /scene/
// file: the element's effective opacity (product over ancestors; 0 for display:none / visibility:hidden) and on-screen
// area, at rest (3 samples over 1.5 s) and during each station's hover (every 100 ms for 3.5 s, a real mouse move).
// A mask file counts as visible when the masked element is.
import { writeFileSync } from "node:fs";
import { launch, sleep } from "../../first-paint/scripts/cdp2.mjs";

const [BASE, OUT] = process.argv.slice(2);
const STATIONS = ["engineering", "educational", "creative", "experience", "playground"];
const PROBE = `(() => {
  const vw = innerWidth, vh = innerHeight, out = {};
  const eff = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden") return 0; o *= Number(s.opacity); } return o; };
  for (const el of document.querySelectorAll("body *")) {
    const s = getComputedStyle(el);
    const urls = [s.backgroundImage, s.maskImage, s.webkitMaskImage].join(" ").match(/url\\("?[^")]*\\/scene\\/[^")]*"?\\)/g);
    if (!urls) continue;
    const b = el.getBoundingClientRect();
    const area = Math.max(0, Math.min(b.right, vw) - Math.max(b.left, 0)) * Math.max(0, Math.min(b.bottom, vh) - Math.max(b.top, 0));
    const o = area > 0 ? eff(el) : 0;
    for (const u of new Set(urls.map((x) => new URL(x.replace(/^url\\("?|"?\\)$/g, ""), location.href).pathname))) out[u] = Math.max(out[u] ?? 0, o);
  }
  return out;
})()`;
const merge = (acc, r) => { for (const [u, o] of Object.entries(r)) acc[u] = Math.max(acc[u] ?? 0, o); return acc; };

const page = await launch();
try {
  await page.send("Page.enable");
  await page.goto(`${BASE}/lab-v2`); await sleep(4000);
  const rest = {}; for (let k = 0; k < 3; k++) { merge(rest, await page.eval(PROBE)); await sleep(500); }
  const hover = {};
  for (const s of STATIONS) {
    const pt = await page.eval(`(() => { const h = document.querySelector('[data-hotspot="${s}"]'); const b = h.getBoundingClientRect(); for (let y = 0.5; y < 1; y += 0.05) for (let k = 0; k < 20; k++) { const x = 0.5 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.025; const px = b.left + b.width * x, py = b.top + b.height * y; const e = document.elementFromPoint(px, py); if (e && (e === h || h.contains(e))) return { x: px, y: py }; } return null; })()`);
    await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y });
    hover[s] = {}; for (let i = 0; i < 35; i++) { merge(hover[s], await page.eval(PROBE)); await sleep(100); }
    await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 4, y: 4 }); await sleep(2000);
  }
  const files = {};
  for (const u of new Set([...Object.keys(rest), ...STATIONS.flatMap((s) => Object.keys(hover[s]))])) files[u] = { rest: (rest[u] ?? 0) > 0.01, restOpacity: Math.round((rest[u] ?? 0) * 100) / 100, hover: STATIONS.filter((s) => (hover[s][u] ?? 0) > 0.01) };
  writeFileSync(OUT, JSON.stringify({ route: "/lab-v2", collectedAt: new Date().toISOString(), files }, null, 1));
  console.log(Object.keys(files).length, "CSS-drawn files;", Object.values(files).filter((f) => f.rest).length, "visible at rest");
} finally { await page.close(); }
