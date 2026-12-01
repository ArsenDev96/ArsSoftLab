// M1.5F: a Node port of af-contrast.py (same metric), for machines without Python; the PNG is decoded by headless Chrome.
// For each desktop About text element: its colour against the 95th-percentile-brightest background pixel in its box
// (the worst case behind the glyphs) and the median.   node docs/m1.5f/scripts/af-contrast.mjs <contrast-dir> <out.json>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const { launch } = await import("../../../scripts/visual/cdp.mjs");
const [D, OUT] = process.argv.slice(2);
const png = readFileSync(join(D, "about-background.png")).toString("base64");
const items = JSON.parse(readFileSync(join(D, "items.json"), "utf8"));
const p = await launch({ width: 800, height: 600 });
const rows = await p.eval(`(async () => {
  const img = new Image(); img.src = "data:image/png;base64,${png}"; await img.decode();
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
  const items = ${JSON.stringify(items)};
  // numpy's default percentile: linear interpolation between closest ranks.
  const pct = (s, q) => { const i = (s.length - 1) * q; const lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
  return items.map((it) => {
    const [x0, y0, x1, y1] = it.box; const L = [];
    for (let y = Math.max(0, y0); y < y1; y++) for (let x = Math.max(0, x0); x < x1; x++) { const k = (y * c.width + x) * 4; L.push(lum(data[k] / 255, data[k + 1] / 255, data[k + 2] / 255)); }
    L.sort((a, b) => a - b);
    const m = it.color.match(/[\\d.]+/g).slice(0, 3).map((v) => +v / 255);
    const fg = lum(...m);
    const ratio = (b) => (Math.max(fg, b) + 0.05) / (Math.min(fg, b) + 0.05);
    return { element: it.name, color: it.color, contrast_worst: +ratio(pct(L, 0.95)).toFixed(2), contrast_median: +ratio(pct(L, 0.5)).toFixed(2) };
  });
})()`);
await p.close();
for (const r of rows) console.log(`${r.element.slice(0, 34).padEnd(36)} worst ${String(r.contrast_worst).padStart(5)}  median ${r.contrast_median}`);
writeFileSync(OUT, JSON.stringify(rows, null, 1) + "\n");
process.exit(0);
