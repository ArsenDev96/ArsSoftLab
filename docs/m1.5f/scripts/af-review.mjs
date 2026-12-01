// M1.5F review captures (local, git-ignored): About open on desktop, phone and landscape phone, the header, the
// project pages' contact (top and footer, desktop and phone) and the resting homepage. Reduced motion: settled frames.
//   node docs/m1.5f/scripts/af-review.mjs <origin> <out-dir>
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");
const [ORIGIN, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const UA = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";

async function open(w, h, touch = false) {
  const p = await launch({ width: w, height: h, touch, reducedMotion: true });
  if (touch) await p.send("Emulation.setUserAgentOverride", { userAgent: UA });
  return p;
}
const nav = async (p, url) => {
  const l = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
  await p.send("Page.navigate", { url }); await l; await p.eval("document.fonts.ready.then(() => true)"); await sleep(2500);
};
const press = async (p, sel, re, touch) => {
  const c = await p.eval(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getClientRects().length && ${re}.test((e.getAttribute("aria-label") || e.textContent).replace(/\\s+/g, " ").trim())); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!c) throw new Error(`nothing: ${sel} ${re}`);
  if (touch) { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [c] }); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
  else await p.click(c.x, c.y);
  await sleep(900);
};
const shot = async (p, name, clip) => {
  const r = await p.send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
  const { writeFileSync } = await import("node:fs");
  writeFileSync(join(OUT, name + ".png"), Buffer.from(r.data, "base64"));
  console.log(name);
};
const aboutDesktop = async (w, h, name) => {
  const p = await open(w, h); await nav(p, ORIGIN + "/"); await press(p, "header a", /^About$/); await shot(p, name); await p.close();
};
const aboutTouch = async (w, h, name) => {
  const p = await open(w, h, true); await nav(p, ORIGIN + "/");
  await press(p, "header button", /^Menu$/, true); await press(p, ".lab-compact-menu a", /^About$/, true);
  await shot(p, name); await p.close();
};

// 1, 7: About on desktop; the resting homepage (artwork reference).
await aboutDesktop(1672, 941, "01-about-desktop-1672");
await aboutDesktop(1648, 928, "01-about-desktop-1648");
await aboutDesktop(1366, 768, "01-about-desktop-1366");
{
  const p = await open(1672, 941); await nav(p, ORIGIN + "/");
  await shot(p, "07-home-rest-1672");
  // 2: the header, About closed (no search; Let's Talk; Cinematic/Lite).
  await shot(p, "02-header-1672", { x: 0, y: 0, width: 1672, height: 90 });
  await p.close();
}
// 3: About on phones (compact menu -> About: the sheet above the dock).
await aboutTouch(390, 844, "03-about-phone-390");
await aboutTouch(320, 640, "03-about-phone-320");
await aboutTouch(768, 1024, "03-about-tablet-768");
// 4: About on landscape phones (the sheet beside the scene).
await aboutTouch(763, 251, "04-about-landscape-763x251");
await aboutTouch(844, 390, "04-about-landscape-844x390");
// 5, 6: project pages, top and footer.
for (const [w, h, touch, tag] of [[1648, 928, false, "desktop-1648"], [390, 844, true, "phone-390"], [768, 1024, true, "tablet-768"]]) {
  const p = await open(w, h, touch);
  await nav(p, ORIGIN + "/lab-v2/projects/aziz");
  await shot(p, `0${touch ? 6 : 5}-project-aziz-top-${tag}`);
  await p.eval(`document.querySelector("footer").scrollIntoView({ block: "end" }), true`); await sleep(600);
  await shot(p, `0${touch ? 6 : 5}-project-aziz-footer-${tag}`);
  await p.close();
}
process.exit(0);
