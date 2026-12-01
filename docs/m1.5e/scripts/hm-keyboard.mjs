// M1.5E (M1.5D pr-keyboard.mjs on `/`): keyboard-only path through the lab with reduced motion (desktop, production server): Tab to a station title,
// Enter, Tab to a project, Enter, Tab to Open project, Enter (project page), browser Back, Escape; focus and URL at
// each step, running animations under reduced motion.   node docs/m1.5e/scripts/hm-keyboard.mjs <origin> <out.json>
import { writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");
const [ORIGIN, OUT] = process.argv.slice(2);
const p = await launch({ width: 1672, height: 941, reducedMotion: true });
const errors = [];
p.on((m) => { if (m.method === "Runtime.exceptionThrown" || (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")) errors.push(JSON.stringify(m.params).slice(0, 200)); });
const loaded = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
await p.send("Page.navigate", { url: ORIGIN + "/" }); await loaded; await sleep(3000);
const state = () => p.eval(`({ url: location.pathname + location.search, focus: (document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40), ring: document.activeElement?.matches(":focus-visible") ?? false, running: document.getAnimations().filter((a) => a.playState === "running").length })`);
const tabTo = async (re, max = 40) => { for (let i = 1; i <= max; i++) { await p.key("Tab", "Tab", 9); await sleep(80); const s = await state(); if (re.test(s.focus)) return { tabs: i, ...s }; } return null; };
const steps = [];
const log = (name, s) => { steps.push({ name, ...s }); console.log(name.padEnd(36), JSON.stringify(s)); };
log("Tab to Engineering", await tabTo(/^Engineering$/));
await p.key("Enter", "Enter", 13); await sleep(1500); log("Enter", await state());
log("Tab to SQLOrbit", await tabTo(/^SQLOrbit$/));
await p.key("Enter", "Enter", 13); await sleep(1200); log("Enter", await state());
log("Tab to Open project", await tabTo(/^Open project/, 5));
await p.key("Enter", "Enter", 13); await sleep(3000); log("Enter (project page)", await state());
const h = await p.send("Page.getNavigationHistory"); await p.send("Page.navigateToHistoryEntry", { entryId: h.entries[h.currentIndex - 1].id }); await sleep(3000);
log("Browser Back", await state());
await p.key("Escape", "Escape", 27); await sleep(1500); log("Escape", await state());
writeFileSync(OUT, JSON.stringify({ reducedMotion: true, steps, errors }, null, 1) + "\n");
console.log("errors", errors.length);
await p.close(); process.exit(0);
