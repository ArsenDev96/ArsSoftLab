// M1.4AC: the layout boxes (getBoundingClientRect, transforms) of the layers the two platforms are drawn from, at rest.
//   node ac-rects.mjs <origin>
const [ORIGIN] = process.argv.slice(2);
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
const p = await launch({ width: 1672, height: 941 });
await p.goto(`${ORIGIN}/lab-v2`);
await sleep(3000);
const r = await p.eval(`(() => {
  const out = {};
  const desc = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { tag: e.tagName, rect: [r.x, r.y, r.width, r.height].map((v) => +v.toFixed(3)), transform: cs.transform, translate: cs.translate, willChange: cs.willChange }; };
  const add = (k, sel) => { out[k] = [...document.querySelectorAll(sel)].slice(0, 4).map(desc); };
  add("scene", "[data-scene-variant='v2']");
  add("env", "img[src*='lab-background'], [style*='lab-background']");
  add("exp-station", "[data-exp='station']");
  add("exp-parts", "[data-power='experience'][data-part]");
  add("exp-off-svg", "[data-power='experience'] svg");
  add("eng-parts", "[data-power='engineering'][data-part]");
  add("eng-off-svg", "[data-power='engineering'] svg");
  out.u = getComputedStyle(document.querySelector("[data-scene-variant='v2']")).getPropertyValue("--u");
  out.dpr = devicePixelRatio;
  return out;
})()`);
console.log(JSON.stringify(r, null, 1));
await p.close();
process.exit(0);
