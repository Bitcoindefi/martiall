// Service worker: app offline-first; el detector de postura se guarda tras el primer uso.
const V = 'martiall-v81';
const SHELL = ['./', './index.html', './app.js', './coach.js', './moves.js', './track.js', './fx.js', './voice.js', './scenes.js', './moves2.js', './duo.js', './social.js', './studio.js', './run.js', './clase.js', './coach3d.js', './arena3d.js', './stage3d.js', './fotos.js', './bolsa3d.js', './impacto3d.js', './pelea.js', './pelea-motor.js', './pelea-gestos.js', './cinturones.js', './cinturon.js', './comic3d.js', './gallos.js', './sfx.js', './instalar.js', './pantalla.js', './config.js', './manifest.webmanifest', './icons/kai.jpg', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'martiall-videos').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/\/(videos|ring)\//.test(u.pathname)) return;   // los videos van directo a la red (rangos de bytes, sin guardar)
  if (u.origin === location.origin && u.pathname.startsWith('/api/')) return;   // el certificado de cinturón se pide siempre a la red
  const ext = ['cdn.jsdelivr.net', 'storage.googleapis.com', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(u.host);
  if (u.origin === location.origin) {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
  } else if (ext) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V).then(x => x.put(e.request, c)); } return res; })));
  }
});
