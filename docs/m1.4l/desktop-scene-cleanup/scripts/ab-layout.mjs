// M1.4AB desktop layout alignment: every element's box and style fingerprint (as mf-isolation.mjs), baseline (:3111)
// against candidate (:3110), row by row (M1.4AB adds and removes no element). Each differing row is named by its
// charge-window attributes, so a difference outside Educational's connection would show at once.
//   node ab-layout.mjs <out.json>
import { writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
const FP = `[...document.querySelectorAll("body *")].filter((e) => !e.closest("script, style, nextjs-portal")).map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [e.tagName, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.display, c.visibility, c.opacity, c.transform, c.backgroundImage.slice(0, 80).replace(/:31[0-9][0-9]/g, ":PORT"), e.getAttribute("src") ?? "", (e.closest("[data-charge-window]")?.dataset.chargeWindow ?? "") + ":" + (e.closest("[data-charge-window]")?.dataset.chargeKind ?? "")].join("|"); })`;
const rows = async (origin, w, h, path) => { const p = await launch({ width: w, height: h, reducedMotion: true }); await p.goto(origin + path); await sleep(1500); const r = await p.eval(FP); await p.close(); return r; };
const out = [];
for (const [w, h, path] of [[1648, 928, "/lab-v2"], [1648, 928, "/lab-v2?station=educational"], [1366, 768, "/lab-v2"], [1920, 945, "/lab-v2?station=experience"]]) {
  const a = await rows("http://localhost:3111", w, h, path), b = await rows("http://localhost:3110", w, h, path);
  const diff = a.map((r, k) => (r === b[k] ? null : { k, before: r, after: b[k] })).filter(Boolean);
  const owners = [...new Set(diff.map((d) => d.after?.split("|").at(-1)))];
  const res = { size: `${w}x${h}`, path, elements: [a.length, b.length], differing: diff.length, owners, sample: diff.slice(0, 4) };
  out.push(res);
  console.log(res.size, path.padEnd(28), "elements", a.length, "->", b.length, "| rows differing:", diff.length, "| in:", JSON.stringify(owners));
}
writeFileSync(process.argv[2], JSON.stringify(out, null, 1) + "\n");
process.exit(0);
