// 사람 손 시뮬레이션 봇 — 게임 즉시실행함수 안에서 __ev 로 평가됨 (게임 지역 변수 접근 가능)
window.BOT = (() => {
  const O = window.__BOTOPT || {};
  const P = Object.assign({
    notice: [0.35, 1.6], tap: 0.5, drag: 1.15, dragAdd: 0.35,
    mgPerDay: 4, mgCut: [95, 4], mgDye: [86, 7], mgSec: 20,
    hsPick: 0.8, hsSd: 0.23, maintSec: 60, stockDays: 3.5, maxDay: 900,
    // 97단계 추가: adDay 매출 1.5배 광고 볼 확률 · adDia 💎 광고 하루 횟수 · autoP 자동 영업 쓸 확률(💎 있을 때) · diaKeep 💎 남겨 둘 양 · diaDrink 💎 음료·간식 재고 목표 · abroad 해외 연수 · snsAd 유료 광고 · hsAgain 헤어쇼 광고 한 번 더
    adDay: 0, adDia: 0, autoP: 0, diaKeep: 5, diaDrink: [6, 3, 2], abroad: true, snsAd: true, hsAgain: false, adReset: 6,
  }, O.P || {});
  const R = { days: [], events: [], hs: [], mo: [] };
  // 142 시뮬: 💎 시술 속도 증가제 가정 — boost: { mul 시술 속도 배율, cost 💎, days 지속 게임 일수 } · 시술(working) 중에만 빨라짐
  let boostTo = -1;
  if (P.boost && typeof BOOST_CFG === 'undefined'){ const _u = updCustomer; updCustomer = function(c, dt){ return _u(c, day < boostTo && c.state === 'working' ? dt * P.boost.mul : dt); }; }
  const SP = {};
  const _mer = monthEndRun;
  monthEndRun = function(){
    let inst = {}; try { inst = debtInst(); } catch (e) {}
    const o = { day, rev: game.monthRev || 0, tips: game.monthTips || 0, pay: payTotal(), rent: rentNow(), util: game.elec + game.water, debt: (inst.int || 0) + (inst.prin || 0), bankInt: Math.round(loanBal() * loanRate()), m0: game.money, st: stage, nD: designers.length, nI: interns.length, nM: managers.length, nMk: mkDesigners.length + mkInterns.length, sp: Object.assign({}, SP) };
    for (const k in SP) delete SP[k];
    const r = _mer.apply(this, arguments); o.m1 = game.money; R.mo.push(o); return r;
  };
  let VT = Date.now(); const realNow = Date.now.bind(Date);
  Date.now = () => VT;
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const ev = (t) => { R.events.push({ day, t }); };
  const hand = { act: null, until: 0, busyT: 0 };
  let T = 0; const seen = new Map();
  let mgN = 0, dayMvN = 0, dayTap = 0, dayDrag = 0, dayMg = 0, otT = 0;
  const lastInv = {}; const useHist = {};
  const ST = { adBuild: 0, adDay: 0, adDia: 0, adDayWon: 0, autoDays: 0, autoBuy: 0, diaDrinkBuy: 0, snsAd: 0, abroad: [], hsAgain: 0 };

  // ---------- 팝업 처리 ----------
  const vis = el => el && el.style.display === 'flex';
  function clearOverlays(){
    for (let k = 0; k < 40; k++){
      if (phase === 'over') return;
      if (vis(stBg)){ if (!game.story.started && $('stInput') && stBox.className === 'isName'){ $('stInput').value = '봇'; $('stNameGo').click(); } else stClose(); continue; }
      if (vis(setBg)){
        const fv = setBox.querySelector('[data-fvpick="0.3"]') || setBox.querySelector('[data-fvpick]');
        if (fv){ fv.click(); continue; }
        const dg = $('dinnerGo'); if (dg && dg.onclick){ dg.onclick(); continue; }
        const ok = $('setOk'); if (ok && ok.onclick){ ok.onclick(); continue; }
        const b = [...setBox.querySelectorAll('button')].filter(x => !x.disabled).pop();
        ev('setBg?' + setBox.textContent.slice(0, 80)); if (b){ b.click(); continue; }
        setBg.style.display = 'none'; continue;
      }
      if (vis(ivBg)){ ivBg.style.display = 'none'; continue; }
      if (typeof popBg !== 'undefined' && vis(popBg)){ ev('pop:' + popBox.textContent.slice(0, 60)); popClose(); continue; }
      if (vis(infoBg)){ infoBg.style.display = 'none'; continue; }
      if (vis(tutBg)){ tutBg.style.display = 'none'; continue; }
      if (vis(bankBg)){ bankBg.style.display = 'none'; continue; }
      if (vis(snsBg)){ snsBg.style.display = 'none'; continue; }
      if (hsBg && vis(hsBg)){ hsBg.style.display = 'none'; hs = null; continue; }
      break;
    }
  }
  function story(){
    for (let k = 0; k < 10; k++){
      if (!game.story) return;
      game.story.maintAt = -1e9;
      storyTick();
      if (vis(stBg)) { stClose(); clearOverlays(); continue; }
      if (!game.story.queue.length) break;
    }
  }

  // ---------- 영업 중 손 ----------
  const premium = () => storeOf() >= 2;
  function cands(){
    const L = [];
    for (const c of customers){
      if (c.remove || c.alpha < 0.5) continue;
      if (!O.dragReg && typeof regSelf === 'function' && regSelf(c)) continue;   // 💖 139단계: 알아서 움직이는 단골은 건드리지 않음 (dragReg: true면 예전처럼 끌기)
      let kind = null;
      if (chkWait(c)) kind = 'tap';
      else if (canDrag(c) && needMove(c) && dropTargets(c).some(t => t.ok)) kind = 'drag';
      if (!kind) continue;
      const key = c.id + kind + c.step + (c.loc || '');
      if (!seen.has(key)) seen.set(key, T + P.notice[0] + Math.random() * (P.notice[1] - P.notice[0]));
      if (T >= seen.get(key)) L.push({ c, kind });
    }
    return L;
  }
  function pickTarget(c){
    const T0 = dropTargets(c).filter(t => t.ok); if (!T0.length) return null;
    const st = stepsOf(c)[c.step];
    let best = null, bd = Infinity;
    for (const t of T0){
      const p = t.k === 'seat' ? SEATS[t.seat].a : t.p.pos;
      let d = Math.hypot((p.x != null ? p.x : p[0]) - c.x, (p.y != null ? p.y : p[1]) - c.y);
      if (st && st.loc === 'chair' && t.k === 'spot') d += 50;   // 시술석 우선
      if (d < bd){ bd = d; best = t; }
    }
    return best;
  }
  function doAct(a){
    const c = a.c;
    if (!customers.includes(c) || c.remove) return;
    if (a.kind === 'tap'){ if (chkWait(c)){ callCheck(c); dayTap++; } }
    else if (canDrag(c) && needMove(c)){ const t = pickTarget(c); if (t){ dragDrop(c, t); dayDrag++; } }
  }
  function mgDo(c){
    const kind = mgKind(c);
    c.mgDone = true; if (dayStats) dayStats.mgN = (dayStats.mgN || 0) + 1;
    const [mu, sd] = kind === 'dye' ? P.mgDye : P.mgCut;
    const score = Math.max(0, Math.min(100, Math.round(mu + gauss() * sd)));
    const g = mgGrade(score), B = MG_BONUS[g];
    c.mgScore = score; c.patience = Math.min(100, Math.max(0, c.patience) + B[0]); c.mgTip = B[1]; c.mgSat = B[2];
    if (g === 'P'){ game.rep += 1; try { momAdd('mg', { svc: c.svc }); } catch (e) {} }
    if (dayStats && g === 'P') dayStats.mgP = (dayStats.mgP || 0) + 1;
    mgCool = MG_CFG.cool; VT += P.mgSec * 1000; dayMg++;
  }
  function step(dt){
    if (hand.act && T >= hand.until){ doAct(hand.act); hand.act = null; }
    if (!hand.act && !fullAuto()){
      const L = cands();
      if (L.length){
        L.sort((a, b) => a.c.patience - b.c.patience);
        const a = L[0];
        hand.act = a; hand.until = T + (a.kind === 'tap' ? P.tap : P.drag + (premium() ? P.dragAdd : 0));
      } else if (phase === 'open' && (dayStats && (dayStats.mgN || 0) < P.mgPerDay) && mgCool <= 0){
        const c = mgCand(); if (c) mgDo(c);
      }
    }
    if (hand.act) hand.busyT += dt;
    if (mgCool > 0) mgCool -= dt;
    if (earlyOk()){ timeLeft = 0; if (dayStats) dayStats.early = true; update(0); return; }
    update(dt); autoTick(dt); tickBuild(dt);
    T += dt; VT += dt * 1000;
  }
  function runOpen(){
    const fast = adAutoOn() ? Math.max(1, AUTO_DAY.speed || 1) : 1;
    T = 0; seen.clear(); hand.act = null; hand.busyT = 0; dayTap = dayDrag = dayMg = 0;
    let it = 0; const t0 = T;
    while ((phase === 'open' || phase === 'closing') && it < 60000){ step(0.05); it++; if (seen.size > 5000) seen.clear(); }
    return { secs: (T - t0) / fast, busy: hand.busyT, auto: fast > 1 };
  }

  // ---------- 정비 ----------
  const riskOk = (spend) => { const r = monthRisk(spend); return !r || !r.lv; };
  const buf = () => Math.max(2000000, monthCost() * 0.25);
  function totUses(id){ const it = ITEM[id], v = inv[id]; return it.uses === 1 ? v.stock : v.cur + v.stock * it.uses; }
  function buyStock(){
    for (const it of ITEMS){
      if (it.mkItem && !mkOpen()) continue; if (it.nailItem && !nailOpen()) continue;
      const now = totUses(it.id), prev = lastInv[it.id];
      const used = prev != null ? Math.max(0, prev - now) : 0;
      const h = useHist[it.id] = (useHist[it.id] || []); h.push(used); if (h.length > 5) h.shift();
      const avg = Math.max(...h, it.uses === 1 ? 2 : 1);
      const need = avg * P.stockDays;
      let n = 0;
      while (totUses(it.id) + n * it.uses < need && game.money > it.price * (n + 1) + 300000 && n < 200) n++;
      if (n){ game.money -= it.price * n; inv[it.id].stock += n; normalize(it.id); game.monthStock = (game.monthStock || 0); }
      lastInv[it.id] = totUses(it.id);
    }
  }
  function buyDrinks(){
    if (P.noTreat){ game.auto = game.auto || {}; game.auto.drink = game.auto.snack = false; game.auto.tonic = true; if (game.tonicC < 5 && game.money > TONIC_CASH.cost * 5 + buf()) svcBuy({ ctonic: 5 }); return; }   // 142 시뮬: 음료·간식 안 씀 (피로회복제만)
    game.auto = game.auto || {}; game.auto.drink = game.auto.snack = game.auto.tonic = true;
    const n = customers.length;
    for (const d of DRINKS){
      const v = drinkVar(d.id, true), want = Math.max(10, Math.round((game.served / Math.max(1, day)) * (d.id === DRINKS[0].id ? 0.5 : 0.3)));
      let k = Math.max(0, want - drinkStockC[d.id]);
      while (k > 0 && game.money > v.cost * k + buf()) { svcBuy({ cdrink: d.id, n: k }); break; }
    }
    if (game.tonicC < 5 && game.money > TONIC_CASH.cost * 5 + buf()) svcBuy({ ctonic: 5 });
  }
  const ROLES = ['designer', 'intern', 'manager', 'mkdesigner', 'mkintern', 'naildesigner', 'nailintern'];
  function hire(){
    for (const role of ROLES){
      const u = UP[role]; if (!u || (u.vis && !u.vis())) continue;
      if (u.count() >= u.max() || hireLock(role)) continue;
      if (u.lock && u.lock()) continue;
      const est = role.includes('designer') ? DESIGNER_BASE / 2 : role === 'manager' ? MANAGER.pay : INTERN_DAY * 15;
      if (!riskOk(est) || game.money < buf()) continue;
      const list = ivList(role);
      let bi = 0, bv = -1;
      list.forEach((c, i) => { const v = (c.skill || 1) * 2 + (c.charm || 1) + (c.speed || 2.6) / 2.6 + (c.assistSkill || 0); if (v > bv){ bv = v; bi = i; } });
      ivRole = role; hireCand(bi); ev('hire ' + role);
      ivBg.style.display = 'none';
    }
  }
  const FAC = ['chair', 'bed', 'clinicbed', 'spot', 'seat', 'mkseat', 'bride', 'nailseat', 'pediseat'];
  function facilities(){
    for (let rep = 0; rep < 6; rep++){
      let did = false;
      for (const id of FAC){
        const u = UP[id]; if (!u || (u.vis && !u.vis())) continue;
        if (u.count() >= u.max()) continue;
        const p = upPrice(u);
        if (game.money < p + buf() || !riskOk(p)) continue;
        const b = document.querySelector(`[data-up="${id}"]`);
        const m0 = game.money; onUpgrade({ target: { closest: () => ({ disabled: false, dataset: { up: id } }) } });
        if (game.money !== m0 || u.count() > 0){ did = true; if (id === 'bride') ev('bride open'); }
      }
      if (!did) break;
    }
  }
  function expand(){
    if (!expReady()) return;
    const nx = STAGES[stage + 1], tot = nx.cost + depDiff(stage + 1);
    if (!riskOk(tot) || game.money - tot < buf()) return;
    game.money -= tot; game.deposit += depDiff(stage + 1);
    startBuild(stage + 1); ev('build start ' + (stage + 1) + ' ' + nx.name);
  }
  function staffMgmt(){
    try { for (const s of raiseStaff()) if (s.raiseReq) raiseAct('ok', s.id); } catch (e) {}
    for (const s of interns.concat(mkInterns).slice()) if (promoReady(s)){ const n0 = designers.length + mkDesigners.length; promoteIntern(s); if (designers.length + mkDesigners.length > n0) ev('promo'); }
    for (const s of designers.concat(interns, mkDesigners, mkInterns)){
      const Tt = TRAIN[s.role]; if (!Tt || (s.trainLv || 0) >= Tt.max) continue;
      const c = trainCost(s); if (game.money < c + buf() || !riskOk(c)) continue;
      trainStaff(s);
    }
    try { if (wearLow()) for (const k of Object.keys(WEAR_KINDS)) { const c = repairCostOf(k); if (c > 0 && game.money > c + buf()) repairAll(k); } } catch (e) {}
  }
  function sns(){
    for (let k = 0; k < 10; k++){
      if (game.ap >= 2) snsPost('before'); else if (game.ap >= 1) snsPost('photo'); else break;
    }
  }
  function money(){
    // 월말 정산 전 부족하면 은행 대출
    const r = monthRisk(0);
    if (r && r.lv && r.left <= 2){ const amt = Math.ceil((-r.end + 1000000) / 100000) * 100000; if (amt > 0){ bankBorrow(amt); ev('loan ' + amt); } }
    // 여유 돈으로 은행 대출 상환
    if (loanBank() > 0){ const r2 = monthRisk(0); const spare = r2 ? r2.end - 5000000 : game.money - 10000000; if (spare > 0) bankRepay(Math.min(spare, loanBank())); }
    // 4.7장: 창업 대출 중도상환
    const S = game.story; const cur = S && S.active && CH[S.ch] ? CH[S.ch].id : '';
    if (cur === 'ch4c' || (stage >= STAGES.length - 1 && day % 30 === 15)){
      const r3 = monthRisk(0); let spare = r3 ? r3.end - 8000000 : 0;
      if (typeof repaySafe === 'function'){ const RS = repaySafe(); spare = RS ? RS.amt : 0; }   // 129단계: 게임이 알려 주는 안전 금액만큼
      if (spare > 1000000 && debtP() > 0){ debtRepay(Math.floor(Math.min(spare, debtP()) / 10000) * 10000); }
    }
  }
  function price(){ try { while (priceLv() < priceOpenLv()) { const l0 = priceLv(); priceStep(1); if (priceLv() === l0) break; ev('price ' + priceLv()); } } catch (e) {} }
  // ---------- 헤어쇼 (사람 손 가정) ----------
  function hairShow(){
    if (!hsUnlocked() || hsWait() || game.money < hsFee() + buf()) return;
    hsStart(); playShow();
    if (P.hsAgain && !adFull()){ adCount(); hsStart(true); if (hs){ ST.hsAgain++; playShow(); } }
  }
  function playShow(){
    const H = hs; if (!H) return;
    const th = H.th, usedHair = new Set();
    for (const m of H.models){
      const choose = (opts, want, kind) => {
        const good = opts.filter(k => want.includes(k)), bad = opts.filter(k => !want.includes(k));
        let pool = Math.random() < P.hsPick && good.length ? good : bad.length ? bad : good;
        if (kind === 'hair'){ const fresh = pool.filter(k => !usedHair.has(k)); if (fresh.length) pool = fresh; }
        return pool[Math.floor(Math.random() * pool.length)];
      };
      m.hair = choose(m.hairO, th.hair, 'hair'); usedHair.add(m.hair);
      m.col = choose(m.colO, th.col, 'col'); m.fit = choose(m.fitO, th.fit, 'fit');
    }
    hsToStage();
    for (let i = 0; i < 3; i++){
      H.walk = i; H.tapped = false;
      H.wt = Math.max(0, HS_CFG.walkSec * HS_CFG.spot + gauss() * P.hsSd);
      if (H.wt > HS_CFG.walkSec * 1.08){ H.models[i].pose = 0; continue; }
      hsTap();
    }
    hsResult();
    const S = game.show; R.hs.push({ day, score: S.lastScore, win: S.lastScore >= HS_CFG.win, pose: H.models.map(m => m.pose), match: H.models.reduce((a, m) => a + (th.hair.includes(m.hair) ? 1 : 0) + (th.col.includes(m.col) ? 1 : 0) + (th.fit.includes(m.fit) ? 1 : 0), 0) });
    hsBg.style.display = 'none'; hs = null; VT += 90000;
  }
  // ---------- 97단계: 광고 · 💎 · 자동 영업 · 해외 연수 · 유료 광고 ----------
  function ads(){
    // 127단계 시뮬: 광고 제한이 현실 하루 기준이라, 게임 adReset일마다 '하루가 지난 것'으로 봄
    if (P.adReset && day % P.adReset === 0) game.adToday = null;
    if (P.adDay && Math.random() < P.adDay && adDayAmt() > 0 && !adFull()){ const a = adDayAmt(); adDayGo(); ST.adDay++; ST.adDayWon += a; }
    // 142 시뮬: adDiaReal = 현실 하루(adReset일)에 💎 광고 몇 번까지 (없으면 adDia를 게임 하루마다 · 게임 제한 5번)
    const lim = P.adDiaReal != null ? P.adDiaReal : 99;
    for (let k = 0; k < P.adDia && adToday().dn < lim && !adDiaFull(); k++){ adDiaGo(); ST.adDia++; }
  }
  // 142 시뮬: 공사 중이면 남은 광고로 공사 30분 단축 (adBuild: 하루에 최대 몇 번 · 현실 하루 합계 20번 안에서)
  function adBuildBot(){
    for (let k = 0; k < (P.adBuild || 0) && game.build && !game.build.ready && !adFull(); k++){ requestAdCutBuild(); ST.adBuild = (ST.adBuild || 0) + 1; }
  }
  function diaUse(){
    if (P.boost && typeof boostBuy === 'function'){ if ((game.boostTo || 0) <= day && game.dia >= BOOST_CFG.dia){ boostBuy(); ST.boostDia = (ST.boostDia || 0) + BOOST_CFG.dia; } }   // 142단계: 게임의 ⚡ 집중 영양제
    else if (P.boost && day + 1 >= boostTo && game.dia >= P.boost.cost && (P.boost.minLv || 0) <= game.level){ game.dia -= P.boost.cost; boostTo = day + 1 + P.boost.days; ST.boostDia = (ST.boostDia || 0) + P.boost.cost; }
    const want = P.diaDrink;
    DRINKS.forEach((d, i) => { while (!P.noTreat && drinkStock[d.id] < (want[i] || 0) && game.dia - d.dia >= P.diaKeep){ svcBuy({ drink: d.id, n: 1 }); ST.diaDrinkBuy += d.dia; } });
    while (game.tonic < (want[2] || 0) && game.dia - TONIC.dia >= P.diaKeep){ svcBuy({ tonic: 1 }); ST.diaDrinkBuy += TONIC.dia; }
    // 자동 영업: 💎가 넉넉할 때 확률로
    game.autoNext = false;
    if (P.autoP && autoDayOk() && Math.random() < P.autoP){
      if ((game.autoBank || 0) < 1 && game.dia - AUTO_DAY.packs[0][1] >= P.diaKeep){ autoDayBuy(0); ST.autoBuy++; }
      if ((game.autoBank || 0) > 0) game.autoNext = true;
    }
  }
  function abroad(){
    if (!P.abroad || typeof ABROAD_CFG === 'undefined') return;
    if (designers.some(s => s.abroad && !s.abroad.done && day < s.abroad.to)) return;   // 한 번에 1명
    for (const s of designers){
      if (s.fired || !abroadOk(s) || (s.abroad && !s.abroad.done)) continue;
      for (const C of ABROAD_CFG.list){
        if ((s.abroadDone || []).includes(C.id)) continue;
        if (game.money < C.cost + buf() * 2 || !riskOk(C.cost)) break;
        abroadGo(C.id, s.id); abroadGo(C.id, s.id); try { popClose(); } catch (e) {}
        if (s.abroad && s.abroad.from === day + 1){ ST.abroad.push([day, s.name, C.id]); ev('abroad ' + s.name + ' ' + C.id); return; }
        break;
      }
    }
  }
  function snsAdBot(){
    if (!P.snsAd || typeof snsAdGo === 'undefined' || snsAdWait()) return;
    if (P.snsAdObey !== false && typeof snsAdUseless === 'function' && snsAdUseless()) return;   // 128단계: '평판 충분' 안내를 보면 멈춤
    const t = snsAdTier(); if (game.money < t.cost * 3 || !riskOk(t.cost)) return;
    snsAdGo(); ST.snsAd++;
  }
  function maintain(){
    clearOverlays(); story(); clearOverlays();
    if (phase !== 'maintenance') return;
    if (game.build) checkBuild();
    const W = (k, f) => { const m0 = game.money; f(); const d = game.money - m0; if (d) SP[k] = (SP[k] || 0) + d; };
    W('ads', ads); W('loan', money); W('staff', staffMgmt); W('hire', hire); W('fac', facilities); W('expand', expand); W('stock', buyStock); W('drink', buyDrinks); W('sns', sns); W('snsAd', snsAdBot); W('abroad', abroad); price(); W('hs', hairShow); W('dia', diaUse); adBuildBot();
    money(); clearOverlays(); story(); clearOverlays();
    VT += P.maintSec * 1000; tickBuild(1); checkBuild();
  }
  function recDay(o){
    const D = dayStats || {};
    R.days.push({ d: day, st: stage, lv: game.level, rep: game.rep, best: game.best, m: Math.round(game.money / 10000), dia: game.dia,
      sv: D.served || 0, ang: D.angry || 0, uns: D.unsat || 0, rej: D.rejected || 0, rv: D.review || 0, mv: D.mvN ? Math.round(D.mvPat / D.mvN) : null,
      rN: D.resvN || 0, rC: D.resvCome || 0, tap: dayTap, drag: dayDrag, mg: dayMg, busy: o ? Math.round(o.busy / Math.max(1, o.secs) * 100) : 0, secs: o ? Math.round(o.secs) : 0,
      early: D.early ? 1 : 0, inc: Math.round((D.income || 0) / 10000), noStock: ITEMS.filter(it => totUses(it.id) <= 0 && !(it.mkItem && !mkOpen()) && !(it.nailItem && !nailOpen())).map(it => it.id).join(','), ch: game.story ? game.story.done.length + (game.story.active && CH[game.story.ch] ? '>' + CH[game.story.ch].id : '') : '', loan: Math.round(loanBal() / 10000), debt: Math.round(debtP() / 10000), served: game.served,
      fol: game.followers, pl: priceLv(), build: game.build ? 1 : 0,
      auto: o && o.auto ? 1 : 0, drk: D.drinks || 0, bst: day <= Math.max(boostTo, game.boostTo || 0) ? 1 : 0, drkC: D.drinksC || 0, vip: game.vipN || 0, photo: game.photoN || 0, out: D.outing ? 1 : 0, paid: game.paidRep || 0, wk: game.week ? (game.week.end || '') : '' });
  }
  function runDays(n){
    const out0 = R.days.length;
    for (let k = 0; k < n; k++){
      if (phase === 'over' || (game.story && game.story.ending) || day >= P.maxDay) break;
      clearOverlays();
      if (phase === 'maintenance'){
        maintain();
        if (phase !== 'maintenance') break;
        if (!resvNext()) genResv();
        startDay();
      }
      clearOverlays();
      const o = runOpen();
      clearOverlays();
      recDay(o);
    }
    return { days: R.days.slice(out0), events: R.events.splice(0), hs: R.hs.splice(0), mo: R.mo.splice(0), phase, day, ending: game.story && game.story.ending, realH: 0 };
  }
  function boot(){
    tutMark();
    try { COACH.st = ''; coachHide && coachHide(); } catch (e) {}
    $('cover') && $('cover').click && $('cover').click();
    clearOverlays(); clearOverlays();
    try { coachEnd(); } catch (e) {}
    try { COACH.st = ''; } catch (e) {}
    return { phase, day, fv: game.fvRate, name: game.story && game.story.name };
  }
  return { boot, runDays, R, P, ST, vt: () => VT };
})();
