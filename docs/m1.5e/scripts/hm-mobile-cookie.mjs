// M1.5E: first-visit loading and the lab-layout cookie, the new lab at `/` (:3120, working tree) against the approved
// one at `/lab-v2` (:3121, a028b94). Production builds, headless Chrome with device emulation: DESKTOP-EMULATED, not a
// physical phone. Phones send an Android Chrome user agent (the server's first-visit guess reads it); the tablet sends a
// desktop one, as iPadOS Safari does.
//   loading  per case and server, a fresh profile: the HTML (bytes, /scene/ references, image preloads), the renderer
//            mounted, the images requested and their bytes, canvases, running animations after the page settles, the
//            RSC refetches (router.refresh); then a dock station is tapped and the images that loads are counted
//   cookie   fresh profile; a returning visitor's reload; a landscape phone's first visit and reload; and a visitor who
//            has the old cookie (path=/lab-v2, set by the a028b94 lab) arriving at the new lab. Cookies are per host,
//            not per port, so both servers share one jar in a profile, as one site would.
//   node docs/m1.5e/scripts/hm-mobile-cookie.mjs <out.json>
import { writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");

const [OUT] = process.argv.slice(2);
const BASE = "http://localhost:3121", NEW = "http://localhost:3120";
const PHONE_UA = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const out = { note: "Desktop Chrome with device emulation (headless); no physical device.", loading: [], cookie: [] };

async function open({ w, h, touch, ua }) {
  const p = await launch({ width: w, height: h, touch });
  await p.send("Network.enable");
  if (ua) await p.send("Emulation.setUserAgentOverride", { userAgent: ua });
  const net = [];
  p.on((m) => {
    if (m.method === "Network.responseReceived") net.push({ id: m.params.requestId, url: m.params.response.url, type: m.params.type, status: m.params.response.status });
    if (m.method === "Network.loadingFinished") { const r = net.find((n) => n.id === m.params.requestId); if (r) r.bytes = m.params.encodedDataLength; }
  });
  const errors = [];
  p.on((m) => {
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
  });
  const nav = async (url) => {
    const loaded = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
    await p.send("Page.navigate", { url });
    await loaded;
    await sleep(3500);
  };
  const reload = async () => {
    const loaded = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
    await p.send("Page.reload", { ignoreCache: false });
    await loaded;
    await sleep(3500);
  };
  const cookies = async () => (await p.send("Network.getAllCookies")).cookies.map((c) => `${c.name}=${c.value}; path=${c.path}; ${c.expires > 0 ? Math.round((c.expires * 1000 - Date.now()) / 86400000) + " days" : "session"}`);
  const state = () => p.eval(`({ url: location.pathname + location.search, renderer: document.querySelector("[data-lab-render]")?.dataset.labRender ?? (document.querySelector(".lab-camera") ? "cinematic" : null), dock: getComputedStyle(document.querySelector("[data-lab-dock]") || document.body).display !== "none", canvases: document.querySelectorAll("canvas").length, running: document.getAnimations().filter((a) => a.playState === "running").length, infinite: document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming?.().endTime === Infinity).length })`);
  return { p, net, errors, nav, reload, cookies, state };
}
const summarize = (net, from = 0) => {
  const n = net.slice(from);
  const img = n.filter((r) => r.type === "Image");
  return { images: img.length, imageKB: Math.round(img.reduce((s, r) => s + (r.bytes || 0), 0) / 1024), sceneImages: img.filter((r) => r.url.includes("/scene/v2/")).length, liteImages: img.filter((r) => r.url.includes("/scene/static-lite/")).length, rscRefetches: n.filter((r) => r.type === "Fetch" && /_rsc=/.test(r.url)).length, documents: n.filter((r) => r.type === "Document").map((r) => r.status + " " + new URL(r.url).pathname + new URL(r.url).search) };
};
const html = async (url, ua) => {
  const t = await (await fetch(url, { headers: { "user-agent": ua } })).text();
  return { bytes: t.length, sceneRefs: (t.match(/\/scene\/(v2|static-lite)\//g) ?? []).length, imagePreloads: (t.match(/<link[^>]*rel="preload"[^>]*as="image"/g) ?? []).length };
};

const LOAD = [
  { name: "phone-portrait-390x844", w: 390, h: 844, touch: true, ua: PHONE_UA, tap: "engineering" },
  { name: "phone-portrait-360x691", w: 360, h: 691, touch: true, ua: PHONE_UA, tap: "creative" },
  { name: "phone-landscape-844x390", w: 844, h: 390, touch: true, ua: PHONE_UA, tap: "playground" },
  { name: "tablet-portrait-768x1024", w: 768, h: 1024, touch: true, ua: null, tap: "experience" },
  { name: "desktop-1672x941", w: 1672, h: 941, touch: false, ua: null },
];
for (const c of LOAD) {
  const row = { name: c.name };
  for (const [k, origin, path] of [["lab-v2 (a028b94)", BASE, "/lab-v2"], ["/ (new)", NEW, "/"]]) {
    const s = await open(c);
    await s.nav(origin + path);
    const first = summarize(s.net);
    const st = await s.state();
    let tap = null;
    if (c.tap) {
      const n0 = s.net.length;
      const ctr = await s.p.eval(`(() => { const b = document.querySelector('[data-dock-station="${c.tap}"]'); if (!b || !b.getClientRects().length) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      if (ctr) {
        await s.p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [ctr] });
        await s.p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await sleep(2500);
        tap = { ...summarize(s.net, n0), selected: await s.p.eval(`document.querySelector("[data-station-panel][data-open]")?.dataset.stationPanel ?? null`), url: await s.p.eval("location.pathname + location.search") };
      }
    }
    row[k] = { html: await html(origin + path, c.ua ?? "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"), firstVisit: first, state: st, cookies: await s.cookies(), tapDock: tap, errors: s.errors };
    await s.p.close();
  }
  out.loading.push(row);
  console.log(JSON.stringify(row));
}

// Cookie migration.
const log = (name, v) => { out.cookie.push({ name, ...v }); console.log("cookie", name, JSON.stringify(v)); };
{
  const s = await open({ w: 390, h: 844, touch: true, ua: PHONE_UA });
  await s.nav(NEW + "/");
  log("fresh phone, first visit to /", { cookies: await s.cookies(), ...(await s.state()), ...summarize(s.net) });
  const n0 = s.net.length;
  await s.reload();
  log("same phone, reload (returning visitor)", { cookies: await s.cookies(), ...(await s.state()), ...summarize(s.net, n0) });
  await s.nav(NEW + "/lab-v2/projects/sqlorbit");
  log("same phone, a project page", { cookies: await s.cookies() });
  log("errors", { errors: s.errors });
  await s.p.close();
}
{
  const s = await open({ w: 844, h: 390, touch: true, ua: PHONE_UA });
  await s.nav(NEW + "/");
  log("fresh landscape phone, first visit to / (guess: station, corrected to scene)", { cookies: await s.cookies(), ...(await s.state()), ...summarize(s.net) });
  const n0 = s.net.length;
  await s.reload();
  log("same landscape phone, reload", { cookies: await s.cookies(), ...(await s.state()), ...summarize(s.net, n0) });
  log("errors", { errors: s.errors });
  await s.p.close();
}
{
  const s = await open({ w: 390, h: 844, touch: true, ua: PHONE_UA });
  await s.nav(BASE + "/lab-v2");
  log("phone visits the approved lab at /lab-v2 (a028b94): the old cookie", { cookies: await s.cookies() });
  const n0 = s.net.length;
  await s.nav(NEW + "/lab-v2?station=educational");
  log("same phone, /lab-v2?station=educational on the new build (redirect to /)", { cookies: await s.cookies(), ...(await s.state()), ...summarize(s.net, n0) });
  log("errors", { errors: s.errors });
  await s.p.close();
}
{
  const s = await open({ w: 1672, h: 941, touch: false, ua: null });
  await s.nav(BASE + "/lab-v2?render=lite");
  log("desktop visits the approved lab in Lite (a028b94)", { cookies: await s.cookies() });
  const n0 = s.net.length;
  await s.nav(NEW + "/lab-v2?render=lite");
  log("same desktop, /lab-v2?render=lite on the new build", { cookies: await s.cookies(), ...(await s.state()), ...summarize(s.net, n0) });
  log("errors", { errors: s.errors });
  await s.p.close();
}
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
process.exit(0);
