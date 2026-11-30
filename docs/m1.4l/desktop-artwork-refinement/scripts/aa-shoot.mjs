// M1.4AA capture: the desktop Cinematic lab at the scene's native size (1672 x 941, DPR 1), every animation paused
// at a fixed time, so two builds (or two candidate asset sets) give comparable frames.
//   node aa-shoot.mjs <origin> <out-dir> <tag> [state ...]     state: rest | hover-<station>
//   LAB_QUERY="?render=lite" captures the Lite scene instead.
// OVERRIDES="url=file,url=file" serves local files in place of those scene URLs (DevTools Fetch interception; nothing on
// disk under public/ changes). Under Git Bash, set MSYS_NO_PATHCONV=1: it otherwise rewrites the first "/scene/..." into a
// Windows path and that override silently never matches. LOG_FETCH=1 lists the intercepted requests.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [ORIGIN, OUT, TAG, ...STATES] = process.argv.slice(2);
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
mkdirSync(OUT, { recursive: true });
const W = 1672, H = 941;
const overrides = Object.fromEntries((process.env.OVERRIDES ?? "").split(",").filter(Boolean).map((kv) => kv.split("=")));

const p = await launch({ width: W, height: H });
const errors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
});
if (Object.keys(overrides).length) {
  await p.send("Fetch.enable", { patterns: [{ urlPattern: "*/scene/*" }] });
  p.on(async (m) => {
    if (m.method !== "Fetch.requestPaused") return;
    const path = new URL(m.params.request.url).pathname;
    const file = overrides[path];
    if (process.env.LOG_FETCH) console.log("paused", path, file ? "-> override" : "");
    if (!file) return p.send("Fetch.continueRequest", { requestId: m.params.requestId });
    const body = readFileSync(file).toString("base64");
    await p.send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: "image/png" }, { name: "Cache-Control", value: "no-store" }], body });
  });
}

const freeze = async (t) => {
  await p.eval(`(() => { for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = Math.min(${t}, (a.effect?.getComputedTiming?.().endTime ?? ${t}) || ${t}); } catch {} } return true; })()`);
  await sleep(250);
};
const hover = async (id) => {
  const c = await p.eval(`(() => { const e = document.querySelector('[data-hotspot="${id}"]'); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.75 }; })()`);
  await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c.x, y: c.y });
};

await p.goto(`${ORIGIN}/lab-v2${process.env.LAB_QUERY ?? ""}`);
await sleep(2500);
const scene = await p.eval(`(() => { const r = (document.querySelector("[data-scene-variant='v2']") ?? document.querySelector("[data-lab-render]")).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => +v.toFixed(2)); })()`);
console.log("scene box", JSON.stringify(scene));
for (const state of STATES.length ? STATES : ["rest"]) {
  if (state === "rest") {
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: H - 5 });
    await sleep(2500);
    await freeze(1000);
  } else if (state.startsWith("hover-")) {
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: H - 5 });
    await sleep(2000);
    await hover(state.slice(6));
    await sleep(4000); // energy arrives, station lifts, everything settles
    await freeze(1e7);
  }
  const shot = await p.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, `${TAG}-${state}.png`), Buffer.from(shot.data, "base64"));
  // resume for the next state
  await p.eval("document.getAnimations().forEach((a) => { try { a.play(); } catch {} })");
  console.log("shot", `${TAG}-${state}.png`);
}
console.log("errors", errors.length, JSON.stringify(errors.slice(0, 3)));
await p.close();
process.exit(0);
