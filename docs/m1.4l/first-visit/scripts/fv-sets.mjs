// M1.4S.1: the list of scene files not visible at rest, used by fv-measure.mjs's defer mode.
//   node fv-sets.mjs <classification.json> <css-classes.json> <out sets.json>
// nonRest = element-drawn files not visible at rest (shown only while a station is hovered or selected, or only during
// the hover animation) + CSS-drawn files not visible at rest.
import { readFileSync, writeFileSync } from "node:fs";
import { classify } from "./fv-table.mjs";
const [CL, CSS, OUT] = process.argv.slice(2);
const files = classify(CL);
const css = JSON.parse(readFileSync(CSS, "utf8")).files;
const nonRest = [...files.filter((f) => f.cls !== "rest").map((f) => f.url), ...Object.entries(css).filter(([, v]) => !v.rest).map(([u]) => u)];
writeFileSync(OUT, JSON.stringify({ note: "nonRest: every scene file not visible at rest (element-drawn interaction files, CSS-drawn interaction files, core.png). restCritical: background.", background: "/scene/v2/environment/lab-background.png", nonRest }, null, 1));
console.log(nonRest.length, "files not visible at rest");
