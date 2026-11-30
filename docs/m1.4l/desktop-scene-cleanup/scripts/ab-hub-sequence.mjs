// M1.4AB: Educational's connection through the hub, frame by frame (desktop Cinematic, 1672 x 941, DPR 1).
//   node ab-hub-sequence.mjs <origin> <out-dir> <tag>
// OVERRIDES="url=file,..." serves local files in place of scene URLs (as aa-shoot.mjs; Windows paths, MSYS_NO_PATHCONV=1).
// Frames (full frame; crop afterwards): rest; charging at t ms after the hover (every running animation paused and set to
// t); powered (lifted, settled); draining at f of the charge windows' drain; returned (settled, compared with rest).
// Logs every Educational surge / charge animation's delay and duration and the charge front of the first part.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [ORIGIN, OUT, TAG] = process.argv.slice(2);
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
mkdirSync(OUT, { recursive: true });
const overrides = Object.fromEntries((process.env.OVERRIDES ?? "").split(",").filter(Boolean).map((kv) => kv.split("=")));
const p = await launch({ width: 1672, height: 941 });
if (Object.keys(overrides).length) {
  await p.send("Fetch.enable", { patterns: [{ urlPattern: "*/scene/*" }] });
  p.on(async (m) => {
    if (m.method !== "Fetch.requestPaused") return;
    const file = overrides[new URL(m.params.request.url).pathname];
    if (!file) return p.send("Fetch.continueRequest", { requestId: m.params.requestId });
    await p.send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: "image/png" }, { name: "Cache-Control", value: "no-store" }], body: readFileSync(file).toString("base64") });
  });
}
const shot = async (name) => writeFileSync(join(OUT, `${TAG}-${name}.png`), Buffer.from((await p.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
const FRONT = `(() => { const w = document.querySelector('[data-charge-window="educational"][data-charge-seg="0"][data-charge-kind="dim"]'); const m = new DOMMatrixReadOnly(getComputedStyle(w).transform); return +(m.m41 / w.offsetWidth).toFixed(4); })()`;
const TIMING = `(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('[data-surge="educational"], [data-charge-window="educational"]')).map((a) => { const t = a.effect.getComputedTiming(); const el = a.effect.target; return [el.dataset.chargeKind ? "charge-" + el.dataset.chargeKind : el.dataset.chargeContent !== undefined ? "charge-content" : Object.keys(el.dataset).join("|") || el.tagName, Math.round(t.delay ?? 0), Math.round(t.duration ?? 0)]; }))()`;
const log = { origin: ORIGIN, tag: TAG };

await p.goto(`${ORIGIN}/lab-v2`);
await sleep(2500);
await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 936 });
await sleep(2500);
log.rest_front = await p.eval(FRONT);
await shot("rest");

const c = await p.eval(`(() => { const r = document.querySelector('[data-hotspot="educational"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.75 }; })()`);
await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c.x, y: c.y });
await sleep(30);
await p.eval(`(() => { window.__as = document.getAnimations(); window.__as.forEach((a) => a.pause()); return 1; })()`);
log.charge_animations = await p.eval(TIMING);
log.charging = {};
for (const t of [0, 60, 120, 200, 300, 410, 500, 700]) {
  await p.eval(`window.__as.forEach((a) => { try { a.currentTime = ${t}; } catch {} }); 1`);
  await sleep(200);
  log.charging[t] = await p.eval(FRONT);
  await shot(`charge-t${String(t).padStart(4, "0")}`);
}
await p.eval(`window.__as.forEach((a) => { try { a.play(); } catch {} }); 1`);
await sleep(3500);
log.powered_front = await p.eval(FRONT);
await shot("powered");

await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 936 });
// Wait for the release's drain (its charge windows' animations, delayed), then pause what is live and scrub that.
// (Setting currentTime on an animation the release cancelled would revive it, so only live ones are taken.)
const drain = await p.eval(`new Promise((ok) => { const t0 = performance.now(); const tick = () => {
  const d = document.getAnimations().find((a) => a.effect?.target?.dataset?.chargeWindow === "educational" && (a.effect.getComputedTiming().delay ?? 0) > 0);
  if (d || performance.now() - t0 > 3000) { window.__as = document.getAnimations().filter((a) => a.playState !== "idle"); window.__as.forEach((a) => a.pause());
    const t = d?.effect.getComputedTiming(); ok(d ? { delay: t.delay, duration: t.duration } : null); } else requestAnimationFrame(tick); }; tick(); })`);
log.drain_animations = await p.eval(TIMING);
log.drain = drain;
log.draining = {};
if (drain) {
  for (const f of [0, 0.25, 0.5, 0.75, 1]) {
    const t = drain.delay + f * drain.duration;
    await p.eval(`window.__as.forEach((a) => { try { a.currentTime = ${t}; } catch {} }); 1`);
    await sleep(200);
    log.draining[f] = await p.eval(FRONT);
    await shot(`drain-${String(Math.round(f * 100)).padStart(3, "0")}`);
  }
}
await p.eval(`window.__as.forEach((a) => { try { a.play(); } catch {} }); 1`);
await sleep(3500);
log.returned_front = await p.eval(FRONT);
await shot("returned");
writeFileSync(join(OUT, `${TAG}-log.json`), JSON.stringify(log, null, 1));
console.log(JSON.stringify(log));
await p.close();
process.exit(0);
