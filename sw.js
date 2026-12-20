const C = 'bebe-202612202031';
const ARQ = ['./', 'index.html', 'app.js', 'config.js', 'marcos.js', 'manifest.webmanifest', 'icone.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(ARQ))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Rede primeiro (para receber atualizações); sem internet, usa a cópia guardada.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && u.hostname !== 'www.gstatic.com')) return;
  e.respondWith(fetch(e.request).then(r => { const copia = r.clone(); caches.open(C).then(c => c.put(e.request, copia)); return r; })
    .catch(() => caches.match(e.request)));
});
