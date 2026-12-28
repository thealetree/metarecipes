// Keeps a copy of the site so it opens without a connection. The build fills in the two values below.
const VERSION = '__VERSION__', FILES = __FILES__, CACHE = `metarecipes-${VERSION}`;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('metarecipes-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  // The page itself comes from the network when there is one, so a new version shows up at once. Everything else is named by its contents.
  if (q.mode === 'navigate') e.respondWith(fetch(q).then(r => (r.ok ? r : Promise.reject())).catch(async () => (await caches.match('./', { cacheName: CACHE, ignoreVary: true })) ?? Response.error()));
  else e.respondWith(caches.match(q, { cacheName: CACHE, ignoreVary: true }).then(r => r ?? fetch(q)));
});
