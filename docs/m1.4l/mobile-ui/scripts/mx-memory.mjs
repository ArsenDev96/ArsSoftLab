// M1.4X: GPU-process memory with and without a candidate, settled as in M1.4V's mv-memory.mjs: the tab on about:blank
// for 10 s before each load, then the lab loaded, the candidate injected (none for the baseline), all five stations
// selected and deselected, and dumpsys meminfo of Chrome's GPU process (PSS and graphics, MB). Order rotated over rounds.
//   node mx-memory.mjs <out.json> [rounds]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { go, LAB, memory, open, session, setCss, sleep, STATIONS, dockSel } from "./mx-lib.mjs";
import { PLANS } from "./mx-plans.mjs";

const [OUT, ROUNDS = "3"] = process.argv.slice(2);
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const h = await open();
const s = session(h);
const variants = [{ name: "baseline", css: null }, ...PLANS.smooth.experiments];
const rows = [];
for (let r = 0; r < Number(ROUNDS); r++) {
  for (let k = 0; k < variants.length; k++) {
    const v = variants[(k + r) % variants.length];
    await go(h.page, "about:blank"); await sleep(10000);
    await go(h.page, LAB); await setCss(h.page, v.css); await sleep(3500);
    if (v.verify && !(await h.page.eval(v.verify))?.ok) throw new Error(`${v.name} not applied`);
    for (const id of STATIONS) { await s.tapSel(dockSel(id), 1200); await s.tapSel(dockSel(id), 1200); }
    await sleep(1500);
    const m = memory(adb);
    rows.push({ round: r + 1, name: v.name, ...m.gpu });
    console.log(r + 1, v.name.padEnd(22), JSON.stringify(m.gpu));
  }
}
await go(h.page, LAB); await setCss(h.page, null);
const by = Object.fromEntries(variants.map((v) => [v.name, rows.filter((x) => x.name === v.name)]));
const summary = Object.fromEntries(Object.entries(by).map(([k, xs]) => [k, { pss: [Math.min(...xs.map((x) => x.pss)), Math.max(...xs.map((x) => x.pss))], graphics: [Math.min(...xs.map((x) => x.graphics)), Math.max(...xs.map((x) => x.graphics))] }]));
writeFileSync(OUT, JSON.stringify({ method: "see header of mx-memory.mjs; MB; GPU process", rows, summary }, null, 1) + "\n");
console.log(JSON.stringify(summary));
h.close();
process.exit(0);
