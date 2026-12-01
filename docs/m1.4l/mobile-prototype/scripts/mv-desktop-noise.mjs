// M1.4V final verification: the two Cinematic cases mv-desktop.mjs reported as differing, captured again in three rounds:
// baseline against baseline, prototype against prototype, and baseline against prototype (cfe3505 on :3111, prototype on
// :3110; headless Chrome, reduced motion). Separates the time-based Cinematic light from a real change.
//   node mv-desktop-noise.mjs <out.json>
import { writeFileSync } from "node:fs";
import { launch, sleep } from "../../../../scripts/visual/cdp.mjs";
const BASE = "http://localhost:3111", PROTO = "http://localhost:3110";
const CASES = [{ name: "lab-cinematic-1648", w: 1648, h: 928, path: "/lab-v2" }, { name: "lab-cinematic-1920", w: 1920, h: 945, path: "/lab-v2?station=playground" }];
async function shot(origin, c) { const p = await launch({ width: c.w, height: c.h, reducedMotion: true }); await p.goto(origin + c.path); await sleep(1500); const s = await p.send("Page.captureScreenshot", { format: "png" }); await p.send("Browser.close").catch(() => {}); return s.data; }
const cmp = await launch({ width: 400, height: 300 });
const diff = (a, b) => cmp.eval(`(async () => { const load = async (d) => { const i = new Image(); i.src = "data:image/png;base64," + d; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const A = await load("${a}"), B = await load("${b}"); let n = 0, m = 0; for (let k = 0; k < A.length; k += 4) { const d = Math.max(Math.abs(A[k]-B[k]), Math.abs(A[k+1]-B[k+1]), Math.abs(A[k+2]-B[k+2])); if (d) { n++; m = Math.max(m, d); } } return [n, m]; })()`);
const out = [];
for (const c of CASES) for (let r = 0; r < 3; r++) {
  const b1 = await shot(BASE, c), p1 = await shot(PROTO, c), b2 = await shot(BASE, c), p2 = await shot(PROTO, c);
  const row = { case: c.name, round: r + 1, baseVsBase: await diff(b1, b2), protoVsProto: await diff(p1, p2), baseVsProto: [await diff(b1, p1), await diff(b2, p2)] };
  out.push(row); console.log(JSON.stringify(row));
}
writeFileSync(process.argv[2], JSON.stringify({ method: "headless Chrome, reduced motion, production builds; [differing px, max channel delta]", rows: out }, null, 1) + "\n");
process.exit(0);
