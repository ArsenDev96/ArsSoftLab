// M1.4Y: the brief's short functional smoke test on the physical phone (DevTools touch events: automation, not a
// finger), with console and hydration errors collected throughout. Also measures the targets of the two project
// pages, and the Cinematic/Lite controls in landscape (Chrome's viewport emulation on the phone, 800 x 360; the
// controls are hidden in portrait).
//   node mz-smoke.mjs <out.json>
import { writeFileSync } from "node:fs";
import { centerOf, connect, go, PROTO, sleep, tap } from "../../mobile-prototype/scripts/mv-device.mjs";

const [OUT] = process.argv.slice(2);
const p = await connect();
await p.send("Log.enable");
const errors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") errors.push(m.params.entry.text);
});
const touch = async (sel, wait = 1800) => { await tap(p, await centerOf(p, sel)); await sleep(wait); };
const STATE = `(() => ({ url: location.pathname + location.search, station: document.querySelector("[data-dock-station][data-selected]")?.dataset.dockStation ?? null, sheet: document.querySelector(".lab-station-info[data-open] h2")?.textContent ?? null, project: document.querySelector(".lab-station-info[data-open] [aria-pressed=true]")?.textContent ?? null, menuOpen: document.querySelector(".lab-compact-menu-button")?.getAttribute("aria-expanded") === "true", h1: document.querySelector("h1")?.textContent?.trim().slice(0, 40) ?? null, hscroll: document.documentElement.scrollWidth > innerWidth + 1 }))()`;
const TARGETS = `(() => [...document.querySelectorAll("a[href], button, input, label")].filter((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.display !== "none" && !e.closest("[inert], [hidden], .sr-only") && r.bottom > 0 && r.top < innerHeight && !(e.tagName === "INPUT" && e.closest("label")); }).map((e) => { const r = e.getBoundingClientRect(); return [(e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 32), Math.round(r.width), Math.round(r.height), r.width >= 43.5 && r.height >= 43.5]; }))()`;
const backLink = async () => p.eval(`(() => { const a = [...document.querySelectorAll('a[href*="/lab-v2?station="]')].find((a) => /lab/i.test(a.textContent)); a?.setAttribute("data-mz-back", ""); return !!a; })()`);
const steps = [];
const step = async (name, fn) => { await fn(); const s = await p.eval(STATE); steps.push({ name, ...s }); console.log(name.padEnd(28), JSON.stringify(s)); return s; };

await go(p, PROTO + "/lab-v2"); await sleep(4000);
await step("lab", async () => {});
await step("select Engineering", () => touch('[data-dock-station="engineering"]'));
await step("choose SQLOrbit", () => touch(".lab-station-info[data-open] .lab-hero-project"));
await step("open SQLOrbit page", () => touch(".lab-station-info[data-open] [data-open-project]", 3000));
const sqlorbitTargets = await p.eval(TARGETS);
await step("back to the lab (page link)", async () => { await backLink(); await touch("[data-mz-back]", 3000); });
await step("Back to Lab (sheet)", () => touch(".lab-station-info[data-open] > button"));
await step("select Playground", () => touch('[data-dock-station="playground"]'));
await step("choose AZIZ", () => touch(".lab-station-info[data-open] .lab-hero-project"));
await step("open AZIZ page", () => touch(".lab-station-info[data-open] [data-open-project]", 3000));
const azizTargets = await p.eval(TARGETS);
await step("back to the lab (page link)", async () => { await backLink(); await touch("[data-mz-back]", 3000); });
await step("Back to Lab (sheet)", () => touch(".lab-station-info[data-open] > button"));
await step("menu open", () => touch(".lab-compact-menu-button", 1000));
await step("menu close", () => touch(".lab-compact-menu-button", 1000));
await step("browser Back", async () => { const h = await p.send("Page.getNavigationHistory"); await p.send("Page.navigateToHistoryEntry", { entryId: h.entries[h.currentIndex - 1].id }); await sleep(3000); });
await step("browser Forward", async () => { const h = await p.send("Page.getNavigationHistory"); await p.send("Page.navigateToHistoryEntry", { entryId: h.entries[h.currentIndex + 1].id }); await sleep(3000); });

// The Cinematic/Lite controls, visible only outside station mode: landscape by viewport emulation, then restored.
await go(p, PROTO + "/lab-v2"); await sleep(3000);
await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 360, deviceScaleFactor: 2, mobile: true }); await sleep(4000);
const landscape = await p.eval(`(() => ({ selector: [...document.querySelectorAll(".lab-compact-header fieldset label, .lab-compact-header fieldset input")].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== "none").map((e) => { const r = e.getBoundingClientRect(); return [e.tagName.toLowerCase(), e.textContent.trim().slice(0, 20), Math.round(r.width), Math.round(r.height)]; }), targets: ${TARGETS} }))()`);
await p.send("Emulation.clearDeviceMetricsOverride"); await sleep(3000);
await go(p, PROTO + "/lab-v2"); await sleep(2500);

const out = { method: "physical phone, DevTools touch events (automation); landscape by viewport emulation", steps, projectPageTargets: { sqlorbit: sqlorbitTargets, aziz: azizTargets }, landscape, errors };
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("SQLOrbit page targets under 44:", JSON.stringify(sqlorbitTargets.filter((t) => !t[3])));
console.log("AZIZ page targets under 44:", JSON.stringify(azizTargets.filter((t) => !t[3])));
console.log("landscape selector:", JSON.stringify(landscape.selector), "| landscape targets under 44:", JSON.stringify(landscape.targets.filter((t) => !t[3])));
console.log("errors:", errors.length, JSON.stringify(errors));
p.close();
process.exit(0);
