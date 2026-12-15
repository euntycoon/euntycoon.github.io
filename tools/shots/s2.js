const run = require('./shoot.js');
run(async ({ p, ev, shot, live, stop, bot }) => {
  await shot('00_cover');
  await p.evaluate(() => document.getElementById('cover').click()); await p.waitForTimeout(800);
  await ev(bot); await ev('BOT.boot()');
  const st = async () => JSON.parse(await ev(`JSON.stringify({day, stage, phase, lv: game.level, cust: customers.length, money: game.money, build: !!game.build, end: !!(game.story && game.story.ending), staff: crewAll().length})`));
  const clean = `(()=>{ document.querySelectorAll('.toast,#toast').forEach(e=>e.remove()); })()`;
  // busy store shots at a given day: 3 moments
  const storeShots = async (tag) => {
    for (const t of [45, 35, 35]){
      const r = JSON.parse(await ev(`JSON.stringify(BOT.part(${t}))`));
      if (r.phase !== 'open') break;
      const s = await st();
      await ev(clean); await live(1300); await shot(`${tag}_d${s.day}_t${Math.round(180 - r.timeLeft)}_c${s.cust}`); await stop();
    }
    // finish the day
    await ev('BOT.runDays(1)');
  };
  let s = await st(); const seenStage = new Set();
  const quarterDays = new Set([90, 180, 270, 360, 450, 540]);
  const storeDays = new Set([3, 12, 24]);
  const t0 = Date.now();
  while (s.day < 700 && !s.end){
    const next = s.day + 1;
    if (quarterDays.has(next) && s.phase === 'maintenance'){
      await ev('BOT.openOnly()');
      await ev(clean); await p.waitForTimeout(500);
      await ev(`setBox.scrollTop = 0`); await shot(`q_dinner_d${next}`);
      await ev(`$('dinnerGo') && $('dinnerGo').onclick()`); await p.waitForTimeout(600);
      await ev(`setBox.scrollTop = 0`); await shot(`q_settle_d${next}`);
      const h = await ev(`setBox.scrollHeight`); console.log('settle height', h);
      await ev(`setBox.scrollTop = 600`); await shot(`q_settle_d${next}_b`);
      await ev('BOT.clearOverlays()');
    } else if (storeDays.has(next) || (s.stage > 0 && !seenStage.has(s.stage) && !s.build && s.phase === 'maintenance')){
      if (s.stage > 0) seenStage.add(s.stage);
      // wait 2 days into the new stage for staff/facilities to fill
      if (!storeDays.has(next)) { await ev('BOT.runDays(2)'); }
      await storeShots(`store_s${s.stage}`);
    } else {
      await ev('BOT.runDays(1)');
    }
    s = await st();
    if (s.day % 10 === 0) console.log(JSON.stringify(s), Math.round((Date.now() - t0) / 1000) + 's');
    if (s.stage === 9 && seenStage.has(9)) { console.log('final stage shot done'); break; }
  }
  await p.evaluate(() => localStorage.getItem('salonTycoon.save')).then(v => require('fs').writeFileSync(__dirname + '/save_final.json', v || ''));
  console.log('END', JSON.stringify(await st()));
});
