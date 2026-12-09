// Lab V3 Night Lite (M2.4A): are its six images still current?
//   node scripts/v3-night-lite/check.mjs           exit 0 if current; 1 (with the reasons) if an image or a source changed
//   node scripts/v3-night-lite/check.mjs --list    the sources being watched
//   node scripts/v3-night-lite/check.mjs --write   after a build: record the sources' fingerprints and the commit
//
// V3's Lite (LabSceneStaticV3) shows images captured from V3 Cinematic (capture.mjs, build.mjs). They go stale when
// what that scene draws changes. V2's Static Lite has its own images, manifest and check (scripts/static-lite/); this
// one never reads or writes them. Watched:
//   artwork   every file under public/scene/v2/ (V3 draws V2's artwork) and public/scene/v3/ (V3's own), except this
//             Lite's own images (public/scene/v3/night-lite/)
//   code      SceneV3, night.ts, ChargeLine and EnergySurge (the scene's layers and V3's lighting) and the modules they
//             import from this repo, followed recursively; plus LabSceneV3.tsx itself (the stage; not its imports)
//   mobile    (M2.4B) the derivatives in public/scene/v3/night-lite/mobile/ (mobile.mjs) match the manifest and were
//             made from the current masters
// Not watched: app/globals.css (shared with the whole site; a change there to a scene class needs a manual re-capture),
// and the modules in SKIP (state, URLs, camera shots and project text: nothing drawn in the resting scene).
// Node and the file system only: no browser, nothing at build time. Text files are hashed with LF line endings.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const MANIFEST = join(ROOT, "components", "lab-v3", "night-lite-manifest.json");
const ASSETS = join(ROOT, "public", "scene", "v3", "night-lite");
const ENTRY = ["components/lab-v3/SceneV3.tsx", "components/lab-v3/night.ts", "components/lab/ChargeLine.tsx", "components/lab/EnergySurge.tsx"];
const ALSO = ["components/lab-v3/LabSceneV3.tsx"];
const SKIP = new Set(["components/lab/LabState.tsx", "data/projects.ts", "lib/lab-url.ts", "lib/camera.ts"]);
const ARTWORK = ["public/scene/v2", "public/scene/v3"];
const OWN = "public/scene/v3/night-lite/";
const TEXT = /\.(tsx?|mjs|js|json|css)$/;

const rel = (p) => relative(ROOT, p).replace(/\\/g, "/");
const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const hashFile = (p) => { const b = readFileSync(join(ROOT, p)); return sha(TEXT.test(p) ? Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n")) : b); };

function resolve(from, spec) {
  const base = spec.startsWith("@/") ? join(ROOT, spec.slice(2)) : spec.startsWith(".") ? join(ROOT, dirname(from), spec) : null;
  if (!base) return null;
  for (const ext of ["", ".ts", ".tsx", ".mjs", ".js", "/index.ts", "/index.tsx"]) {
    const p = base + ext;
    if (existsSync(p) && statSync(p).isFile()) return rel(p);
  }
  return null;
}
function code() {
  const seen = new Set();
  const walk = (f) => {
    if (seen.has(f) || SKIP.has(f)) return;
    seen.add(f);
    for (const m of readFileSync(join(ROOT, f), "utf8").matchAll(/\b(?:import|export)\b[^;]*?\bfrom\s*["']([^"']+)["']/g)) {
      const r = resolve(f, m[1]);
      if (r && !r.endsWith(".json")) walk(r);
    }
  };
  ENTRY.forEach(walk);
  ALSO.forEach((f) => seen.add(f));
  return [...seen];
}
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [rel(join(dir, e.name))]));
}
const artwork = () => ARTWORK.flatMap((d) => files(join(ROOT, d))).filter((p) => !p.startsWith(OWN));
const sources = () => Object.fromEntries([...code(), ...artwork()].sort().map((p) => [p, hashFile(p)]));

const args = process.argv.slice(2);
if (args.includes("--list")) {
  const c = code().sort(), a = artwork();
  console.log(`${c.length} code files:\n  ${c.join("\n  ")}\n${a.length} artwork files under ${ARTWORK.join("/, ")}/ (not ${OWN})`);
  process.exit(0);
}

const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
if (args.includes("--write")) {
  manifest.source.commit = execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim();
  manifest.sources = sources();
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`Recorded ${Object.keys(manifest.sources).length} sources at ${manifest.source.commit.slice(0, 7)}.`);
  process.exit(0);
}

const problems = [];
for (const [file, a] of Object.entries(manifest.assets)) {
  const p = join(ASSETS, file);
  if (!existsSync(p)) problems.push(`missing image: ${OWN}${file}`);
  else if (sha(readFileSync(p)) !== a.sha256) problems.push(`image changed since the build: ${OWN}${file}`);
}
// M2.4B: the mobile derivatives (mobile.mjs) must be made from the current masters.
if (!manifest.mobile) problems.push("no mobile derivatives recorded: node scripts/v3-night-lite/mobile.mjs");
for (const file of Object.keys(manifest.assets)) {
  const m = manifest.mobile?.assets?.[file];
  const p = join(ASSETS, "mobile", file);
  if (!manifest.mobile) break;
  if (!m || !existsSync(p)) problems.push(`missing mobile derivative: ${OWN}mobile/${file}`);
  else if (sha(readFileSync(p)) !== m.sha256) problems.push(`mobile derivative changed since mobile.mjs: ${OWN}mobile/${file}`);
  else if (m.from !== manifest.assets[file].sha256) problems.push(`mobile derivative made from an older image: ${OWN}mobile/${file} (run mobile.mjs)`);
}
const now = sources(), then = manifest.sources;
for (const [p, h] of Object.entries(now)) if (!(p in then)) problems.push(`new source: ${p}`); else if (then[p] !== h) problems.push(`source changed: ${p}`);
for (const p of Object.keys(then)) if (!(p in now)) problems.push(`source removed: ${p}`);

if (!problems.length) {
  console.log(`V3 Night Lite's images are current (${Object.keys(manifest.assets).length} images and their mobile derivatives, ${Object.keys(now).length} sources, captured at ${manifest.source.commit.slice(0, 7)}).`);
  process.exit(0);
}
console.error(`V3 Night Lite's images may be stale:\n  ${problems.join("\n  ")}\n\nRe-capture them (scripts/v3-night-lite/), review the result, then run with --write.`);
process.exit(1);
