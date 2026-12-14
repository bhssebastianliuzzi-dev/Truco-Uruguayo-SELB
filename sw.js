/* Service worker de Truco Uruguayo: permite usar la app sin conexión.
   Estrategia: primero intenta la red (para tener siempre la última versión)
   y si no hay internet usa la copia guardada.
   Si se agregan archivos nuevos a la app, sumarlos a ARCHIVOS y cambiar CACHE. */
const CACHE = 'truco-v1.4';
const ARCHIVOS = ['./', 'index.html', 'ocr-cartas.js', 'manifest.json', 'icon.png', 'TRUCO.pdf'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(resp => {
        if (resp.ok && new URL(e.request.url).origin === location.origin) {
          const copia = resp.clone();
          // se guarda sin el "?v=..." que agrega el botón del PDF
          const url = new URL(e.request.url); url.search = '';
          caches.open(CACHE).then(c => c.put(url.toString(), copia));
        }
        return resp;
      })
      .catch(() =>
        caches.match(e.request, { ignoreSearch: true })
          .then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined))
      )
  );
});
