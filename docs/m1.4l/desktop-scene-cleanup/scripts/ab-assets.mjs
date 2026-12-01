// M1.4AB: which scene images a page really loads, and how they are cached.
//   node ab-assets.mjs <origin> [<out.json>]
// Loads the desktop Cinematic lab (1672 x 941), powers each station in turn, and lists every /scene/ request
// (DevTools Network, so a request served from the browser cache is listed too). Fails (exit 1) if a superseded path
// (SUPERSEDED: the files M1.4AB moved) is requested, if any URL is fetched twice, or if a request fails.
// Then asks the server for each moved path's headers, old and new.
import { writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
const [ORIGIN, OUT] = process.argv.slice(2);
const MOVES = {
  "/scene/v2/m14f1/educational.png": "/scene/v2/m14ab/educational.png",
  "/scene/v2/m14h2/educational-body.png": "/scene/v2/m14ab/educational-body.png",
  "/scene/v2/m14h2/educational-strip-off.png": "/scene/v2/m14ab/educational-strip-off.png",
  "/scene/v2/m14h1/engineering-strip-off.png": "/scene/v2/m14ab/engineering-strip-off.png",
  "/scene/v2/m14e/hub-light.png": "/scene/v2/m14ab/hub-light.png",
  "/scene/v2/m14h3/creative-strip-off.png": "/scene/v2/m14aa/creative-strip-off.png",
  "/scene/v2/m14h4/experience-strip-off.png": "/scene/v2/m14aa/experience-strip-off.png",
  "/scene/v2/m14i2/m14f1-educational.png": "/scene/v2/m14i2/m14ab-educational.png",
  "/scene/v2/m14i2/m14h2-educational-body.png": "/scene/v2/m14i2/m14ab-educational-body.png",
  "/scene/v2/m14i2/m14h2-educational-strip-off.png": "/scene/v2/m14i2/m14ab-educational-strip-off.png",
  "/scene/v2/m14i2/m14h1-engineering-strip-off.png": "/scene/v2/m14i2/m14ab-engineering-strip-off.png",
  "/scene/v2/m14i2/m14h3-creative-strip-off.png": "/scene/v2/m14i2/m14aa-creative-strip-off.png",
  "/scene/v2/m14i2/m14h4-experience-strip-off.png": "/scene/v2/m14i2/m14aa-experience-strip-off.png",
};
const SUPERSEDED = new Set(Object.keys(MOVES));
const p = await launch({ width: 1672, height: 941 });
const reqs = new Map(), failed = [];
p.on((m) => {
  if (m.method === "Network.requestWillBeSent") {
    const u = new URL(m.params.request.url);
    if (u.pathname.startsWith("/scene/")) reqs.set(m.params.requestId, { path: u.pathname, status: null });
  }
  if (m.method === "Network.responseReceived" && reqs.has(m.params.requestId)) reqs.get(m.params.requestId).status = m.params.response.status;
  if (m.method === "Network.loadingFailed" && reqs.has(m.params.requestId)) failed.push(reqs.get(m.params.requestId).path);
});
await p.send("Network.enable", {});
await p.goto(`${ORIGIN}/lab-v2`); await sleep(3000);
for (const id of ["engineering", "educational", "playground", "creative", "experience"]) {
  const c = await p.eval(`(() => { const r = document.querySelector('[data-hotspot="${id}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.75 }; })()`);
  await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c.x, y: c.y }); await sleep(2500);
  await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 936 }); await sleep(1500);
}
await p.close();
const list = [...reqs.values()];
const count = {};
for (const r of list) count[r.path] = (count[r.path] ?? 0) + 1;
const dup = Object.entries(count).filter(([, n]) => n > 1);
const old = list.filter((r) => SUPERSEDED.has(r.path)).map((r) => r.path);
const moved = Object.values(MOVES).map((n) => ({ path: n, requested: count[n] ?? 0 }));
const headers = {};
for (const [o, n] of Object.entries(MOVES)) {
  for (const path of [o, n]) {
    const r = await fetch(ORIGIN + path, { method: "HEAD" });
    headers[path] = { status: r.status, cacheControl: r.headers.get("cache-control") };
  }
}
for (const path of ["/scene/static-lite/plate.webp", "/scene/static-lite/on-engineering.webp"]) {
  const r = await fetch(ORIGIN + path, { method: "HEAD" });
  headers[path] = { status: r.status, cacheControl: r.headers.get("cache-control") };
}
const res = { origin: ORIGIN, sceneRequests: list.length, distinct: Object.keys(count).length, duplicates: dup, superseded_requested: old, failed, bad_status: list.filter((r) => r.status && r.status >= 400), moved_requested: moved, headers };
if (OUT) writeFileSync(OUT, JSON.stringify(res, null, 1) + "\n");
console.log(JSON.stringify({ sceneRequests: res.sceneRequests, distinct: res.distinct, duplicates: dup, superseded_requested: old, failed, bad_status: res.bad_status, never_requested: moved.filter((m) => !m.requested).map((m) => m.path) }));
process.exit(old.length || dup.length || failed.length || res.bad_status.length ? 1 : 0);
