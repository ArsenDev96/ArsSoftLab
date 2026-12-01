// M1.4X: paired experiments on the phone. Each experiment is a test-only stylesheet injected through DevTools (never a
// source edit), verified in the page before its taps count, measured in a block of taps between two fresh baseline
// blocks (B X1 X2 B X3 X4 B ...), and compared with the mean of its neighbouring baselines' medians.
//   node mx-cost.mjs <plan> <out.json>          plans: attribution, candidates
// MX_TRIALS sets the taps per block (default 10).
import { writeFileSync } from "node:fs";
import { go, LAB, med, open, session, setCss, sleep, STATIONS, dockSel, stats } from "./mx-lib.mjs";
import { PLANS } from "./mx-plans.mjs";

const [PLAN, OUT] = process.argv.slice(2);
const N = Number(process.env.MX_TRIALS ?? 10);
const plan = PLANS[PLAN];
if (!plan) throw new Error(`unknown plan ${PLAN}`);

const h = await open();
const s = session(h);
await go(h.page, LAB); await sleep(4000);
for (const id of STATIONS) { await s.tapSel(dockSel(id), 1200); await s.tapSel(dockSel(id), 1200); } // warm-up, not measured

const out = { plan: PLAN, interaction: plan.interaction, trials: N, chrome: h.ver.Browser, blocks: [] };
const seq = [];
for (let i = 0; i < plan.experiments.length; i += 2) { seq.push(null, ...plan.experiments.slice(i, i + 2)); }
seq.push(null);

for (const x of seq) {
  await setCss(h.page, x?.css ?? null);
  await sleep(400);
  const verify = x ? await h.page.eval(x.verify) : await h.page.eval(`!document.getElementById("mx-exp")`);
  if (!verify || verify.ok === false) throw new Error(`${x?.name ?? "baseline"}: not applied: ${JSON.stringify(verify)}`);
  const trials = await s.block(plan.interaction, N);
  const st = stats(trials);
  out.blocks.push({ name: x?.name ?? "baseline", css: x?.css ?? null, verify, stats: st, trials });
  console.log(`${(x?.name ?? "baseline").padEnd(22)} paint ${st.nextPaint?.median} [${st.nextPaint?.min}-${st.nextPaint?.max}] trace ${st.traceTotal?.median} main ${st.main?.median} commit ${st.toCommit?.median} gpu ${st.gpuDraw?.median} pres ${st.presentation?.median}`);
  writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
}
await setCss(h.page, null);

// Each experiment against the mean of the baseline blocks on either side of it.
const B = out.blocks.map((b, i) => [b, i]).filter(([b]) => b.name === "baseline");
out.comparison = out.blocks.map((b, i) => [b, i]).filter(([b]) => b.name !== "baseline").map(([b, i]) => {
  const before = B.filter(([, j]) => j < i).at(-1)[0], after = B.find(([, j]) => j > i)[0];
  const ref = (k) => +(((before.stats[k]?.median ?? 0) + (after.stats[k]?.median ?? 0)) / 2).toFixed(1);
  const d = (k) => +((b.stats[k]?.median ?? 0) - ref(k)).toFixed(1);
  return { name: b.name, nextPaint: b.stats.nextPaint, baselineNextPaint: ref("nextPaint"), deltaNextPaint: d("nextPaint"), deltaTraceTotal: d("traceTotal"), deltaMain: d("main"), deltaToCommit: d("toCommit"), deltaGpuDraw: d("gpuDraw"), deltaPresentation: d("presentation"), baselineSpread: [before.stats.nextPaint?.median, after.stats.nextPaint?.median] };
});
out.baselineMedians = B.map(([b]) => b.stats.nextPaint?.median);
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("baselines", JSON.stringify(out.baselineMedians), "overall", med(B.flatMap(([b]) => b.trials.map((t) => t.page?.nextPaint))));
for (const c of out.comparison) console.log(`${c.name.padEnd(22)} Δpaint ${c.deltaNextPaint} Δtrace ${c.deltaTraceTotal} Δmain ${c.deltaMain} Δcommit ${c.deltaToCommit} Δgpu ${c.deltaGpuDraw} (baselines ${c.baselineSpread})`);
h.close();
process.exit(0);
