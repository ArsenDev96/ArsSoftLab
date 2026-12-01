// M1.4V (refinement): what is the dark band below the dock in the phone's screenshots? (see mv-device.mjs for setup)
//   node mv-viewport.mjs <out.json>
// On the phone, prototype build, resting lab:
//   metrics   the page's own sizes (innerHeight, visualViewport, documentElement, <main>, scrollHeight) and Chrome's
//             (Page.getLayoutMetrics: layout viewport, visual viewport, content size), in CSS px
//   capture   Page.captureScreenshot as the other scripts take it, its size, and the colour of the rows below the
//             page's own height; then a capture clipped to the visual viewport
//   scroll    a DevTools scroll gesture (a swipe up, then down) on the page: does the page scroll, and does Chrome's
//             toolbar hide (which would make the viewport taller than the page)?
import { writeFileSync } from "node:fs";
import { connect, go, PROTO, sleep } from "./mv-device.mjs";

const [OUT] = process.argv.slice(2);
const p = await connect();
await go(p, PROTO + "/lab-v2");
await sleep(3000);
const PAGE = `(() => { const m = document.querySelector("main").getBoundingClientRect(); return { innerHeight, innerWidth, outerHeight, screenHeight: screen.height, dpr: devicePixelRatio, visualViewport: [visualViewport.width, visualViewport.height, visualViewport.offsetTop], clientHeight: document.documentElement.clientHeight, scrollHeight: document.scrollingElement.scrollHeight, scrollY, mainBox: [Math.round(m.top), Math.round(m.bottom)], dockBottom: Math.round(document.querySelector("[data-lab-dock]").getBoundingClientRect().bottom), svh: (() => { const d = document.createElement("div"); d.style.cssText = "position:fixed;height:100svh;width:1px"; document.body.append(d); const a = d.getBoundingClientRect().height; d.style.height = "100lvh"; const b = d.getBoundingClientRect().height; d.style.height = "100dvh"; const c = d.getBoundingClientRect().height; d.remove(); return { svh: a, lvh: b, dvh: c }; })() }; })()`;
const before = await p.eval(PAGE);
const layout = await p.send("Page.getLayoutMetrics");
const pick = (o) => o && { w: Math.round(o.clientWidth ?? o.width), h: Math.round(o.clientHeight ?? o.height) };
const chrome = { cssLayoutViewport: pick(layout.cssLayoutViewport), cssVisualViewport: pick(layout.cssVisualViewport), cssContentSize: pick(layout.cssContentSize) };

// The capture as taken by the other scripts, and the colour of what lies below the page's height.
const shot = (await p.send("Page.captureScreenshot", { format: "png" })).data;
const strip = await p.eval(`(async (d, pageH) => { const i = new Image(); i.src = "data:image/png;base64," + d; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const dpr = devicePixelRatio; const y0 = Math.round(pageH * dpr); if (y0 >= i.height) return { width: i.width, height: i.height, extraRows: 0 }; const D = x.getImageData(0, y0, i.width, i.height - y0).data; const colours = {}; for (let k = 0; k < D.length; k += 4) { const key = D[k] + "," + D[k+1] + "," + D[k+2]; colours[key] = (colours[key] ?? 0) + 1; } return { width: i.width, height: i.height, extraRows: i.height - y0, extraCssPx: (i.height - y0) / dpr, colours: Object.entries(colours).sort((a, b) => b[1] - a[1]).slice(0, 3) }; })(${JSON.stringify(shot)}, ${before.innerHeight})`);
const bodyBg = await p.eval(`[getComputedStyle(document.documentElement).backgroundColor, getComputedStyle(document.body).backgroundColor]`);
const vv = layout.cssVisualViewport;
const clipped = (await p.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: vv.clientWidth, height: vv.clientHeight, scale: 1 } })).data;
const clippedSize = await p.eval(`(async (d) => { const i = new Image(); i.src = "data:image/png;base64," + d; await i.decode(); return [i.width, i.height]; })(${JSON.stringify(clipped)})`);

// Can the page be scrolled so that Chrome's toolbar hides?
await p.send("Input.synthesizeScrollGesture", { x: 180, y: 300, yDistance: -400, speed: 800, gestureSourceType: "touch" });
await sleep(1200);
const afterUp = await p.eval(PAGE);
await p.send("Input.synthesizeScrollGesture", { x: 180, y: 300, yDistance: 400, speed: 800, gestureSourceType: "touch" });
await sleep(1200);
const afterDown = await p.eval(PAGE);
p.close();

const out = { page: before, chrome, capture: strip, htmlBodyBackground: bodyBg, clippedCaptureToVisualViewport: clippedSize, afterSwipeUp: { innerHeight: afterUp.innerHeight, scrollY: afterUp.scrollY, visualViewport: afterUp.visualViewport }, afterSwipeDown: { innerHeight: afterDown.innerHeight, scrollY: afterDown.scrollY } };
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify(out, null, 1));
process.exit(0);
