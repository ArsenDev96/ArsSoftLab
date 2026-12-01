// M1.4S.2: baseline vs experiment from fv-measure.mjs output (../../first-visit/scripts), one file per build.
//   node bg-analyze.mjs <baseline.json> <experiment.json>
// The resting set is M1.4S.1's classification (../../first-visit/results), with the experiment's background URL
// treated as the background. Milestones in ms from navigation start; median [min–max] IQR over the trials.
import { readFileSync } from "node:fs";
import { classify } from "../../first-visit/scripts/fv-table.mjs";

const [BASE, EXP] = process.argv.slice(2);
const FV = new URL("../../first-visit/results/", import.meta.url);
const files = classify(new URL("classification.json", FV));
const css = JSON.parse(readFileSync(new URL("css-classes.json", FV), "utf8")).files;
const PNG = "/scene/v2/environment/lab-background.png";
const isBg = (u) => u === PNG || /\/scene\/v2\/environment\/lab-background\.[^/]+$/.test(u);
const rest = new Set([...files.filter((f) => f.cls === "rest").map((f) => f.url), ...Object.entries(css).filter(([, v]) => v.rest).map(([u]) => u)]);
const awaited = new Set(files.filter((f) => f.awaited).map((f) => f.url));
const isRest = (u) => rest.has(u) || isBg(u), isAwaited = (u) => awaited.has(u) || isBg(u);

const q = (xs, p) => { xs = xs.filter((x) => typeof x === "number").sort((a, b) => a - b); if (!xs.length) return null; const i = (xs.length - 1) * p; return xs[Math.floor(i)] + (xs[Math.ceil(i)] - xs[Math.floor(i)]) * (i - Math.floor(i)); };
const st = (xs) => { const v = xs.filter((x) => typeof x === "number"); if (!v.length) return "—"; return `${Math.round(q(v, 0.5))} [${Math.min(...v)}–${Math.max(...v)}] IQR ${Math.round(q(v, 0.75) - q(v, 0.25))}`; };
const ready = (x) => Math.max(x.end, x.decode ?? x.loadEvent ?? x.end);

function trials(path) {
  return JSON.parse(readFileSync(path, "utf8")).results.map((r) => {
    // the fallback opened the gate when the style was inserted before every awaited file had decoded (2 ms tolerance)
    const bg = r.res.find((x) => isBg(x.url));
    const restRes = r.res.filter((x) => isRest(x.url));
    const criticalReady = Math.max(...restRes.map(ready));
    return {
      net: r.net, bgUrl: bg.url, bgBytes: bg.bytes, fcp: r.fcp, bgEnd: bg.end, bgDecode: bg.decode, bgDecodeLag: bg.decode != null ? bg.decode - bg.end : null,
      gateOpen: r.gateStyle, gateFirst: r.gateFirst, gateFull: r.gateFull,
      gateReady: Math.max(...r.res.filter((x) => isAwaited(x.url)).map((x) => x.decode ?? ready(x))), criticalReady, complete: Math.max(r.gateFull, criticalReady), completeFirst: Math.max(r.gateFirst, criticalReady),
      bgMissingAtOpen: bg.decode == null || bg.decode > r.gateStyle, lastEnd: Math.max(...r.res.map((x) => x.end)),
      sceneKb: Math.round(r.res.reduce((s, x) => s + x.bytes, 0) / 1024), errors: r.errors.length, requests: r.res.length,
    };
  }).map((t) => ({ ...t, fallback: t.gateOpen < t.gateReady - 2 }));
}
const B = trials(BASE), E = trials(EXP);
for (const net of ["50-20", "12-70"]) {
  const b = B.filter((t) => t.net === net), e = E.filter((t) => t.net === net);
  if (!b.length && !e.length) continue;
  console.log(`\n## ${net.replace("-", " Mbps / ")} ms (baseline n = ${b.length}, experiment n = ${e.length})\n`);
  console.log("| Measure | Baseline (PNG) | Experiment (lossless WebP) | Median change |\n|---|---|---|---|");
  for (const [k, label] of [["fcp", "First contentful paint"], ["bgEnd", "Background download complete"], ["bgDecode", "Background decode() resolved"], ["bgDecodeLag", "  decode lag after last byte"], ["gateOpen", "Gate opened (style inserted)"], ["gateFirst", "Scene first visible (opacity > 0)"], ["gateReady", "All gate files decoded"], ["criticalReady", "Resting-scene files ready"], ["gateFull", "Gate fade complete (opacity 1)"], ["completeFirst", "Complete resting scene first visible (opacity > 0, every resting file ready)"], ["complete", "Complete resting scene fully shown (opacity 1, every resting file ready)"], ["lastEnd", "Last scene request finished"], ["sceneKb", "Scene bytes transferred (KB)"]]) {
    const mb = q(b.map((t) => t[k]), 0.5), me = q(e.map((t) => t[k]), 0.5);
    console.log(`| ${label} | ${st(b.map((t) => t[k]))} | ${st(e.map((t) => t[k]))} | ${mb != null && me != null ? `${me - mb > 0 ? "+" : ""}${Math.round(me - mb)}` : "—"} |`);
  }
  const fb = (ts) => `${ts.filter((t) => t.fallback).length}/${ts.length}`;
  const miss = (ts) => `${ts.filter((t) => t.bgMissingAtOpen).length}/${ts.length}`;
  console.log(`| Gate opened by the 4 s fallback (before every awaited file had decoded) | ${fb(b)} | ${fb(e)} | |`);
  const margin = (ts) => ts.filter((t) => !t.fallback).map((t) => t.gateOpen);
  if (margin(e).length) console.log(`| Normal openings: gate-open time (the fallback fires at ≈ 4.2 s) | ${st(margin(b))} | ${st(margin(e))} | |`);
  console.log(`| Background not yet decoded when the gate opened | ${miss(b)} | ${miss(e)} | |`);
  console.log(`| Background bytes (transfer) | ${b[0]?.bgBytes} | ${e[0]?.bgBytes} | ${e[0] && b[0] ? e[0].bgBytes - b[0].bgBytes : ""} |`);
  console.log(`| Scene requests / console errors | ${q(b.map((t) => t.requests), 0.5)} / ${b.reduce((s, t) => s + t.errors, 0)} | ${q(e.map((t) => t.requests), 0.5)} / ${e.reduce((s, t) => s + t.errors, 0)} | |`);
}
console.log(`\nBackground URL: baseline ${B[0]?.bgUrl}; experiment ${E[0]?.bgUrl}`);
