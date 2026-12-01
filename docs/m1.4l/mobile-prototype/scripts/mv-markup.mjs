// M1.4V final verification: markup-and-fallback.txt items 1-3 as a script. Response headers of /lab-v2, the server
// markup of eight desktop paths (inline <script> bodies removed, /_next/static names normalised), and a phone's
// first-visit response (Android user agent, Sec-CH-UA-Mobile ?1). Baseline cfe3505 on :3111, prototype on :3110.
//   node mv-markup.mjs
const BASE = "http://localhost:3111", PROTO = "http://localhost:3110";
const DESK = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36", "sec-ch-ua-mobile": "?0" };
const PHONE = { "user-agent": "Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Mobile Safari/537.36", "sec-ch-ua-mobile": "?1" };
const norm = (h) => h.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "<script/>").replace(/\/_next\/static\/[^"' )]+/g, "/_next/static/X");
const PATHS = ["/", "/?station=educational&project=arimap", "/lab-v2", "/lab-v2?render=lite", "/lab-v2?station=playground&project=aziz", "/lab-v2?station=engineering&render=lite", "/lab-v2/projects/sqlorbit", "/lab-v2/projects/arimap?render=lite"];
const get = async (o, p, h) => { const r = await fetch(o + p, { headers: h }); return { text: await r.text(), cc: r.headers.get("cache-control"), vary: r.headers.get("vary"), cookie: r.headers.get("set-cookie") }; };
const hb = await get(BASE, "/lab-v2", DESK), hp = await get(PROTO, "/lab-v2", DESK);
console.log("1. headers /lab-v2 desktop:", hb.cc === hp.cc && hb.vary === hp.vary && hb.cookie === hp.cookie && !hp.cookie ? "IDENTICAL, no Set-Cookie" : JSON.stringify({ hb: [hb.cc, hb.vary, hb.cookie], hp: [hp.cc, hp.vary, hp.cookie] }));
console.log("2. desktop markup:");
for (const p of PATHS) { const a = norm((await get(BASE, p, DESK)).text), b = norm((await get(PROTO, p, DESK)).text); console.log("  ", p.padEnd(44), a === b ? "IDENTICAL" : `DIFFERENT (${a.length} vs ${b.length})`); }
const refs = (t) => new Set(t.match(/\/scene\/[^"' ,)\\]+/g) ?? []);
const pre = (t) => (t.match(/<link[^>]+rel="preload"[^>]+as="image"/g) ?? []).length;
for (const [n, o] of [["baseline", BASE], ["prototype", PROTO]]) { const t = (await get(o, "/lab-v2", PHONE)).text; const r = refs(t); console.log(`3. phone first visit ${n}: ${t.length} bytes; ${r.size} distinct /scene/ refs${r.size < 4 ? " " + [...r].join(" ") : ""}; ${pre(t)} image preloads`); }
