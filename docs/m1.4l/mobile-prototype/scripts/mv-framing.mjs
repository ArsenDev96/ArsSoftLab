// M1.4V (refinement): the five station framings at the portrait sizes, in headless Chrome on this computer against the
// prototype build (:3110), with an Android user agent (so the server renders the station view), DPR 2.
//   node mv-framing.mjs <out.json> [shots-dir]
// For each size and station: the station box's on-screen rectangle, with and without the station's first project
// chosen, and whether it fits (inside the width, below the top edge, above the sheet; 4 px tolerance). For Experience,
// the purple pixels of Playground's cabinet in view (hue 250-330, saturation > 0.35, value > 0.3, above the dock), split
// into those behind the compact header (y < 60) and those in open view, in CSS px².
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { launch, sleep } from "../../../../scripts/visual/cdp.mjs";

const [OUT, SHOTS] = process.argv.slice(2);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const ORIGIN = "http://localhost:3110";
const SIZES = [[320, 568], [360, 691], [390, 844], [430, 932], [768, 1024], [1024, 1366]];
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const UA = { userAgent: "Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Mobile Safari/537.36", userAgentMetadata: { brands: [], platform: "Android", platformVersion: "16", architecture: "", model: "", mobile: true } };

const GEO = `(() => { const v = [...document.querySelectorAll(".lab-mv-view")].at(-1); const b = v.querySelector(".lab-mv-box").getBoundingClientRect(); const s = document.querySelector(".lab-station-info[data-open]"); const h = document.getElementById("lab-intro").getBoundingClientRect(); const sheetTop = Math.round(h.bottom - s.offsetHeight); const box = [b.left, b.top, b.right, b.bottom].map(Math.round); return { box, sheetTop, scale: +(v.querySelector(".lab-mv-stage").getBoundingClientRect().width / 1672).toFixed(3), views: document.querySelectorAll(".lab-mv-view").length, fits: b.left >= -4 && b.right <= innerWidth + 4 && b.top >= 0 && b.bottom <= sheetTop + 4, dockTop: Math.round(document.querySelector("[data-lab-dock]").getBoundingClientRect().top) }; })()`;
const PURPLE = `(async (d, dockTop) => { const i = new Image(); i.src = "data:image/png;base64," + d; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const D = x.getImageData(0, 0, i.width, i.height).data; const dpr = i.width / innerWidth; let under = 0, open = 0;
  for (let k = 0; k < D.length; k += 4) { const r = D[k]/255, g = D[k+1]/255, b = D[k+2]/255, mx = Math.max(r,g,b), mn = Math.min(r,g,b); if (mx < .3 || (mx-mn)/mx < .35) continue; let h; if (mx === r) h = 60*(((g-b)/(mx-mn))%6); else if (mx === g) h = 60*((b-r)/(mx-mn)+2); else h = 60*((r-g)/(mx-mn)+4); if (h < 0) h += 360; if (h < 250 || h > 330) continue; const y = Math.floor(k/4/i.width)/dpr; if (y > dockTop - 2) continue; if (y < 60) under++; else open++; }
  return { behindHeader: Math.round(under/dpr/dpr), open: Math.round(open/dpr/dpr) }; })`;

const out = [];
for (const [w, h] of SIZES) {
  const b = await launch({ width: w, height: h, touch: true });
  await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: w > 800 ? 1 : 2, mobile: true });
  await b.send("Emulation.setUserAgentOverride", UA);
  await b.send("Page.navigate", { url: ORIGIN + "/lab-v2" });
  await sleep(5000);
  for (const id of STATIONS) {
    await b.eval(`document.querySelector('[data-dock-station="${id}"]').click()`);
    await sleep(1000);
    const station = await b.eval(GEO);
    let purple = null;
    if (id === "experience" || id === "playground") {
      const shot = (await b.send("Page.captureScreenshot", { format: "png" })).data;
      if (id === "experience") purple = await b.eval(`${PURPLE}(${JSON.stringify(shot)}, ${station.dockTop})`);
      if (SHOTS) writeFileSync(join(SHOTS, `${id}-${w}x${h}.png`), Buffer.from(shot, "base64"));
    }
    await b.eval(`document.querySelector(".lab-station-info[data-open] .lab-hero-project").click()`);
    await sleep(1200);
    const project = await b.eval(GEO);
    await b.eval(`document.querySelector('[data-dock-station="${id}"]').click()`);
    await sleep(800);
    const row = { size: `${w}x${h}`, station: id, ...station, project: { box: project.box, sheetTop: project.sheetTop, fits: project.fits, views: project.views }, ...(purple ? { purple } : {}) };
    delete row.dockTop;
    out.push(row);
    console.log(`${row.size.padEnd(9)} ${id.padEnd(12)} scale ${row.scale} box ${row.box} sheet ${row.sheetTop} fits ${row.fits} | project box ${row.project.box} sheet ${row.project.sheetTop} fits ${row.project.fits}${purple ? ` | purple open ${purple.open}, behind header ${purple.behindHeader}` : ""}`);
  }
  await b.send("Browser.close").catch(() => {});
}
writeFileSync(OUT, JSON.stringify({ method: "headless Chrome, Android user agent, DPR 2 (1 at 1024 x 1366), prototype build", rows: out }, null, 1) + "\n");
process.exit(0);
