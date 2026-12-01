// M1.4Z final: the lab's in-page anchors where the dock is shown. "Skip to lab stations" (keyboard: Tab, Enter) and the
// compact menu's Projects (#lab-stations) and Experience (#station-experience), activated by touch. Where focus lands,
// the selected station, the URL and whether anything scrolled.
//   MV_HEADLESS=1 node mf-anchors.mjs <origin> <out.json> <WxH> ...
import { writeFileSync } from "node:fs";
import { centerOf, connect, go, sleep, tap } from "../../mobile-prototype/scripts/mv-device.mjs";

const [ORIGIN, OUT, ...SIZES] = process.argv.slice(2);
const p = await connect();
const errors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
});
const key = async (k, code, kc) => {
  await p.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: kc, ...(k === "Enter" ? { text: "\r" } : null) });
  await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: kc });
};
const WHERE = `(() => { const a = document.activeElement; return { focus: !a || a === document.body ? null : a.dataset.dockStation ? "dock:" + a.dataset.dockStation : a.closest("[aria-hidden=true]") ? "HIDDEN:" + a.textContent.trim().slice(0, 20) : a.tagName.toLowerCase() + ":" + (a.textContent || "").trim().slice(0, 24), url: location.pathname + location.search + location.hash, station: document.querySelector("[data-lab-selected]")?.dataset.labSelected ?? null, scrolled: document.scrollingElement.scrollTop + document.querySelector("main").scrollTop }; })()`;
const menu = async (label) => {
  await tap(p, await centerOf(p, ".lab-compact-header [aria-controls]")); await sleep(500);
  const c = await p.eval(`(() => { const a = [...document.querySelectorAll(".lab-compact-menu a")].find((a) => a.textContent.trim() === ${JSON.stringify(label)}); const r = a.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await tap(p, c); await sleep(1800);
};

const out = { method: "headless Chrome, touch emulation; keys by Input.dispatchKeyEvent (automation)", runs: [] };
for (const size of SIZES) {
  const [w, h] = size.split("x").map(Number);
  await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  const r = { size };
  await go(p, `${ORIGIN}/lab-v2`); await sleep(4500);
  await p.eval("document.activeElement?.blur()");
  await key("Tab", "Tab", 9); r.firstTab = (await p.eval(WHERE)).focus;
  await key("Enter", "Enter", 13); await sleep(800); r.skip = await p.eval(WHERE);
  await go(p, `${ORIGIN}/lab-v2`); await sleep(4500);
  await menu("Projects"); r.projects = await p.eval(WHERE);
  await go(p, `${ORIGIN}/lab-v2`); await sleep(4500);
  await menu("Experience"); r.experience = await p.eval(WHERE);
  out.runs.push(r);
  console.log(size.padEnd(9), "first Tab", r.firstTab, "| skip ->", JSON.stringify(r.skip), "| Projects ->", JSON.stringify(r.projects), "| Experience ->", JSON.stringify(r.experience));
}
out.errors = errors;
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("errors", errors.length, JSON.stringify(errors.slice(0, 5)));
p.close(); process.exit(0);
