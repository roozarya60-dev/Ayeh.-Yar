const CACHE_NAME = 'ayehyar-shell-v21';
const CLIP_CACHE = 'ayehyar-clips-v1';
const APP_SHELL = ['./index.html', './app.js', './app.css', './kids.html', './learn.html', './learn-data.js', './ay-learn.js', './manifest.webmanifest', './refresh.css', './ay-plus.css', './ay-plus.js', './ay-more.js', './ay-more.css', './ay-say.js', './ay-kids-sound.js', './ay-entry.js', './ay-colors.css', './learning-audio.js', './learning-clips.js', './fonts/fonts.css', './fonts/amiri-400-arabic.woff2', './fonts/amiri-700-arabic.woff2', './fonts/vazirmatn-arabic.woff2', './fonts/vazirmatn-latin.woff2', './fonts/amiri-400-latin.woff2', './fonts/amiri-700-latin.woff2'];

/* کلیپ‌های واقعی حروف با صدای قاری برای پخش آفلاین */
async function cacheClips() {
  const cache = await caches.open(CLIP_CACHE);
  try {
    for (const listUrl of ['./letters/qari/index.json', './audio/letters/index.json']) {
      try {
        const res = await fetch(listUrl, { cache: 'no-cache' });
        if (!res.ok) continue;
        const list = await res.json();
        if (!Array.isArray(list) || !list.length) continue;
        await Promise.all(list.map((u) => cache.add(u).catch(() => {})));
        await cache.put(listUrl, res.clone()).catch(() => {});
      } catch {}
    }
  } catch {}
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
      .then(cacheClips)
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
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

/* پخش آفلاین کلیپ حروف: اول کش، بعد شبکه */
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!/\/letters\/qari\/[0-9A-F]{4}_[0-9A-F]{4}\.mp3$/.test(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CLIP_CACHE);
    const hit = await cache.match(request, { ignoreVary: true });
    if (hit) return hit;
    try {
      const res = await fetch(request);
      if (res && res.ok) await cache.put(request, res.clone()).catch(() => {});
      return res;
    } catch {
      return hit || Response.error();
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

/* پخش آفلاین فایل‌های audio/letters: اول کش، بعد شبکه */
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!/\/audio\/letters\/[a-z0-9_]+\.mp3$/i.test(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CLIP_CACHE);
    const hit = await cache.match(request, { ignoreVary: true });
    if (hit) return hit;
    try {
      const res = await fetch(request);
      if (res && res.ok) await cache.put(request, res.clone()).catch(() => {});
      return res;
    } catch {
      return (await cache.match(request, { ignoreVary: true })) || Response.error();
    }
  })());
});
