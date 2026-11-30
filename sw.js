const CACHE = 'smart-aira-shell-v3';
const SHELL = ['/', '/index.html', '/manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return; // never touch POST (API calls)
  // Never cache anything dynamic: functions, the big bank-soal file, or any Supabase/Gemini traffic.
  if (url.pathname.startsWith('/.netlify/functions/') || url.pathname.endsWith('.json.gz')) return;
  // App shell: cache-first, falling back to network, so the page still opens offline/on a bad connection.
  if (SHELL.includes(url.pathname) || url.origin === self.location.origin) {
    e.respondWith(
      caches.match(e.request).then(cached => cached || fetch(e.request).then(res => {
        const copy = res.clone();
        if (res.ok) caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      }).catch(() => cached))
    );
  }
});
