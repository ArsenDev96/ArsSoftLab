// M1.4V: GPU-process and renderer memory on the phone under equal starting conditions (see mv-device.mjs for setup).
//   node mv-memory.mjs <out.json> [rounds]
// The GPU process is shared by the whole browser and releases memory on its own schedule, so a renderer measured right
// after Cinematic inherits Cinematic's allocations. Here every measurement starts from the same tab parked on
// about:blank for 10 s, the order of the three renderers rotates per round, and memory (dumpsys meminfo: total PSS and
// graphics) is read idle, after the load and after the five dock selections (DevTools touch: not a finger).
import { writeFileSync } from "node:fs";
import { adb, BASE, centerOf, connect, go, PROTO, sleep, tap } from "./mv-device.mjs";

const [OUT, ROUNDS = "3"] = process.argv.slice(2);
const MODES = { "baseline-cinematic": BASE + "/lab-v2", "baseline-lite": BASE + "/lab-v2?render=lite", prototype: PROTO + "/lab-v2" };
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const meminfo = (pid) => {
  const s = adb("shell", "dumpsys", "meminfo", String(pid));
  const num = (re) => { const x = s.match(re); return x ? Math.round(Number(x[1]) / 1024) : null; };
  return { pss: num(/TOTAL PSS:\s+(\d+)/) ?? num(/TOTAL\s+(\d+)/), graphics: num(/Graphics:\s+(\d+)/) };
};
const gpuPid = () => adb("shell", "ps", "-A", "-o", "PID,NAME").split(/\r?\n/).map((l) => l.trim().split(/\s+/)).find((r) => /com\.android\.chrome.*privileged_process/.test(r[1]))?.[0];
const rendererPid = async (p) => {
  const rows = adb("shell", "ps", "-A", "-o", "PID,NAME").split(/\r?\n/).map((l) => l.trim().split(/\s+/)).filter((r) => /com\.android\.chrome.*sandboxed_process/.test(r[1])).map((r) => r[0]);
  const t = () => Object.fromEntries(adb("shell", rows.map((x) => `cat /proc/${x}/stat 2>/dev/null`).join("; ")).trim().split(/\r?\n/).map((l) => { const f = l.replace(/^.*\) /, "").split(" "); return [l.split(" ")[0], +f[11] + +f[12]]; }));
  const a = t(); await p.eval("(() => { const t = performance.now(); while (performance.now() - t < 600) {} return 1; })()"); const b = t();
  return rows.map((x) => [x, b[x] - a[x]]).sort((x, y) => y[1] - x[1])[0][0];
};

const p = await connect();
const order = Object.keys(MODES);
const out = { method: "tab parked on about:blank for 10 s before each load; dumpsys meminfo (MB)", rounds: [] };
for (let r = 0; r < Number(ROUNDS); r++) {
  const res = {};
  for (const mode of [...order.slice(r % 3), ...order.slice(0, r % 3)]) {
    await go(p, "about:blank");
    await sleep(10000);
    const gpu = gpuPid();
    const idle = meminfo(gpu);
    await go(p, MODES[mode]);
    await sleep(4000);
    const rp = await rendererPid(p);
    const afterLoad = { gpu: meminfo(gpu), renderer: meminfo(rp) };
    for (const id of STATIONS) {
      const c = await centerOf(p, `[data-dock-station="${id}"]`);
      await tap(p, c); await sleep(1500); await tap(p, c); await sleep(1500);
    }
    await sleep(1500);
    const afterStations = { gpu: meminfo(gpu), renderer: meminfo(rp) };
    res[mode] = { gpuIdle: idle, afterLoad, afterStations };
    console.log(`round ${r + 1} ${mode.padEnd(20)} GPU idle ${idle.pss}/${idle.graphics}  after load ${afterLoad.gpu.pss}/${afterLoad.gpu.graphics}  after stations ${afterStations.gpu.pss}/${afterStations.gpu.graphics}  renderer ${afterLoad.renderer.pss} -> ${afterStations.renderer.pss}`);
  }
  out.rounds.push(res);
}
await go(p, PROTO + "/lab-v2");
p.close();
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
process.exit(0);
