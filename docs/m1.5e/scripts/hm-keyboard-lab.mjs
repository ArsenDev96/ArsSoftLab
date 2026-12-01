// M1.5E: the header's Lab by keyboard, with a station selected (reduced motion): Enter on Lab returns to the lab in
// place (no navigation), and focus stays visible.   node docs/m1.5e/scripts/hm-keyboard-lab.mjs <origin>
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");
const [ORIGIN] = process.argv.slice(2);
const p = await launch({ width: 1672, height: 941, reducedMotion: true });
const errors = [];
p.on((m) => { if (m.method === "Runtime.exceptionThrown" || (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")) errors.push(1); });
const loaded = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
await p.send("Page.navigate", { url: ORIGIN + "/?station=playground&project=aziz" }); await loaded; await sleep(3000);
const st = () => p.eval(`({ url: location.pathname + location.search, station: document.querySelector("[data-lab-selected]")?.dataset.labSelected || null, focus: (document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent || "").trim().slice(0, 30), ring: document.activeElement?.matches(":focus-visible") })`);
for (let i = 0; i < 6; i++) { await p.key("Tab", "Tab", 9); await sleep(80); if ((await st()).focus === "Lab") break; }
console.log("focused", JSON.stringify(await st()));
const h0 = (await p.send("Page.getNavigationHistory")).entries.length;
await p.key("Enter", "Enter", 13); await sleep(1500);
console.log("after Enter", JSON.stringify(await st()), "history entries", h0, "->", (await p.send("Page.getNavigationHistory")).entries.length, "errors", errors.length);
await p.close(); process.exit(0);
