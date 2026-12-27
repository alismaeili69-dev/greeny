// Opens the app without a connection. The network copy wins whenever there is one.
const CACHE = 'greeny-3', FILES = ['./', 'index.html', 'style.css', 'app.js', 'planner.js', 'data.js', 'art.js', 'sync.js', 'manifest.webmanifest', 'icon-180.png'];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !(u.origin === location.origin || u.hostname.startsWith('fonts.'))) return; // never GitHub's API
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: u.origin === location.origin })));
});
