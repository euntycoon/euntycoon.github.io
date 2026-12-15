const run = require('./shoot.js'); const fs = require('fs');
const SAVE = fs.readFileSync(__dirname + '/save_final.json', 'utf8');
const TAG = process.env.TAG || 'p';
run(async ({ p, ev, shot, live, stop, bot }) => {
  await p.evaluate(s => { localStorage.setItem('salonTycoon.save', s); }, SAVE);
  await p.reload(); await p.waitForTimeout(2000);
  await ev(`window.__rq = window.requestAnimationFrame.bind(window)`);
  await p.evaluate(() => document.getElementById('cover').click()); await p.waitForTimeout(2500);
  console.log('url', p.url());
  await ev(bot); await ev('BOT.boot()'); await ev('BOT.clearOverlays()');
  const st = async () => JSON.parse(await ev(`JSON.stringify({day, stage, phase, cust: customers.length, rate: (typeof game.rating!=='undefined'?game.rating:null), money: game.money})`));
  console.log(await st());
  const clean = `(()=>{ document.querySelectorAll('.toast,#toast').forEach(e=>e.remove()); })()`;
  // 1) hair show (maintenance phase)
  const hsOk = await ev(`(()=>{ if (!hsUnlocked()) return 'locked'; hsStart(true); if (!hs) return 'nohs'; const th = hs.th; const used = new Set();
     for (const m of hs.models){ const g = (o,w)=> (o.find(k=>w.includes(k) && !used.has(k)) || o.find(k=>w.includes(k)) || o[0]); m.hair = g(m.hairO, th.hair); used.add(m.hair); m.col = g(m.colO, th.col); m.fit = g(m.fitO, th.fit); }
     hs.cur = 1; hsRenderStyle(); return 'ok'; })()`);
  console.log('hs', hsOk);
  if (hsOk === 'ok'){
    await p.waitForTimeout(800); await shot(`${TAG}_hs1_style`);
    await ev(`hsToStage()`);
    const spot = await ev(`HS_CFG.walkSec * HS_CFG.spot * 1000`);
    await p.waitForTimeout(spot - 250); await ev(`hsTap()`); await p.waitForTimeout(250); await shot(`${TAG}_hs2_walk`);
    for (let i = 1; i < 3; i++){ await ev(`(async()=>{})()`);
      // wait until next walker
      await p.waitForFunction(i => window.__ev(`hs && hs.walk`) === i, i, { timeout: 20000 });
      await p.waitForTimeout(spot - 60); await ev(`hsTap()`); }
    await p.waitForFunction(() => window.__ev(`hs && hs.phase`) === 'res', null, { timeout: 20000 }); await p.waitForTimeout(800);
    await ev(`$('hsBox') && ($('hsBox').scrollTop = 0)`); await shot(`${TAG}_hs3_result`);
    console.log('score', await ev(`game.show.lastScore`));
    await ev(`hsBg.style.display='none'; hs=null; popClose && popClose()`); await ev('BOT.clearOverlays()');
  }
  await ev(`window.requestAnimationFrame = () => 0`);
  // 2) faster hands, a few days to settle
  await ev(`Object.assign(BOT.P, { notice: [0.15, 0.6], tap: 0.25, drag: 0.6, dragAdd: 0.1 })`);
  await ev('BOT.runDays(4)');
  for (const day of [0, 1]){
    for (const t of [40, 25, 25, 25]){
      const r = JSON.parse(await ev(`JSON.stringify(BOT.part(${t}))`)); if (r.phase !== 'open') break;
      const s = await st(); await ev(clean); await live(1300);
      await shot(`${TAG}_final_d${s.day}_t${Math.round(180 - r.timeLeft)}_c${s.cust}`); await stop();
    }
    await ev('BOT.runDays(1)');
  }
  // 3) next quarter dinner with premium menu
  for (let k = 0; k < 80; k++){ const s = await st(); if ((s.day + 1) % 90 === 0) break; await ev('BOT.runDays(1)'); }
  await ev(`game.dinnerMenu = (DINNER_MENUS.find(m => /한우|hanwoo/i.test(m.name)) || DINNER_MENUS[4]).id`);
  await ev(`(()=>{ const f = monthEndRun; window.__mer = f; })()`);
  await ev('BOT.openOnly()'); await ev(clean); await p.waitForTimeout(500);
  await ev(`(()=>{ const b = setBox.querySelector('[data-dpick="' + game.dinnerMenu + '"]'); b && b.click(); setBox.scrollTop = 0; })()`);
  await shot(`${TAG}_dinner`);
  await ev(`$('dinnerGo') && $('dinnerGo').onclick()`); await p.waitForTimeout(600);
  await ev(`setBox.scrollTop = 0`); await shot(`${TAG}_settle`);
  await ev(`setBox.scrollTop = 600`); await shot(`${TAG}_settle_b`);
  await ev('BOT.clearOverlays()');
  // 4) maintenance tabs
  await ev(`modalBg.style.display='flex'`);
  for (const t of ['sales','hire','buy','sns']){ await ev(`showTab('${t}'); document.getElementById('modal').scrollTop=0`); await p.waitForTimeout(400); await shot(`${TAG}_tab_${t}`); }
  console.log('END', await st());
});
