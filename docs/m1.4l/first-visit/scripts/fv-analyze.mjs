// M1.4S.1: milestones and per-asset waterfall from fv-measure.mjs, using fv-classify.mjs's classes.
//   node fv-analyze.mjs <waterfall.json> <classification.json> [css-classes.json]
// Classes per file (desktop): rest (visible at rest), interaction (shown only while a station is hovered or selected,
// including the ones lit only during the hover animation), css (drawn through CSS, from css-classes.json when given).
// "Ready" for a file = max(response end, its decode() when the gate decodes it, else its load event).
import { readFileSync } from "node:fs";
import { classify } from "./fv-table.mjs";

const [WF, CL, CSS] = process.argv.slice(2);
const files = classify(CL);
const { results } = JSON.parse(readFileSync(WF, "utf8"));
const cls = new Map(files.map((f) => [f.url, f.cls === "unseen" ? "interaction" : f.cls]));
const awaited = new Set(files.filter((f) => f.awaited).map((f) => f.url));
const cssCls = CSS ? new Map(Object.entries(JSON.parse(readFileSync(CSS, "utf8")).files).map(([u, v]) => [u, v.rest ? "rest (css)" : "interaction (css)"])) : new Map();
const classOf = (u) => cls.get(u) ?? cssCls.get(u) ?? "css/other";
const q = (xs, p) => { xs = xs.filter((x) => typeof x === "number").sort((a, b) => a - b); if (!xs.length) return null; const i = (xs.length - 1) * p; return xs[Math.floor(i)] + (xs[Math.ceil(i)] - xs[Math.floor(i)]) * (i - Math.floor(i)); };
const st = (xs) => { const m = q(xs, 0.5); if (m == null) return "—"; const v = xs.filter((x) => typeof x === "number"); return `${Math.round(m)} [${Math.min(...v)}–${Math.max(...v)}] IQR ${Math.round(q(xs, 0.75) - q(xs, 0.25))}`; };
const ready = (x) => Math.max(x.end, x.decode ?? x.loadEvent ?? x.end);

const per = results.map((r) => {
  const res = r.res.map((x) => ({ ...x, cls: classOf(x.url), awaited: awaited.has(x.url), ready: ready(x), init: x.init ?? r.all.find((a) => a.url.split("?")[0] === x.url)?.type }));
  const restAll = res.filter((x) => x.cls.startsWith("rest"));
  const restEl = res.filter((x) => x.cls === "rest");
  const aw = res.filter((x) => x.awaited);
  const criticalReady = Math.max(...restAll.map((x) => x.ready));
  const gateReady = Math.max(...aw.map((x) => x.decode ?? x.ready));
  const open = r.gateStyle;
  const missing = restEl.filter((x) => x.ready > open);
  const bytesBy = (pred) => Math.round(res.filter(pred).reduce((s, x) => s + x.bytes, 0) / 1024);
  return {
    net: r.net, trial: r.trial, fcp: r.fcp, criticalReady, gateFirst: r.gateFirst, gateStyle: open, fallback: open >= 3990, gateReady, gateFull: r.gateFull,
    restComplete: Math.max(r.gateFull, criticalReady), lastEnd: Math.max(...res.map((x) => x.end)),
    missingAtOpen: missing.length, missingKbAtOpen: Math.round(missing.reduce((s, x) => s + x.bytes, 0) / 1024), missingUrls: missing.map((x) => x.url),
    // bytes that finished before the last resting-scene file was ready, by class: what the critical files competed with
    competedKb: { rest: bytesBy((x) => x.cls.startsWith("rest") && x.end <= criticalReady), interaction: bytesBy((x) => !x.cls.startsWith("rest") && x.end <= criticalReady) },
    lastCritical: restAll.sort((a, b) => b.ready - a.ready)[0]?.url,
    res,
  };
});

for (const net of [...new Set(per.map((p) => p.net))]) {
  const ps = per.filter((p) => p.net === net);
  console.log(`\n## ${net.replace("-", " Mbps / ")} ms (n = ${ps.length})\n`);
  console.log("| Milestone | Median [min–max] IQR (ms) |\n|---|---|");
  for (const [k, label] of [["fcp", "2. First contentful paint"], ["criticalReady", "3. Resting-scene files ready (all files visible at rest: arrived and decoded)"], ["gateFirst", "4. Scene first visible (gate opacity > 0)"], ["gateStyle", "   Gate opened (style inserted)"], ["gateReady", "5. Every gate-awaited file decoded"], ["gateFull", "6a. Gate fade complete (opacity 1)"], ["restComplete", "6b. Complete resting scene shown (max of 3 and 6a)"], ["lastEnd", "7. Last scene request finished"]])
    console.log(`| ${label} | ${st(ps.map((p) => p[k]))} |`);
  console.log(`\nFallback opened the gate: ${ps.filter((p) => p.fallback).length}/${ps.length}. Resting-scene element files not ready when it opened: median ${q(ps.map((p) => p.missingAtOpen), 0.5)} files, ${q(ps.map((p) => p.missingKbAtOpen), 0.5)} KB.`);
  const miss = {}; for (const p of ps) for (const u of p.missingUrls) miss[u] = (miss[u] ?? 0) + 1;
  console.log("Missing at opening (trials):", Object.entries(miss).sort((a, b) => b[1] - a[1]).map(([u, n]) => `${u.replace("/scene/", "")} ×${n}`).join(", ") || "none");
  const last = {}; for (const p of ps) last[p.lastCritical] = (last[p.lastCritical] ?? 0) + 1;
  console.log("Last resting-scene file to be ready:", JSON.stringify(last));
  console.log(`Bytes finished before the resting scene was ready, median: rest ${q(ps.map((p) => p.competedKb.rest), 0.5)} KB, not needed at rest ${q(ps.map((p) => p.competedKb.interaction), 0.5)} KB`);
}

// per-asset table (median over trials of each network)
console.log("\n## Per file (medians; ms from navigation start)\n");
console.log("| File | Class | Awaited | Initiator | Priority | KB | 50/20 start | 50/20 end | 50/20 ready | 12/70 start | 12/70 end | 12/70 ready |\n|---|---|---|---|---|---|---|---|---|---|---|---|");
const urls = [...new Set(per[0].res.map((x) => x.url))];
const rows = urls.map((u) => {
  const g = (net, k) => q(per.filter((p) => p.net === net).map((p) => p.res.find((x) => x.url === u)?.[k]), 0.5);
  const x = per[0].res.find((y) => y.url === u);
  const prio = [...new Set(per.map((p) => p.res.find((y) => y.url === u)?.priority))].join(" / ");
  return { u, x, prio, s1: g("50-20", "start"), e1: g("50-20", "end"), r1: g("50-20", "ready"), s2: g("12-70", "start"), e2: g("12-70", "end"), r2: g("12-70", "ready") };
}).sort((a, b) => (a.r2 ?? 0) - (b.r2 ?? 0));
const f = (v) => (v == null ? "—" : Math.round(v));
for (const r of rows) console.log(`| ${r.u.replace("/scene/", "")} | ${r.x.cls} | ${r.x.awaited ? "yes" : ""} | ${r.x.init ?? ""} | ${r.prio} | ${Math.round(r.x.bytes / 1024)} | ${f(r.s1)} | ${f(r.e1)} | ${f(r.r1)} | ${f(r.s2)} | ${f(r.e2)} | ${f(r.r2)} |`);
