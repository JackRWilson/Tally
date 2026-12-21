/* Tally phone app: works offline. Pages and assets come from the network when the
   site can be reached (so updates show up at once) and from the cache when it can't.
   Sync calls (/api/) always go to the network: sync.js handles being offline. */
const CACHE = 'tally-mobile-v10';
const SHELL = ['mobile.html', 'assets/mobile.css', 'assets/mobile.js', 'assets/core.js', 'assets/sync.js', 'assets/buddy-acts.js', 'assets/buddy.js', 'assets/tour.js', 'assets/rich.js', 'assets/rich.css',
  'assets/vendor/supabase.js', 'assets/cloud.js',
  'assets/mobile.webmanifest', 'assets/icon-180.png', 'assets/tally-logo.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  // Wait up to 3s for the PC; after that use the saved copy if there is one.
  const net = fetch(e.request, { cache: 'no-store' }).then((res) => {
    if (res.ok && !url.search) { // (an address with something after the ? may be a sign-in coming back)
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  });
  const cached = () => caches.match(e.request, { ignoreSearch: true });
  const slow = new Promise((r) => setTimeout(r, 3000)).then(cached).then((hit) => hit || net);
  e.respondWith(Promise.race([net, slow]).catch(() => cached().then((hit) => hit || Response.error())));
});
