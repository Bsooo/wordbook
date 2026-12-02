// 수 & 유나 서비스워커
// 인터넷 연결 시: 서버의 최신 파일 사용(자동 업데이트)
// 인터넷 없을 때: 저장해 둔 파일로 실행(오프라인)
// 구글 로그인·구글 시트 요청은 저장하지 않음
const CACHE = 'su-yuna-v3';
const ASSETS = ['./', './index.html', './words.html', './places.html', './feedback.html',
  './app.css', './auth.js', './config.js', './manifest.json', './words.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('./index.html')))
  );
});
