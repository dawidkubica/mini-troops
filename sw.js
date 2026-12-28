'use strict';
// Trzyma całą grę na urządzeniu (działa bez internetu) i podmienia ją w całości, gdy na GitHubie jest nowa wersja.
const WERSJA = '__WERSJA__';
const GRA = 'minitroops-gra-' + WERSJA, SIEC = 'minitroops-siec-1';
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
// Każdy nowy plik gry trzeba dopisać tutaj (GitHub sprawdza to przed wydaniem).
const PLIKI = [
  './', 'index.html', 'gra.css', 'manifest.webmanifest',
  'js/dane.js', 'js/dzwiek.js', 'js/fizyka.js', 'js/swiat.js', 'js/swiatla.js', 'js/sklep.js', 'js/wulkan.js', 'js/osiedle.js',
  'js/malpigaj.js', 'js/jezioro.js', 'js/basn.js', 'js/dron.js', 'js/mozg.js', 'js/sprzet.js', 'js/sieci.js', 'js/ratunek.js', 'js/tryby.js', 'js/zolnierz.js', 'js/gra.js',
  'js/instalacja.js', 'js/grafika.js', 'js/muzyka.js', 'js/ustawienia.js', 'js/pad.js', 'muzyka/lista.js', 'ikony/ikona-192.png', 'ikony/ikona-512.png', 'ikony/apple-180.png'
];

self.addEventListener('install', e => e.waitUntil((async () => {
  const gra = await caches.open(GRA), siec = await caches.open(SIEC);
  await gra.addAll(PLIKI.map(p => new Request(p, { cache: 'reload' })));
  if (!await siec.match(THREE_URL)) await siec.add(new Request(THREE_URL, { mode: 'cors' }));
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('minitroops-') && n !== GRA && n !== SIEC) await caches.delete(n);
  await self.clients.claim();
})()));

self.addEventListener('message', e => { if (e.data === 'aktualizuj') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    e.respondWith(caches.open(GRA).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
  } else if (u.href === THREE_URL || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(SIEC), jest = await c.match(e.request);
      if (jest) return jest;
      const r = await fetch(e.request);
      if (r.ok || r.type === 'opaque') e.waitUntil(c.put(e.request, r.clone()));
      return r;
    })());
  }
});
