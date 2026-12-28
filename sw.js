// Opens the app straight from the phone, with or without a connection. A new version is fetched in full
// in the background, and the app starts again with it if it was only just opened. Run tools/stamp.mjs before every release.
const V = '1f37f25a9a', CACHE = 'greeny-' + V, FONTS = 'greeny-fonts';
const FILES = ['style.css', 'app.js', 'planner.js', 'data.js', 'art.js', 'sync.js'].map(f => `${f}?v=${V}`).concat('manifest.webmanifest', 'logo-180.png');
addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), page = await fetch('./', { cache: 'reload' });
  if (!page.ok || !(await page.clone().text()).includes('?v=' + V)) throw new Error('This version is not fully online yet');
  await cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await cache.put('./', page);
  await skipWaiting();
})()));
addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE && k !== FONTS) await caches.delete(k);
  await clients.claim();
})()));
addEventListener('fetch', e => {
  const { request: r } = e, u = new URL(r.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (r.method !== 'GET' || !(u.origin === location.origin || font)) return; // never GitHub's API
  e.respondWith((async () => {
    const hit = await caches.match(r.mode === 'navigate' ? './' : r);
    if (hit) return hit;
    const answer = await fetch(r);
    if (font && (answer.ok || answer.type === 'opaque')) (await caches.open(FONTS)).put(r, answer.clone());
    return answer;
  })());
});
