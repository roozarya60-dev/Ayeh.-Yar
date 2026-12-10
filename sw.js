const CACHE_NAME = 'ayehyar-shell-v17';
const APP_SHELL = ['./index.html', './app.js', './app.css', './kids.html', './learn.html', './learn-data.js', './ay-learn.js', './manifest.webmanifest', './refresh.css', './ay-plus.css', './ay-plus.js', './ay-more.js', './ay-more.css', './ay-say.js', './ay-kids-sound.js', './ay-entry.js', './ay-colors.css', './learning-audio.js', './learning-clips.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ayehyar-shell-') && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || request.headers.has('range') || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  const shell = APP_SHELL.find((path) => new URL(path, self.registration.scope).pathname === url.pathname);
  if (!shell && request.mode !== 'navigate') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request, { cache: 'no-cache' });
      if (response.ok && shell) await cache.put(shell, response.clone()).catch(() => {});
      return response;
    } catch {
      const fallback = shell || (url.href === self.registration.scope ? './index.html' : null);
      return (fallback && await cache.match(fallback)) || Response.error();
    }
  })());
});

const OFFLINE_CACHE = 'ayehyar-offline-v1';
const OFFLINE_HOSTS = ['everyayah.com', 'audio.qurancdn.com', 'api.alquran.cloud', 'api.quran.com', 'cdn.jsdelivr.net'];
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) return;
  if (!OFFLINE_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith('.' + h))) return;
  event.respondWith((async () => {
    const cache = await caches.open(OFFLINE_CACHE);
    const hit = await cache.match(request);
    if (hit) return hit;
    try {
      const res = await fetch(request);
      if (res && (res.ok || res.type === 'opaque')) await cache.put(request, res.clone()).catch(() => {});
      return res;
    } catch {
      return hit || Response.error();
    }
  })());
});
