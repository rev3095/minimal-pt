// Minimal PT 서비스 워커: 앱 셸을 캐시해 오프라인에서도 열리게 한다.
// 사용자 데이터는 localStorage 에 있으므로 여기서는 정적 파일만 다룬다.
// 빌드할 때 vite.config.ts 의 swPrecache 플러그인이 아래 두 자리표시를 채운다.
//  - BUILD: 빌드마다 바뀌는 값 → 새 버전이 나오면 옛 캐시를 지운다
//  - PRECACHE: 빌드 결과물 전체(JS·CSS·아이콘). 처음 방문 직후 오프라인이 돼도 화면이 열린다
const BUILD = '__BUILD__';
const PRECACHE = /*__PRECACHE__*/ ['/', '/manifest.webmanifest', '/icon.svg'];
const CACHE = `minimal-pt-${BUILD}`;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('minimal-pt-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    // 화면 이동: 네트워크 우선, 실패하면 캐시된 셸
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/', copy));
          }
          return res;
        })
        .catch(() => caches.match('/', { ignoreVary: true }).then((r) => r || Response.error())),
    );
    return;
  }

  // 정적 파일: 캐시 먼저 주고 뒤에서 갱신. 쿼리 문자열이나 Vary(Origin) 헤더가 달라도 같은 파일로 본다
  // (스크립트는 crossorigin 요청이라 Origin 헤더가 붙어, Vary 를 따지면 캐시가 맞지 않는다)
  event.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    }),
  );
});
