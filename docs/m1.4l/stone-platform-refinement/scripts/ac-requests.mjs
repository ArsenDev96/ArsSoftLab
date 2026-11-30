// M1.4AC (M1.4R cache rule): every /scene/ request the lab makes, at rest and with each station powered in turn, with
// its status and Cache-Control.   node ac-requests.mjs <origin> <out.json>
import { writeFileSync } from "node:fs";
const [ORIGIN, OUT] = process.argv.slice(2);
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
const p = await launch({ width: 1672, height: 941 });
const req = new Map();
await p.send("Network.enable", {});
await p.send("Network.setCacheDisabled", { cacheDisabled: true });
p.on((m) => {
  if (m.method === "Network.responseReceived" && m.params.response.url.includes("/scene/")) {
    const u = new URL(m.params.response.url).pathname, h = m.params.response.headers;
    const e = req.get(u) ?? { count: 0 };
    req.set(u, { count: e.count + 1, status: m.params.response.status, cache: h["Cache-Control"] ?? h["cache-control"] });
  }
});
await p.goto(`${ORIGIN}/lab-v2`);
await sleep(3000);
for (const id of ["engineering", "educational", "playground", "creative", "experience"]) {
  const c = await p.eval(`(() => { const r = document.querySelector('[data-hotspot="${id}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.75 }; })()`);
  await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c.x, y: c.y });
  await sleep(2500);
}
await p.close();
const all = Object.fromEntries([...req].sort());
const superseded = ["/scene/v2/m14ab/engineering-strip-off.png", "/scene/v2/m14aa/experience-strip-off.png", "/scene/v2/m14i2/m14ab-engineering-strip-off.png", "/scene/v2/m14i2/m14aa-experience-strip-off.png", "/scene/v2/m14h1/engineering-strip-off.png", "/scene/v2/m14h4/experience-strip-off.png"];
const summary = {
  distinct: req.size,
  requested_twice: Object.entries(all).filter(([, v]) => v.count > 1).map(([k]) => k),
  failed: Object.entries(all).filter(([, v]) => v.status !== 200).map(([k, v]) => [k, v.status]),
  superseded_requested: superseded.filter((u) => req.has(u)),
  m14ac: Object.fromEntries(Object.entries(all).filter(([k]) => k.includes("m14ac"))),
  static_lite: Object.fromEntries(Object.entries(all).filter(([k]) => k.includes("static-lite"))),
};
writeFileSync(OUT, JSON.stringify({ summary, requests: all }, null, 1) + "\n");
console.log(JSON.stringify(summary, null, 1));
process.exit(0);
