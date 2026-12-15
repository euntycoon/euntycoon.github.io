const run = require('./shoot.js'); const fs = require('fs');
const SAVE = fs.readFileSync(__dirname + '/save_final.json', 'utf8');
const MODE = process.env.MODE;
run(async ({ p, ev, shot, live, stop, bot }) => {
  const st = async () => JSON.parse(await ev(`JSON.stringify({day, stage, phase, cust: customers.length, money: game.money})`));
  const clean = `(()=>{ document.querySelectorAll('.toast,#toast').forEach(e=>e.remove()); for (const c of customers) c.patience = Math.max(c.patience, 70); })()`;
  const storeSet = async (tag, times) => {
    for (const t of times){
      const r = JSON.parse(await ev(`JSON.stringify(BOT.part(${t}))`)); if (r.phase !== 'open') break;
      const s = await st(); await ev(clean);
      await live(1300); await shot(`${tag}_d${s.day}_t${Math.round(180 - r.timeLeft)}_c${s.cust}`);
      await p.setViewportSize({ width: 360, height: 720 }); await p.waitForTimeout(700);
      await shot(`TALL_${tag}_d${s.day}_t${Math.round(180 - r.timeLeft)}_c${s.cust}`);
      await p.setViewportSize({ width: 360, height: 640 }); await p.waitForTimeout(500); await stop();
    }
    await ev('BOT.runDays(1)');
  };
  if (MODE === 'first'){
    await p.evaluate(() => document.getElementById('cover').click()); await p.waitForTimeout(800);
    await ev(bot); await ev('BOT.boot()');
    await ev(`Object.assign(BOT.P, { notice: [0.15, 0.6], tap: 0.25, drag: 0.6 })`);
    await ev('BOT.runDays(14)'); await storeSet('first', [40, 30, 30]);
    await ev('BOT.runDays(6)'); await storeSet('first', [40, 30, 30]);
    return;
  }
  await p.evaluate(s => { localStorage.setItem('salonTycoon.save', s); }, SAVE);
  await p.reload(); await p.waitForTimeout(2000);
  await ev(`window.__rq = window.requestAnimationFrame.bind(window)`);
  await p.evaluate(() => document.getElementById('cover').click()); await p.waitForTimeout(2500);
  await ev(bot); await ev('BOT.boot()'); await ev('BOT.clearOverlays()');
  // hair show, perfect pose
  await ev(`(()=>{ hsStart(true); const th = hs.th; const used = new Set();
     for (const m of hs.models){ const g = (o,w)=> (o.find(k=>w.includes(k) && !used.has(k)) || o.find(k=>w.includes(k)) || o[0]); m.hair = g(m.hairO, th.hair); used.add(m.hair); m.col = g(m.colO, th.col); m.fit = g(m.fitO, th.fit); }
     hs.cur = 0; hsRenderStyle(); })()`);
  await p.waitForTimeout(700); await shot('f_hs1_style');
  await ev(`hsToStage()`);
  for (let i = 0; i < 3; i++){
    await p.waitForFunction(i => window.__ev(`hs && hs.walk === ${i} && hs.wt >= HS_CFG.walkSec * HS_CFG.spot - 0.03`), i, { timeout: 20000, polling: 'raf' });
    await ev(`hsTap()`); if (i === 1){ await p.waitForTimeout(120); await shot('f_hs2_walk'); }
  }
  await p.waitForFunction(() => window.__ev(`hs && hs.phase`) === 'res', null, { timeout: 20000 }); await p.waitForTimeout(800);
  await shot('f_hs3_result'); console.log('score', await ev(`game.show.lastScore`));
  await ev(`hsBg.style.display='none'; hs=null`); await ev('BOT.clearOverlays()');
  await ev(`window.requestAnimationFrame = () => 0`);
  await ev(`Object.assign(BOT.P, { notice: [0.15, 0.6], tap: 0.25, drag: 0.6, dragAdd: 0.1 })`);
  await ev('BOT.runDays(3)');
  await storeSet('final', [45, 30, 30]);
  await storeSet('final', [45, 30, 30]);
  // non-quarter month settlement (day 510)
  for (let k = 0; k < 40; k++){ const s = await st(); if ((s.day + 1) % 30 === 0) break; await ev('BOT.runDays(1)'); }
  await ev('BOT.openOnly()'); await p.waitForTimeout(600);
  await ev(`document.querySelectorAll('.toast,#toast').forEach(e=>e.remove()); setBox.scrollTop = 0`); await shot('f_settle');
  await p.setViewportSize({ width: 360, height: 720 }); await p.waitForTimeout(500); await shot('TALL_f_settle');
  console.log('END', await st());
});
