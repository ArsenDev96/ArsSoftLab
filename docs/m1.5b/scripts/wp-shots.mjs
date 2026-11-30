// M1.5B review captures of the Wallpapers page (PNG, outside tracked assets: docs/**/*.png is ignored).
//   node wp-shots.mjs <origin> <out-dir> [slug]
//   1 hero (desktop 1648 x 928, first screen)  2 full page (desktop)  3 full page (mobile 390 x 844)
//   4 Creative Studio -> Wallpapers: the lab with Creative Studio open and Wallpapers selected, then the page it opens
// Pages are captured after the statement's one-time rise has finished (it only runs when motion is allowed).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [ORIGIN, OUT, SLUG = "wallpapers"] = process.argv.slice(2);
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");
mkdirSync(OUT, { recursive: true });
const PAGE = `/lab-v2/projects/${SLUG}`;
const errors = [];
const watch = (p) => p.on((m) => { if (m.method === "Runtime.exceptionThrown" || (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")) errors.push(JSON.stringify(m.params).slice(0, 240)); });
const hide = (p) => p.eval(`(() => { const s = document.createElement("style"); s.textContent = "nextjs-portal{display:none!important}"; document.head.append(s); return 1; })()`);
const shot = async (p, name, full = false) => {
  let params = { format: "png" };
  if (full) {
    const m = await p.send("Page.getLayoutMetrics");
    const w = Math.ceil(m.cssContentSize.width), h = Math.ceil(m.cssContentSize.height);
    params = { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } };
  }
  writeFileSync(join(OUT, name), Buffer.from((await p.send("Page.captureScreenshot", params)).data, "base64"));
  console.log("shot", name);
};
const settle = async (p) => { await p.eval("document.fonts.ready.then(() => true)"); await sleep(1800); };

for (const [w, h, tag] of [[1648, 928, "desktop"], [390, 844, "mobile"]]) {
  const p = await launch({ width: w, height: h, touch: tag === "mobile" }); watch(p);
  await p.goto(ORIGIN + PAGE); await hide(p); await settle(p);
  if (tag === "desktop") await shot(p, `1-${SLUG}-hero-desktop-${w}x${h}.png`);
  await shot(p, `${tag === "desktop" ? 2 : 3}-${SLUG}-full-${tag}-${w}.png`, true);
  await p.close();
}
{
  const p = await launch({ width: 1648, height: 928 }); watch(p);
  await p.goto(`${ORIGIN}/lab-v2?station=creative&project=${SLUG}`); await hide(p); await sleep(3500);
  await shot(p, `4a-lab-creative-${SLUG}-selected.png`);
  await p.eval(`document.querySelector('[data-open-row="${SLUG}"] a[data-open-project="${SLUG}"]').click()`);
  for (let t = 0; t < 15000 && !(await p.eval(`location.pathname === "${PAGE}"`)); t += 100) await sleep(100);
  await hide(p); await settle(p);
  await shot(p, `4b-lab-to-${SLUG}-page.png`);
  await p.close();
}
console.log("errors", errors.length, errors.slice(0, 3).join("\n"));
process.exit(0);
