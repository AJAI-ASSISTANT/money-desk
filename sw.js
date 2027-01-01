const C = 'md-v90';
const PICS = ["pic-fe675e4358ed.jpg", "pic-faeebb9f2a9d.png", "pic-b2f9b7ba9451.webp"];   // build.py fills this: pictures named by their contents, so one that is kept is never out of date
const P = 'md-pics', isPic = u => /\/pic-[0-9a-f]{12}\.\w+$/.test(u.pathname);
const keepPics = () => caches.open(P).then(c => Promise.all(PICS.map(n => c.match(n).then(m => m || c.add(n))))).catch(() => {});   // a picture that fails never stops an update
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'])).then(keepPics)); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== P).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (isPic(u)) { e.respondWith(caches.open(P).then(c => c.match(e.request).then(m => m || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return; }
  const net = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request, { cache: 'no-cache' });
  e.respondWith(net.then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then(m => m || caches.match('index.html')))); });
// Phone alerts for Messages: the push carries no text, so the alert says only that a message is waiting.
self.addEventListener('push', e => e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
  if (cs.some(c => c.visibilityState === 'visible')) return;   // the page is on screen: its own banner shows it
  return self.registration.showNotification('Money Desk', { body: 'New message. Tap to open Messages.', tag: 'md-msg', renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', data: { url: './#messages' } });
})));
self.addEventListener('notificationclick', e => { e.notification.close(); const url = new URL((e.notification.data || {}).url || './#messages', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { const c = cs.find(x => x.url.startsWith(self.registration.scope));
    if (c) return c.focus().then(w => (w || c).navigate ? (w || c).navigate(url) : null).catch(() => self.clients.openWindow(url)); return self.clients.openWindow(url); })); });
