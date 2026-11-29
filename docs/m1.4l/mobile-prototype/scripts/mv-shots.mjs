// M1.4V §11: visual-approval screenshots of the prototype (kept outside the repository).
//   node mv-shots.mjs <dir>
// phone    Chrome on the connected Android phone (DevTools Page.captureScreenshot of its own rendering, 720 x 1382
//          device px): the resting lab, each of the five stations, two with a project chosen, and a short viewport
//          (Chrome's viewport emulation on the phone, 360 x 560) with a panel and a project open
// others   headless Chrome on this computer against the same build: portrait tablets (768 x 1024, 1024 x 1366, DPR 2)
//          and the desktop reference (1648 x 928, Cinematic and Lite)
// Touches are DevTools touch events: automation, not a human touch.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { launch, sleep as wait } from "../../../../scripts/visual/cdp.mjs";
import { centerOf, connect, go, PROTO, sleep, tap } from "./mv-device.mjs";

const [DIR] = process.argv.slice(2);
mkdirSync(DIR, { recursive: true });
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const settle = () => sleep(1600);

// Phone.
const p = await connect();
await go(p, PROTO + "/lab-v2");
await sleep(3000);
await p.screenshot(join(DIR, "phone-01-rest.png"));
for (const [i, id] of STATIONS.entries()) {
  await tap(p, await centerOf(p, `[data-dock-station="${id}"]`));
  await settle();
  await p.screenshot(join(DIR, `phone-0${i + 2}-${id}.png`));
  if (id === "engineering" || id === "experience") {
    await tap(p, await centerOf(p, ".lab-station-info[data-open] .lab-hero-project"));
    await settle();
    await p.screenshot(join(DIR, `phone-0${i + 2}-${id}-project.png`));
  }
  await tap(p, await centerOf(p, `[data-dock-station="${id}"]`));
  await settle();
}
await p.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 560, deviceScaleFactor: 2, mobile: true });
await go(p, PROTO + "/lab-v2?station=creative&project=wallpapers");
await sleep(3000);
await p.screenshot(join(DIR, "phone-08-short-360x560-creative-project.png"));
await go(p, PROTO + "/lab-v2?station=engineering&project=sqlorbit");
await sleep(3000);
await p.screenshot(join(DIR, "phone-09-short-360x560-engineering-project.png"));
await p.send("Emulation.clearDeviceMetricsOverride");
await go(p, PROTO + "/lab-v2");
p.close();

// Headless: tablets and the desktop reference.
async function headless(name, w, h, path, dpr = 1, steps = []) {
  const b = await launch({ width: w, height: h, touch: dpr > 1 });
  await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile: dpr > 1 });
  await b.goto(PROTO + path);
  await wait(1200);
  for (const s of steps) { await b.eval(`document.querySelector('[data-dock-station="${s}"]').click()`); await wait(900); }
  const r = await b.send("Page.captureScreenshot", { format: "png" });
  const { writeFileSync } = await import("node:fs");
  writeFileSync(join(DIR, `${name}.png`), Buffer.from(r.data, "base64"));
  await b.send("Browser.close").catch(() => {});
}
await headless("tablet-768x1024-rest", 768, 1024, "/lab-v2", 2);
await headless("tablet-768x1024-experience", 768, 1024, "/lab-v2", 2, ["experience"]);
await headless("tablet-768x1024-creative", 768, 1024, "/lab-v2", 2, ["creative"]);
await headless("tablet-1024x1366-playground", 1024, 1366, "/lab-v2", 2, ["playground"]);
await headless("desktop-1648x928-cinematic", 1648, 928, "/lab-v2");
await headless("desktop-1648x928-lite-engineering", 1648, 928, "/lab-v2?station=engineering&render=lite");
console.log("done");
process.exit(0);
