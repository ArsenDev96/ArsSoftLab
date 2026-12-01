// Desktop layout alignment: every element's box and style fingerprint (as mf-isolation.mjs), baseline against
// candidate, compared as sequences, so inserted elements show as insertions instead of shifting every row after them.
import { writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
const FP = `[...document.querySelectorAll("body *")].filter((e) => !e.closest("script, style, nextjs-portal")).map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [e.tagName, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.display, c.visibility, c.opacity, c.transform, c.backgroundImage.slice(0, 80).replace(/:31\d\d/g, ":PORT"), e.getAttribute("src") ?? "", e.dataset.v2Ground ?? ""].join("|"); })`;
const rows = async (origin, w, h, path) => { const p = await launch({ width: w, height: h, reducedMotion: true }); await p.goto(origin + path); await sleep(1500); const r = await p.eval(FP); await p.close(); return r; };
const out = [];
for (const [w, h, path] of [[1648, 928, "/lab-v2"], [1648, 928, "/lab-v2?station=educational"], [1366, 768, "/lab-v2"], [1920, 945, "/lab-v2?station=experience"]]) {
  const a = await rows("http://localhost:3111", w, h, path), b = await rows("http://localhost:3110", w, h, path);
  // LCS-free check: remove the candidate's new reflection layer (the svg tagged educational-reflection and its ellipses), then compare row by row.
  const i = b.findIndex((r) => r.endsWith("|educational-reflection"));
  const inserted = i >= 0 ? b.slice(i, i + 14) : [];
  const b2 = i >= 0 ? [...b.slice(0, i), ...b.slice(i + 14)] : b;
  const diff = a.map((r, k) => (r === b2[k] ? null : { k, before: r, after: b2[k] })).filter(Boolean);
  const res = { size: `${w}x${h}`, path, before: a.length, after: b.length, inserted: inserted.length, insertedTags: [...new Set(inserted.map((r) => r.split("|")[0]))], differingAfterRemovingInsert: diff.length, diff: diff.slice(0, 10) };
  out.push(res);
  console.log(res.size, res.path.padEnd(28), "elements", a.length, "->", b.length, "| inserted", inserted.length, JSON.stringify(res.insertedTags), "| other rows differing:", diff.length, diff.length ? JSON.stringify(diff.slice(0, 3)) : "");
}
writeFileSync(process.argv[2], JSON.stringify(out, null, 1) + "\n");
process.exit(0);
