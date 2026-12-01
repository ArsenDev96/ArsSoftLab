// M1.4AC: the fingerprint rows (mf-isolation.mjs's, reduced motion) that differ between the baseline (:3111) and the
// changed build (:3110) on the desktop Cinematic lab, 1648 x 928.   node ac-fp-rows.mjs
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
const FP = `(() => [...document.querySelectorAll("body *")].filter((e) => !e.closest("script, style, nextjs-portal")).map((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [e.tagName, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), c.display, c.visibility, c.opacity, c.transform, c.backgroundImage.slice(0, 80), e.getAttribute("src") ?? "", e.getAttribute("href") ?? ""].join("|"); }))()`;
const rows = async (origin) => { const p = await launch({ width: 1648, height: 928, reducedMotion: true }); await p.goto(origin + "/lab-v2"); await sleep(1500); const r = await p.eval(FP); await p.close(); return r; };
const a = await rows("http://localhost:3111"), b = await rows("http://localhost:3110");
console.log("elements", a.length, b.length);
a.forEach((r, i) => { if (r !== b[i]) console.log("- " + r + "\n+ " + b[i]); });
process.exit(0);
