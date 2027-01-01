'use strict';
// Trzyma całą grę na urządzeniu (działa bez internetu) i podmienia ją w całości, gdy na GitHubie jest nowa wersja.
const WERSJA = '__WERSJA__';
const GRA = 'minitroops-gra-' + WERSJA, SIEC = 'minitroops-siec-1', MUZYKA = 'minitroops-muzyka-1';
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
// Każdy nowy plik gry trzeba dopisać tutaj (GitHub sprawdza to przed wydaniem).
const PLIKI = [
  './', 'index.html', 'gra.css', 'manifest.webmanifest',
  'js/dane.js', 'js/dzwiek.js', 'js/fizyka.js', 'js/swiat.js', 'js/swiatla.js', 'js/sklep.js', 'js/wulkan.js', 'js/osiedle.js',
  'js/malpigaj.js', 'js/jezioro.js', 'js/basn.js', 'js/forteca.js', 'js/dywan.js', 'js/wanna.js', 'js/ogrod.js', 'js/lozko.js', 'js/dron.js', 'js/mozg.js', 'js/sprzet.js', 'js/lina.js', 'js/pogoda.js', 'js/akcje.js', 'js/sieci.js', 'js/ratunek.js', 'js/posterunek.js', 'js/diament.js', 'js/listonosz-mapy.js', 'js/listonosz.js', 'js/ciasto.js', 'js/motyle.js', 'js/laka.js', 'js/atlas.js', 'js/farbka-mapy.js', 'js/farba.js', 'js/farbka.js', 'js/porzadek.js', 'js/tryby.js', 'js/zolnierz.js', 'js/gra.js',
  'js/instalacja.js', 'js/procgeo.js', 'js/pbr.js', 'js/niebo.js', 'js/czastki.js', 'js/grafika.js', 'js/muzyka.js', 'js/ustawienia.js', 'js/pad.js', 'muzyka/lista.js', 'ikony/ikona-192.png', 'ikony/ikona-512.png', 'ikony/apple-180.png'
];

self.addEventListener('install', e => e.waitUntil((async () => {
  const gra = await caches.open(GRA), siec = await caches.open(SIEC);
  await gra.addAll(PLIKI.map(p => new Request(p, { cache: 'reload' })));
  if (!await siec.match(THREE_URL)) await siec.add(new Request(THREE_URL, { mode: 'cors' }));
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('minitroops-') && n !== GRA && n !== SIEC && n !== MUZYKA) await caches.delete(n);
  await sprawdzMuzyke().catch(() => {});
  await self.clients.claim();
})()));

// Muzyka zapisuje się przy pierwszym odtworzeniu i zostaje między wersjami; podmieniony plik (o innym rozmiarze) pobierze się na nowo.
async function sprawdzMuzyke() {
  const c = await caches.open(MUZYKA);
  for (const k of await c.keys()) { const r = await fetch(k.url, { method: 'HEAD', cache: 'no-store' }).catch(() => null); if (r && (!r.ok || +r.headers.get('content-length') !== (await (await c.match(k)).blob()).size)) await c.delete(k); }
}
async function muzyka(e, u) {
  const c = await caches.open(MUZYKA); let r = await c.match(u.pathname);
  if (!r) { r = await fetch(u.pathname); if (r.status !== 200) return r; e.waitUntil(c.put(u.pathname, r.clone()).catch(() => {})); }
  const z = /^bytes=(\d+)-(\d*)$/.exec(e.request.headers.get('range') || ''); if (!z) return r;
  const b = await r.arrayBuffer(), od = +z[1], do_ = Math.min(z[2] ? +z[2] : Infinity, b.byteLength - 1);      // odtwarzacz prosi o kawałki pliku
  if (od > do_) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + b.byteLength } });
  return new Response(b.slice(od, do_ + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': do_ - od + 1, 'Content-Range': `bytes ${od}-${do_}/${b.byteLength}` } });
}

self.addEventListener('message', e => { if (e.data === 'aktualizuj') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin && u.pathname.endsWith('.mp3')) e.respondWith(muzyka(e, u));
  else if (u.origin === location.origin) {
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
