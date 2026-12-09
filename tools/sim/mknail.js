// 메이크업·네일 손님 추적 + 이상 동작 감지 + 방 화면 캡처 (bot.js 다음에 __ev 로 평가)
// 사용: run.js 옵션 {"mk":1} → bot.js 뒤에 이 파일을 넣고, 결과는 out_<tag>.jsonl 의 k:'mk' · k:'ma' · k:'md' 줄 + snaps_<tag>/ 그림
window.MKW = (() => {
  const R = { cust: [], anom: [], snaps: [], daily: [] };
  const live = new Map(), done = new WeakSet();
  let T = 0, dayT = 0, curResv = null;
  const snapN = {}, snapDay = {};
  const SNAP_MAX = { mkWork: 3, mkPrep: 1, mkHair: 3, dress: 3, nailWork: 3, pediWork: 3, waitHall: 3, roomsIdle: 2, mkBusyFull: 2, nailBusyFull: 2, overlap: 4, stuck: 4 };
  const allStaff = () => [boss].concat(designers, interns, managers, mkDesigners, mkInterns).filter(s => s && !s.fired && s.present);
  const team = c => c.nail ? (SVC[c.svc].pedi ? 'pedi' : 'nail') : 'mk';
  const anomSeen = new Set();
  function anom(kind, c, info){
    const key = kind + ':' + (c ? c.id : '') + ':' + (c ? c.step : '') + ':' + (info && info.k || '');
    if (anomSeen.has(key)) return;
    anomSeen.add(key);
    const a = { day, t: Math.round(nowMin()), kind, id: c ? c.id : null, svc: c ? c.svc : null, step: c ? c.step : null, state: c ? c.state : null, loc: c ? c.loc : null, ...info };
    if ('k' in a){ a.key = a.k; delete a.k; }
    R.anom.push(a);
    if (snapOk(kind)) snap(kind, c);
  }
  function snapOk(kind){
    if (!(kind in SNAP_MAX)) return false;
    if ((snapN[kind] || 0) >= SNAP_MAX[kind]) return false;
    if (snapDay[kind] != null && day - snapDay[kind] < (kind === 'overlap' || kind === 'stuck' ? 1 : 25)) return false;
    return true;
  }
  function snap(kind, c, roomY){
    try {
      const sv = { user: CAM.user, cx: CAM.cx, cy: CAM.cy, z: CAM.z };
      let p;
      if (c) p = iso(c.x, c.y, 20);
      else p = iso(RX + 3, roomY, 20);
      CAM.user = true; CAM.cx = p.x; CAM.cy = p.y; CAM.z = 2.2;
      resize(); render();
      const url = cv.toDataURL('image/png');
      CAM.user = sv.user; CAM.cx = sv.cx; CAM.cy = sv.cy; CAM.z = sv.z;
      snapN[kind] = (snapN[kind] || 0) + 1; snapDay[kind] = day;
      R.snaps.push({ name: `d${day}_${String(Math.round(nowMin())).padStart(4, '0')}_${kind}${c ? '_c' + c.id : ''}`, url, day, kind, id: c ? c.id : null, svc: c ? c.svc : null });
    } catch (e) { R.anom.push({ day, kind: 'snapErr', msg: String(e).slice(0, 120) }); }
  }
  function vsnap(k, y){
    const sv = { user: CAM.user, cx: CAM.cx, cy: CAM.cy, z: CAM.z };
    const p = Array.isArray(y) ? iso(y[0], y[1], 20) : iso(RX + 3, y, 20);
    CAM.user = true; CAM.cx = p.x; CAM.cy = p.y; CAM.z = (window.__BOTOPT.viz.z || 2.6);
    resize(); render();
    R.snaps.push({ name: `v${day}_${String(Math.round(dayT * 10)).padStart(5, '0')}_${k}`, url: cv.toDataURL('image/png') });
    CAM.user = sv.user; CAM.cx = sv.cx; CAM.cy = sv.cy; CAM.z = sv.z;
  }
  function rec(c){
    let r = live.get(c);
    if (!r){
      r = { id: c.id, svc: c.svc, team: team(c), hair: c.mkHair || null, bride: !!SVC[c.svc].bride, resv: !!c.resv || !!c.rv, day, in: Math.round(nowMin()), t0: T,
        tChk: null, tFirstWork: null, wDrag: 0, wFull: 0, wNoStaff: 0, wQueueSeat: 0, wHall: 0, wMove: 0, drags: 0, minPat: 100, steps: stepsOf(c).map(s => s.loc + (s.prep ? 'P' : '')).join(','),
        byWho: [], stateT: {} };
      live.set(c, r);
    }
    return r;
  }
  function fin(c, how){
    const r = live.get(c); if (!r) return;
    live.delete(c); done.add(c);
    r.out = how; r.tot = Math.round(T - r.t0); r.outMin = Math.round(nowMin()); r.endStep = c.step + '/' + stepsOf(c).length;
    r.patEnd = Math.round(c.patience); r.unsat = !!c.unsat;
    for (const k of ['wDrag', 'wFull', 'wNoStaff', 'wQueueSeat', 'wHall', 'wMove']) r[k] = Math.round(r[k]);
    for (const k in r.stateT) r.stateT[k] = Math.round(r.stateT[k]);
    R.cust.push(r);
  }
  // 퇴장 감지: leave() · finish() 감싸기
  const _leave = leave; leave = function(c, mood){ if (c && c.mk){ const r = live.get(c); if (r && mood === 'angry') r.angry = true; } return _leave.apply(this, arguments); };
  const _finish = finish; finish = function(c){ if (c && c.mk){ const r = live.get(c); if (r) r.finished = true; } return _finish.apply(this, arguments); };
  const _drop = dragDrop; dragDrop = function(c, t){ if (c && c.mk){ const r = rec(c); r.drags++; r.lastDrop = t.k; } return _drop.apply(this, arguments); };

  let ovT = new Map(), stuckT = new Map();
  function tick(dt){
    if (!(phase === 'open' || phase === 'closing')) return;
    T += dt; dayT += dt;
    const VZ = (window.__BOTOPT || {}).viz;
    if (VZ && Math.floor(dayT / VZ.every) !== Math.floor((dayT - dt) / VZ.every)){
      const rooms = { mk: (MK_CFG.y0 || 0) + 1, nail: NAIL_CFG.chairY + 0.5, fit: (BRIDE_CFG.slot || [0, 0])[1] + 0.5, bseat: [typeof BSEAT_CFG !== 'undefined' ? BSEAT_CFG.x + 0.5 : 10.5, 8] };
      for (const k of VZ.rooms || ['mk', 'nail']) vsnap(k, rooms[k]);
    }
    const mine = customers.filter(c => c.mk && !c.remove);
    for (const c of mine){
      if (done.has(c)) continue;
      const r = rec(c);
      r.minPat = Math.min(r.minPat, c.patience);
      const sk = c.state + '@' + (c.loc || '-');
      r.stateT[sk] = (r.stateT[sk] || 0) + dt;
      if (c.checked && r.tChk == null) r.tChk = Math.round(T - r.t0);
      if (c.state === 'working' && r.tFirstWork == null) r.tFirstWork = Math.round(T - r.t0);
      if (c.state === 'working' && c.worker){ const w = c.worker.role + (c.worker.mk ? (c.worker.nail ? '-nail' : '-mk') : ''); if (r.byWho[r.byWho.length - 1] !== c.step + ':' + w) r.byWho.push(c.step + ':' + w); }
      if (c.state === 'leaving' || c.state === 'toPay' || c.state === 'paying'){
        if (c.state === 'leaving') fin(c, r.angry ? 'angry' : c.mood === 'angry' ? 'unsat' : 'ok');
        continue;
      }
      if (c.loc === 'seat' && c.state !== 'moving') r.wHall += dt;
      if (c.path && c.path.length) r.wMove += dt;
      if (c.state === 'queue'){
        const st = stepsOf(c)[c.step];
        if (needMove(c)){
          if (dropTargets(c).some(t => t.ok)) r.wDrag += dt; else r.wFull += dt;
        } else if (c.place && !c.worker){
          r.wQueueSeat += dt;
          // 자리에 앉았는데 일하러 오는 사람이 없음 — 같은 팀 손 빈 사람이 있는데도?
          const k = c.id + ':' + c.step;
          stuckT.set(k, (stuckT.get(k) || 0) + dt);
          if (stuckT.get(k) > 12){
            const tm = st && st.loc === 'chair' ? designers.concat([boss]) : mkDesigners.concat(mkInterns).filter(s => !!s.nail === !!c.nail);
            const free = tm.filter(s => s.present && !s.fired && !s.task && !s.leaving);
            const who = c.mkD ? { mkD: c.mkD.name, mkDpresent: !!c.mkD.present, mkDtask: c.mkD.task ? c.mkD.task.type : null } : { mkD: null };
            anom(free.length ? 'stuck' : 'waitStaff', c, { k: st && st.loc, sec: Math.round(stuckT.get(k)), free: free.map(s => s.role + (s.mk ? '-mk' : '') + (s.nail ? 'N' : '') + ':' + s.name).join('|'), stepLoc: st && st.loc, prep: !!(st && st.prep), ...who });
          }
        }
      }
    }
    // 같은 칸 겹침 (방 쪽 x ≥ RX-1 · 멈춰 있는 사람끼리 3초 이상)
    const ppl = allStaff().map(s => ({ o: s, x: s.x, y: s.y, mv: s.path && s.path.length, nm: s.role + (s.mk ? (s.nail ? '-nail' : '-mk') : '') })).concat(customers.filter(c => !c.remove && c.alpha > 0.5).map(c => ({ o: c, x: c.x, y: c.y, mv: c.path && c.path.length, nm: 'c' + c.id + (c.mk ? (c.nail ? '(nail)' : '(mk)') : '') })));
    const seenPair = new Set();
    for (let i = 0; i < ppl.length; i++) for (let j = i + 1; j < ppl.length; j++){
      const a = ppl[i], b = ppl[j];
      if (a.mv || b.mv) continue;
      if (a.x < RX - 1 && b.x < RX - 1) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) > 0.35) continue;
      const k = a.nm + '|' + b.nm; seenPair.add(k);
      ovT.set(k, (ovT.get(k) || 0) + dt);
      if (ovT.get(k) > 1.5) anom('overlap', a.o.mk !== undefined && a.o.svc ? a.o : (b.o.svc ? b.o : null), { k, x: +a.x.toFixed(2), y: +a.y.toFixed(2), a: a.nm, b: b.nm, aState: a.o.state || (a.o.task && a.o.task.type) || 'idle', bState: b.o.state || (b.o.task && b.o.task.type) || 'idle' });
    }
    for (const k of [...ovT.keys()]) if (!seenPair.has(k)) ovT.delete(k);
    // 화면 캡처 계기
    for (const c of mine){
      if (c.state === 'working' && c.loc === 'mk' && c.worker){
        const st = stepsOf(c)[c.step];
        if (st.loc === 'chair' && snapOk('mkHair')) snap('mkHair', c);
        else if (!c.nail && st.prep && snapOk('mkPrep')) snap('mkPrep', c);
        else if (!c.nail && !st.prep && snapOk('mkWork')) snap('mkWork', c);
        else if (c.nail && SVC[c.svc].pedi && snapOk('pediWork')) snap('pediWork', c);
        else if (c.nail && !SVC[c.svc].pedi && snapOk('nailWork')) snap('nailWork', c);
      }
      if (c.loc === 'dress' && c.state === 'working' && snapOk('dress')) snap('dress', c);
      if (c.loc === 'seat' && c.checked && c.state === 'queue' && snapOk('waitHall') && live.get(c) && live.get(c).wHall > 8) snap('waitHall', c);
    }
    if (mkOpen() && MKSEATS.length >= 2 && MKSEATS.every(p => p.cust) && snapOk('mkBusyFull')) snap('mkBusyFull', null, (MK_CFG.y0 || 0) + 1);
    if (nailOpen() && NAILSEATS.length >= 2 && NAILSEATS.every(p => p.cust) && snapOk('nailBusyFull')) snap('nailBusyFull', null, NAIL_CFG.chairY);
    if (mkOpen() && nailOpen() && !mine.length && dayT > 40 && snapOk('roomsIdle')) snap('roomsIdle', null, (MK_CFG.y0 || 0));
  }
  const _sm = setMsg; setMsg = function(){ const r = _sm.apply(this, arguments);
    try { if (curResv) for (const x of curResv) if (x.st === 'miss' && !x._mw){ x._mw = 'seat';
      const occ = { hair: 0, mk: 0, nail: 0, empty: 0 }; for (const st of SEATS){ const c = st.cust; if (!c) occ.empty++; else occ[c.nail ? 'nail' : c.mk ? 'mk' : 'hair']++; }
      const inShop = { hair: customers.filter(c => !c.mk && !c.remove).length, mk: customers.filter(c => c.mk && !c.nail && !c.remove).length, nail: customers.filter(c => c.nail && !c.remove).length };
      R.anom.push({ day, t: Math.round(nowMin()), kind: 'resvMissSeat', who: x.nail ? 'nail' : x.mk ? 'mk' : 'hair', svc: x.svc, rt: x.t, seats: SEATS.length, occ, inShop }); } } catch (e) {}
    return r; };
  const _auto = autoTick; autoTick = function(dt){ const r = _auto.apply(this, arguments); try { tick(dt); } catch (e) { R.anom.push({ day, kind: 'trackErr', msg: String(e.stack || e).slice(0, 300) }); } return r; };
  // 하루 기록 (예약 · 팀 근무)
  function dayEnd(){
    const rv = curResv || [];
    const mkR = rv.filter(x => x.mk && !x.nail), nR = rv.filter(x => x.nail);
    const cnt = (L, st) => L.filter(x => x.st === st).length;
    R.daily.push({ day, stage, mkOpen: mkOpen(), nailOpen: nailOpen(), bride: brideOpen,
      mkSeats: MKSEATS.length, nailSeats: NAILSEATS.length, pedi: PEDISEATS.length, fits: FITS.length,
      mkD: mkTeamD().length, mkI: mkTeamI().length, nD: nailD().length, nI: nailI().length,
      missWhy: rv.filter(x => x.st === 'miss').map(x => (x.nail ? 'N' : x.mk ? 'M' : 'H') + (x._mw || 'close')).join(','),
      mkResv: mkR.length, mkSt: [...new Set(mkR.map(x => x.st))].map(s => s + ':' + cnt(mkR, s)).join(' '),
      nResv: nR.length, nSt: [...new Set(nR.map(x => x.st))].map(s => s + ':' + cnt(nR, s)).join(' '),
      mkCnt: (dayStats && dayStats.mkCnt) || 0, nailCnt: (dayStats && dayStats.nailCnt) || 0, mkRev: (dayStats && dayStats.mkRev) || 0, nailRev: (dayStats && dayStats.nailRev) || 0,
      mkServed: game.mkServed || 0, offMk: mkDesigners.filter(s => !s.fired && !s.present).map(s => (s.nail ? 'N' : 'M') + s.name).join(',') });
    dayT = 0;
  }
  // 손님이 영업 마감까지 남으면 (closing 끝에) 마무리 기록
  function flushDay(){ for (const c of [...live.keys()]) if (!customers.includes(c) || c.remove) fin(c, 'gone'); dayEnd(); }
  function take(){ const o = { cust: R.cust.splice(0), anom: R.anom.splice(0), snaps: R.snaps.splice(0), daily: R.daily.splice(0) }; return o; }
  const setResv = () => { curResv = game.resv && game.resv.day === day ? game.resv.list : null; };
  return { take, flushDay, setResv, R, snap };
})();
// bot 의 runDays 가 하루를 끝낼 때마다 기록되도록 recDay 대신 startDay 를 감쌈
(() => { const _sd = startDay; startDay = function(){ try { if (day > 0) MKW.flushDay(); } catch (e) {} const r = _sd.apply(this, arguments); MKW.setResv(); return r; }; })();
