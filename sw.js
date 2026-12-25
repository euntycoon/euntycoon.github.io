// 예전에 웹으로 게임을 열었던 폰에 저장된 게임 파일(캐시)을 지우고 스스로 꺼짐
// 게임 진행 저장(localStorage)은 건드리지 않음 · 옛 폰이 이 주소를 확인하므로 지우지 않기
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('salon-')) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
  })());
});
