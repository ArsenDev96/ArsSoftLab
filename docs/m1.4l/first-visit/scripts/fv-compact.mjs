// M1.4S.1: compact form of fv-measure.mjs output (used by it when writing, and runnable on older files):
// each scene entry gets its initiator ("init"); "all" keeps only non-scene resources; the gate-open snapshot keeps counts.
//   node fv-compact.mjs <waterfall.json> ...   (rewrites in place, without indentation)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
export function compact(r) {
  if (r.compact) return r;
  for (const x of r.res) x.init ??= r.all.find((a) => a.url.split("?")[0] === x.url)?.type ?? null;
  r.all = r.all.filter((a) => !a.url.includes("/scene/"));
  if (r.atOpen) r.atOpen = { arrived: r.atOpen.arrived.length, decoded: r.atOpen.decoded.length };
  r.compact = true;
  return r;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
  for (const f of process.argv.slice(2)) { const d = JSON.parse(readFileSync(f, "utf8")); d.results = d.results.map(compact); writeFileSync(f, JSON.stringify(d)); console.log(f, "compacted"); }
