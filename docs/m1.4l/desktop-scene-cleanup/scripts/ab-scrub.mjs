// M1.4AB: a station's hover, every running animation paused and set to t ms (full frames).
//   node ab-scrub.mjs <origin> <out-dir> <tag> <station> t1 t2 ...    OVERRIDES as aa-shoot.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [ORIGIN, OUT, TAG, ID, ...TS] = process.argv.slice(2);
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
await p.goto(`${ORIGIN}/lab-v2`); await sleep(2500);
await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 936 }); await sleep(2500);
const c = await p.eval(`(() => { const r = document.querySelector('[data-hotspot="${ID}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.75 }; })()`);
await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c.x, y: c.y });
await sleep(30);
await p.eval(`(() => { window.__as = document.getAnimations(); window.__as.forEach((a) => a.pause()); return 1; })()`);
for (const t of TS) {
  await p.eval(`window.__as.forEach((a) => { try { a.currentTime = ${t}; } catch {} }); 1`); await sleep(200);
  writeFileSync(join(OUT, `${TAG}-${ID}-t${String(t).padStart(4, "0")}.png`), Buffer.from((await p.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
}
await p.close(); process.exit(0);
