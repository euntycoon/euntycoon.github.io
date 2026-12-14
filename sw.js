// 미용실 타이쿤 서비스 워커
// 123단계: 저장해 둔 사본으로 바로 켜고(빈 화면 줄이기), 새 버전은 뒤에서 받아 두었다가 다음 실행 때 보여 줘요
//  - /dev/ (작업본)은 확인용이라 예전처럼 늘 최신을 먼저 받아요
const CACHE = 'salon-v123';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const save = (req, res) => { if (res && res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };
const fallback = req => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined)).then(r => r || Response.error());
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/dev/')) {   // 작업본: 네트워크 먼저
    e.respondWith(fetch(req).then(res => save(req, res)).catch(() => fallback(req)));
    return;
  }
  const net = fetch(req, { cache: 'no-cache' }).then(res => save(req, res));   // 뒤에서 새 버전 받아 두기
  e.waitUntil(net.catch(() => {}));
  e.respondWith(caches.match(req).then(hit => hit || net.catch(() => fallback(req))));
});
