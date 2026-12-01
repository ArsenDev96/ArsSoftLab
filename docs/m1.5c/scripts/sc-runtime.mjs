// M1.5C: runtime checks on the production builds, baseline (56fc21c, :3111) and candidate (:3110): console errors and
// uncaught exceptions (hydration mismatches surface as console errors), running animations after the page has settled
// (continuous work), and the cache headers of the changed assets.   node docs/m1.5c/scripts/sc-runtime.mjs <out.json>
import { writeFileSync } from "node:fs";
import { launch, sleep } from "../../../scripts/visual/cdp.mjs";

const [OUT] = process.argv.slice(2);
const SERVERS = { baseline: "http://localhost:3111", candidate: "http://localhost:3110" };
const CASES = [
  { name: "lab-cinematic-1672", w: 1672, h: 941, path: "/lab-v2" },
  { name: "lab-cinematic-creative-hover-1672", w: 1672, h: 941, path: "/lab-v2", hover: "creative" },
  { name: "lab-lite-1672", w: 1672, h: 941, path: "/lab-v2?render=lite" },
  { name: "lab-tablet-768x1024", w: 768, h: 1024, path: "/lab-v2" },
  { name: "lab-phone-390x844", w: 390, h: 844, path: "/lab-v2" },
  { name: "lab-phone-landscape-844x390", w: 844, h: 390, path: "/lab-v2" },
  { name: "home-1672", w: 1672, h: 941, path: "/" },
  { name: "home-390x844", w: 390, h: 844, path: "/" },
  { name: "project-wallpapers-1672", w: 1672, h: 941, path: "/lab-v2/projects/wallpapers" },
  { name: "project-aziz-390x844", w: 390, h: 844, path: "/lab-v2/projects/aziz" },
];
const ASSETS = ["/scene/static-lite/plate.webp", "/scene/static-lite/on-creative.webp", "/scene/v2/m15c/creative-occlusion.png", "/scene/v2/m15c/creative-ambient.png"];

const out = { cases: [], headers: {} };
for (const c of CASES) {
  const row = { name: c.name };
  for (const [k, origin] of Object.entries(SERVERS)) {
    const p = await launch({ width: c.w, height: c.h });
    const errors = [];
    p.on((m) => {
      if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
      if (m.method === "Runtime.consoleAPICalled" && (m.params.type === "error" || m.params.type === "warning")) errors.push(`${m.params.type}: ` + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
    });
    await p.goto(origin + c.path);
    await sleep(2500);
    if (c.hover) {
      const h = await p.eval(`(() => { const r = document.querySelector('[data-hotspot="${c.hover}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.6 }; })()`);
      await p.mouseMove(h.x, h.y);
      await sleep(4000);
    } else {
      await p.mouseMove(2, c.h - 2);
      await sleep(3000);
    }
    const anim = await p.eval(`(() => { const a = document.getAnimations(); const running = a.filter((x) => x.playState === "running"); return { total: a.length, running: running.length, infinite: running.filter((x) => x.effect?.getComputedTiming?.().endTime === Infinity).length, targets: [...new Set(running.map((x) => (x.effect?.target?.getAttribute?.("class") || x.effect?.target?.tagName || "").toString().slice(0, 40)))].slice(0, 6) }; })()`);
    row[k] = { errors, animations: anim };
    await p.close();
  }
  out.cases.push(row);
  console.log(JSON.stringify(row));
}
for (const [k, origin] of Object.entries(SERVERS)) {
  out.headers[k] = {};
  for (const a of ASSETS) {
    const r = await fetch(origin + a, { method: "HEAD" });
    out.headers[k][a] = { status: r.status, cacheControl: r.headers.get("cache-control") };
  }
}
console.log(JSON.stringify(out.headers));
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
process.exit(0);
