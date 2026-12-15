// LITTLE DAY 서비스 워커 (게임 파일을 폰/PC에 저장해 두는 작은 스크립트)
// 업데이트 원칙:
//  - index.html(게임 첫 화면)은 항상 인터넷에서 먼저 새로 받는다 → 서버에 올리면 다음 실행에 바로 반영
//  - assets/ 안의 파일은 이름에 버전 해시가 붙어 있어 저장본을 그대로 써도 안전하다
//  - 인터넷이 끊겼을 때만 저장본으로 대신 연다
// 저장 방식 자체를 바꿀 때만 아래 숫자를 올린다 (예: v1 → v2)
const CACHE = 'little-day-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith('little-day-') && n !== CACHE).map((n) => caches.delete(n)));
      await self.clients.claim();
    })()
  );
});

// 같은 이름의 옛 버전 파일(예: index-옛해시.js)을 지워 저장 공간이 계속 늘지 않게 한다
async function removeOldVersions(cache, url) {
  const m = url.pathname.match(/\/assets\/(.+)-[\w-]{8}\.(\w+)$/);
  if (!m) return;
  for (const req of await cache.keys()) {
    const p = new URL(req.url).pathname;
    const o = p.match(/\/assets\/(.+)-[\w-]{8}\.(\w+)$/);
    if (o && o[1] === m[1] && o[2] === m[2] && p !== url.pathname) await cache.delete(req);
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;

  // 1) 게임 첫 화면(HTML): 인터넷 먼저 → 실패하면 저장본
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const res = await fetch(req, { cache: 'no-cache' });
          if (res.ok) cache.put('index.html', res.clone());
          return res;
        } catch {
          return (await cache.match('index.html')) || Response.error();
        }
      })()
    );
    return;
  }

  // 2) 버전 해시가 붙은 assets/ 파일: 저장본 먼저 → 없으면 받아서 저장
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) {
          await removeOldVersions(cache, url);
          cache.put(req, res.clone());
        }
        return res;
      })()
    );
    return;
  }

  // 3) 그 밖의 파일(아이콘, 소리, 모델 등): 저장본을 바로 쓰고, 뒤에서 새로 받아 갱신
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req);
      const update = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => hit || Response.error());
      return hit || update;
    })()
  );
});
