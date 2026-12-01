// M1.4S.1: which Cinematic scene images the gate awaits, and which are visible at rest or only with a station active.
//   node fv-classify.mjs <base> <out.json>
// Unthrottled, desktop 1648 x 928 and mobile 390 x 844. For every <img>/<image> drawing a /scene/ file:
// - gated: has data-gate; awaited: matches the gate's selector, is inside the gate script's parent and precedes the
//   script in document order (the inline script only sees what was parsed before it); layer: its SceneLayer
// - visibility: the product of the computed opacity of the element and every ancestor (0 for display:none or
//   visibility:hidden), and its on-screen area, sampled 3 times over 1.5 s once the scene has settled
// at rest, with each station hovered (a real mouse move onto a point of its hotspot, 3 s for the energy to arrive), and
// with each station selected (?station=<id>).
import { writeFileSync } from "node:fs";
import { launch, sleep } from "../../first-paint/scripts/cdp2.mjs";

const [BASE, OUT] = process.argv.slice(2);
const STATIONS = ["engineering", "educational", "creative", "experience", "playground"];
const PROBE = `(() => {
  const script = [...document.scripts].find((s) => s.textContent.includes("__labGate=1"));
  const root = script && script.parentElement;
  const sel = "img[data-gate],image[data-gate]";
  const vw = innerWidth, vh = innerHeight;
  const eff = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden") return 0; o *= Number(s.opacity); } return o; };
  return [...document.querySelectorAll("img, image")].map((el) => {
    const raw = el.tagName === "IMG" ? el.currentSrc || el.src : el.href.baseVal;
    if (!raw || !raw.includes("/scene/")) return null;
    const url = new URL(raw, location.href).pathname;
    const b = el.getBoundingClientRect();
    const area = Math.max(0, Math.min(b.right, vw) - Math.max(b.left, 0)) * Math.max(0, Math.min(b.bottom, vh) - Math.max(b.top, 0));
    return { url, tag: el.tagName.toLowerCase(), gated: el.hasAttribute("data-gate"), awaited: !!(root && el.matches(sel) && root.contains(el) && (el.compareDocumentPosition(script) & Node.DOCUMENT_POSITION_FOLLOWING)), layer: el.closest("[data-layer]")?.getAttribute("data-layer") ?? null, gateLayer: !!el.closest(".lab-plate-gate"), opacity: Math.round(eff(el) * 1000) / 1000, area: Math.round(area) };
  }).filter(Boolean);
})()`;

async function sample(page) { const runs = []; for (let k = 0; k < 3; k++) { runs.push(await page.eval(PROBE)); await sleep(500); } return runs[0].map((e, i) => ({ ...e, opacity: Math.max(...runs.map((r) => r[i]?.opacity ?? 0)) })); }
const out = {};
for (const [view, w, h] of [["desktop", 1648, 928], ["mobile", 390, 844]]) {
  const page = await launch({ width: w, height: h, touch: view === "mobile" });
  try {
    await page.send("Page.enable");
    await page.goto(`${BASE}/lab-v2`); await sleep(4000);
    const rest = await sample(page);
    const hover = {}, active = {};
    if (view === "desktop") for (const s of STATIONS) {
      // a point whose topmost element is the station's hotspot (its clip-path is not a rectangle)
      const pt = await page.eval(`(() => { const h = document.querySelector('[data-hotspot="${s}"]'); const b = h.getBoundingClientRect(); for (let y = 0.5; y < 1; y += 0.05) for (let x = 0.5, k = 0; k < 20; k++, x = 0.5 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.025) { const px = b.left + b.width * x, py = b.top + b.height * y; const e = document.elementFromPoint(px, py); if (e && (e === h || h.contains(e))) return { x: px, y: py }; } return null; })()`);
      if (!pt) { console.log("no hover point for", s); continue; }
      await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y });
      await sleep(3000); hover[s] = await sample(page);
      await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 4, y: 4 }); await sleep(2000);
    }
    for (const s of STATIONS) { await page.goto(`${BASE}/lab-v2?station=${s}`); await sleep(3500); active[s] = await sample(page); }
    // one entry per element (an url can be drawn by several elements); hover / selected: that element's opacity
    const pick = (runs, s, i, e) => (runs[s] && runs[s][i]?.url === e.url ? runs[s][i].opacity : null);
    out[view] = rest.map((e, i) => ({ ...e, hover: Object.fromEntries(STATIONS.map((s) => [s, pick(hover, s, i, e)])), selected: Object.fromEntries(STATIONS.map((s) => [s, pick(active, s, i, e)])) }));
    console.log(view, out[view].length, "elements");
  } finally { await page.close(); }
}
writeFileSync(OUT, JSON.stringify({ route: "/lab-v2", collectedAt: new Date().toISOString(), note: "opacity: max of 3 samples at rest; hover / selected: the same element's opacity with that station hovered (desktop) or selected", elements: out }, null, 1));
