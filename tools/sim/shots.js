// 시뮬 중간(여러 날짜)에 정비 화면 탭별 길이·버튼 수 측정 + 캡처 · usage: node shots.js outDir 30,150,400
const { chromium } = require('playwright'); const fs = require('fs');
const out = process.argv[2], marks = process.argv[3].split(',').map(Number);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript(() => { window.__noLoop = true; window.__BOTOPT = {}; });
  await p.goto('file://' + __dirname + '/g.html'); await p.waitForTimeout(600);
  await p.evaluate(() => document.getElementById('cover').click()); await p.waitForTimeout(700);
  await p.evaluate(src => window.__ev(src), fs.readFileSync(__dirname + '/bot.js', 'utf8'));
  await p.evaluate(() => window.__ev('BOT.boot()'));
  let d = 0; const res = [], res2 = [];
  for (const m of marks){
    while (d < m){ const r = await p.evaluate(() => window.__ev('BOT.runDays(5)')); if (!r.days.length) break; d = r.day; }
    // 영업 마감 뒤 정비 화면 (정산 팝업 닫기)
    await p.evaluate(() => window.__ev(`(()=>{ for (const id of ['setBg','stBg','popBg','tutBg','ivBg']) { const e=$(id); if(e && e.style.display==='flex'){ try{ if(id==='setBg'){ const ok=$('setOk'); ok&&ok.onclick&&ok.onclick(); } else if(id==='stBg') stClose(); else if(id==='popBg') popClose(); else e.style.display='none'; }catch(x){ e.style.display='none'; } } } modalBg.style.display='flex'; })()`));
    const tabs = [['sales', null], ['hire', 'iv'], ['hire', 'mgmt'], ['buy', 'items'], ['buy', 'retail'], ['buy', 'drink'], ['buy', 'fac'], ['buy', 'exp'], ['sns', null]];
    for (const [t, sub] of tabs){
      await p.evaluate(([t, sub]) => window.__ev(`(()=>{ showTab('${t}'); ${sub ? (t === 'hire' ? `showStaffSeg('${sub}')` : `showBuySeg('${sub}')`) : ''}; })()`), [t, sub]);
      await p.waitForTimeout(150);
      const info = await p.evaluate(() => { const m = document.getElementById('modal'); const pane = [...m.querySelectorAll('.tpane.on')][0];
        const vis = el => el.offsetParent !== null;
        return { h: m.scrollHeight, btn: [...pane.querySelectorAll('button')].filter(vis).length, chars: pane.innerText.replace(/\s+/g, '').length }; });
      res.push({ day: d, tab: t + (sub ? '/' + sub : ''), ...info });
      const H = await p.evaluate(() => document.getElementById('modal').scrollHeight);
      await p.setViewportSize({ width: 390, height: Math.min(H + 120, 8000) }); await p.waitForTimeout(200);
      await p.screenshot({ path: `${out}/full_d${d}_${t}${sub ? '_' + sub : ''}.png`, fullPage: true });
      const bt = await p.evaluate(() => [...document.querySelectorAll('#modal .tpane.on button')].filter(e => e.offsetParent).map(e => e.innerText.replace(/\s+/g, ' ').slice(0, 30)));
      res2.push({ day: d, tab: t + (sub ? '/' + sub : ''), bt });
      await p.setViewportSize({ width: 390, height: 844 });
    }
  }
  console.table(res); fs.writeFileSync(out + '/shots.json', JSON.stringify(res)); fs.writeFileSync(out + '/buttons.json', JSON.stringify(res2, null, 1));
  await b.close();
})();
