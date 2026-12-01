// M1.5G: the site configuration (lib/site-config.ts), the public metadata copy (data/seo.ts) and (M1.5G.1) the
// project pages' canonical paths (lib/lab-v2-pages.ts), and (M1.5H) the social image's declaration against the installed file.
//   npx tsx --tsconfig tsconfig.json --test docs/m1.5g/scripts/site-config.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { projectsWithPages, PROJECTS } from "../../../data/projects";
import { PROJECT_SEO, SITE_SEO, SOCIAL_IMAGE } from "../../../data/seo";
import { labV2ProjectPages, projectPageHref, projectPath } from "../../../lib/lab-v2-pages";
import { parseSiteUrl, resolveSiteConfig } from "../../../lib/site-config";

test("project pages live at /projects/<slug>; links keep only the view parameters", () => {
  assert.equal(projectPath("sqlorbit"), "/projects/sqlorbit");
  assert.equal(projectPageHref("aziz", ""), "/projects/aziz");
  assert.equal(projectPageHref("aziz", "render=lite"), "/projects/aziz?render=lite");
  const links = labV2ProjectPages("render=lite&floor=original");
  assert.deepEqual(Object.keys(links).sort(), projectsWithPages().map((p) => p.id).sort());
  for (const p of projectsWithPages()) assert.equal(links[p.id], `/projects/${p.slug}?render=lite&floor=original`);
  assert.equal(links.koreez, undefined);
  assert.ok(Object.values(links).every((href) => !href!.includes("lab-v2")));
});

test("an https origin is accepted and normalized to scheme://host[:port]", () => {
  for (const [raw, expected] of [
    ["https://example.com", "https://example.com"],
    ["https://example.com/", "https://example.com"],
    ["  https://Example.COM/  ", "https://example.com"],
    ["https://www.example.com:8443", "https://www.example.com:8443"],
  ]) {
    assert.equal(parseSiteUrl(raw).origin?.origin, expected, raw);
  }
  assert.equal(new URL(projectPath("aziz"), parseSiteUrl("https://example.com/").origin!).href, "https://example.com/projects/aziz");
});

test("anything that isn't a public https origin is refused", () => {
  for (const raw of [
    "http://example.com",
    "example.com",
    "https://example.com/portfolio",
    "https://example.com//",
    "https://example.com/?a=1",
    "https://example.com/#top",
    "https://user:pass@example.com",
    "https://localhost",
    "https://localhost:3000",
    "https://app.localhost",
    "https://127.0.0.1",
    "https://0.0.0.0",
    "https://[::1]",
    "https://box.local",
    "not a url",
  ]) {
    const r = parseSiteUrl(raw);
    assert.equal(r.origin, null, raw);
    assert.ok(r.error, raw);
  }
  assert.deepEqual(parseSiteUrl(undefined), { origin: null });
  assert.deepEqual(parseSiteUrl("  "), { origin: null });
});

test("stages: only a production build with a valid origin is indexable", () => {
  const dev = resolveSiteConfig({ NODE_ENV: "development", NEXT_PUBLIC_SITE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://example.com" });
  assert.equal(dev.stage, "development");
  assert.equal(dev.indexable, false);

  const unset = resolveSiteConfig({ NODE_ENV: "production" });
  assert.deepEqual([unset.stage, unset.indexable, unset.origin, unset.errors], ["preview", false, null, []]);

  const preview = resolveSiteConfig({ NODE_ENV: "production", NEXT_PUBLIC_SITE_ENV: "preview", NEXT_PUBLIC_SITE_URL: "https://example.com" });
  assert.deepEqual([preview.stage, preview.indexable, preview.origin?.origin], ["preview", false, "https://example.com"]);

  const prod = resolveSiteConfig({ NODE_ENV: "production", NEXT_PUBLIC_SITE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://example.com" });
  assert.deepEqual([prod.stage, prod.indexable, prod.errors], ["production", true, []]);
});

test("misconfigurations are errors (a production build stops on them) and never indexable", () => {
  const cases = [
    { NODE_ENV: "production", NEXT_PUBLIC_SITE_ENV: "production" },
    { NODE_ENV: "production", NEXT_PUBLIC_SITE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" },
    { NODE_ENV: "production", NEXT_PUBLIC_SITE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://preview-abc.example.dev/x" },
    { NODE_ENV: "production", NEXT_PUBLIC_SITE_ENV: "prod", NEXT_PUBLIC_SITE_URL: "https://example.com" },
    { NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://example.com" },
  ];
  for (const env of cases) {
    const c = resolveSiteConfig(env);
    assert.ok(c.errors.length > 0, JSON.stringify(env));
    assert.equal(c.indexable, false, JSON.stringify(env));
  }
});

test("every project page has its own metadata; Koreez has none", () => {
  const pages = projectsWithPages();
  assert.equal(pages.length, 6);
  for (const p of pages) assert.ok(PROJECT_SEO[p.id], `${p.id} has no PROJECT_SEO entry`);
  assert.equal(PROJECT_SEO.koreez, undefined);
  assert.equal(PROJECTS.koreez.detail, undefined);
  const titles = pages.map((p) => PROJECT_SEO[p.id]!.title);
  const descriptions = pages.map((p) => PROJECT_SEO[p.id]!.description);
  assert.equal(new Set(titles).size, 6, "titles are distinct");
  assert.equal(new Set(descriptions).size, 6, "descriptions are distinct");
  for (const p of pages) {
    const { title, description } = PROJECT_SEO[p.id]!;
    assert.ok(title.startsWith(p.name), `${p.id}: the title starts with the project's name`);
    assert.ok(`${title} | ${SITE_SEO.name}`.length <= 60, `${p.id}: full title ${title.length + 14} chars`);
    assert.ok(description.length >= 100 && description.length <= 160, `${p.id}: description ${description.length} chars`);
    assert.doesNotMatch(`${title} ${description}`, /lab v2|experimental/i);
  }
  assert.ok(SITE_SEO.homeTitle.length <= 60);
  assert.ok(SITE_SEO.homeDescription.length <= 165);
});

test("the social image: declared as the installed file is (a PNG of its width and height), with alt text", () => {
  assert.match(SOCIAL_IMAGE.path, /^\/social\/[a-z0-9-]+\.png$/);
  const png = readFileSync(new URL(`../../../public${SOCIAL_IMAGE.path}`, import.meta.url));
  assert.ok(png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), "PNG signature");
  assert.equal(SOCIAL_IMAGE.type, "image/png");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [SOCIAL_IMAGE.width, SOCIAL_IMAGE.height]);
  assert.deepEqual([SOCIAL_IMAGE.width, SOCIAL_IMAGE.height], [1200, 630]);
  assert.ok(png.length < 500 * 1024, "under 500 KB");
  assert.ok(SOCIAL_IMAGE.alt.length >= 20 && SOCIAL_IMAGE.alt.length <= 420);
  assert.doesNotMatch(SOCIAL_IMAGE.alt, /lab v2|experimental|koreez/i);
});
