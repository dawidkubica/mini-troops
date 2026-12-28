// Faktury PBR liczone przy starcie: z jednej mapy wysokości powstają normalne, szorstkość, metaliczność i zacienienie.
// Barwy (map) są w sRGB, wszystkie pozostałe mapy to zwykłe liczby, więc zostają bez przestrzeni barw.
const Pbr = (() => {
  const gotowe = {}, mats = {}, podmiany = {};
  // rodzaje: wysokość 0..1, szorstkość, metaliczność i odcień w punkcie; f(x, y, okres) to szum powtarzający się na brzegach
  const RODZAJE = {
    kamien:  { n: 256, sila: 2.4, h: (f, x, y) => f(x, y, 5) * .55 + f(x, y, 13) * .3 + f(x, y, 37) * .15, r: h => .95 - h * .28, m: () => 0, k: h => .72 + h * .42 },
    plastik: { n: 256, sila: .4, h: (f, x, y) => .5 + (f(x, y, 60) - .5) * .3, r: (h, p) => .78 + p * .55, m: () => 0, k: () => 1 },
    tynk:    { n: 256, sila: 1.2, ao: .5, h: (f, x, y) => f(x, y, 24) * .6 + f(x, y, 64) * .4, r: (h, p) => .84 + h * .26 + (p - .5) * .2, m: () => 0, k: h => .94 + h * .1 },
    metal:   { n: 256, sila: .7, h: (f, x, y) => .5 + (f(x * .12, y, 64) - .5) * .5, r: (h, p) => .3 + h * .2 + p * .15, m: () => 1, k: () => 1 },
  };
  function oblicz(rodzaj) {
    const R = RODZAJE[rodzaj], n = R.n, los = Geo.los(rodzaj.length * 977 + rodzaj.charCodeAt(1)), T = new Float32Array(4096).map(() => los()), w = t => t * t * (3 - 2 * t);
    const f = (x, y, o) => { x = (x % 1 + 1) % 1 * o; y = (y % 1 + 1) % 1 * o; const i = x | 0, j = y | 0, a = w(x - i), b = w(y - j), g = (p, q) => T[(p % o + (q % o) * 67 + o * 31) & 4095]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
    const H = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = R.h(f, x / n, y / n); const at = (x, y) => H[((y + n) % n) * n + (x + n) % n], D = { H, normal: new Uint8Array(n * n * 4), orm: new Uint8Array(n * n * 4), kolor: new Uint8Array(n * n * 4), paczka: new Uint8Array(n * n * 4), n };
    const b8 = v => Math.max(0, Math.min(255, v * 255));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, h = at(x, y), dx = (at(x - 1, y) - at(x + 1, y)) * R.sila, dy = (at(x, y - 1) - at(x, y + 1)) * R.sila, l = Math.hypot(dx, dy, 1), sr = (at(x - 3, y) + at(x + 3, y) + at(x, y - 3) + at(x, y + 3) + at(x - 2, y - 2) + at(x + 2, y + 2)) / 6, ao = Math.min(1, 1 - Math.max(0, sr - h) * (R.ao || 2.2)), p = f(x / n, y / n, 4), r = R.r(h, p), m = R.m(h), k = R.k(h);
      D.normal.set([b8(dx / l * .5 + .5), b8(dy / l * .5 + .5), b8(1 / l * .5 + .5), 255], i); D.orm.set([b8(ao), b8(r), b8(m), 255], i); D.kolor.set([b8(k), b8(k), b8(k), 255], i); D.paczka.set([b8(h), b8(r / 1.4), b8(ao), b8(m)], i); }
    return D;
  }
  function tekstura(D, n, barwa) { const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = barwa ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; }
  const dane = r => gotowe[r] || (gotowe[r] = oblicz(r));
  return {
    RODZAJE,
    // komplet map dla materiału z UV; aoMap, roughnessMap i metalnessMap to jeden obrazek (kanały R, G, B)
    zestaw(rodzaj) { const d = dane(rodzaj); if (!d.zestaw) { const orm = tekstura(d.orm, d.n); d.zestaw = { map: tekstura(d.kolor, d.n, true), normalMap: tekstura(d.normal, d.n), roughnessMap: orm, metalnessMap: orm, aoMap: orm }; } return { ...d.zestaw, ...podmiany[rodzaj] }; },
    // przy mapach mnożniki muszą wynosić 1, bo inaczej mapa byłaby osłabiana drugi raz
    material(rodzaj, o = {}) { const k = rodzaj + (o.color || ''); return mats[k] || (mats[k] = mat({ ...this.zestaw(rodzaj), roughness: 1, metalness: 1, aoMapIntensity: 1, ...o }, .8)); },
    // wysokość, szorstkość, zacienienie i metal w jednym obrazku, do faktur nakładanych z trzech stron
    paczka(rodzaj) { const d = dane(rodzaj); return d.p || (d.p = tekstura(d.paczka, d.n)); },
    // miejsce na gotowe pliki, np. skompresowane KTX2/Basis wczytane przez KTX2Loader: Pbr.podmien('kamien', { map, normalMap })
    podmien(rodzaj, mapy) { podmiany[rodzaj] = mapy; for (const k in mats) if (k.startsWith(rodzaj)) { Object.assign(mats[k], mapy); mats[k].needsUpdate = true; } },
  };
})();
