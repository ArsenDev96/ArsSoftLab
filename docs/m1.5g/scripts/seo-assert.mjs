// M1.5G (M1.5G.1: project pages at /projects/<slug>; M1.5H: the social image): checks seo-inspect.mjs's output against the expected behaviour of one build configuration.
//   node docs/m1.5g/scripts/seo-assert.mjs <seo.json> <default|preview|production> [expected-origin] [out.json]
import { readFileSync, writeFileSync } from "node:fs";

const [FILE, MODE, ORIGIN = "https://example.com", OUT] = process.argv.slice(2);
const j = JSON.parse(readFileSync(FILE, "utf8"));
const R = j.routes;
const SLUGS = ["sqlorbit", "tablerefresh", "arimap", "armat", "aziz", "wallpapers"];
const PAGES = ["/", ...SLUGS.map((s) => `/projects/${s}`)];
const prod = MODE === "production";
const hasOrigin = MODE !== "default";
// M1.5H: the shared social image (data/seo.ts SOCIAL_IMAGE), emitted with an origin only.
const IMAGE_PATH = "/social/arssoftlab-og-1200x630.png";
const IMAGE_URL = `${ORIGIN}${IMAGE_PATH}`;
const IMAGE_ALT = "ArsSoftLab — Arsen Manukyan, Software Engineer. An illustrated laboratory of project stations around a central hub.";
const IMAGE_BYTES = 415039;
const IMAGE_SHA256 = "578321e84f91cdc46b1f35203e86ba0c3fbd429f3f0571d60c7d73709931baea";
const CARD = hasOrigin ? "summary_large_image" : "summary";
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: !!ok, ...(detail !== undefined ? { detail } : null) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail !== undefined ? "  " + JSON.stringify(detail).slice(0, 300) : ""}`);
};
const one = (row, key) => row.meta?.[key]?.[0];
// The homepage canonical is the bare origin (Next drops the trailing slash); sitemap.ts writes the same.
const canonicalOf = (path) => (path === "/" ? ORIGIN : `${ORIGIN}${path}`);

// Every public page: status, metadata, robots, canonical.
for (const path of PAGES) {
  const row = R[path];
  check(`${path}: 200`, row.status === 200, row.status);
  check(`${path}: one title, no development labels`, row.titles.length === 1 && !/lab v2|experimental/i.test(row.titles[0]), row.titles);
  check(`${path}: description, Open Graph and Twitter title/description agree`,
    one(row, "description") && one(row, "og:title") === row.titles[0] && one(row, "og:description") === one(row, "description") && one(row, "twitter:title") === row.titles[0] && one(row, "twitter:card") === CARD,
    { d: one(row, "description"), og: one(row, "og:title"), tw: one(row, "twitter:card") });
  check(`${path}: og:site_name ArsSoftLab, author Arsen Manukyan`, one(row, "og:site_name") === "ArsSoftLab" && one(row, "author") === "Arsen Manukyan", { s: one(row, "og:site_name"), a: one(row, "author") });
  check(`${path}: robots ${prod ? "tag absent (indexable by default)" : "noindex, nofollow"}`, prod ? !row.meta.robots : row.meta.robots?.length === 1 && row.meta.robots[0] === "noindex, nofollow", row.meta.robots);
  check(`${path}: X-Robots-Tag ${prod ? "absent" : "noindex, nofollow"}`, prod ? row.xRobotsTag === null : row.xRobotsTag === "noindex, nofollow", row.xRobotsTag);
  if (hasOrigin) {
    check(`${path}: canonical and og:url ${canonicalOf(path)}`, row.links.canonical?.length === 1 && row.links.canonical[0] === canonicalOf(path) && one(row, "og:url") === canonicalOf(path), { c: row.links.canonical, og: one(row, "og:url") });
    // M1.5H: one image, the shared social image, absolute on the configured origin, with its size, type and alt text.
    const m = row.meta;
    check(`${path}: og:image ${IMAGE_URL}, 1200 x 630, image/png, alt`,
      m["og:image"]?.length === 1 && m["og:image"][0] === IMAGE_URL && one(row, "og:image:width") === "1200" && one(row, "og:image:height") === "630" && one(row, "og:image:type") === "image/png" && one(row, "og:image:alt") === IMAGE_ALT,
      { i: m["og:image"], w: one(row, "og:image:width"), h: one(row, "og:image:height"), t: one(row, "og:image:type"), a: one(row, "og:image:alt") });
    check(`${path}: twitter:image ${IMAGE_URL}, alt`, m["twitter:image"]?.length === 1 && m["twitter:image"][0] === IMAGE_URL && one(row, "twitter:image:alt") === IMAGE_ALT, { i: m["twitter:image"], a: one(row, "twitter:image:alt") });
  } else {
    check(`${path}: no canonical or og:url without an origin`, !row.links.canonical && !one(row, "og:url"), { c: row.links.canonical, og: one(row, "og:url") });
    check(`${path}: no og:image or twitter:image without an origin`, !Object.keys(row.meta).some((k) => /^(og|twitter):image/.test(k)), Object.keys(row.meta));
  }
}
// M1.5H: the image itself, as served: the installed file, byte for byte.
{
  const s = j.socialImage;
  check(`${IMAGE_PATH}: 200 image/png, ${IMAGE_BYTES} bytes, SHA-256 ${IMAGE_SHA256.slice(0, 12)}…`, s?.status === 200 && s.contentType === "image/png" && s.bytes === IMAGE_BYTES && s.sha256 === IMAGE_SHA256, s);
  check(`${IMAGE_PATH}: a PNG of 1200 x 630`, s?.png && s.width === 1200 && s.height === 630, s && [s.png, s.width, s.height]);
}
// View parameters share the page's canonical URL and metadata.
for (const [path, base] of [["/?station=engineering&project=sqlorbit", "/"], ["/?render=lite", "/"], ["/projects/aziz?station=playground&project=aziz", "/projects/aziz"]]) {
  check(`${path}: same title and canonical as ${base}`, R[path].titles[0] === R[base].titles[0] && JSON.stringify(R[path].links.canonical ?? null) === JSON.stringify(R[base].links.canonical ?? null), { t: R[path].titles, c: R[path].links.canonical });
}
// Distinct project metadata.
const projectRows = SLUGS.map((s) => R[`/projects/${s}`]);
check("Six distinct project titles and descriptions", new Set(projectRows.map((r) => r.titles[0])).size === 6 && new Set(projectRows.map((r) => one(r, "description"))).size === 6);
// Redirects.
check(`/lab-v2: ${prod ? 308 : 307} to /`, R["/lab-v2"].status === (prod ? 308 : 307) && R["/lab-v2"].location === "/", [R["/lab-v2"].status, R["/lab-v2"].location]);
check("/lab-v2?station=engineering&project=sqlorbit keeps its query", R["/lab-v2?station=engineering&project=sqlorbit"].location === "/?station=engineering&project=sqlorbit", R["/lab-v2?station=engineering&project=sqlorbit"].location);
check("/lab-v2/ reaches /lab-v2 first (trailing slash), then /", R["/lab-v2/"].status === 308 && R["/lab-v2/"].location === "/lab-v2", [R["/lab-v2/"].status, R["/lab-v2/"].location]);
check("/projects/aziz/ 308 to the page without the slash", R["/projects/aziz/"].status === 308 && R["/projects/aziz/"].location === "/projects/aziz", [R["/projects/aziz/"].status, R["/projects/aziz/"].location]);
// M1.5G.1: each old project URL is one redirect (307, or 308 at launch) to its canonical URL, query kept.
const legacy = `${prod ? 308 : 307}`;
for (const s of SLUGS) {
  const row = R[`/lab-v2/projects/${s}`];
  check(`/lab-v2/projects/${s}: ${legacy} to /projects/${s}`, row.status === Number(legacy) && row.location === `/projects/${s}`, [row.status, row.location]);
}
const lq = R["/lab-v2/projects/aziz?station=playground&project=aziz&render=lite"];
check("/lab-v2/projects/aziz?…&render=lite keeps its query", lq.status === Number(legacy) && lq.location === "/projects/aziz?station=playground&project=aziz&render=lite", [lq.status, lq.location]);
check("/lab-v2/projects/aziz/: trailing-slash 308 first, then the redirect (the only two-hop case)", R["/lab-v2/projects/aziz/"].status === 308 && R["/lab-v2/projects/aziz/"].location === "/lab-v2/projects/aziz", [R["/lab-v2/projects/aziz/"].status, R["/lab-v2/projects/aziz/"].location]);
// 404s: status, noindex, no canonical.
// Koreez and unknown slugs 404 directly at both paths (no redirect to a 404).
for (const path of ["/projects/koreez", "/projects/unknown", "/projects", "/lab-v2/projects/koreez", "/lab-v2/projects/unknown", "/lab-v2/projects", "/does-not-exist"]) {
  const row = R[path];
  check(`${path}: 404, noindex only, no canonical`, row.status === 404 && row.meta.robots?.length >= 1 && row.meta.robots.every((r) => /noindex/.test(r)) && !row.links.canonical, { s: row.status, r: row.meta.robots, c: row.links.canonical });
}
// robots.txt and sitemap.xml.
const robots = j.robots.body ?? "";
const sitemap = j.sitemap.body ?? "";
const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
if (prod) {
  check("robots.txt allows all and names the sitemap", /User-Agent: \*\nAllow: \//.test(robots) && !/Disallow/.test(robots) && robots.includes(`Sitemap: ${ORIGIN}/sitemap.xml`), robots);
  check("sitemap.xml: the homepage and the six project pages, nothing else", JSON.stringify([...locs].sort()) === JSON.stringify(PAGES.map(canonicalOf).sort()), locs);
  check("sitemap.xml: no lastmod, changefreq or priority", !/<lastmod>|<changefreq>|<priority>/.test(sitemap));
} else {
  check("robots.txt disallows everything, no sitemap line", /User-Agent: \*\nDisallow: \//.test(robots) && !/Allow: \/\n|Sitemap:/.test(robots), robots);
  check("sitemap.xml lists nothing", locs.length === 0, locs);
}
// Nowhere: localhost, a preview host, or Koreez.
check("No localhost or 127.0.0.1 URL in any metadata, robots.txt or sitemap", !/https?:\/\/(localhost|127\.0\.0\.1)/.test(JSON.stringify({ routes: j.routes, robots, sitemap })));
check("No Koreez URL in the sitemap", !/koreez/i.test(sitemap));
check("No legacy /lab-v2 URL in the sitemap or any canonical", !/lab-v2/.test(sitemap) && PAGES.every((p) => !/lab-v2/.test(JSON.stringify(R[p].links.canonical ?? "") + (one(R[p], "og:url") ?? ""))));
check("No structured data (no claims beyond the meta tags)", PAGES.every((p) => R[p].jsonLd === 0));

const summary = { mode: MODE, passed: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length };
console.log(JSON.stringify(summary));
if (OUT) writeFileSync(OUT, JSON.stringify({ summary, results }, null, 1) + "\n");
process.exit(summary.failed ? 1 : 0);
