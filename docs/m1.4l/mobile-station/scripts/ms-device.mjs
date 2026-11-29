// M1.4U: a minimal client for Chrome on the connected Android phone (DevTools over USB) plus ADB helpers.
// Setup (host-side port mappings only, no device settings):
//   adb reverse tcp:3110 tcp:3110                                  the phone's localhost:3110 -> this computer's server
//   adb forward tcp:9222 localabstract:chrome_devtools_remote     DevTools of the phone's Chrome
//   adb shell am start -a android.intent.action.VIEW -d http://localhost:3110/lab-v2 -p com.android.chrome \
//       -e com.android.browser.application_id arssoftlab-m14u      (Chrome on Android can't open tabs over DevTools)
// Only the tab whose URL starts with http://localhost:3110/ is attached to; other tabs are never read.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const ORIGIN = "http://localhost:3110";

export function adb(...args) {
  return execFileSync("adb", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}
/** A real touch through Android's input stack, at screen pixels. */
export const tapScreen = (x, y) => adb("shell", "input", "tap", String(Math.round(x)), String(Math.round(y)));
export const swipeScreen = (x1, y1, x2, y2, ms = 300) => adb("shell", "input", "swipe", ...[x1, y1, x2, y2].map((v) => String(Math.round(v))), String(ms));

export function openOnPhone(path) {
  adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", ORIGIN + path, "-p", "com.android.chrome", "-e", "com.android.browser.application_id", "arssoftlab-m14u");
}

export async function connect() {
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    const list = await (await fetch("http://127.0.0.1:9222/json/list")).json();
    target = list.find((t) => t.type === "page" && t.url.startsWith(ORIGIN + "/"));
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
  await send("Page.enable"); await send("Runtime.enable");
  return page;
}

/** Screen pixels of a CSS point: calibrated once by a real tap on a neutral spot, read back as clientX/Y. */
export async function calibrate(page, screen = { x: 360, y: 700 }) {
  await page.eval(`(window.__tap = null, addEventListener("pointerdown", (e) => { window.__tap = { x: e.clientX, y: e.clientY }; }, { once: true, capture: true }), 1)`);
  tapScreen(screen.x, screen.y);
  let t = null;
  for (let i = 0; i < 30 && !t; i++) { await sleep(100); t = await page.eval("window.__tap"); }
  if (!t) throw new Error("calibration tap not received");
  const dpr = await page.eval("devicePixelRatio");
  return { dpr, offX: screen.x - t.x * dpr, offY: screen.y - t.y * dpr, toScreen: (p) => ({ x: screen.x - t.x * dpr + p.x * dpr, y: screen.y - t.y * dpr + p.y * dpr }) };
}

export async function centerOf(page, selector) {
  const r = await page.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height }; })()`);
  if (!r) throw new Error(`No element for ${selector}`);
  return r;
}
