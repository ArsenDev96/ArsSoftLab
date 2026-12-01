// M1.4Z: the project pages' ways back, tapped on their new touch-area edges (DevTools touch events: automation, not a
// finger). For each of the five pages: "Back to the lab" (top) tapped 19 px above its centre (outside the link's 23 px
// box, inside its 44 px touch area), then browser Back; the header's Lab link tapped 19 px below its centre, then Back;
// the brand tapped 19 px above its centre, then Back; the footer's "Back to the lab" tapped 19 px below its centre.
// Each step records where it landed. Console errors throughout.
//   node mf-project-nav.mjs <origin> <out.json>
import { writeFileSync } from "node:fs";
import { connect, go, sleep, tap } from "../../mobile-prototype/scripts/mv-device.mjs";

const [ORIGIN, OUT] = process.argv.slice(2);
const PAGES = { arimap: "educational", armat: "educational", sqlorbit: "engineering", tablerefresh: "engineering", aziz: "playground" };
const p = await connect();
const errors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
});
const where = () => p.eval(`({ url: location.pathname + location.search, station: document.querySelector("[data-lab-selected]")?.dataset.labSelected ?? null, project: document.querySelector("[data-lab-project]")?.dataset.labProject ?? null, page: document.querySelector("[data-project-page]")?.dataset.projectPage ?? null })`);
/** Centre of the n-th link matching `text` (scrolled into view), and its box. */
const link = (text, n = 0) => p.eval(`(() => { const a = [...document.querySelectorAll("a")].filter((a) => a.getClientRects().length && ${text}.test((a.getAttribute("aria-label") || a.textContent).trim()))[${n}]; if (!a) return null; a.scrollIntoView({ block: "center" }); const r = a.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; })()`);
const back = async () => { const h = await p.send("Page.getNavigationHistory"); await p.send("Page.navigateToHistoryEntry", { entryId: h.entries[h.currentIndex - 1].id }); await sleep(2500); };
const steps = [];
const step = async (name, expect, fn) => { await fn(); await sleep(2500); const w = await where(); const ok = expect(w); steps.push({ name, ...w, ok }); console.log((ok ? "ok  " : "FAIL") + " " + name.padEnd(44), JSON.stringify(w)); };

for (const [slug, station] of Object.entries(PAGES)) {
  const page = `${ORIGIN}/lab-v2/projects/${slug}`;
  await go(p, page); await sleep(2500);
  let c = await link("/^Back to the lab$/");
  await step(`${slug}: Back to the lab, ${19} px above centre (box ${Math.round(c.h)} px)`, (w) => w.url === `/lab-v2?station=${station}&project=${slug}` && w.station === station && w.project === slug, () => tap(p, { x: c.x, y: c.y - 19 }));
  await back();
  await step(`${slug}: browser Back`, (w) => w.page === slug, async () => {});
  await go(p, page); await sleep(2000);
  c = await link("/^Lab$/");
  await step(`${slug}: Lab, 19 px below centre (box ${Math.round(c.h)} px)`, (w) => w.url === "/lab-v2" && !w.station, () => tap(p, { x: c.x, y: c.y + 19 }));
  await go(p, page); await sleep(2000);
  c = await link("/home$/");
  await step(`${slug}: brand, 19 px above centre (box ${Math.round(c.h)} px)`, (w) => w.url === "/", () => tap(p, { x: c.x, y: c.y - 19 }));
  await back();
  await step(`${slug}: browser Back`, (w) => w.page === slug, async () => {});
  await go(p, page); await sleep(2000);
  c = await link("/^Back to the lab$/", 1);
  await step(`${slug}: footer Back to the lab, 19 px below centre`, (w) => w.url === `/lab-v2?station=${station}&project=${slug}`, () => tap(p, { x: c.x, y: c.y + 19 }));
}
const out = { method: "physical phone, DevTools touch events (automation, not a finger)", steps, failed: steps.filter((s) => !s.ok).length, errors };
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("failed", out.failed, "| errors", errors.length, JSON.stringify(errors.slice(0, 5)));
p.close(); process.exit(0);
