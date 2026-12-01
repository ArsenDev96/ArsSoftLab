// M1.5C: what draws under each station. Lists the scene's floor/ground/station layers (attribute, source, size), and
// captures the rest frame with every shadow layer hidden (<out>/noshadow-rest.png; noshadow-all-rest.png also without Playground's occlusion), so shot / no-shadow is what the
// shadow layers take from the floor.   node docs/m1.5c/scripts/sc-layers.mjs <origin> <out-dir>
import { mkdirSync, writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");
const [ORIGIN, OUT] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const p = await launch({ width: 1672, height: 941 });
await p.goto(`${ORIGIN}/lab-v2`); await sleep(3000); await p.mouseMove(5, 936); await sleep(2500);
const layers = await p.eval(`JSON.stringify([...document.querySelectorAll("[data-scene-variant='v2'] *")].filter((e) => [...e.attributes].some((a) => /^data-(v2|cre|gate)/.test(a.name)) || e.tagName === "IMG" || e.tagName === "svg").map((e) => ({ tag: e.tagName, attrs: [...e.attributes].filter((a) => a.name.startsWith("data-")).map((a) => a.name + "=" + a.value).join(" "), src: e.currentSrc || e.getAttribute?.("src") || "", cls: (e.getAttribute("class") || "").slice(0, 60) })), null, 0)`);
writeFileSync(`${OUT}/layers.json`, layers);
const HIDE = '[data-v2-floor^="contact"],[data-v2-ground],.lab-v2-shadow{visibility:hidden!important}';
await p.eval(`(() => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(HIDE)}; document.head.append(s); return 1; })()`);
await sleep(300);
await p.eval(`(() => { for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = 1000; } catch {} } return 1; })()`); await sleep(250);
writeFileSync(`${OUT}/noshadow-rest.png`, Buffer.from((await p.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
// and with Playground's occlusion hidden too: its whole grounding, for the reference's own measurement
await p.eval(`(() => { const s = document.createElement("style"); s.textContent = "[data-v2-occlusion]{visibility:hidden!important}"; document.head.append(s); return 1; })()`);
await sleep(300);
writeFileSync(`${OUT}/noshadow-all-rest.png`, Buffer.from((await p.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
await p.close(); process.exit(0);
