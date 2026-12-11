const CACHE_NAME = 'mochiz-office-v5';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/office-wide.jpg',
  './assets/office-wide-768.jpg',
  './assets/icon-192.png',
  './assets/icon-512.png'
  // 캐롤 BGM(./assets/carol-bgm.mp3, 약 1.4MB)은 설치 때 미리 받지 않고
  // 처음 재생할 때 브라우저/서비스워커 캐시에 담는다.
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // 새벽 브리핑 데이터는 항상 네트워크에서 새로 받는다 (캐시에 쌓지 않음)
  if (url.origin === self.location.origin && url.pathname.endsWith('/briefing.json')) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        // 오디오 구간 요청(206 Partial Content)은 캐시에 넣을 수 없다.
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
