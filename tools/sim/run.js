// usage: node run.js <tag> <maxDays> [optsJSON] [gameFile]
const { chromium } = require('playwright'); const fs = require('fs');
const tag = process.argv[2] || 't', maxDays = +(process.argv[3] || 30), opt = JSON.parse(process.argv[4] || '{}'), gf = process.argv[5] || 'game.html';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const load = opt.load ? fs.readFileSync(opt.load, 'utf8') : null;
  await p.addInitScript(([o, sv]) => { window.__noLoop = true; window.__BOTOPT = o; if (sv && !sessionStorage.getItem('__ld')){ localStorage.setItem('salonTycoon.save', sv); sessionStorage.setItem('__ld', '1'); } }, [opt, load]);
  const dumps = (opt.dump || []).slice();
  await p.goto('file://' + __dirname + '/' + gf); await p.waitForTimeout(600);
  await p.evaluate(() => document.getElementById('cover').click()); await p.waitForTimeout(700);
  if (opt.pre) await p.evaluate(s => window.__ev(s), opt.pre);
  await p.evaluate(src => window.__ev(src), fs.readFileSync(__dirname + '/bot.js', 'utf8'));
  if (opt.mk) await p.evaluate(src => window.__ev(src), fs.readFileSync(__dirname + '/mknail.js', 'utf8'));
  console.log('boot', await p.evaluate(() => window.__ev('BOT.boot()')));
  const out = fs.createWriteStream(`${__dirname}/out_${tag}.jsonl`);
  const t0 = Date.now(); let done = 0;
  while (done < maxDays){
    const r = await p.evaluate(() => window.__ev('BOT.runDays(5)'));
    for (const d of r.days) out.write(JSON.stringify({ k: 'd', ...d }) + '\n');
    for (const e of r.events) out.write(JSON.stringify({ k: 'e', ...e }) + '\n');
    for (const h of r.hs) out.write(JSON.stringify({ k: 'h', ...h }) + '\n');
    if (opt.mk){
      const m = await p.evaluate(() => window.MKW.take());
      for (const x of m.cust) out.write(JSON.stringify({ k: 'mk', ...x }) + '\n');
      for (const x of m.anom) out.write(JSON.stringify({ ...x, k: 'ma' }) + '\n');
      for (const x of m.daily) out.write(JSON.stringify({ k: 'md', ...x }) + '\n');
      if (m.snaps.length){ const dir = `${__dirname}/snaps_${tag}`; fs.mkdirSync(dir, { recursive: true });
        for (const s of m.snaps) fs.writeFileSync(`${dir}/${s.name}.png`, Buffer.from(s.url.split(',')[1], 'base64')); }
    }
    if (dumps.length && r.day >= dumps[0] && r.phase === 'maintenance'){ dumps.shift();
      const sv = await p.evaluate(() => { window.__ev('saveGame(true)'); return localStorage.getItem('salonTycoon.save'); });
      fs.writeFileSync(`${__dirname}/save_${tag}_${r.day}.json`, sv); console.log('dump', r.day); }
    done += r.days.length;
    const L = r.days[r.days.length - 1];
    if (L) console.log(`[${tag}] d${L.d} st${L.st} lv${L.lv} rep${L.rep}/${L.best} m${L.m}만 sv${L.sv} ang${L.ang} uns${L.uns} rv${L.rv} mv${L.mv} busy${L.busy}% ch:${L.ch} ${((Date.now()-t0)/1000|0)}s`);
    for (const e of r.events) console.log('   ev', e.day, e.t);
    if (errs.length){ console.log('ERR', errs.slice(0, 5)); errs.length = 0; }
    if (r.phase === 'over' || r.ending || !r.days.length){ console.log('END', r.phase, r.ending, r.day); break; }
  }
  out.end(); await b.close();
})();
