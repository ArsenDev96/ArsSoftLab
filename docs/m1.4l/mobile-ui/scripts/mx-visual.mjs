// M1.4X: visual equivalence on the phone. For the baseline (captured twice: the capture noise) and each candidate of a
// plan (mx-plans.mjs), the same settled states are captured on the POCO C85, clipped to the visual viewport (the
// default capture pads 56 CSS px, M1.4V §12.3):
//   rest, engineering (selected, cross-fade done), engineering-project (its first project chosen), menu (open)
// Each capture is compared with the first baseline, pixel for pixel, in regions measured on the page (sheet, dock,
// the selected dock button, header, whole screen): pixels whose largest channel differs by more than 8 and by more
// than 24 (of 255), the mean channel difference, the largest. Differences are computed in headless Chrome on the
// computer (a canvas; only the counts come back). Screenshots go to <shots-dir> only (not committed).
//   node mx-visual.mjs <plan> <out.json> <shots-dir>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { launch } from "../../../../scripts/visual/cdp.mjs";
import { go, LAB, open, session, setCss, sleep, dockSel } from "./mx-lib.mjs";
import { PLANS } from "./mx-plans.mjs";

const [PLAN, OUT, SHOTS] = process.argv.slice(2);
mkdirSync(SHOTS, { recursive: true });
const plan = PLANS[PLAN];
const h = await open();
const s = session(h);
const page = h.page;

const REGIONS = `(() => { const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return b.width && b.height ? [b.x, b.y, b.width, b.height].map((v) => Math.round(v)) : null; };
  return { sheet: r(".lab-station-info[data-open]"), dock: r(".lab-dock-list"), button: r("[data-dock-station][data-selected]") ?? r('[data-dock-station="engineering"]'), header: r(".lab-compact-header"), menu: r(".lab-compact-menu"), all: [0, 0, innerWidth, innerHeight] }; })()`;
const shot = async () => (await page.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 360, height: 691, scale: 1 } })).data;

async function states(tag) {
  const out = {};
  await go(page, LAB); await sleep(3500);
  out.rest = { png: await shot(), regions: await page.eval(REGIONS) };
  await s.tapSel(dockSel("engineering"), 2000);
  out.engineering = { png: await shot(), regions: await page.eval(REGIONS) };
  await s.tapSel(".lab-station-info[data-open] .lab-hero-project", 2000);
  out["engineering-project"] = { png: await shot(), regions: await page.eval(REGIONS) };
  await s.toLab();
  await s.tapSel(".lab-compact-menu-button", 1500);
  out.menu = { png: await shot(), regions: await page.eval(REGIONS) };
  await s.tapSel(".lab-compact-menu-button", 1200);
  for (const [k, v] of Object.entries(out)) writeFileSync(join(SHOTS, `${tag}-${k}.png`), Buffer.from(v.png, "base64"));
  return out;
}

const cmp = await launch({ width: 400, height: 300 });
const diff = (a, b, regions) => cmp.eval(`(async () => {
  const load = async (d) => { const i = new Image(); i.src = "data:image/png;base64," + d; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: x.getImageData(0, 0, i.width, i.height).data }; };
  const A = await load("${a}"), B = await load("${b}"); const k = A.w / 360; const out = {};
  for (const [name, r] of Object.entries(${JSON.stringify(regions)})) { if (!r) continue; const [x0, y0, w, h] = r.map((v) => Math.round(v * k)); let n = 0, over8 = 0, over24 = 0, sum = 0, max = 0;
    for (let y = Math.max(0, y0); y < Math.min(A.h, y0 + h); y++) for (let x = Math.max(0, x0); x < Math.min(A.w, x0 + w); x++) { const i = (y * A.w + x) * 4; const d = Math.max(Math.abs(A.d[i] - B.d[i]), Math.abs(A.d[i + 1] - B.d[i + 1]), Math.abs(A.d[i + 2] - B.d[i + 2])); n++; sum += d; if (d > 8) over8++; if (d > 24) over24++; if (d > max) max = d; }
    out[name] = { px: n, over8, over24, meanDelta: +(sum / n).toFixed(2), maxDelta: max }; }
  return out; })()`);

const base = await states("baseline");
const base2 = await states("baseline-repeat");
const result = { plan: PLAN, method: "see header", comparisons: {} };
const compare = async (name, cap) => { result.comparisons[name] = {}; for (const st of Object.keys(base)) result.comparisons[name][st] = await diff(base[st].png, cap[st].png, base[st].regions); console.log(name, JSON.stringify(Object.fromEntries(Object.entries(result.comparisons[name]).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([r, x]) => [r, `${x.over8}/${x.over24} max ${x.maxDelta}`]))])))); };
await compare("baseline-repeat", base2);
for (const x of plan.experiments) {
  await setCss(page, x.css); await sleep(300);
  const v = await page.eval(x.verify); if (!v?.ok) throw new Error(`${x.name} not applied`);
  // states() reloads the page, which drops the injected style: re-inject after every navigation.
  const cap = await (async () => {
    const out = {};
    await go(page, LAB); await setCss(page, x.css); await sleep(3500);
    out.rest = { png: await shot() };
    await s.tapSel(dockSel("engineering"), 2000); out.engineering = { png: await shot() };
    await s.tapSel(".lab-station-info[data-open] .lab-hero-project", 2000); out["engineering-project"] = { png: await shot() };
    await s.toLab(); await s.tapSel(".lab-compact-menu-button", 1500); out.menu = { png: await shot() };
    await s.tapSel(".lab-compact-menu-button", 1200);
    for (const [k, c] of Object.entries(out)) writeFileSync(join(SHOTS, `${x.name}-${k}.png`), Buffer.from(c.png, "base64"));
    return out;
  })();
  await compare(x.name, cap);
  await setCss(page, null);
}
result.regions = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v.regions]));
writeFileSync(OUT, JSON.stringify(result, null, 1) + "\n");
await cmp.send("Browser.close").catch(() => {});
h.close();
process.exit(0);
