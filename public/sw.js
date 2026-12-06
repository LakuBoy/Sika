// Sika service worker: lets the app open without signal.
// It keeps the app's own files and the pages the visitor has opened. It never keeps /api answers,
// sign-in pages, the admin page or map pictures. Saved areas are kept by the page itself (lib/offline.ts).
const APP = 'sika-app-v1';
const NEVER = /^\/(api|admin|signin)(\/|$)/;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP).then((c) => c.add('/')).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('sika-app-') && k !== APP).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Files with a hash in the name never change, so the saved copy is always right.
async function files(request) {
  const cache = await caches.open(APP);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

// Pages: the network first, so changes show, and the saved copy when there is no signal (or a very slow one).
async function page(request) {
  const url = new URL(request.url);
  const key = new Request(url.origin + url.pathname); // the same page with another ?query is one copy
  const cache = await caches.open(APP);
  const saved = await cache.match(key);
  try {
    const res = await fetch(request, saved ? { signal: AbortSignal.timeout(6000) } : undefined);
    if (res.ok && !res.redirected && (res.headers.get('content-type') || '').includes('text/html')) cache.put(key, res.clone());
    return res;
  } catch (error) {
    return saved || (await cache.match('/')) || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || NEVER.test(url.pathname)) return;
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(files(request));
  } else if (request.mode === 'navigate') {
    event.respondWith(page(request));
  }
});
