// M1.4S.2: read the C2PA manifest in a PNG's caBX chunk and check its hard binding (c2pa.hash.data).
//   node bg-c2pa.mjs <file.png> [<file2> ...]
// Without a C2PA validator on this machine, this does NOT verify the COSE signature, the certificate chain, the timestamp
// or revocation. It only (1) decodes the claim and assertions and (2) recomputes the data hash: SHA-256 over the file with
// the manifest's exclusion ranges removed, compared with the hash the signed claim commits to.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

function cbor(buf, p = 0) { // minimal CBOR decoder: returns [value, next]
  const ib = buf[p++], mt = ib >> 5, ai = ib & 31;
  let n = ai;
  if (ai === 24) n = buf[p++]; else if (ai === 25) { n = buf.readUInt16BE(p); p += 2; } else if (ai === 26) { n = buf.readUInt32BE(p); p += 4; } else if (ai === 27) { n = Number(buf.readBigUInt64BE(p)); p += 8; }
  if (mt === 0) return [n, p];
  if (mt === 1) return [-1 - n, p];
  if (mt === 2) return [buf.subarray(p, p + n), p + n];
  if (mt === 3) return [buf.toString("utf8", p, p + n), p + n];
  if (mt === 4) { const a = []; for (let i = 0; i < n; i++) { const [v, q] = cbor(buf, p); a.push(v); p = q; } return [a, p]; }
  if (mt === 5) { const o = {}; for (let i = 0; i < n; i++) { const [k, q] = cbor(buf, p); const [v, r] = cbor(buf, q); o[k] = v; p = r; } return [o, p]; }
  if (mt === 6) return cbor(buf, p); // tag: value
  if (mt === 7) return [ai === 20 ? false : ai === 21 ? true : null, p];
  throw new Error("cbor " + mt);
}
function boxes(buf, out = {}, path = "") { // JUMBF: jumb superboxes with jumd labels; content boxes keyed by label
  let p = 0, label = null;
  while (p + 8 <= buf.length) {
    let sz = buf.readUInt32BE(p); const ty = buf.toString("latin1", p + 4, p + 8); let h = 8;
    if (sz === 1) { sz = Number(buf.readBigUInt64BE(p + 8)); h = 16; } if (sz === 0) sz = buf.length - p;
    const body = buf.subarray(p + h, p + sz);
    if (ty === "jumd") { const z = body.indexOf(0, 17); label = body.toString("utf8", 17, z); }
    else if (ty === "jumb") boxes(body, out, path);
    else if (label) out[label] = { type: ty, body };
    p += sz;
  }
  return out;
}
const human = (v) => JSON.parse(JSON.stringify(v, (k, x) => (x && x.type === "Buffer" ? `<${x.data.length} bytes>` : x instanceof Uint8Array ? `<${x.length} bytes>` : x)));

for (const file of process.argv.slice(2)) {
  const b = readFileSync(file);
  let o = 8, cabx = null; const chunks = [];
  while (o < b.length) { const len = b.readUInt32BE(o), t = b.toString("ascii", o + 4, o + 8); chunks.push(t); if (t === "caBX") cabx = b.subarray(o + 8, o + 8 + len); o += 12 + len; }
  console.log(`\n# ${file}\nchunks: ${chunks.reduce((a, c) => (a.length && a[a.length - 1][0] === c ? (a[a.length - 1][1]++, a) : [...a, [c, 1]]), []).map(([c, n]) => (n > 1 ? c + " ×" + n : c)).join(", ")}`);
  if (!cabx) { console.log("no caBX chunk: no C2PA manifest (provenance absent)"); continue; }
  const bx = boxes(cabx);
  const [claim] = cbor(bx["c2pa.claim.v2"].body), [actions] = cbor(bx["c2pa.actions.v2"].body), [hd] = cbor(bx["c2pa.hash.data"].body);
  console.log("claim_generator_info:", JSON.stringify(human(claim.claim_generator_info)), "| specVersion:", claim.specVersion ?? "", "| dc:title:", claim["dc:title"], "| alg:", claim.alg);
  console.log("actions:", JSON.stringify(human(actions.actions)));
  const excl = hd.exclusions.map((e) => [e.start, e.length]);
  const h = createHash(hd.alg === "sha256" ? "sha256" : hd.alg);
  let pos = 0; for (const [s, l] of excl.sort((a, c) => a[0] - c[0])) { h.update(b.subarray(pos, s)); pos = s + l; } h.update(b.subarray(pos));
  const got = h.digest(), want = Buffer.from(hd.hash);
  console.log(`hard binding (${hd.name ?? "c2pa.hash.data"}, ${hd.alg}): exclusions ${JSON.stringify(excl)}; recomputed ${got.toString("hex").slice(0, 16)}… vs signed ${want.toString("hex").slice(0, 16)}… => ${got.equals(want) ? "MATCH (file bytes are what was signed)" : "MISMATCH"}`);
  console.log("signature: COSE_Sign1 present (" + bx["c2pa.signature"].body.length + " bytes); not cryptographically verified here");
}
