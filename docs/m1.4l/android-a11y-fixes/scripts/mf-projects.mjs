// M1.4Z: touch targets of the five project pages, whole page (each target scrolled into view), measured by hit
// testing (mf-lib.mjs). Also follows each page's "Back to the lab" links and the header's Lab link and checks where
// they lead (a page load, not a tap), and collects console errors.
//   node mf-projects.mjs <origin> <out.json> [shots-dir]
// On the phone (default): the tab on <origin> (mv-device.mjs connect; origin must be http://localhost:3110 or :3111).
// With MV_HEADLESS=1: headless Chrome on this computer emulating the phone's portrait viewport (360 x 691, DPR 2).
import { writeFileSync } from "node:fs";
import { connect, go, sleep } from "../../mobile-prototype/scripts/mv-device.mjs";
import { HIT_TARGETS } from "./mf-lib.mjs";

const [ORIGIN, OUT, SHOTS] = process.argv.slice(2);
const SLUGS = ["arimap", "armat", "sqlorbit", "tablerefresh", "aziz"];
const p = await connect();
const errors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
});
const out = { method: process.env.MV_HEADLESS ? "headless Chrome, phone viewport emulation (360 x 691, DPR 2)" : "physical phone (DevTools; measurement only, no taps)", origin: ORIGIN.replace(/\d+\.\d+\.\d+\.\d+/, "<host>"), pages: [] };
for (const slug of SLUGS) {
  await go(p, `${ORIGIN}/lab-v2/projects/${slug}?render=lite`); await sleep(2000);
  const targets = await p.eval(HIT_TARGETS({ wholePage: true }));
  const links = await p.eval(`(() => [...document.querySelectorAll("a")].filter((a) => /back to the lab|^lab$/i.test(a.textContent.trim())).map((a) => [a.textContent.trim(), a.getAttribute("href")]))()`);
  const hscroll = await p.eval(`document.documentElement.scrollWidth > innerWidth + 1`);
  if (SHOTS) { await p.eval("scrollTo(0, 0)"); await sleep(300); await p.screenshot(`${SHOTS}/project-${slug}-top.png`); }
  out.pages.push({ slug, hscroll, links, targets, under44: targets.filter((t) => !t.ok) });
  console.log(slug.padEnd(13), "targets", targets.length, "| under 44:", JSON.stringify(targets.filter((t) => !t.ok).map((t) => [t.name, ...t.hit])), "| hscroll", hscroll);
}
out.errors = errors;
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("errors", errors.length, JSON.stringify(errors.slice(0, 5)));
p.close(); process.exit(0);
