// M1.5F refinement: desktop About geometry against the Engineering station (camera at rest). For each visible text row
// (screen-reader-only text excluded): its box; then the smallest vertical clearance between rows that reach the
// Engineering icon horizontally and the label, and the smallest horizontal clearance between rows level with the label
// or icon and the icon. Also saves a capture per width.   node docs/m1.5f/scripts/af-geometry.mjs <origin> <out-dir> <tag> [1366 1648 1672]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");
const [ORIGIN, OUT, TAG, ...W] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });

const report = {};
const sizes = { 1366: 768, 1648: 928, 1672: 941 };
for (const w of (W.length ? W : ["1366", "1648", "1672"]).map(Number)) {
  const h = sizes[w];
  const p = await launch({ width: w, height: h, reducedMotion: true });
  const l = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
  await p.send("Page.navigate", { url: ORIGIN + "/" }); await l;
  await p.eval("document.fonts.ready.then(() => true)"); await sleep(2000);

  const c = await p.eval(`(() => { const a = [...document.querySelectorAll("header a")].find((a) => a.getClientRects().length && a.textContent.trim() === "About"); const r = a.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await p.click(c.x, c.y); await sleep(1200);
  await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: w - 5, y: h - 5 }); await sleep(300);
  const m = await p.eval(`(() => {
    const R = (r) => [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v));
    const u = parseFloat(getComputedStyle(document.querySelector("[data-about-panel]")).getPropertyValue("--u")) || null;
    const rows = [];
    for (const el of document.querySelectorAll("[data-about-panel] h2, [data-about-panel] p, [data-about-panel] a, [data-about-panel] > button")) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const byTop = {};
      for (let n; (n = walker.nextNode()); ) {
        if (n.parentElement.closest(".sr-only")) continue;
        const range = document.createRange(); range.selectNodeContents(n);
        for (const r of range.getClientRects()) { if (r.width < 1) continue; const k = Math.round(r.top / 4); byTop[k] = byTop[k] ? [Math.min(byTop[k][0], r.left), Math.min(byTop[k][1], r.top), Math.max(byTop[k][2], r.right), Math.max(byTop[k][3], r.bottom)] : [r.left, r.top, r.right, r.bottom]; }
      }
      for (const b of Object.values(byTop)) rows.push({ el: el.tagName + " " + el.textContent.trim().slice(0, 14), box: b.map(Math.round) });
    }
    const eng = document.getElementById("station-engineering-trigger");
    let icon = null; for (let n = eng; n && !icon; n = n.parentElement) icon = n.querySelector(".lab-station-icon");
    return { label: R(eng.getBoundingClientRect()), icon: icon ? R(icon.getBoundingClientRect()) : null, rows };
  })()`);
  const lab = m.label, ic = m.icon || m.label;
  let minDy = Infinity, minDx = Infinity;
  for (const r of m.rows) {
    const [a, b, c2, d] = r.box;
    // vertical clearance above label for rows that extend over the label/icon horizontally
    if (c2 > ic[0] - 2) minDy = Math.min(minDy, Math.min(lab[1], ic[1]) - d);
    // horizontal clearance to the icon for rows that sit at the icon/label height
    if (d > Math.min(lab[1], ic[1]) && b < Math.max(lab[3], ic[3]) + 40) minDx = Math.min(minDx, ic[0] - c2);
  }
  report[`${w}x${h}`] = { label: lab, icon: ic, verticalClearance: minDy, horizontalClearance: minDx, rows: m.rows };
  console.log(`${w}x${h} label ${lab} icon ${ic} | min vertical clearance (wide rows) ${minDy} | min horizontal clearance (narrow rows) ${minDx}`);
  for (const r of m.rows) console.log("   ", r.el.padEnd(16), r.box.join(","));
  const s = await p.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, `${TAG}-${w}.png`), Buffer.from(s.data, "base64"));
  await p.close();
}
writeFileSync(join(OUT, `${TAG}-geometry.json`), JSON.stringify(report, null, 1) + "\n");
process.exit(0);
