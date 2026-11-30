// M1.5B: Wallpapers project page: route, content, navigation, layout and accessibility (default Chrome).
//   BASE=http://localhost:3000 node wallpapers-nav.mjs   -> docs/m1.5b/results/wallpapers-nav.txt
// Adapted from docs/m1.4l/work/aziz-nav.mjs. Wallpapers now has a page, so the lab's "Coming soon" example is Koreez.
// Checks: the lab -> page -> lab round trip (soft navigations: a window marker must survive), browser Back / Forward,
// direct links and view parameters, the content exactly as written (concept stage: no images, no app features, no
// counts, dates, links or metrics), the statement's one-time motion and reduced motion, keyboard focus, heading order,
// layout at 1648, 390 and 320 px (no horizontal scroll, 44 px touch targets), the portrait station view, the homepage
// unchanged, 404s, and no console errors.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { launch, sleep } from "../../../scripts/visual/cdp.mjs";
const BASE = process.env.BASE || "http://localhost:3000";
const RES = fileURLToPath(new URL("../results/", import.meta.url));
mkdirSync(RES, { recursive: true });
const lines = [];
let pass = 0, fail = 0;
const check = (name, ok, info = "") => { ok ? pass++ : fail++; const l = `${ok ? "PASS" : "FAIL"}  ${name}${info ? `  (${info})` : ""}`; lines.push(l); console.log(l); };
const until = async (page, expr, ms = 15000) => { for (let t = 0; t < ms; t += 100) { if (await page.eval(expr)) return true; await sleep(100); } return false; };
const hideOverlay = (page) => page.eval(`(() => { const s = document.createElement("style"); s.textContent = "nextjs-portal{display:none!important}"; document.head.append(s); return 1; })()`);
const path = (page) => page.eval("location.pathname + location.search");
const errors = [];
const watch = (page) => page.on((m) => { if (m.method === "Runtime.exceptionThrown" || (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")) errors.push(JSON.stringify(m.params).slice(0, 200)); });
const PANEL = `document.querySelector('[data-station-panel="creative"]')`;
const openLink = (id) => `document.querySelector('[data-open-row="${id}"] a[data-open-project="${id}"]')`;
const PAGE = "/lab-v2/projects/wallpapers";
const visit = async (page, url) => { const loaded = new Promise((r) => { const off = page.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); }); await page.send("Page.navigate", { url }); await loaded; await page.eval("document.fonts.ready.then(() => true)"); };

const OVERVIEW = [
  "Wallpapers is a collection of phone wallpapers in the making, each one built around a short message. It's the screen you look at more than any other, so it might as well say something worth reading.",
  "The words come first, and everything else serves them. Image, type and composition are chosen to carry the same feeling as the message, so the two read as one statement rather than a quotation laid over a picture.",
  "The project is in its design stage: the direction is set, the first wallpapers are being made, and a mobile app is planned.",
];
const SECTIONS = "Overview | Creative direction | Product vision | Project status";
const FACTS = "Status: In design | Category: Creative / Visual design | Role: Creator & Designer | Languages: English";
const DIRECTIONS = "Cinematic storytelling | Bold editorial typography | Minimalist emotional design | Surreal and symbolic imagery";
const STAGES = "Defined | In progress | Planned";

// 1. In the lab: Wallpapers' Open project links to its page; Koreez (still without one) keeps "Coming soon".
{
  const page = await launch(); watch(page);
  await page.goto(`${BASE}/lab-v2?station=creative&project=wallpapers`); await hideOverlay(page);
  await until(page, `!!${openLink("wallpapers")}`);
  const r = await page.eval(`(() => { const row = ${PANEL}; return { href: ${openLink("wallpapers")}?.getAttribute("href") ?? null, summary: row?.querySelector("[data-project-detail]")?.textContent ?? null, station: row?.querySelector("h2, h1")?.textContent ?? null }; })()`);
  check("lab-v2 deep link: Wallpapers' Open project links to its page", r.href === PAGE, r.href);
  check("lab-v2: Wallpapers' lab summary is the approved one", r.summary === "A message-led wallpaper collection in design.", r.summary);
  await page.goto(`${BASE}/lab-v2?station=experience&project=koreez`); await hideOverlay(page);
  await until(page, `!!document.querySelector('[data-open-row="koreez"]')`);
  const k = await page.eval(`(() => { const r = document.querySelector('[data-open-row="koreez"]'); return { link: !!r.querySelector("a"), disabled: r.querySelector("button")?.getAttribute("aria-disabled"), soon: r.textContent.includes("Coming soon") }; })()`);
  check("lab-v2: a project without a page (Koreez) keeps the disabled Coming soon action", !k.link && k.disabled === "true" && k.soon, JSON.stringify(k));
  for (const [station, id, href] of [["educational", "arimap", "/lab-v2/projects/arimap"], ["playground", "aziz", "/lab-v2/projects/aziz"]]) {
    await page.goto(`${BASE}/lab-v2?station=${station}&project=${id}`); await hideOverlay(page);
    await until(page, `!!${openLink(id)}`);
    check(`lab-v2: ${id}'s Open project still links to its page`, (await page.eval(`${openLink(id)}.getAttribute("href")`)) === href);
  }
  await page.close();
}

// 2. Round trip by links, and the content on the page.
{
  const page = await launch(); watch(page);
  await page.goto(`${BASE}/lab-v2?station=creative&project=wallpapers`); await hideOverlay(page);
  await until(page, `!!${openLink("wallpapers")}`);
  await page.eval("window.__noReload = 1");
  await page.eval(`${openLink("wallpapers")}.click()`);
  const arrived = await until(page, `location.pathname === "${PAGE}" && !!document.querySelector("[data-project-page]")`);
  await until(page, `document.title.startsWith("Wallpapers") && !!document.querySelector('meta[name="robots"]')`, 5000); // metadata follows the page
  const onPage = await page.eval(`({ marker: window.__noReload === 1, h1: document.querySelector("h1")?.textContent, scene: !!document.querySelector(".lab-camera, [data-station-panel]"), scroll: getComputedStyle(document.body).overflowY, title: document.title, robots: document.querySelector('meta[name="robots"]')?.content, description: document.querySelector('meta[name="description"]')?.content })`);
  check("Open project opens the Wallpapers page with a client-side navigation", arrived && onPage.marker && onPage.h1 === "Wallpapers", JSON.stringify(onPage));
  check("the page does not keep the lab scene mounted, and scrolls", !onPage.scene && onPage.scroll === "auto");
  check("title, description and noindex like the other project pages", onPage.title === "Wallpapers — Lab v2 (experimental)" && onPage.description === "Wallpapers that speak to you." && /noindex/.test(onPage.robots ?? ""), `${onPage.title} | ${onPage.description} | ${onPage.robots}`);

  const c = await page.eval(`(() => {
    const main = document.querySelector("main");
    const sec = (id) => document.querySelector("section[aria-labelledby='project-" + id + "']");
    return {
      tagline: document.querySelector("h1").nextElementSibling.textContent,
      eyebrow: document.querySelector("article header p").textContent.replace(/\\s+/g, ""),
      dot: document.querySelector("article header p span").className,
      statement: document.querySelector("[data-project-statement]")?.innerText.replace(/\\s+/g, " ").trim(),
      sections: [...document.querySelectorAll("section h2")].map((h) => h.textContent),
      facts: [...document.querySelectorAll("header dl > div")].map((d) => d.querySelector("dt").textContent + ": " + d.querySelector("dd").textContent),
      overview: [...sec("overview").querySelectorAll("p:not([aria-hidden])")].map((p) => p.textContent),
      directions: [...sec("direction").querySelectorAll("li h3")].map((h) => h.textContent),
      vision: sec("vision").innerText,
      stages: [...sec("status").querySelectorAll("li h3")].map((h) => h.textContent),
      status: sec("status").innerText,
      headings: [...main.querySelectorAll("h1, h2, h3")].map((h) => h.tagName).join(""),
      imgs: main.querySelectorAll("img, picture, video, svg image").length, viewer: main.querySelectorAll("[data-viewer-index]").length,
      external: [...document.querySelectorAll("a")].filter((a) => /^https?:/.test(a.getAttribute("href") ?? "")).map((a) => a.href),
      projectLinks: [...main.querySelectorAll("a")].filter((a) => /\\/projects\\//.test(a.getAttribute("href") ?? "")).length,
      text: main.innerText,
    };
  })()`);
  check("hero: the positioning is the tagline", c.tagline === "Wallpapers that speak to you.", c.tagline);
  check("hero eyebrow: Creative Studio with its amber dot", c.eyebrow === "CreativeStudio·Project" && /amber/.test(c.dot), `${c.eyebrow} | ${c.dot.slice(0, 40)}`);
  check("hero facts: status, category, role, languages (no platforms or release)", c.facts.join(" | ") === FACTS, c.facts.join(" | "));
  check("statement under the hero: the principle, read as one sentence pair", c.statement === "THE PRINCIPLE The image doesn't decorate the words. It says them too.", c.statement);
  check("sections in order", c.sections.join(" | ") === SECTIONS, c.sections.join(" | "));
  check("Overview: the three paragraphs, exactly", c.overview.length === 3 && c.overview.every((p, i) => p === OVERVIEW[i]), c.overview.map((p, i) => (p === OVERVIEW[i] ? "ok" : "DIFF")).join(","));
  check("Creative direction: the four directions as cards", c.directions.join(" | ") === DIRECTIONS, c.directions.join(" | "));
  check("Product vision: the app is planned; format, moods and language", /A mobile app is planned/.test(c.vision) && /9:20/.test(c.vision) && /1440 × 3200/.test(c.vision) && /philosophical/.test(c.vision) && /English first/.test(c.vision));
  check("Project status: defined, in progress, planned, in that order", c.stages.join(" | ") === STAGES, c.stages.join(" | "));
  check("status says the wallpapers are in progress and the app is planned", /The wallpapers themselves/.test(c.status) && /A mobile app for the collection/.test(c.status));
  check("heading order: one h1, then h2 sections with h3 inside", /^H1(H2(H3)*)+$/.test(c.headings) && c.headings.split("H1").length === 2, c.headings);
  check("no images, no viewer, no Screenshots or collection section (no artwork verified)", c.imgs === 0 && c.viewer === 0 && !c.sections.some((s) => /Screenshot|Collection|Gallery/.test(s)), `${c.imgs} img, ${c.viewer} viewer`);
  check("no external links, no links to other project pages", c.external.length === 0 && c.projectLinks === 0, c.external.join(" ") || "none");
  const claims = c.text.match(/\b(downloads?|download now|installs?|ratings?|reviews?|users|subscribers|available (now|on)|Google Play|App Store|iOS|Android|launch(ed|es)?|released?|\d+\+? (wallpapers|concepts|designs)|hundreds?|over \d+|more than \d+|AI[- ]generated|Midjourney|DALL|GitHub)\b/gi);
  check("no metrics, counts, stores, platforms, release claims or tools", !claims, (claims ?? []).join(", ") || "none");
  const british = c.text.match(/\b\w*(colour|organis|behaviour|labelled|catalogue|favour|centre|licence|judgement|programme)\w*\b/gi);
  check("American spelling throughout the page", !british, (british ?? []).join(", ") || "none");

  const back = await page.eval(`document.querySelector("main a[href^='/lab-v2?']").getAttribute("href")`);
  check("Back to the lab returns to the station and project", back === "/lab-v2?station=creative&project=wallpapers", back);
  await page.eval(`document.querySelector("main a[href^='/lab-v2?']").click()`);
  const home = await until(page, `location.pathname === "/lab-v2" && !!document.querySelector('[data-station-panel="creative"][data-open]')`);
  const st = await page.eval(`({ url: location.pathname + location.search, marker: window.__noReload === 1, pressed: [...${PANEL}.querySelectorAll('button[aria-pressed="true"]')].map((b) => b.textContent), scroll: getComputedStyle(document.body).overflowY })`);
  check("back in the lab: Creative Studio open, Wallpapers selected, no reload", home && st.marker && st.pressed.join() === "Wallpapers" && st.url === "/lab-v2?station=creative&project=wallpapers", JSON.stringify(st));
  check("the lab is one fixed screen again", st.scroll === "hidden", st.scroll);
  await page.close();
}

// 3. Browser Back / Forward after selecting in the lab (the lab writes station and project with pushState).
{
  const page = await launch(); watch(page);
  await page.goto(`${BASE}/lab-v2`); await hideOverlay(page);
  await page.eval(`document.getElementById("station-creative-trigger").click()`);
  await until(page, `!!document.querySelector('[data-station-panel="creative"][data-open]')`);
  await page.eval(`[...${PANEL}.querySelectorAll("button[aria-pressed]")].find((b) => b.textContent === "Wallpapers").click()`);
  await until(page, `!!${openLink("wallpapers")}`);
  const before = await path(page);
  await page.eval(`${openLink("wallpapers")}.click()`);
  await until(page, `!!document.querySelector("[data-project-page]")`);
  await page.eval("history.back()");
  const ok = await until(page, `location.pathname === "/lab-v2" && !!document.querySelector('[data-station-panel="creative"][data-open]')`);
  await sleep(800);
  const st = await page.eval(`({ url: location.pathname + location.search, pressed: [...(${PANEL}?.querySelectorAll('button[aria-pressed="true"]') ?? [])].map((b) => b.textContent) })`);
  check("browser Back from the page restores the selected station and project", ok && st.url === before && st.pressed.join() === "Wallpapers", `before ${before}; ${JSON.stringify(st)}`);
  await page.eval("history.forward()");
  const fwd = await until(page, `location.pathname === "${PAGE}" && !!document.querySelector("[data-project-page] h1")`);
  check("browser Forward returns to the project page", fwd, await path(page));
  await page.eval("history.back()");
  await until(page, `location.pathname === "/lab-v2"`); await sleep(600);
  await page.eval("history.back()");
  const lab = await until(page, `location.pathname + location.search === "/lab-v2?station=creative"`);
  check("further Back walks the lab's own history (station only)", lab, await path(page));
  await page.close();
}

// 4. Direct links and view parameters, both ways.
for (const view of ["", "render=lite", "render=lite&floor=original", "floor=approved"]) {
  const page = await launch(); watch(page);
  await visit(page, `${BASE}${PAGE}${view ? `?${view}` : ""}`); await hideOverlay(page);
  const r = await page.eval(`({ h1: document.querySelector("h1")?.textContent, back: document.querySelector("main a[href^='/lab-v2?']")?.getAttribute("href"), lab: document.querySelector("nav a")?.getAttribute("href") ?? null })`);
  const q = view ? `&${view}` : "";
  check(`direct link${view ? ` (${view})` : ""}: the page, and the way back keeps the view`, r.h1 === "Wallpapers" && r.back === `/lab-v2?station=creative&project=wallpapers${q}` && r.lab === `/lab-v2${view ? `?${view}` : ""}`, JSON.stringify(r));
  await page.close();
}

// 5. Routes: Wallpapers and the five existing pages answer; Koreez and unknown slugs are 404s.
for (const [p, want] of [[PAGE, 200], ["/lab-v2/projects/arimap", 200], ["/lab-v2/projects/armat", 200], ["/lab-v2/projects/sqlorbit", 200], ["/lab-v2/projects/tablerefresh", 200], ["/lab-v2/projects/aziz", 200], ["/lab-v2/projects/koreez", 404], ["/lab-v2/projects/nope", 404], ["/projects/wallpapers", 404]]) {
  const r = await fetch(BASE + p);
  check(`${p} -> ${want}`, r.status === want, String(r.status));
}

// 6. Keyboard: Tab reaches the skip link and both Back links, each with a visible ring.
{
  const page = await launch(); watch(page);
  await visit(page, `${BASE}${PAGE}`); await hideOverlay(page);
  const seen = [];
  for (let i = 0; i < 14; i++) {
    await page.key("Tab", "Tab", 9);
    seen.push(await page.eval(`(() => { const e = document.activeElement; if (e === document.body) return { t: "(body)", ring: true }; const cs = getComputedStyle(e); return { t: (e.textContent || e.getAttribute("aria-label") || "").trim().replace(/\\s+/g, " ").slice(0, 44), ring: e.matches(":focus-visible") && cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 2 }; })()`));
  }
  const names = seen.map((s) => s.t);
  check("Tab order reaches the skip link and Back to the lab (top and bottom)", names.some((n) => n.startsWith("Skip to content")) && names.filter((n) => n.startsWith("Back to the lab")).length === 2, names.join(" | "));
  check("every focused control shows the focus ring", seen.every((s) => s.ring), seen.filter((s) => !s.ring).map((s) => s.t).join(", ") || "all");
  check("nothing on the page is focusable but its links (cards and stages are not controls)", !names.some((n) => /Cinematic|Bold editorial|Defined|In progress/.test(n)), "");
  await page.close();
}

// 7. Motion: the statement's two lines rise once and stop; with reduced motion nothing animates.
{
  const page = await launch(); watch(page);
  await visit(page, `${BASE}${PAGE}`); await hideOverlay(page);
  const a = await page.eval(`document.getAnimations().map((x) => ({ name: x.animationName, target: x.effect?.target?.className?.includes("project-statement-line"), iterations: x.effect?.getComputedTiming().iterations, end: x.effect?.getComputedTiming().endTime }))`);
  check("motion allowed: only the statement's two lines animate, once, within 1.5 s", a.length === 2 && a.every((x) => x.target && x.iterations === 1 && x.end <= 1500), JSON.stringify(a));
  await sleep(1800);
  const after = await page.eval(`({ running: document.getAnimations().filter((x) => x.playState === "running").length, opacity: [...document.querySelectorAll(".project-statement-line")].map((e) => getComputedStyle(e).opacity).join(",") })`);
  check("after it, nothing moves and the statement is fully visible", after.running === 0 && after.opacity === "1,1", JSON.stringify(after));
  await page.close();
  const rm = await launch({ reducedMotion: true }); watch(rm);
  await visit(rm, `${BASE}${PAGE}`); await hideOverlay(rm);
  const r = await rm.eval(`({ anims: document.getAnimations().length, opacity: [...document.querySelectorAll(".project-statement-line")].map((e) => getComputedStyle(e).opacity).join(","), tr: getComputedStyle(document.querySelector("main a")).transitionDuration })`);
  check("reduced motion: no animations, statement visible at once, no link transitions", r.anims === 0 && r.opacity === "1,1" && r.tr === "0s", JSON.stringify(r));
  await rm.close();
}

// 8. Layout: no horizontal scroll at 1648, 390 and 320 px; the statement fits; touch targets below 1024 px.
for (const [w, h, touch] of [[1648, 928, false], [390, 844, true], [320, 640, true]]) {
  const page = await launch({ width: w, height: h, touch }); watch(page);
  await visit(page, `${BASE}${PAGE}`); await hideOverlay(page); await sleep(1500);
  const r = await page.eval(`(() => {
    const doc = document.documentElement;
    const over = [...document.querySelectorAll("main *")].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 0.5 || b.left < -0.5); }).map((e) => e.tagName + "." + String(e.className).slice(0, 30));
    const st = [...document.querySelectorAll(".project-statement-line")].map((e) => Math.round(e.getBoundingClientRect().right));
    const cards = [...document.querySelectorAll("section[aria-labelledby='project-direction'] li")].map((e) => Math.round(e.getBoundingClientRect().width));
    const targets = [...document.querySelectorAll("main a, header a")].filter((a) => a.offsetParent).map((a) => { const b = a.getBoundingClientRect(); const before = getComputedStyle(a, "::before"); const h = before.content !== "none" && before.position === "absolute" ? Math.max(b.height, parseFloat(before.height)) : b.height; return Math.round(h); });
    return { scrollW: doc.scrollWidth, over: over.slice(0, 4), statementRight: Math.max(...st), cards, minTarget: Math.min(...targets) };
  })()`);
  check(`${w} px: no horizontal scroll, nothing outside the viewport`, r.scrollW <= w && r.over.length === 0, `scrollWidth ${r.scrollW}; ${r.over.join(" ") || "none"}`);
  check(`${w} px: the statement fits the width`, r.statementRight <= w, String(r.statementRight));
  check(`${w} px: direction cards ${w >= 640 ? "two" : "one"} across`, w >= 640 ? r.cards.length === 4 && new Set(r.cards).size === 1 : r.cards.length === 4, r.cards.join(","));
  if (w < 1024) check(`${w} px: every link is at least 44 px tall to touch`, r.minTarget >= 44, String(r.minTarget));
  await page.close();
}

// 9. Portrait station view (the mobile lab): Wallpapers' Open project goes to the page and back.
{
  const page = await launch({ width: 390, height: 844, touch: true }); watch(page);
  await page.goto(`${BASE}/lab-v2?station=creative&project=wallpapers`); await hideOverlay(page);
  const found = await until(page, `!!${openLink("wallpapers")}`);
  const href = found ? await page.eval(`${openLink("wallpapers")}.getAttribute("href")`) : null;
  check("portrait station view: Wallpapers' Open project links to the page", href === PAGE, String(href));
  if (found) {
    await page.eval(`${openLink("wallpapers")}.click()`);
    const there = await until(page, `location.pathname === "${PAGE}" && !!document.querySelector("[data-project-page] h1")`);
    await page.eval(`document.querySelector("main a[href^='/lab-v2?']").click()`);
    const back = await until(page, `location.pathname + location.search === "/lab-v2?station=creative&project=wallpapers"`);
    check("portrait: to the page and back to Creative Studio with Wallpapers selected", there && back, await path(page));
  }
  await page.close();
}

// 10. The homepage: Wallpapers still says Coming soon there and nothing links to a project page; its summary is the
//     approved one (projectSummary is shared with the lab).
{
  const page = await launch(); watch(page);
  await page.goto(`${BASE}/?station=creative&project=wallpapers`); await hideOverlay(page);
  await until(page, `!!document.querySelector('[data-open-row="wallpapers"]')`);
  const r = await page.eval(`(() => { const row = document.querySelector('[data-open-row="wallpapers"]'); return { link: !!row.querySelector("a"), disabled: row.querySelector("button")?.getAttribute("aria-disabled"), soon: row.textContent.includes("Coming soon"), summary: document.querySelector('[data-project-detail="wallpapers"]')?.textContent ?? null, pageLinks: document.querySelectorAll('a[href*="/projects/"]').length, nav: [...document.querySelectorAll("nav a")].map((a) => a.getAttribute("href")).join(" ") }; })()`);
  check("/: Wallpapers' Open project is still disabled with Coming soon", !r.link && r.disabled === "true" && r.soon && r.pageLinks === 0, JSON.stringify(r));
  check("/: header navigation unchanged", r.nav === "/ #lab-stations #station-experience #lab-intro", r.nav);
  check("/: Wallpapers shows the approved summary (the one shared data change)", r.summary === "A message-led wallpaper collection in design.", r.summary);
  await page.close();
}

check("no console errors or exceptions", errors.length === 0, errors.slice(0, 3).join(" ; "));
lines.push("", `${pass} passed, ${fail} failed`);
console.log(`${pass} passed, ${fail} failed`);
writeFileSync(RES + "wallpapers-nav.txt", lines.join("\n") + "\n");
process.exit(fail ? 1 : 0);
