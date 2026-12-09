// Lab V3 (/lab-v3 only): removes the blurry vertical streak under Educational's platform, between its light strip and
// the A (M2.3.9). Two sources, both in V2's artwork (read only; V2 and the homepage keep them):
//
//   stone  The front face's empty channel (x 834-842, from the tube at y 462 to the stone's foot at 496), painted into
//          the station (m14ab/educational.png, the powered art) and its resting stone (m15j5/educational-rest.png). V2
//          meant the line to run up it to the strip; since M1.4AA the line is hidden above the foot, so the channel
//          is empty and, lit, reads as a hard-edged grey column under the strip. Patched with the face's own stone:
//          the texture of the same rows SRC_DX px to the right, plus the harmonic fill of the difference at the box's
//          border (a Poisson clone), so the strip's light pool runs on across it with stone grain and no seam.
//          Two full-scene patches, transparent except in STONE: one from the powered art, one from the resting stone.
//   floor  Educational's floor light (m14h2/educational-floor.png) carries two reflection streaks beside the line
//          (x 822-831 and 845-858, y 497-556): the dusk plate's glow of the line, cut away where the line was, with
//          hard inner edges and a hard top. Over V3's dark floor, with the line between them, they read as one
//          uniform beam. A full-scene mask (alpha) for that layer, opaque except over the streaks, where it keeps a
//          residue only: strongest at the stone's foot, falling off towards the A, and broken up by the night floor's
//          own grain (its luma against its local mean), so what is left reads as the stone's sheen, not a beam.
//
//   node scripts/v3-edu-streak.mjs [--install]
//
// Without --install it writes previews to docs/m2.3/work/edu-streak/gen/.
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const V2 = "public/scene/v2";
const STATION = `${V2}/m14ab/educational.png`;
const REST = `${V2}/m15j5/educational-rest.png`;
const FLOOR = `${V2}/m14h2/educational-floor.png`;
const NIGHT = "public/scene/v3/m22/environment-night.webp";
const OUT_DIR = "public/scene/v3/edu-streak";
const GEN = "docs/m2.3/work/edu-streak/gen";

/** The channel's box (scene px, inclusive): its dark core is x 834-840, its far edge 841-842; the border is kept. */
const STONE = { x0: 833, x1: 843, y0: 464, y1: 495 };
/** Where the texture comes from: the same rows this far right (x 853-863: plain stone, no joint, inside the pool). */
const SRC_DX = 20;

/** The streaks' region: full within CORE px of the line's centre, none beyond EDGE; rows TOP..FADE, gone by END. */
const STREAK = { cx: 838.5, core: 13, edge: 24, top: 494, rise: 10, fade: 548, end: 568 };
/**
 * What is left of the streaks: RESIDUE near the foot (reached RISE px below TOP: the streaks' hard top fades in), RESIDUE *
 * TAIL at FADE; then scaled by the grain.
 */
const RESIDUE = 0.32, TAIL = 0.45;
/** The grain: the night floor's luma over its mean along GRAIN_W px of its row, to the power GRAIN_K, clamped. */
const GRAIN_W = 31, GRAIN_K = 2, GRAIN_MIN = 0.35, GRAIN_MAX = 1.8;

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

// ---------------------------------------------------------------------------------------------------------------------
// stone

async function stonePatch(src) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, B = STONE;
  const out = Buffer.alloc(W * H * 4);
  const at = (x, y, ch) => data[(y * W + x) * 4 + ch];
  const w = B.x1 - B.x0 + 3, h = B.y1 - B.y0 + 3; // the box and its one-pixel border
  for (let ch = 0; ch < 3; ch++) {
    // D: the art minus the texture source, held on the border, harmonic inside
    const d = new Float64Array(w * h);
    const id = (x, y) => (y - B.y0 + 1) * w + (x - B.x0 + 1);
    for (let y = B.y0 - 1; y <= B.y1 + 1; y++)
      for (let x = B.x0 - 1; x <= B.x1 + 1; x++) d[id(x, y)] = at(x, y, ch) - at(x + SRC_DX, y, ch);
    for (let y = B.y0; y <= B.y1; y++) {
      const a = d[id(B.x0 - 1, y)], b = d[id(B.x1 + 1, y)], n = B.x1 - B.x0 + 2;
      for (let x = B.x0; x <= B.x1; x++) d[id(x, y)] = a + ((b - a) * (x - B.x0 + 1)) / n;
    }
    for (let it = 0; it < 4000; it++)
      for (let y = B.y0; y <= B.y1; y++)
        for (let x = B.x0; x <= B.x1; x++) d[id(x, y)] = (d[id(x - 1, y)] + d[id(x + 1, y)] + d[id(x, y - 1)] + d[id(x, y + 1)]) / 4;
    for (let y = B.y0; y <= B.y1; y++)
      for (let x = B.x0; x <= B.x1; x++) out[(y * W + x) * 4 + ch] = Math.max(0, Math.min(255, Math.round(at(x + SRC_DX, y, ch) + d[id(x, y)])));
  }
  for (let y = B.y0; y <= B.y1; y++) for (let x = B.x0; x <= B.x1; x++) out[(y * W + x) * 4 + 3] = at(x, y, 3);
  // report: the box's column means (luma), before and after
  const col = (buf, x) => { let s = 0; for (let y = B.y0 + 2; y <= B.y1 - 2; y++) { const i = (y * W + x) * 4; s += luma(buf[i], buf[i + 1], buf[i + 2]); } return s / (B.y1 - B.y0 - 3); };
  const before = [], after = [];
  for (let x = B.x0 - 2; x <= B.x1 + 2; x++) { before.push(col(data, x).toFixed(0)); after.push((x < B.x0 || x > B.x1 ? col(data, x) : col(out, x)).toFixed(0)); }
  console.log(`${src.split("/").slice(-2).join("/")}: column means x ${B.x0 - 2}-${B.x1 + 2}\n  before ${before.join(" ")}\n  after  ${after.join(" ")}`);
  return { out, W, H };
}

// ---------------------------------------------------------------------------------------------------------------------
// floor

async function floorMask() {
  const { data, info } = await sharp(NIGHT).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, S = STREAK;
  const out = Buffer.alloc(W * H * 4, 255); // white, opaque: keep
  const L = (x, y) => { const i = (y * W + x) * 3; return luma(data[i], data[i + 1], data[i + 2]); };
  let lo = 1, hi = 0, n = 0, sum = 0;
  for (let y = S.top; y <= S.end; y++)
    for (let x = Math.floor(S.cx - S.edge); x <= Math.ceil(S.cx + S.edge); x++) {
      const hx = 1 - smooth(S.core, S.edge, Math.abs(x - S.cx));
      const vy = smooth(S.top - 3, S.top, y) * (1 - smooth(S.fade, S.end, y));
      if (hx * vy <= 0) continue;
      let m = 0;
      for (let k = -(GRAIN_W >> 1); k <= GRAIN_W >> 1; k++) m += L(x + k, y);
      m /= GRAIN_W;
      const grain = Math.min(GRAIN_MAX, Math.max(GRAIN_MIN, (L(x, y) / Math.max(1, m)) ** GRAIN_K));
      const keep = Math.min(1, RESIDUE * smooth(S.top, S.top + S.rise, y) * (1 - (1 - TAIL) * smooth(S.top + S.rise, S.fade, y)) * grain);
      const a = 1 - hx * vy * (1 - keep);
      out[(y * W + x) * 4 + 3] = Math.round(a * 255);
      if (hx >= 1 && vy >= 1) { lo = Math.min(lo, a); hi = Math.max(hi, a); sum += a; n++; }
    }
  console.log(`floor mask: inside the core ${lo.toFixed(2)}-${hi.toFixed(2)} (mean ${(sum / n).toFixed(2)}) of the streaks kept`);
  return { out, W, H };
}

// ---------------------------------------------------------------------------------------------------------------------

const powered = await stonePatch(STATION);
const rest = await stonePatch(REST);
const mask = await floorMask();
const raw = ({ out, W, H }) => sharp(out, { raw: { width: W, height: H, channels: 4 } });
const FILES = { "edu-channel-powered.webp": powered, "edu-channel-rest.webp": rest, "edu-floor-mask.webp": mask };

if (process.argv.includes("--install")) {
  mkdirSync(OUT_DIR, { recursive: true });
  for (const [name, img] of Object.entries(FILES)) {
    const r = await raw(img).webp({ lossless: true, effort: 6 }).toFile(`${OUT_DIR}/${name}`);
    console.log(`installed ${OUT_DIR}/${name} (${(r.size / 1024).toFixed(1)} KB)`);
  }
} else {
  mkdirSync(GEN, { recursive: true });
  // each source with its patch over it, around the channel, 8x; and the floor layer under its mask, 4x
  const region = { left: 812, top: 450, width: 56, height: 52 };
  const z = (b, r, k) => sharp(b).extract(r).flatten({ background: "#000" }).resize(r.width * k, r.height * k, { kernel: "nearest" }).png().toBuffer();
  const tiles = [];
  for (const [src, img] of [[STATION, powered], [REST, rest]]) {
    tiles.push(await z(await sharp(src).png().toBuffer(), region, 8));
    tiles.push(await z(await sharp(src).composite([{ input: await raw(img).png().toBuffer() }]).png().toBuffer(), region, 8));
  }
  const tw = region.width * 8, th = region.height * 8;
  await sharp({ create: { width: tw * 4 + 24, height: th, channels: 4, background: "#111" } })
    .composite(tiles.map((input, i) => ({ input, left: i * (tw + 8), top: 0 }))).png().toFile(`${GEN}/stone-before-after-8x.png`);
  const fr = { left: 790, top: 486, width: 100, height: 90 };
  const floor = await sharp(FLOOR).png().toBuffer();
  const masked = await sharp(floor).composite([{ input: await raw(mask).png().toBuffer(), blend: "dest-in" }]).png().toBuffer();
  const bg = (b) => sharp({ create: { width: 1672, height: 941, channels: 4, background: "#141820" } }).composite([{ input: b }]).png().toBuffer();
  const ft = [await z(await bg(floor), fr, 4), await z(await bg(masked), fr, 4)];
  await sharp({ create: { width: fr.width * 8 + 8, height: fr.height * 4, channels: 4, background: "#111" } })
    .composite(ft.map((input, i) => ({ input, left: i * (fr.width * 4 + 8), top: 0 }))).png().toFile(`${GEN}/floor-before-after-4x.png`);
  console.log(`previews ${GEN}/stone-before-after-8x.png, ${GEN}/floor-before-after-4x.png`);
}
