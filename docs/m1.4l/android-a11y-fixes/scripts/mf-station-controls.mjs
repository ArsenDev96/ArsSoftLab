// M1.4Z final: duplicate station controls. The station buttons in Chrome's accessibility tree (Accessibility.getFullAXTree),
// the in-scene layer's aria-hidden and tabbable count, and the Tab order from the top of the page (Input.dispatchKeyEvent).
// Automation, not TalkBack or a human keyboard user.
//   MV_HEADLESS=1 node mf-station-controls.mjs <origin> <out.json> <WxH[:path]> ...
import { writeFileSync } from "node:fs";
import { connect, go, sleep } from "../../mobile-prototype/scripts/mv-device.mjs";

const [ORIGIN, OUT, ...cases] = process.argv.slice(2);
const STATIONS = ["Engineering", "Educational", "Playground", "Creative Studio", "Experience"];
const p = await connect();
await p.send("Accessibility.enable");
const errors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
});
const key = async (k, code, kc, shift) => {
  const mod = shift ? 8 : 0;
  await p.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: kc, modifiers: mod });
  await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: kc, modifiers: mod });
};
const ACTIVE = `(() => { const a = document.activeElement; if (!a || a === document.body) return null; const where = a.closest("[data-lab-dock]") ? "dock" : a.closest("#lab-stations") ? "scene" : a.closest("[data-station-panel]") ? "panel" : a.closest("header, .lab-compact-header") ? "header" : "other"; return where + ":" + (a.getAttribute("aria-label") || (() => { const c = a.cloneNode(true); c.querySelectorAll("[aria-hidden=true]").forEach((n) => n.remove()); return c.textContent; })() || "").trim().replace(/\\s+/g, " ").slice(0, 40); })()`;

const out = { cases: [] };
for (const c of cases) {
  const [size, path = "/lab-v2"] = c.split(":");
  const [w, h] = size.split("x").map(Number);
  await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  await go(p, ORIGIN + path); await sleep(4500);
  const { nodes } = await p.send("Accessibility.getFullAXTree");
  const buttons = nodes.filter((n) => !n.ignored && n.role?.value === "button").map((n) => n.name?.value ?? "");
  const stationButtons = buttons.filter((b) => STATIONS.includes(b));
  const chipButtons = buttons.filter((b) => ["SQLOrbit", "TableRefresh", "AriMap", "Armat", "AZIZ", "Wallpaper", "Koreez"].some((x) => b.startsWith(x)));
  const dom = await p.eval(`(() => { const s = document.querySelector("#lab-stations"); if (!s) return null; const cs = getComputedStyle(s); return { display: cs.display, ariaHidden: s.getAttribute("aria-hidden"), focusable: [...s.querySelectorAll("button, a[href]")].filter((b) => b.tabIndex >= 0).length, dock: getComputedStyle(document.querySelector(".lab-dock") || document.body).display }; })()`);
  // Tab through the page from the top.
  await p.eval("document.activeElement?.blur(); window.focus()");
  const tabs = [];
  for (let i = 0; i < 40; i++) { await key("Tab", "Tab", 9); const a = await p.eval(ACTIVE); tabs.push(a); if (i > 2 && a === tabs[0]) break; }
  const r = { size, path, stationButtons, chipButtons, dom, tabs, tabStations: tabs.filter((t) => t && STATIONS.some((s) => t.endsWith(":" + s))) };
  out.cases.push(r);
  console.log(size.padEnd(8), path.padEnd(8), "| AX station buttons", stationButtons.length, JSON.stringify(stationButtons), "| chips", chipButtons.length, "| #lab-stations", JSON.stringify(dom), "| tab stops on stations", r.tabStations.length, JSON.stringify(r.tabStations));
}
out.errors = errors;
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("errors", errors.length, JSON.stringify(errors.slice(0, 5)));
p.close(); process.exit(0);
