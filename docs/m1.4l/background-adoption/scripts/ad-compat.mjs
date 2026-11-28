// M1.4S.3: which background file the browser fetches and shows, and whether the gate waits for it.
//   node ad-compat.mjs <base-url> <out.json> [shots-dir]
// Run against a production server (next start). Desktop 1648 x 928, a fresh Chrome profile per visit.
//
// Cases (unthrottled, then three trials of each server-rendered case at 12 Mbps / 70 ms):
//   supported      /lab-v2 as served. Chrome decodes WebP, so the <source> and the typed preload apply.
//   unsupported    /lab-v2 with the document rewritten in flight (DevTools Fetch, response stage): every
//                  type="image/webp" attribute in the HTML (the <link rel=preload> and the <source>) becomes
//                  type="image/x-m14s3-unsupported", a type Chrome does not support. Chrome then skips the preload and
//                  the <source> exactly as a browser without WebP skips image/webp, and must fall back to the <img>'s PNG.
//                  This tests the markup's fallback path in Chrome; it is not a test in an old browser. The RSC payload
//                  is left as served (what such a browser would receive too).
//   client-nav     a project page (no scene), then its header link to /lab-v2: the scene mounts on the client, where
//                  React inserts the typed preload itself (react-dom preload) and creates the <picture>.
// For each: every request for a lab-background file (URL, initiator, priority, status, MIME type, bytes); the file the
// environment <img> shows (currentSrc); when it loaded and when its decode() resolved; when the gate's style was inserted;
// console errors, exceptions and failed requests. The unthrottled server-rendered cases are screenshotted once the scene
// is open (CSS animations frozen) and compared pixel for pixel, with a second supported capture as the noise reference.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { launch, sleep } from "../../first-paint/scripts/cdp2.mjs";

const [BASE, OUT, SHOTS] = process.argv.slice(2);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const NET_12 = { offline: false, latency: 70, downloadThroughput: 12e6 / 8, uploadThroughput: 12e6 / 8 };
const FAKE = "image/x-m14s3-unsupported";

// Injected before any page script: the environment <img>'s load and decode, and the gate's opening.
const PROBE = `(() => {
  const m = (window.__m = { env: null, envDecode: null, gate: null });
  // The environment is the scene's first gated <img> (the station images match the same selector further on).
  const isEnv = (i) => i instanceof HTMLImageElement && i === document.querySelector('[data-scene-variant="v2"] img[data-gate]');
  document.addEventListener("load", (e) => { if (isEnv(e.target) && !m.env) m.env = { t: performance.now(), src: e.target.currentSrc }; }, true);
  document.addEventListener("error", (e) => { if (isEnv(e.target)) m.envError = { t: performance.now(), src: e.target.currentSrc }; }, true);
  const dec = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = function () { const p = dec.call(this); if (isEnv(this)) p.then(() => { m.envDecode ??= performance.now(); }, () => {}); return p; };
  new MutationObserver(() => { if (!m.gate && [...document.querySelectorAll("style")].some((s) => s.textContent === ".lab-plate-gate{opacity:1}")) m.gate = performance.now(); })
    .observe(document, { childList: true, subtree: true, characterData: true });
})()`;

async function visit({ name, throttle = null, shot = null }) {
  const page = await launch({ width: 1648, height: 928 });
  const reqs = new Map(), errors = [];
  let rewritten = 0;
  page.on((msg) => {
    const p = msg.params;
    if (msg.method === "Network.requestWillBeSent" && /lab-background\./.test(p.request.url)) reqs.set(p.requestId, { url: new URL(p.request.url).pathname, initiator: p.initiator?.type, priority: p.request.initialPriority, sent: Math.round(p.timestamp * 1000) });
    if (msg.method === "Network.resourceChangedPriority" && reqs.has(p.requestId)) reqs.get(p.requestId).finalPriority = p.newPriority;
    if (msg.method === "Network.responseReceived" && reqs.has(p.requestId)) Object.assign(reqs.get(p.requestId), { status: p.response.status, mimeType: p.response.mimeType, cacheControl: p.response.headers["Cache-Control"] ?? p.response.headers["cache-control"], fromCache: p.response.fromDiskCache || p.response.fromPrefetchCache || false });
    if (msg.method === "Network.loadingFinished" && reqs.has(p.requestId)) reqs.get(p.requestId).bytes = p.encodedDataLength;
    if (msg.method === "Network.loadingFailed") errors.push(`failed: ${p.errorText} ${reqs.get(p.requestId)?.url ?? p.requestId}`);
    if (msg.method === "Runtime.exceptionThrown") errors.push(`exception: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`);
    if (msg.method === "Runtime.consoleAPICalled" && p.type === "error") errors.push(`console.error: ${p.args.map((a) => a.value ?? a.description).join(" ")}`.slice(0, 300));
    if (msg.method === "Log.entryAdded" && p.entry.level === "error") errors.push(`log: ${p.entry.text} ${p.entry.url ?? ""}`.slice(0, 300));
    if (msg.method === "Fetch.requestPaused") {
      (async () => {
        const body = await page.send("Fetch.getResponseBody", { requestId: p.requestId });
        let html = body.base64Encoded ? Buffer.from(body.body, "base64").toString("utf8") : body.body;
        html = html.replace(/type="image\/webp"/g, () => { rewritten++; return `type="${FAKE}"`; });
        const headers = (p.responseHeaders ?? []).filter((h) => !/^(content-length|content-encoding|transfer-encoding)$/i.test(h.name));
        await page.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: p.responseStatusCode, responseHeaders: headers, body: Buffer.from(html, "utf8").toString("base64") });
      })().catch((e) => errors.push(`rewrite: ${e.message}`));
    }
  });
  await page.send("Network.enable");
  await page.send("Log.enable");
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: PROBE });
  if (throttle) await page.send("Network.emulateNetworkConditions", throttle);
  if (name === "unsupported") await page.send("Fetch.enable", { patterns: [{ urlPattern: "*/lab-v2*", resourceType: "Document", requestStage: "Response" }] });

  let navStart = 0;
  if (name === "client-nav") {
    await page.send("Page.navigate", { url: `${BASE}/lab-v2/projects/arimap` });
    for (let i = 0; i < 100 && !(await page.eval(`document.readyState === "complete" && !!document.querySelector('header a[href="/lab-v2"]')`).catch(() => false)); i++) await sleep(100);
    await sleep(1500);
    reqs.clear();
    navStart = await page.eval("performance.now()");
    await page.eval(`(document.querySelector('header a[href="/lab-v2"]').click(), 1)`);
  } else {
    await page.send("Page.navigate", { url: `${BASE}/lab-v2` });
  }
  let st = null;
  for (let i = 0; i < 300; i++) {
    st = await page.eval(`(() => { const i = document.querySelector('[data-scene-variant="v2"] img[data-gate]'); return i ? { path: location.pathname, currentSrc: new URL(i.currentSrc || "about:blank").pathname, inPicture: i.parentElement.tagName === "PICTURE", sourceType: i.parentElement.querySelector("source")?.type ?? null, preloadTypes: [...document.querySelectorAll('link[rel="preload"][as="image"]')].filter((l) => /lab-background/.test(l.href)).map((l) => ({ href: new URL(l.href).pathname, type: l.type || null })), complete: i.complete, naturalWidth: i.naturalWidth, naturalHeight: i.naturalHeight, gateOpen: [...document.querySelectorAll("style")].some((s) => s.textContent === ".lab-plate-gate{opacity:1}"), m: window.__m ?? null } : null; })()`).catch(() => null);
    if (st && st.complete && st.gateOpen && st.m?.gate && st.m?.env) break;
    await sleep(100);
  }
  await sleep(2500);
  st.m = await page.eval("window.__m");
  if (shot) {
    await page.freezeAnimations(0); await page.finishTransitions(); await sleep(300);
    await page.screenshot(shot);
    // The background alone: every other element hidden (visibility), so only the selected file is drawn.
    await page.eval(`(() => { const s = document.createElement("style"); s.textContent = 'body *{visibility:hidden!important} [data-scene-variant="v2"] > picture > img, [data-scene-variant="v2"] > img:first-child{visibility:visible!important}'; document.head.append(s); return 1; })()`);
    await sleep(300);
    await page.screenshot(shot.replace(/\.png$/, "-env.png"));
  }
  await page.close();
  const m = st.m ?? {};
  const rel = (t) => (t == null ? null : Math.round(t - navStart));
  return {
    case: name, throttled: throttle ? "12 Mbps / 70 ms" : "none", htmlTypeAttributesRewritten: name === "unsupported" ? rewritten : undefined,
    shown: { currentSrc: st.currentSrc, inPicture: st.inPicture, sourceType: st.sourceType, preloads: st.preloadTypes, naturalSize: `${st.naturalWidth}x${st.naturalHeight}` },
    backgroundRequests: [...reqs.values()].map(({ sent, ...r }) => r),
    timing: { envLoaded: rel(m.env?.t), envLoadedSrc: m.env?.src ? new URL(m.env.src).pathname : null, envDecodeResolved: rel(m.envDecode), gateOpened: rel(m.gate), gateAfterSelectedImageDecoded: m.gate != null && m.envDecode != null ? m.gate >= m.envDecode : null, envError: m.envError ?? null },
    errors,
  };
}

const results = [];
const shot = (n) => (SHOTS ? join(SHOTS, `${n}.png`) : null);
results.push(await visit({ name: "supported", shot: shot("supported") }));
results.push(await visit({ name: "unsupported", shot: shot("unsupported") }));
results.push(await visit({ name: "supported", shot: shot("supported-2") })); // noise reference: the same case twice
results.push(await visit({ name: "client-nav" }));
for (let t = 0; t < 3; t++) for (const name of ["supported", "unsupported"]) results.push({ trial: t, ...(await visit({ name, throttle: NET_12 })) });
// Screenshot pairs: pixels that differ, their bounding box, and how many differ outside the Playground station's
// arcade screen, whose game is drawn by script and keeps running when CSS animations are frozen.
const ARCADE = { x0: 1000, y0: 240, x1: 1440, y1: 620 };
let screenshots = null;
if (SHOTS) {
  const raw = async (p) => (await sharp(readFileSync(p)).removeAlpha().raw().toBuffer({ resolveWithObject: true }));
  const cmp = async (p, q) => {
    const a = await raw(p), b = await raw(q), w = a.info.width;
    let px = 0, max = 0, outside = 0, bx = [Infinity, Infinity, -1, -1];
    for (let i = 0, k = 0; i < a.data.length; i += 3, k++) {
      const d = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2]));
      if (!d) continue;
      const x = k % w, y = (k / w) | 0;
      px++; max = Math.max(max, d); bx = [Math.min(bx[0], x), Math.min(bx[1], y), Math.max(bx[2], x), Math.max(bx[3], y)];
      if (x < ARCADE.x0 || x >= ARCADE.x1 || y < ARCADE.y0 || y >= ARCADE.y1) outside++;
    }
    return { size: `${w}x${a.info.height}`, differingPixels: px, maxChannelDelta: max, bbox: px ? bx : null, differingOutsidePlayground: outside };
  };
  screenshots = {
    playgroundRegion: ARCADE,
    supportedVsUnsupported: await cmp(shot("supported"), shot("unsupported")),
    supportedVsSupported: await cmp(shot("supported"), shot("supported-2")),
    backgroundOnly: { supportedVsUnsupported: await cmp(shot("supported-env"), shot("unsupported-env")) },
  };
}
for (const r of results) console.log(`${(r.case + (r.trial != null ? ` #${r.trial}` : "")).padEnd(16)} ${r.throttled.padEnd(16)} shows ${r.shown.currentSrc}  requests ${r.backgroundRequests.map((q) => `${q.url.split("/").pop()}(${q.initiator},${q.priority}${q.finalPriority ? "->" + q.finalPriority : ""},${q.status},${q.bytes})`).join(" ")}  loaded ${r.timing.envLoaded} decoded ${r.timing.envDecodeResolved} gate ${r.timing.gateOpened} gate-after-decode ${r.timing.gateAfterSelectedImageDecoded}  errors ${r.errors.length}`);
if (screenshots) console.log("screenshots:", JSON.stringify(screenshots));
writeFileSync(OUT, JSON.stringify({ base: BASE, results, screenshots }, null, 1) + "\n");
