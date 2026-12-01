// M1.5G: what each public route tells search engines and link previews, from a running server (`next start`).
// For every route: the status, redirect target and X-Robots-Tag header; from the HTML head, the title, description,
// robots, canonical, Open Graph, Twitter and author tags. Also robots.txt, sitemap.xml and (M1.5H) the social image.
//   node docs/m1.5g/scripts/seo-inspect.mjs <origin> <out.json>
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const [ORIGIN, OUT] = process.argv.slice(2);
const SLUGS = ["sqlorbit", "tablerefresh", "arimap", "armat", "aziz", "wallpapers"];
const ROUTES = [
  "/",
  "/?station=engineering&project=sqlorbit",
  "/?render=lite",
  "/lab-v2",
  "/lab-v2?station=engineering&project=sqlorbit",
  "/lab-v2/",
  // M1.5G.1: the project pages' canonical route.
  ...SLUGS.map((s) => `/projects/${s}`),
  "/projects/aziz?station=playground&project=aziz",
  "/projects/aziz/",
  // Their old URLs: one redirect each, query kept.
  ...SLUGS.map((s) => `/lab-v2/projects/${s}`),
  "/lab-v2/projects/aziz?station=playground&project=aziz&render=lite",
  "/lab-v2/projects/aziz/",
  // 404s.
  "/projects/koreez",
  "/projects/unknown",
  "/projects",
  "/lab-v2/projects/koreez",
  "/lab-v2/projects/unknown",
  "/lab-v2/projects",
  "/does-not-exist",
];

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
function head(html) {
  const h = html.slice(0, html.indexOf("</head>") + 7);
  const meta = {};
  for (const m of h.matchAll(/<meta\s+([^>]*?)\/?>/g)) {
    const attrs = Object.fromEntries([...m[1].matchAll(/([\w:-]+)="([^"]*)"/g)].map((a) => [a[1], decode(a[2])]));
    const key = attrs.name || attrs.property;
    if (!key || key === "viewport" || key === "next-size-adjust") continue;
    (meta[key] ??= []).push(attrs.content);
  }
  const links = {};
  for (const m of h.matchAll(/<link\s+([^>]*?)\/?>/g)) {
    const attrs = Object.fromEntries([...m[1].matchAll(/([\w:-]+)="([^"]*)"/g)].map((a) => [a[1], decode(a[2])]));
    if (["canonical", "alternate", "author"].includes(attrs.rel)) (links[attrs.rel] ??= []).push(attrs.href);
  }
  return {
    titles: [...h.matchAll(/<title>([^<]*)<\/title>/g)].map((t) => decode(t[1])),
    meta,
    links,
    jsonLd: (h.match(/application\/ld\+json/g) || []).length,
  };
}

const out = { origin: ORIGIN, routes: {}, robots: null, sitemap: null };
for (const path of ROUTES) {
  const r = await fetch(ORIGIN + path, { redirect: "manual" });
  const row = { status: r.status, location: r.headers.get("location"), xRobotsTag: r.headers.get("x-robots-tag"), cacheControl: r.headers.get("cache-control") };
  if (r.status === 200 || r.status === 404) Object.assign(row, head(await r.text()));
  out.routes[path] = row;
  console.log(`${String(r.status).padEnd(4)} ${path}${row.location ? " -> " + row.location : ""}${row.titles ? "  | " + row.titles.join(" / ") : ""}`);
}
for (const f of ["robots.txt", "sitemap.xml"]) {
  const r = await fetch(`${ORIGIN}/${f}`);
  out[f.split(".")[0]] = { status: r.status, contentType: r.headers.get("content-type"), xRobotsTag: r.headers.get("x-robots-tag"), body: r.status === 200 ? await r.text() : null };
  console.log(`${r.status} /${f}`);
}
// M1.5H: the social image as the server sends it.
{
  const r = await fetch(`${ORIGIN}/social/arssoftlab-og-1200x630.png`);
  const body = Buffer.from(await r.arrayBuffer());
  out.socialImage = { status: r.status, contentType: r.headers.get("content-type"), cacheControl: r.headers.get("cache-control"), xRobotsTag: r.headers.get("x-robots-tag"), bytes: body.length, sha256: createHash("sha256").update(body).digest("hex"), png: body.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
  console.log(`${r.status} /social/arssoftlab-og-1200x630.png ${body.length} bytes`);
}
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
process.exit(0);
