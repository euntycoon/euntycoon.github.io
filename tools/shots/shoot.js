// Play store screenshots: node shoot.js
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const http = require('http');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.env.OUTDIR || (__dirname + '/out');
fs.mkdirSync(OUT, { recursive: true });
const PLAN = JSON.parse(process.argv[2] || '{}');
const src = fs.readFileSync(ROOT + '/dev/index.html', 'utf8');
const hookLine = 'requestAnimationFrame(loop);'; const idx = src.lastIndexOf('\n' + hookLine);
let src2 = src.replace('const RELEASE = false', 'const RELEASE = true').replace('const AD_CFG = { sim: !RELEASE', 'const AD_CFG = { sim: true');
const patched = src2.slice(0, src2.lastIndexOf('\n' + hookLine)) + '\nwindow.__ev = s => eval(s); if (!window.__noLoop) ' + src2.slice(src2.lastIndexOf('\n' + hookLine) + 1);
let bot = fs.readFileSync(ROOT + '/tools/sim/bot.js', 'utf8');
bot = bot.replace('return { boot, runDays,', `function part(sec){ clearOverlays(); if (phase === 'maintenance'){ maintain(); if (!resvNext()) genResv(); startDay(); } clearOverlays(); T = 0; seen.clear(); hand.act = null; let it=0; while ((phase==='open') && T < sec && it < 60000){ step(0.05); it++; } return { phase, day, timeLeft }; }
  function openOnly(){ clearOverlays(); if (phase === 'maintenance'){ maintain(); if (!resvNext()) genResv(); startDay(); } clearOverlays(); return runOpen(); }
  return { part, openOnly, maintain, clearOverlays, boot, runDays,`);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };
const srv = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
  if (u === '/dev/index.html'){ res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(patched); }
  const p = path.join(ROOT, path.normalize(u));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
module.exports = async function run(script){
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch();
  const W = +(process.env.W || 360), H = +(process.env.H || 640), DPR = +(process.env.DPR || 3);
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  if (process.env.LANG2) await ctx.addInitScript(l => { try { localStorage.setItem('salonLang', l); } catch (e) {} }, process.env.LANG2);
  await ctx.addInitScript(o => { window.__noLoop = true; window.__BOTOPT = o; }, PLAN.bot || {});
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/dev/index.html`); await p.waitForTimeout(1500);
  const ev = s => p.evaluate(c => window.__ev(c), s);
  const shot = async (name) => { await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/${name}.png` }); console.log('shot', name); };
  await ev(`window.__rq = window.requestAnimationFrame.bind(window)`);
  const live = async (ms = 1200) => {
    await ev(`window.requestAnimationFrame = window.__rq; requestAnimationFrame(loop)`);
    await p.waitForTimeout(ms);
  };
  const stop = async () => { await ev(`window.requestAnimationFrame = () => 0`); await p.waitForTimeout(100); };
  const api = { p, ev, shot, live, stop, errs, bot, W, H };
  try { await script(api); } finally { await b.close(); srv.close(); }
};
