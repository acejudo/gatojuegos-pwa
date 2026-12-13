// Sube el número de versión cada vez que cambies algún archivo publicado
const CACHE = 'gatojuegos-v2';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './baloo2-latin.woff2',
  './iconos/adivinanzas.svg', './capturas/adivinanzas.webp', './iconos/adivina.svg', './capturas/adivina.webp', './iconos/arquero.svg', './capturas/arquero.webp', './iconos/conquista.svg', './capturas/conquista.webp', './iconos/cuadritos.svg', './capturas/cuadritos.webp', './iconos/encaja.svg', './capturas/encaja.webp', './iconos/parejas.svg', './capturas/parejas.webp', './iconos/sudoku.svg', './capturas/sudoku.webp', './iconos/trasvase.svg', './capturas/trasvase.webp', './iconos/volteo.svg', './capturas/volteo.webp'];
// Gatojuegos vive en la raíz del sitio y los juegos debajo (/<repo>/), cada uno con su service worker.
// Este solo responde a sus propios archivos: cualquier otra petición sigue su camino sin tocarla.
const OWN = new Set(FILES.map(f => new URL(f, self.registration.scope.replace(/index\.html$/, '')).pathname));
self.addEventListener('install', e => {
  // cache:'reload' salta la caché HTTP del navegador (GitHub Pages usa max-age=600),
  // para que una versión nueva no guarde archivos antiguos.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Solo borra versiones antiguas de Gatojuegos: el almacén de cachés lo comparten todos los juegos del sitio.
  const PREFIX = CACHE.replace(/v\d+$/, '');
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || !OWN.has(u.pathname)) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
