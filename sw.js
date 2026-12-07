// Offline support: the app is one HTML file, so caching it (plus fonts and
// the PDF reader once used) lets VaniType open with no connection. Pages are
// network-first so a new version shows up as soon as there is a connection.
const CACHE = 'vanitype-v3-1';
const CORE = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];
const SHARED = /^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)$/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const keep = (req, res) => { if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone())); return res; };

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (!same && !SHARED.test(url.hostname)) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => keep('./', res)).catch(() => caches.match('./')));
    return;
  }
  // everything else: answer from the cache at once, refresh it in the background
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((res) => keep(req, res)).catch(() => hit);
    return hit || net;
  }));
});
