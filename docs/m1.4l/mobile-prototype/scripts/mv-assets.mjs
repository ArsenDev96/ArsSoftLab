// M1.4V final verification: the production build in headless Chrome. What a phone-sized, Android-user-agent page
// downloads on a first visit (cache disabled) and on each station; running animations, views and canvases 100 ms, 1 s
// and 3 s after each selection; emulated landscape and back; the Lite preference; the fallback path (768 x 1024, desktop
// user agent, first and second visit); desktop Cinematic and Lite. Prototype on :3110.
//   node mv-assets.mjs <out.json>
import { writeFileSync } from "node:fs";
import { launch, sleep } from "../../../../scripts/visual/cdp.mjs";
const PROTO = "http://localhost:3110";
const PHONE_UA = { userAgent: "Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Mobile Safari/537.36", userAgentMetadata: { brands: [{ brand: "Chromium", version: "157" }], platform: "Android", platformVersion: "16", architecture: "", model: "", mobile: true } };
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
async function browser(w, h, phone) {
  const b = await launch({ width: w, height: h, touch: phone });
  if (phone) { await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await b.send("Emulation.setUserAgentOverride", PHONE_UA); }
  await b.send("Network.enable"); await b.send("Network.setCacheDisabled", { cacheDisabled: true });
  const reqs = new Map(); const errors = [];
  b.on((m) => {
    if (m.method === "Network.requestWillBeSent") reqs.set(m.params.requestId, { url: m.params.request.url, bytes: 0 });
    if (m.method === "Network.loadingFinished" && reqs.has(m.params.requestId)) reqs.get(m.params.requestId).bytes = m.params.encodedDataLength;
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
  });
  const take = () => { const all = [...reqs.values()]; reqs.clear(); const scene = all.filter((r) => new URL(r.url).pathname.startsWith("/scene/")); return { requests: all.length, kb: Math.round(all.reduce((s, r) => s + r.bytes, 0) / 1024), scene: scene.map((r) => new URL(r.url).pathname), sceneKb: Math.round(scene.reduce((s, r) => s + r.bytes, 0) / 1024) }; };
  return { b, take, errors };
}
const STATE = `(() => ({ renderer: document.querySelector("[data-lab-render]")?.dataset.labRender ?? (document.querySelector(".lab-camera") ? "cinematic" : null), cinematic: !!document.querySelector(".lab-camera"), canvases: document.querySelectorAll("canvas").length, views: document.querySelectorAll(".lab-mv-view").length, running: document.getAnimations().filter((a) => a.playState === "running").map((a) => (a.effect?.target?.className?.toString?.() ?? "").slice(0, 40) + ":" + (a.animationName ?? a.transitionProperty ?? "")), selector: getComputedStyle(document.querySelector(".lab-compact-mode") ?? document.body).display, cookie: document.cookie }))()`;
const out = {};
// A. Phone first visit and each station.
{ const { b, take, errors } = await browser(360, 691, true);
  await b.send("Network.deleteCookies", { name: "lab-layout", url: PROTO + "/lab-v2" });
  await b.send("Page.navigate", { url: PROTO + "/lab-v2" }); await sleep(5000);
  out.phoneLoad = { ...take(), ...(await b.eval(STATE)) };
  out.phoneStations = [];
  for (const id of STATIONS) {
    await b.eval(`document.querySelector('[data-dock-station="${id}"]').dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); document.querySelector('[data-dock-station="${id}"]').click()`);
    await sleep(100); const at100 = await b.eval(STATE);
    await sleep(900); const at1s = await b.eval(STATE);
    await sleep(2000); const at3s = await b.eval(STATE);
    out.phoneStations.push({ id, loaded: take(), at100ms: { views: at100.views, running: at100.running.length }, at1s: { views: at1s.views, running: at1s.running }, at3s: { views: at3s.views, running: at3s.running, canvases: at3s.canvases, cinematic: at3s.cinematic } });
    await b.eval(`document.querySelector('[data-dock-station="${id}"]').click()`); await sleep(800); take();
  }
  out.phoneAfterAll = await b.eval(STATE);
  // Landscape restoration (emulated, as on the phone): the scene must come back.
  await b.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 360, deviceScaleFactor: 2, mobile: true }); await sleep(4000);
  out.phoneLandscape = { ...(await b.eval(STATE)), loaded: { requests: take().requests } };
  await b.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 691, deviceScaleFactor: 2, mobile: true }); await sleep(2000);
  out.phonePortraitAgain = await b.eval(STATE);
  out.phoneErrors = errors; await b.send("Browser.close").catch(() => {}); }
// B. Lite preference on the phone: same downloads.
{ const { b, take, errors } = await browser(360, 691, true);
  await b.send("Page.navigate", { url: PROTO + "/lab-v2?render=lite" }); await sleep(5000);
  out.phoneLiteLoad = { ...take(), ...(await b.eval(STATE)), errors }; await b.send("Browser.close").catch(() => {}); }
// C. Fallback: a portrait window with a desktop UA (no mobile hint), first and second visit.
{ const { b, take, errors } = await browser(768, 1024, false);
  await b.send("Page.navigate", { url: PROTO + "/lab-v2" }); await sleep(6000);
  const first = { ...take(), ...(await b.eval(STATE)) };
  await b.send("Page.navigate", { url: PROTO + "/lab-v2" }); await sleep(5000);
  const second = { ...take(), ...(await b.eval(STATE)) };
  out.fallback768 = { first: { ...first, scene: first.scene.length }, second, errors }; await b.send("Browser.close").catch(() => {}); }
// D. Desktop: the scene, Cinematic and Lite.
for (const [k, path] of [["desktopCinematic", "/lab-v2"], ["desktopLite", "/lab-v2?render=lite"]]) {
  const { b, take, errors } = await browser(1648, 928, false);
  await b.send("Page.navigate", { url: PROTO + path }); await sleep(6000);
  const s = { ...take(), ...(await b.eval(STATE)) }; out[k] = { renderer: s.renderer, canvases: s.canvases, requests: s.requests, kb: s.kb, sceneFiles: s.scene.length, cookie: s.cookie, errors }; await b.send("Browser.close").catch(() => {});
}
writeFileSync(process.argv[2], JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify(out, (k, v) => (k === "scene" && Array.isArray(v) && v.length > 6 ? `${v.length} files` : v), 1));
process.exit(0);
