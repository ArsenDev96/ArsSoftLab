// M1.5G.1: the `lab-layout` cookie's attributes over HTTP and HTTPS. HTTPS without a certificate: Chrome's Fetch
// domain answers every request for https://arssoftlab.test from the local server, so the page runs on an `https:`
// origin. Expected: on HTTPS, `Secure`; on HTTP, not; on both, the same value, path, SameSite and one-year lifetime.
//   node docs/m1.5g/scripts/cookie-secure.mjs <local-origin> <out.json>
import { writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");

const [LOCAL, OUT] = process.argv.slice(2);
const HTTPS = "https://arssoftlab.test";
const UA = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}  ${JSON.stringify(detail).slice(0, 220)}`);
};

async function cookieAfterVisit({ origin, proxy, w, h, touch }) {
  const p = await launch({ width: w, height: h, touch, reducedMotion: true });
  await p.send("Network.enable");
  if (touch) await p.send("Emulation.setUserAgentOverride", { userAgent: UA });
  if (proxy) {
    await p.send("Fetch.enable", { patterns: [{ urlPattern: `${HTTPS}/*` }] });
    p.on(async (m) => {
      if (m.method !== "Fetch.requestPaused") return;
      const { requestId, request } = m.params;
      try {
        const r = await fetch(request.url.replace(HTTPS, LOCAL), { method: request.method, headers: request.headers, redirect: "manual" });
        const body = Buffer.from(await r.arrayBuffer()).toString("base64");
        const headers = [...r.headers].filter(([k]) => k !== "content-encoding" && k !== "content-length").map(([name, value]) => ({ name, value }));
        await p.send("Fetch.fulfillRequest", { requestId, responseCode: r.status, responseHeaders: headers, body });
      } catch {
        await p.send("Fetch.failRequest", { requestId, errorReason: "Failed" });
      }
    });
  }
  const l = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
  await p.send("Page.navigate", { url: `${origin}/` });
  await l;
  await sleep(2500);
  const protocol = await p.eval("location.protocol");
  const { cookies } = await p.send("Network.getCookies", { urls: [`${origin}/`] });
  await p.close();
  const c = cookies.find((x) => x.name === "lab-layout");
  return { protocol, cookie: c && { value: c.value, path: c.path, secure: c.secure, sameSite: c.sameSite, httpOnly: c.httpOnly, days: Math.round((c.expires - Date.now() / 1000) / 86400) } };
}

for (const [label, w, h, touch, value] of [["phone 390", 390, 844, true, "station"], ["desktop 1672", 1672, 941, false, "scene"]]) {
  const http = await cookieAfterVisit({ origin: LOCAL, proxy: false, w, h, touch });
  const https = await cookieAfterVisit({ origin: HTTPS, proxy: true, w, h, touch });
  const same = (c) => c && c.value === value && c.path === "/" && c.sameSite === "Lax" && !c.httpOnly && c.days >= 364 && c.days <= 366;
  check(`${label}, HTTP: lab-layout=${value}, path=/, Lax, one year, not Secure`, http.protocol === "http:" && same(http.cookie) && http.cookie.secure === false, http);
  check(`${label}, HTTPS: lab-layout=${value}, path=/, Lax, one year, Secure`, https.protocol === "https:" && same(https.cookie) && https.cookie.secure === true, https);
}
const summary = { passed: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length };
console.log(JSON.stringify(summary));
writeFileSync(OUT, JSON.stringify({ summary, results }, null, 1) + "\n");
process.exit(summary.failed ? 1 : 0);
