// Lab V3 Night Lite (M2.4B): the mobile derivatives of the six images, for the night still view on phones and
// portrait tablets (components/lab-v3/NightStationView.tsx).
//   node scripts/v3-night-lite/mobile.mjs
//
// The lossless masters in public/scene/v3/night-lite/ (Lite on wider screens) are read, never changed. Each is
// re-encoded as lossy WebP (QUALITY, alpha lossless) into public/scene/v3/night-lite/mobile/, at the same size, so the
// sprites keep the masters' boxes. About a sixth of the bytes, for a still picture that phones show at 0.2-1.5 CSS px
// per scene px. The manifest (components/lab-v3/night-lite-manifest.json, "mobile") records each derivative's checksum
// and the master's it was made from; check.mjs reports a derivative made from an older master. Run after build.mjs.
// Deterministic: the same masters give byte-identical derivatives. Development tool only: nothing here runs in the build.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

const ROOT = resolve(import.meta.dirname, "..", "..");
const MASTERS = join(ROOT, "public", "scene", "v3", "night-lite");
const OUT = join(MASTERS, "mobile");
const MANIFEST = join(ROOT, "components", "lab-v3", "night-lite-manifest.json");
const QUALITY = 90;

const digest = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
mkdirSync(OUT, { recursive: true });

const assets = {};
for (const [file, master] of Object.entries(manifest.assets)) {
  const src = join(MASTERS, file);
  if (digest(src) !== master.sha256) throw new Error(`${file} differs from the manifest: rebuild or restore the masters first.`);
  const out = join(OUT, file);
  await sharp(src).webp({ quality: QUALITY, alphaQuality: 100, effort: 6, smartSubsample: true }).toFile(out);
  const a = await sharp(src).metadata(), b = await sharp(out).metadata();
  if (a.width !== b.width || a.height !== b.height) throw new Error(`${file}: size changed`);
  assets[file] = { sha256: digest(out), bytes: statSync(out).size, from: master.sha256 };
  console.log(`${file.padEnd(22)} ${String(master.bytes).padStart(8)} B -> ${String(assets[file].bytes).padStart(7)} B`);
}
manifest.mobile = { quality: QUALITY, assets };
writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
console.log("Updated the manifest's mobile derivatives.");
