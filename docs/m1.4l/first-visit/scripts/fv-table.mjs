// M1.4S.1: per-file classification from classification.json. node fv-table.mjs <classification.json> [desktop|mobile]
// unseen: not visible at rest, hovered (3 s after) or selected; the hover-animation probe shows these are lit only
// during the hover animation, so fv-analyze.mjs counts them as interaction.
// rest: visible at rest (max element opacity > 0.01 with on-screen area); hover / selected: stations that show it.
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
const PUBLIC = fileURLToPath(new URL("../../../../public", import.meta.url));
export function classify(path, view = "desktop") {
const els = JSON.parse(readFileSync(path, "utf8")).elements[view];
const by = {};
for (const e of els) {
  const u = (by[e.url] ??= { url: e.url, elements: 0, awaited: false, gateLayer: false, rest: 0, hover: new Set(), selected: new Set(), layers: new Set() });
  u.elements++; u.awaited ||= e.awaited; u.gateLayer ||= e.gateLayer; u.layers.add(e.layer);
  const vis = (o) => o != null && o > 0.01 && e.area > 0;
  if (vis(e.opacity)) u.rest = Math.max(u.rest, e.opacity);
  for (const [s, o] of Object.entries(e.hover ?? {})) if (vis(o) && !vis(e.opacity)) u.hover.add(s);
  for (const [s, o] of Object.entries(e.selected ?? {})) if (vis(o) && !vis(e.opacity)) u.selected.add(s);
}
return Object.values(by).map((u) => ({ ...u, kb: Math.round(statSync(PUBLIC + u.url).size / 1024), cls: u.rest ? "rest" : u.hover.size || u.selected.size ? "interaction" : "unseen" }));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const files = classify(process.argv[2], process.argv[3]);
  const sum = {};
  for (const f of files) { const k = `${f.awaited ? "awaited" : f.gateLayer ? "gate layer, not awaited" : "outside gate"} | ${f.cls}`; (sum[k] ??= { files: 0, kb: 0 }); sum[k].files++; sum[k].kb += f.kb; }
  console.table(sum);
  for (const f of files.filter((f) => f.cls !== "rest").sort((a, b) => b.kb - a.kb)) console.log(`${f.cls.padEnd(11)} ${String(f.kb).padStart(4)} KB  hover:[${[...f.hover]}] selected:[${[...f.selected]}]  ${f.url}`);
}
