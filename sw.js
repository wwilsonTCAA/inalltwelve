/* In All Twelve service worker (docs/FEATURE-ROADMAP.md item 3, installable app).
   Small on purpose: it makes the site installable and shows /offline.html instead of the browser's error page
   when there is no connection. It never stores pages, logins, /api/ or /admin/ answers, so nothing private sits in
   a cache. Full offline use (map, sounds, saved charts) is roadmap item 13 and builds on this file.
   Bump VERSION when the offline page or its files change; old caches are deleted on the next visit. */
const VERSION = 'ia12-v1';
const OFFLINE = '/offline.html';
const KEEP = [OFFLINE, '/favicon.svg?v=5', '/assets/icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(KEEP)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  /* pages always come from the network (logins, admin and fresh deploys stay right); offline, show the offline page */
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }
  /* the offline page's own files */
  if (KEEP.includes(url.pathname + url.search)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req)));
  }
});
