// M1.4S.3: the interleaved three-build A/B at 12 Mbps / 70 ms, pooled per build.
//   node ad-ab.mjs <dir>    reads <dir>/fv-<build>-<round>.json (fv-measure.mjs, baseline mode) and <dir>/rv-<build>-<round>.json
//                           (bg-reveal.mjs / ad-reveal.mjs); builds: baseline, expcfg (M1.4S.2's plain <img> WebP), adoption.
// Definitions as in ../../background-experiment/scripts/bg-analyze.mjs: a fallback is a gate opened before every awaited
// file had decoded (2 ms tolerance); the resting set is M1.4S.1's classification plus the background.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { classify } from "../../first-visit/scripts/fv-table.mjs";

const DIR = process.argv[2];
const FV = new URL("../../first-visit/results/", import.meta.url);
const files = classify(new URL("classification.json", FV));
const css = JSON.parse(readFileSync(new URL("css-classes.json", FV), "utf8")).files;
const isBg = (u) => /\/scene\/v2\/environment\/lab-background\.[^/]+$/.test(u);
const rest = new Set([...files.filter((f) => f.cls === "rest").map((f) => f.url), ...Object.entries(css).filter(([, v]) => v.rest).map(([u]) => u)]);
const awaited = new Set(files.filter((f) => f.awaited).map((f) => f.url));
const ready = (x) => Math.max(x.end, x.decode ?? x.loadEvent ?? x.end);
const q = (xs, p) => { xs = xs.filter((x) => typeof x === "number").sort((a, b) => a - b); if (!xs.length) return null; const i = (xs.length - 1) * p; return xs[Math.floor(i)] + (xs[Math.ceil(i)] - xs[Math.floor(i)]) * (i - Math.floor(i)); };
const st = (xs) => { const v = xs.filter((x) => typeof x === "number"); return v.length ? `${Math.round(q(v, 0.5))} [${Math.min(...v)}–${Math.max(...v)}]` : "—"; };

const BUILDS = { baseline: "Baseline (PNG, 028d160)", expcfg: "M1.4S.2 configuration (plain <img>, WebP)", adoption: "Adoption (<picture>, WebP + PNG fallback)" };
const all = readdirSync(DIR);
const rows = {};
for (const b of Object.keys(BUILDS)) {
  const fv = all.filter((f) => f.startsWith(`fv-${b}-`)).flatMap((f) => JSON.parse(readFileSync(join(DIR, f), "utf8")).results.filter((r) => r.net === "12-70"));
  const rv = all.filter((f) => f.startsWith(`rv-${b}-`)).flatMap((f) => { const j = JSON.parse(readFileSync(join(DIR, f), "utf8")); return Array.isArray(j) ? j : j.trials ?? j.results ?? []; });
  const t = fv.map((r) => {
    const bg = r.res.find((x) => isBg(x.url));
    const gateReady = Math.max(...r.res.filter((x) => awaited.has(x.url) || isBg(x.url)).map((x) => x.decode ?? ready(x)));
    const restReady = Math.max(...r.res.filter((x) => rest.has(x.url) || isBg(x.url)).map(ready));
    const order = [...r.res].sort((a, c) => a.sent - c.sent).indexOf(bg) + 1;
    return { fcp: r.fcp, bgSent: bg.sent, bgOrder: order, bgEnd: bg.end, gate: r.gateStyle, first: Math.max(r.gateFirst, restReady), full: Math.max(r.gateFull, restReady), fallback: r.gateStyle < gateReady - 2, bgMissing: bg.decode == null || bg.decode > r.gateStyle, restMissing: restReady > r.gateStyle + 2, dup: r.res.filter((x) => isBg(x.url)).length };
  });
  rows[b] = { n: t.length, fcp: st(t.map((x) => x.fcp)), bgSent: st(t.map((x) => x.bgSent)), bgOrder: st(t.map((x) => x.bgOrder)), bgEnd: st(t.map((x) => x.bgEnd)), gate: st(t.map((x) => x.gate)), first: st(t.map((x) => x.first)), full: st(t.map((x) => x.full)),
    fallback: `${t.filter((x) => x.fallback).length}/${t.length}`, bgMissing: `${t.filter((x) => x.bgMissing).length}/${t.length}`, restMissing: `${t.filter((x) => x.restMissing).length}/${t.length}`, bgRequests: [...new Set(t.map((x) => x.dup))].join(","),
    rvN: rv.length, rvComplete: `${rv.filter((x) => x.bgCompleteAtOpen).length}/${rv.length}`, rvBand: `${rv.filter((x) => x.rowsDiffering > 0).length}/${rv.length}`, rvFraction: st(rv.map((x) => Math.round((x.bgBytesAtOpen / x.bgTotal) * 100))), rvGate: st(rv.map((x) => x.gateOpenMs)) };
}
const L = [["n", "First-visit trials"], ["fcp", "First contentful paint (ms)"], ["bgSent", "Background request sent (ms)"], ["bgOrder", "Background request position among scene requests"], ["bgEnd", "Background download complete (ms)"], ["gate", "Gate opened (ms)"], ["first", "Complete resting scene first visible (ms)"], ["full", "Complete resting scene fully shown (ms)"], ["fallback", "Gate opened by the 4 s fallback"], ["bgMissing", "Background not decoded when the gate opened"], ["restMissing", "Any resting file not ready when the gate opened"], ["bgRequests", "Background requests per visit"], ["rvN", "Reveal-probe trials"], ["rvGate", "Reveal probe: gate opened (ms)"], ["rvFraction", "Reveal probe: % of background received at opening"], ["rvComplete", "Reveal probe: background complete at opening"], ["rvBand", "Reveal probe: visible incomplete band"]];
console.log(`| Measure (12 Mbps / 70 ms, median [min–max]) | ${Object.values(BUILDS).join(" | ")} |\n|---|${Object.keys(BUILDS).map(() => "---").join("|")}|`);
for (const [k, label] of L) console.log(`| ${label} | ${Object.keys(BUILDS).map((b) => rows[b][k]).join(" | ")} |`);
