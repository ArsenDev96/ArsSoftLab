// M1.5E review captures beyond hm-compare.mjs's paired stills: a landscape phone navigating with the dock, and project
// pages returning to `/` (desktop and phone). Reduced motion, so frames are settled.
//   node docs/m1.5e/scripts/hm-review.mjs <origin> <out-dir>
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");
const [ORIGIN, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const UA = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
async function open(w, h, touch) {
  const p = await launch({ width: w, height: h, touch, reducedMotion: true });
  if (touch) await p.send("Emulation.setUserAgentOverride", { userAgent: UA });
  return p;
}
const nav = async (p, url) => { const l = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); }); await p.send("Page.navigate", { url }); await l; await sleep(3000); };
const press = async (p, sel, touch) => {
  const c = await p.eval(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel[0])})].find((e) => e.getClientRects().length && ${sel[1]}.test((e.getAttribute("aria-label") || e.textContent).trim())); e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (touch) { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [c] }); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else await p.click(c.x, c.y);
  await sleep(2500);
};
const shot = async (p, name) => { await p.screenshot(join(OUT, name + ".png")); console.log(name, await p.eval("location.pathname + location.search")); };
{
  const p = await open(844, 390, true);
  await nav(p, ORIGIN + "/");
  await shot(p, "05a-landscape-phone-rest");
  await press(p, ["[data-dock-station]", /^Engineering$/], true);
  await shot(p, "05b-landscape-phone-dock-engineering");
  await press(p, ["[data-station-panel][data-open] .lab-hero-project", /^SQLOrbit$/], true);
  await shot(p, "05c-landscape-phone-sqlorbit-selected");
  await p.close();
}
{
  const p = await open(1672, 941, false);
  await nav(p, ORIGIN + "/lab-v2/projects/wallpapers");
  await shot(p, "06a-project-wallpapers-desktop");
  await press(p, ["a", /^Back to the lab$/], false);
  await shot(p, "06b-returned-to-root-creative-desktop");
  await p.close();
}
{
  const p = await open(390, 844, true);
  await nav(p, ORIGIN + "/lab-v2/projects/aziz");
  await shot(p, "06c-project-aziz-phone");
  await press(p, ["a", /^Back to the lab$/], true);
  await shot(p, "06d-returned-to-root-playground-phone");
  await p.close();
}
process.exit(0);
