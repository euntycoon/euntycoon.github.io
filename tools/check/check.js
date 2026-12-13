// 점검 도구 — 명령 하나로 문법 · 화면 오류 · 주요 화면 캡처 · 짧은 자동 플레이
// 사용법은 같은 폴더 README.md
//   node tools/check/check.js                 (작업본 dev/index.html · 360·412px · 자동 3일)
//   node tools/check/check.js --days 10       (자동 플레이 날 수)
//   node tools/check/check.js --widths 384    (화면 폭 · 쉼표로 여러 개)
//   node tools/check/check.js --file index.html   (배포본 점검)
//   node tools/check/check.js --shot "이름" "게임 안에서 실행할 코드"   (원하는 화면 캡처 · 여러 번 가능)
//   node tools/check/check.js --quick         (문법만)
// 작업본·배포본 파일은 건드리지 않는다. 시험용 훅은 메모리 속 복사본에만 넣는다.
const fs = require('fs'), path = require('path'), http = require('http');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(__dirname, 'out');
const args = process.argv.slice(2);
const opt = { file: 'dev/index.html', widths: [360, 412], days: 3, quick: false, shots: [], lang: '', dpr: 1 };
for (let i = 0; i < args.length; i++){
  const a = args[i];
  if (a === '--file') opt.file = args[++i];
  else if (a === '--widths') opt.widths = args[++i].split(',').map(Number).filter(Boolean);
  else if (a === '--days') opt.days = +args[++i];
  else if (a === '--quick') opt.quick = true;
  else if (a === '--lang') opt.lang = args[++i];
  else if (a === '--dpr') opt.dpr = +args[++i] || 1;
  else if (a === '--shot') opt.shots.push({ name: args[++i], code: args[++i] });
  else { console.log('모르는 옵션:', a); process.exit(2); }
}

const src = fs.readFileSync(path.join(ROOT, opt.file), 'utf8');
const problems = [];   // 오류 (0이어야 통과)
const notes = [];      // 참고 (통과에 영향 없음)

// ── 1. 문법 ─────────────────────────────────────────────
const blocks = [...src.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)];
blocks.forEach((m, i) => {
  const attr = m[1] || '';
  if (/type=["'](?!text\/javascript|module)/.test(attr) || /\ssrc=/.test(attr)) return;
  try { new Function(m[2]); } catch (e) { problems.push(`문법: <script> ${i + 1}번째 — ${e.message}`); }
});
console.log(`① 문법: <script> ${blocks.length}개 검사 · 오류 ${problems.length}`);
const cv = (src.match(/"m41\.cvVer":\s*"([^"]*)"/) || [])[1];
if (cv) console.log(`   표지 문구: ${cv}`);
if (/window\.__ev\s*=/.test(src)) problems.push('작업본에 시험용 훅(window.__ev)이 들어 있음 — 지워야 함');

if (opt.quick) finish();
else run().catch(e => { problems.push('점검 도구 자체 오류: ' + (e && e.stack || e)); finish(); });

// ── 2. 화면 ─────────────────────────────────────────────
async function run(){
  const { chromium } = require('playwright');
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.png')) fs.unlinkSync(path.join(OUT, f));

  // 시험용 복사본: 메인 루프 앞에 훅 (메모리에만)
  const hookLine = 'requestAnimationFrame(loop);';
  const idx = src.lastIndexOf('\n' + hookLine);
  if (idx < 0) throw new Error(`'${hookLine}' 줄을 찾지 못함 — 게임 구조가 바뀌었으면 check.js를 고쳐야 함`);
  const patched = src.slice(0, idx) + '\nwindow.__ev = s => eval(s); if (!window.__noLoop) ' + src.slice(idx + 1);

  // 저장소를 그대로 서비스 (글꼴 /fonts/… 경로가 살아 있게) · 점검 대상 파일만 바꿔치기
  const target = '/' + opt.file.replace(/\\/g, '/');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((req, res) => {
    let u = decodeURIComponent(req.url.split('?')[0]);
    if (u.endsWith('/')) u += 'index.html';
    if (u === target){ res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(patched); }
    const p = path.join(ROOT, path.normalize(u));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${srv.address().port}${target}`;

  const browser = await chromium.launch();
  const shots = [];
  try {
    for (const w of opt.widths){
      console.log(`② 화면 ${w}px`);
      await screens(browser, url, w, shots);
      console.log(`③ 자동 플레이 ${w}px · ${opt.days}일`);
      await autoplay(browser, url, w);
    }
  } finally { await browser.close(); srv.close(); }
  console.log(`   캡처 ${shots.length}장 → tools/check/out/`);
  finish();
}

function watch(page, w, where){
  page.on('pageerror', e => problems.push(`화면 오류 (${w}px · ${where()}): ${e.message}`));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/Failed to load resource|404|ServiceWorker|sw\.js|manifest/i.test(t)) return;   // dev/ 안의 sw·manifest 404는 무시
    problems.push(`콘솔 오류 (${w}px · ${where()}): ${t.slice(0, 200)}`);
  });
  page.on('requestfailed', r => notes.push(`불러오기 실패 (${w}px): ${r.url().replace(/^http:\/\/[^/]+/, '')}`));
}

async function newPage(browser, w, init){
  const ctx = await browser.newContext({ viewport: { width: w, height: Math.round(w * 2.1) }, deviceScaleFactor: opt.dpr, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  if (opt.lang) await ctx.addInitScript(l => { try { localStorage.setItem('salonLang', l); } catch (e) {} }, opt.lang);
  if (init) await ctx.addInitScript(init);
  return { ctx, page: await ctx.newPage() };
}

async function screens(browser, url, w, shots){
  let where = '시작';
  const { ctx, page } = await newPage(browser, w);
  watch(page, w, () => where);
  const ev = s => page.evaluate(c => window.__ev(c), s);
  const shot = async name => {
    const f = `${w}-${String(shots.length + 1).padStart(2, '0')}-${name}.png`;
    await page.screenshot({ path: path.join(OUT, f) }); shots.push(f);
  };
  const step = async (name, fn, wait = 900) => {
    where = name;
    try { if (fn) await fn(); } catch (e) { problems.push(`단계 실패 (${w}px · ${name}): ${e.message.split('\n')[0]}`); }
    await page.waitForTimeout(wait); await shot(name);
  };

  await page.goto(url); await page.waitForTimeout(1500);
  await shot('표지');
  await step('첫안내', () => page.evaluate(() => document.getElementById('cover').click()), 1500);
  await step('이야기', () => ev(`if ($('stInput')){ $('stInput').value = '점검'; $('stNameGo').click(); }`), 1500);
  await step('정비-매출', () => ev(`for (let k = 0; k < 20 && stBg.style.display === 'flex'; k++) stClose();
    try { coachEnd(); } catch (e) {}
    const fv = setBg.style.display === 'flex' && setBox.querySelector('[data-fvpick]'); if (fv) fv.click();
    for (const b of [ivBg, infoBg, tutBg]) if (b) b.style.display = 'none';
    if (phase !== 'maintenance') enterMaintenance();
    document.querySelector('#tabs [data-tab="sales"]').click()`));
  for (const [t, n] of [['hire', '정비-직원'], ['buy', '정비-구매'], ['sns', '정비-SNS']])
    await step(n, () => page.evaluate(t => document.querySelector(`#tabs [data-tab="${t}"]`).click(), t));
  await step('영업중', () => ev(`startDay()`), 4000);
  for (const s of opt.shots) await step(s.name, () => ev(s.code), 1200);
  await ctx.close();
}

async function autoplay(browser, url, w){
  let where = '자동 플레이';
  const { ctx, page } = await newPage(browser, w, () => { window.__noLoop = true; });
  watch(page, w, () => where);
  await page.goto(url); await page.waitForTimeout(800);
  const ev = s => page.evaluate(c => window.__ev(c), s);
  await ev(fs.readFileSync(path.join(ROOT, 'tools/sim/bot.js'), 'utf8'));
  await ev('BOT.boot()');
  let last = null;
  for (let d = 0; d < opt.days; d += 1){
    where = `자동 플레이 ${d + 1}일째`;
    const r = await ev('BOT.runDays(1)');
    if (r.days.length) last = r.days[r.days.length - 1];
    if (!r.days.length || r.phase === 'over') break;
  }
  if (last) console.log(`   ${last.d}일차 · 레벨 ${last.lv} · 평판 ${last.rep} · 하루 매출 ${last.m}만 · 손님 ${last.sv}명`);
  else problems.push(`자동 플레이 (${w}px): 하루도 진행되지 않음`);
  await ctx.close();
}

function finish(){
  const uniq = a => [...new Set(a)];
  const n = uniq(notes);
  if (n.length){ console.log(`참고 ${n.length}건 (통과에 영향 없음):`); n.slice(0, 8).forEach(x => console.log('   · ' + x)); }
  const p = uniq(problems);
  if (p.length){ console.log(`\n❌ 오류 ${p.length}건`); p.forEach(x => console.log('   · ' + x)); process.exit(1); }
  console.log('\n✅ 오류 0'); process.exit(0);
}
