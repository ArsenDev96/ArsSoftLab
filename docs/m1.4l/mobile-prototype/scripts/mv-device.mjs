// M1.4V: a minimal client for Chrome on the connected Android phone (DevTools over USB), plus ADB helpers.
// Setup (host-side port mappings only, no device settings):
//   adb reverse tcp:3110 tcp:3110      the phone's localhost:3110 -> the prototype build (next start)
//   adb reverse tcp:3111 tcp:3111      the phone's localhost:3111 -> the baseline build (cfe3505)
//   adb forward tcp:9222 localabstract:chrome_devtools_remote
//   node -e "import('./mv-device.mjs').then((d) => d.openOnPhone('/lab-v2'))"   (opens one tab on the prototype)
// Only the tab whose URL starts with http://localhost:3110/ or :3111/ is attached to; no other tab is read. Cookies are
// only ever deleted by name for localhost (the renderer choice, lab-layout), never cleared wholesale.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const PROTO = "http://localhost:3110";
export const BASE = "http://localhost:3111";

export const adb = (...args) => execFileSync("adb", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

export function openOnPhone(path) {
  adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", PROTO + path, "-p", "com.android.chrome", "-e", "com.android.browser.application_id", "arssoftlab-m14v");
}

/**
 * MV_HEADLESS=1 (final verification, when no phone is attached): headless Chrome on the computer in place of the phone,
 * emulating its portrait viewport (360 x 691 CSS px, DPR 2, touch, Android user agent with Sec-CH-UA-Mobile ?1).
 * Clearing the device-metrics override restores those metrics, as it restores the real screen on the phone. Layout,
 * state and console only: its timings say nothing about the phone.
 */
const HEADLESS_PHONE = { width: 360, height: 691, deviceScaleFactor: 2, mobile: true };
const HEADLESS_UA = { userAgent: "Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Mobile Safari/537.36", userAgentMetadata: { brands: [{ brand: "Chromium", version: "157" }], platform: "Android", platformVersion: "16", architecture: "", model: "", mobile: true } };
async function connectHeadless() {
  const { launch } = await import("../../../../scripts/visual/cdp.mjs");
  const b = await launch({ width: HEADLESS_PHONE.width, height: HEADLESS_PHONE.height, touch: true });
  const raw = b.send;
  await raw("Emulation.setDeviceMetricsOverride", HEADLESS_PHONE);
  await raw("Emulation.setUserAgentOverride", HEADLESS_UA);
  await raw("Network.enable");
  return {
    ...b,
    send: (method, params = {}) => (method === "Emulation.clearDeviceMetricsOverride" ? raw("Emulation.setDeviceMetricsOverride", HEADLESS_PHONE) : raw(method, params)),
    async screenshot(path) { const r = await raw("Page.captureScreenshot", { format: "png" }); writeFileSync(path, Buffer.from(r.data, "base64")); },
    close() { raw("Browser.close").catch(() => {}); },
  };
}

export async function connect() {
  if (process.env.MV_HEADLESS) return connectHeadless();
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    const list = await (await fetch("http://127.0.0.1:9222/json/list")).json();
    target = list.find((t) => t.type === "page" && (t.url.startsWith(PROTO + "/") || t.url.startsWith(BASE + "/")));
    if (!target) await sleep(200);
  }
  if (!target) throw new Error("No lab tab on the phone");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, err) => { ws.onopen = ok; ws.onerror = err; });
  let id = 0;
  const pending = new Map(), listeners = new Set();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.err(new Error(m.error.message)) : p.ok(m.result); }
    else for (const f of listeners) f(m);
  };
  const send = (method, params = {}) => new Promise((ok, err) => { const i = ++id; pending.set(i, { ok, err }); ws.send(JSON.stringify({ id: i, method, params })); });
  const page = {
    send,
    on(f) { listeners.add(f); return () => listeners.delete(f); },
    async eval(expression) {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async screenshot(path) { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(path, Buffer.from(r.data, "base64")); },
    close() { ws.close(); },
  };
  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
  return page;
}

/** Forget the renderer choice (the lab-layout cookie, localhost only): the next load is a first visit for it. */
export const forgetLayout = (page) => page.send("Network.deleteCookies", { name: "lab-layout", url: PROTO + "/lab-v2" });

export async function centerOf(page, selector) {
  const r = await page.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
  if (!r) throw new Error(`No element for ${selector}`);
  return r;
}
export const tap = async (page, { x, y }) => {
  await page.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await page.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
};
/** Navigate this tab and wait for the load event. */
export async function go(page, url) {
  const loaded = new Promise((r) => { const off = page.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
  await page.send("Page.navigate", { url });
  await Promise.race([loaded, sleep(20000)]);
}
