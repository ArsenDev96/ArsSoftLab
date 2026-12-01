// M1.4S.3: ../../background-experiment/scripts/bg-reveal.mjs adapted to the <picture> markup: the environment <img> is
// found by [data-scene-variant="v2"] img[data-gate], and counts as complete only once complete with currentSrc (the file
// the browser selected) ending in <background-path>. Otherwise unchanged. M1.4S.2 (from M1.4S.1 fv-fallback.mjs): what
// the gate reveals on a 12 Mbps / 70 ms first visit, for either background.
//   node ad-reveal.mjs <base> <trials> <out.json> <background-path> [shots-dir]
// Warm GPU (one unthrottled visit first), HTTP cache cleared per trial. Records how much of the background had arrived
// (DevTools dataReceived) when the gate's style was inserted, whether the <img> was complete, and compares a
// screenshot taken once the gate has faded in (before the background finishes) with one after everything has
// arrived: rows of the viewport whose mean absolute difference exceeds 8/255, and the mean difference overall.
// Screenshots are written only when a shots directory is given (not kept as evidence).
import { writeFileSync, mkdirSync } from "node:fs";
import { launch, sleep } from "../../first-paint/scripts/cdp2.mjs";

const [BASE, TRIALS = "3", OUT, BG_PATH, SHOTS] = process.argv.slice(2);
const BG = BG_PATH;
const loadOf = (page) => new Promise((ok) => { const off = page.on((m) => { if (m.method === "Page.loadEventFired") { off(); ok(); } }); });
async function go(page, url) { const l = loadOf(page); await page.send("Page.navigate", { url }); await l; }
const shot = async (page) => (await page.send("Page.captureScreenshot", { format: "png" })).data;

const page = await launch();
const cmp = await launch({ width: 400, height: 300 }); // decodes the two screenshots in a canvas
const results = [];
try {
  await page.send("Page.enable"); await page.send("Network.enable");
  await go(page, BASE + "/lab-v2"); await sleep(2500);
  for (let i = 0; i < Number(TRIALS); i++) {
    await go(page, BASE.replace("localhost", "127.0.0.1") + "/favicon.ico");
    await page.send("Network.clearBrowserCache");
    let bgId = null, got = 0, total = null, atOpen = null;
    const off = page.on((m) => {
      const p = m.params;
      if (m.method === "Network.requestWillBeSent" && p.request.url.endsWith(BG)) bgId = p.requestId;
      if (m.method === "Network.dataReceived" && p.requestId === bgId) got += p.dataLength;
      if (m.method === "Network.responseReceived" && p.requestId === bgId) total = Number(p.response.headers["Content-Length"] ?? p.response.headers["content-length"]);
    });
    await page.send("Network.emulateNetworkConditions", { offline: false, latency: 70, downloadThroughput: 1.5e6, uploadThroughput: 1.5e6 });
    const { identifier } = await page.send("Page.addScriptToEvaluateOnNewDocument", { source: `new MutationObserver((ms, o) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeName === "STYLE" && /lab-plate-gate\\{opacity:1\\}/.test(n.textContent)) { window.__open = performance.now(); o.disconnect(); } }).observe(document, { childList: true, subtree: true });` });
    page.send("Page.navigate", { url: BASE + "/lab-v2" });
    for (let t = 0; t < 15000; t += 20) { const o = await page.eval("window.__open ?? null").catch(() => null); if (o) { atOpen = { ms: Math.round(o), bytes: got, complete: await page.eval(`(() => { const i = document.querySelector('[data-scene-variant="v2"] img[data-gate]'); return i.complete && i.currentSrc.endsWith("${BG}"); })()`) }; break; } await sleep(20); }
    await sleep(270); // the gate's 240 ms fade
    const early = await shot(page);
    const earlyBytes = got;
    for (let t = 0; t < 15000; t += 100) { if (await page.eval(`(() => { const i = document.querySelector('[data-scene-variant="v2"] img[data-gate]'); return i.complete && i.currentSrc.endsWith("${BG}"); })()`).catch(() => false)) break; await sleep(100); }
    await sleep(800);
    const late = await shot(page);
    off();
    await page.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    await page.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(`${SHOTS}/fallback-${i}-early.png`, Buffer.from(early, "base64")); writeFileSync(`${SHOTS}/fallback-${i}-late.png`, Buffer.from(late, "base64")); }
    const diff = await cmp.eval(`(async () => {
      const load = (b) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = "data:image/png;base64," + b; });
      const [a, b] = await Promise.all([load(${JSON.stringify(early)}), load(${JSON.stringify(late)})]);
      const c = new OffscreenCanvas(a.width, a.height), x = c.getContext("2d");
      x.drawImage(a, 0, 0); const A = x.getImageData(0, 0, a.width, a.height).data; x.drawImage(b, 0, 0); const B = x.getImageData(0, 0, a.width, a.height).data;
      let rows = 0, first = null, sum = 0;
      for (let y = 0; y < a.height; y++) { let s = 0; for (let k = y * a.width * 4; k < (y + 1) * a.width * 4; k += 4) s += Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]); s /= a.width * 3; sum += s; if (s > 8) { rows++; if (first === null) first = y; } }
      return { height: a.height, rowsDiffering: rows, firstDifferingRow: first, meanDiff: Math.round((sum / a.height) * 100) / 100 };
    })()`);
    const r = { trial: i, gateOpenMs: atOpen?.ms, bgBytesAtOpen: atOpen?.bytes, bgBytesAtEarlyShot: earlyBytes, bgTotal: total, bgCompleteAtOpen: atOpen?.complete, ...diff };
    results.push(r); console.log(JSON.stringify(r));
  }
} finally { await page.close(); await cmp.close(); }
writeFileSync(OUT, JSON.stringify({ route: "/lab-v2", net: "12-70", collectedAt: new Date().toISOString(), results }, null, 1));
