// M1.4Y: behaviour under the phone's own reduced-motion setting (Android "Remove animations"; Chrome must have been
// restarted after the change to report it). Checks that Chrome reports prefers-reduced-motion: reduce, then, on the
// physical phone with DevTools touch events (automation, not a finger): the initial scene, each station selection
// (the number of station views and the running animations sampled every 50 ms for 600 ms; the transition durations
// actually applied), the steady state 3 s later, a project, the menu, Back to Lab and browser Back / Forward.
//   node mz-motion.mjs <out.json>
import { writeFileSync } from "node:fs";
import { centerOf, connect, go, PROTO, sleep, tap } from "../../mobile-prototype/scripts/mv-device.mjs";

const [OUT] = process.argv.slice(2);
const p = await connect();
const errors = [];
p.on((m) => { if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.text); if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" ")); });
const touch = async (sel, wait = 0) => { await tap(p, await centerOf(p, sel)); if (wait) await sleep(wait); };
const RUNNING = `document.getAnimations().filter((a) => a.playState === "running").map((a) => { const t = a.effect?.target; return (t?.className?.toString?.().split(" ")[0] || t?.tagName || "?") + ":" + (a.transitionProperty ?? a.animationName ?? ""); })`;
const SAMPLE = `(async () => { const s = []; const t0 = performance.now(); while (performance.now() - t0 < 600) { s.push({ t: Math.round(performance.now() - t0), views: document.querySelectorAll(".lab-mv-view").length, running: ${RUNNING} }); await new Promise((r) => setTimeout(r, 50)); } return s; })()`;
const APPLIED = `(() => { const v = document.querySelector(".lab-mv-view"), sh = document.querySelector(".lab-station-info[data-open]") ?? document.querySelector(".lab-station-info"), h = document.querySelector(".lab-hero-heading"), b = document.querySelector(".lab-dock-button"); const d = (e) => e ? getComputedStyle(e).transitionDuration + " / delay " + getComputedStyle(e).transitionDelay : null; return { view: d(v), sheet: d(sh), heading: d(h), dockButton: d(b) }; })()`;
const STATE = `(() => ({ url: location.pathname + location.search, station: document.querySelector("[data-dock-station][data-selected]")?.dataset.dockStation ?? null, sheet: document.querySelector(".lab-station-info[data-open] h2")?.textContent ?? null, views: document.querySelectorAll(".lab-mv-view").length, sprite: document.querySelector("[data-mv-sprite]")?.dataset.mvSprite ?? null, canvases: document.querySelectorAll("canvas").length, running: ${RUNNING}, menuOpen: document.querySelector(".lab-compact-menu-button")?.getAttribute("aria-expanded") === "true" }))()`;

const out = { method: "physical phone, Android 'Remove animations' on, Chrome restarted; DevTools touch events (automation)", stations: [] };
await go(p, PROTO + "/lab-v2"); await sleep(4000);
out.reducedMotion = await p.eval(`matchMedia("(prefers-reduced-motion: reduce)").matches`);
out.initial = await p.eval(STATE);
out.appliedAtRest = await p.eval(APPLIED);
for (const id of ["engineering", "educational", "playground", "creative", "experience"]) {
  const c = await centerOf(p, `[data-dock-station="${id}"]`);
  await tap(p, c);
  const samples = await p.eval(SAMPLE);
  await sleep(2400);
  const steady = await p.eval(STATE);
  const applied = await p.eval(APPLIED);
  out.stations.push({ id, maxViews: Math.max(...samples.map((s) => s.views)), animationsSeen: [...new Set(samples.flatMap((s) => s.running))], samples, steady, applied });
  await tap(p, c); await sleep(1500);
}
await touch('[data-dock-station="engineering"]', 1500);
await touch(".lab-station-info[data-open] .lab-hero-project");
out.project = { samples: await p.eval(SAMPLE) }; await sleep(1500); out.project.steady = await p.eval(STATE);
await touch(".lab-compact-menu-button");
out.menuOpen = { samples: await p.eval(SAMPLE) }; await sleep(800); out.menuOpen.steady = await p.eval(STATE);
await touch(".lab-compact-menu-button", 1000);
await touch(".lab-station-info[data-open] > button");
out.backToLab = { samples: await p.eval(SAMPLE) }; await sleep(1500); out.backToLab.steady = await p.eval(STATE);
// History: lab -> Playground (pushState) -> Back -> Forward.
await touch('[data-dock-station="playground"]', 1500);
const hist = await p.send("Page.getNavigationHistory");
await p.send("Page.navigateToHistoryEntry", { entryId: hist.entries[hist.currentIndex - 1].id }); await sleep(2000);
out.historyBack = await p.eval(STATE);
const h2 = await p.send("Page.getNavigationHistory");
await p.send("Page.navigateToHistoryEntry", { entryId: h2.entries[h2.currentIndex + 1].id }); await sleep(2000);
out.historyForward = await p.eval(STATE);
await touch('[data-dock-station="playground"]', 1500);
out.errors = errors;
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("reducedMotion", out.reducedMotion, "| initial", JSON.stringify({ views: out.initial.views, canvases: out.initial.canvases, running: out.initial.running }), "| applied at rest", JSON.stringify(out.appliedAtRest));
for (const s of out.stations) console.log(s.id.padEnd(12), "maxViews", s.maxViews, "| animations seen", JSON.stringify(s.animationsSeen), "| steady", JSON.stringify({ station: s.steady.station, sheet: s.steady.sheet, sprite: s.steady.sprite, views: s.steady.views, running: s.steady.running.length }), "| applied", JSON.stringify(s.applied));
for (const k of ["project", "menuOpen", "backToLab"]) console.log(k.padEnd(12), "maxViews", Math.max(...out[k].samples.map((s) => s.views)), "| animations seen", JSON.stringify([...new Set(out[k].samples.flatMap((s) => s.running))]), "| steady", JSON.stringify({ url: out[k].steady.url, station: out[k].steady.station, menuOpen: out[k].steady.menuOpen, running: out[k].steady.running.length }));
console.log("history back", JSON.stringify({ url: out.historyBack.url, station: out.historyBack.station }), "| forward", JSON.stringify({ url: out.historyForward.url, station: out.historyForward.station, sheet: out.historyForward.sheet }));
console.log("errors", errors.length);
p.close();
process.exit(0);
