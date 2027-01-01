// Tryb „Listonosz”: na mapie pojawiają się paczki, a drużyny ścigają się, która szybciej zaniesie je do skrzynki.
// Trafiony nie odpada: gubi paczki, na chwilę siada oszołomiony (w sieciach zaplątany) i zaraz gra dalej.
// Miejsca paczek i okienek na poszczególnych mapach są w listonosz-mapy.js, pełny opis zasad w docs/listonosz.md.

// wartosc: ile punktów daje paczka   zwykle: ile zwykłych paczek jest naraz (połowa po każdej stronie mapy); priorytetowa jest zawsze jedna
// wraca: po ilu sekundach od doręczenia pojawia się następna   zapowiedz: ile sekund wcześniej widać, gdzie spadnie
// lezy: po ilu sekundach upuszczona paczka wraca na pocztę   czeka: po ilu sekundach nietknięta przenosi się gdzie indziej
// plecak: ile paczek można nieść   tempo: o ile wolniej biegnie się z każdą paczką, najwolniej: dolna granica   zasieg: z jak daleka się podnosi
// strefa: promień strefy zrzutu, wrzut: co ile sekund wpada do skrzynki jedna paczka
// okienko: wspólny punkt odbioru: po ilu sekundach meczu się otwiera, jak długo działa i jak długa jest przerwa
// upadek: od jakiej prędkości spadania (17,5 m/s to około 5,5 metra) gubi się wszystkie paczki   gubi: po ilu punktach trafień kurier gubi jedną paczkę
// wiaz: min, minK: po ilu sekundach można wstać samemu (Q) i z pomocą kolegi (E), bot: kiedy bot wstaje sam, ochrona: ile sekund potem nikt go nie trafi; szybko: to samo podczas Wielkiej ewakuacji
// podanie: zasieg i kat (radiany od celownika), predkosc lotu, rozped: na ile sekund i ile razy szybciej biegną obaj po udanym podaniu, przerwa: kiedy ta sama paczka może znowu dać rozpęd
//   rzut: prędkość rzutu bez adresata   wiatr: część zasięgu, która zostaje w przeciągu, znos: przyspieszenie, z jakim wiatr znosi rzut, czasza: z jakim znosi spadochron
// bot: po ilu sekundach przy paczce ją podnosi   krok: o ile metrów bliżej skrzynki musi być kolega, żeby bot mu podał
const LISTONOSZ = {
  czas: 180, cel: 15, wartosc: { zwykla: 1, priorytet: 2 }, zwykle: 2, wraca: { zwykla: 5, priorytet: 16 }, zapowiedz: 3, lezy: 20, czeka: 40,
  plecak: 3, tempo: { zwykla: .06, priorytet: .12 }, najwolniej: .76, zasieg: 2, strefa: 2.7, wrzut: .35,
  okienko: { pierwsze: 30, trwa: 30, przerwa: 25 }, upadek: 17.5, gubi: 45, odrzut: 7,
  wiaz: { min: 2.5, minK: .6, ochrona: 2.5, tempo: .2, zasieg: 2.8, bot: [2.6, 3.6] }, szybko: { min: .6, minK: .15, ochrona: 2.5, tempo: .2, zasieg: 2.8, bot: [.6, 1.1] },
  podanie: { zasieg: 22, kat: .42, predkosc: 21, rozped: 4, tempo: 1.2, przerwa: 6, rzut: 17, wiatr: .6, znos: 9, czasza: 7 },
  bot: { latwy: .9, normalny: .45, trudny: .2, krok: 7, goni: 26 },
  akcje: {
    start: [14, 24], koncowka: 12,
    przeciag: { waga: 3, czas: 25, zapowiedz: 'Wiatr znosi spadochrony i rzucone paczki' },
    dymy: { waga: 2, czas: 25, wisi: [4, 12], zapowiedz: 'Chmury zasłonią drogę kurierom' },
    ulewa: { waga: 2, czas: 35, wzbiera: 12, schnie: 15, zapowiedz: 'W kałużach ślizgasz się dalej, a paczki pływają', zapowiedzL: 'W kałużach ślizgasz się dalej, a paczki pływają' },
    ewakuacja: { waga: 2, czas: 25 },
    goracy: { waga: 3, czas: 35 },
    awaria: { waga: 1, czas: 25, zapowiedz: 'Będzie ciemno, a paczki świecą' },
    ksiezyc: { waga: 1, czas: 25, zapowiedz: 'Wyższe skoki i łagodne lądowania', zapowiedzW: 'Wyższe skoki i łagodne lądowania' },
  },
};
const pNazwa = n => n + ' ' + (n === 1 ? 'paczka' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'paczki' : 'paczek');

const Listonosz = {
  K: [], mapa: null, okno: null, skala: 1, licznik: {}, h: null,
  // h: { soldiers, score, me(), gracz(s), zegar(), poziom(), toast(t, ile), kamera(): { o, d } }
  build(h) {
    this.h = h; const L = LISTONOSZ, put = (fn, m = M.plastic) => { const q = new Merge(); fn(q); return q.mesh(m); };
    // słup światła: zwykłe mieszanie i zanikanie ku górze, więc nie prześwietla obrazu w słońcu ani po ACES
    const slup = (w, r) => { const g = new THREE.CylinderGeometry(r * .55, r, w, 14, 6, true); g.translate(0, w / 2, 0); const p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = 1 - p.getY(i) / w; c.push(1, 1, 1, k * k * .9 + .1 * k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); return g; };
    const blask = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, ...o });
    this.K = Array.from({ length: 1 + L.zwykle }, (_, i) => {
      const pr = !i, g = new THREE.Group(), cialo = put(q => {
        const k = pr ? '#ffd23f' : ['#d9a066', '#e8b67c', '#cf9458', '#e0aa70'][i - 1], w = pr ? '#ff4a5e' : ['#35a7e8', '#ff6fb5', '#8f6bff', '#2fbf9b'][i - 1];
        q.add(rbox(1.05, .78, .86, .07), k, xf(0, .39, 0)); q.add(rbox(1.08, .81, .2, .04), w, xf(0, .39, 0)); if (pr) q.add(rbox(.2, .81, .89, .04), w, xf(0, .39, 0));
        for (const s of [-1, 1]) { q.add(G.sph, w, xf(s * .19, .9, 0, 0, 0, s * .55, .22, .13, .11)); } q.add(G.sphL, w, xf(0, .84, 0, 0, 0, 0, .1)); q.add(rbox(.3, .22, .02, .01), '#ffffff', xf(-.3, .5, -.44)); q.add(rbox(.13, .15, .02, .01), '#ff5a5f', xf(.34, .56, -.44));
      }); g.add(cialo); g.visible = false; scene.add(g); Graf.ruchomy(g);
      const s = new THREE.Mesh(slup(pr ? 17 : 12, pr ? .62 : .42), blask({ color: pr ? '#ffc21f' : '#fff3c4', vertexColors: true, side: THREE.DoubleSide, opacity: pr ? .5 : .38 })), o = new THREE.Mesh(new THREE.TorusGeometry(.86, .06, 8, 30).rotateX(Math.PI / 2), blask({ color: pr ? '#ffc21f' : '#ffffff', opacity: .9 })), a = new THREE.Mesh(G.sph, blask({ color: '#ffffff', opacity: .22 }));
      s.visible = o.visible = a.visible = false; s.renderOrder = o.renderOrder = 4; a.scale.setScalar(.72); a.position.y = .4; g.add(a); scene.add(s, o); return { nr: i, typ: pr ? 'priorytet' : 'zwykla', strona: pr ? -1 : i % 2, g, slup: s, kolo: o, aura: a, p: V3(), stan: 'brak', t: 0, f: rnd(6) };
    });
    // skrzynki drużyn: okrągły daszek, szczelina na listy i chorągiewka, która podnosi się, gdy niesie ktoś paczkę
    const choragiewka = c => { const f = new THREE.Group(); f.add(put(q => { q.add(rbox(.09, .95, .09, .03), '#fffaf0', xf(0, .42, 0)); q.add(rbox(.08, .36, .52, .04), c, xf(0, .74, .24)); q.add(G.sphL, '#ffd23f', xf(0, .92, 0, 0, 0, 0, .09)); })); return f; };
    this.skrzynki = [0, 1].map(t => {
      const c = TEAMS[t], g = new THREE.Group(), f = choragiewka(t ? '#ffd23f' : '#ff4a5e');
      g.add(put(q => { q.add(G.cyl, '#8a5a34', xf(0, .55, 0, 0, 0, 0, .17, 1.1, .17)); q.add(G.cyl, c.dark, xf(0, .07, 0, 0, 0, 0, .5, .14, .5)); q.add(rbox(1.15, .8, 1.6, .08), c.body, xf(0, 1.45, 0)); q.add(new THREE.CylinderGeometry(.575, .575, 1.6, 26, 1, false).rotateX(Math.PI / 2), c.body, xf(0, 1.83, 0)); q.add(new THREE.CylinderGeometry(.6, .6, .14, 26).rotateX(Math.PI / 2), c.light, xf(0, 1.83, .78)); q.add(rbox(1.2, .8, .14, .05), c.light, xf(0, 1.45, .78)); q.add(rbox(.72, .12, .1, .04), '#39405a', xf(0, 1.78, .84)); q.add(rbox(.5, .34, .05, .02), '#ffffff', xf(0, 1.38, .87)); q.add(limb([-.24, 1.53, .9], [0, 1.37, .9], .018), c.dark); q.add(limb([.24, 1.53, .9], [0, 1.37, .9], .018), c.dark); }));
      f.position.set(.66, 1.5, -.1); g.add(f); g.visible = false; scene.add(g); return { g, f, k: 0 };
    });
    // okienko pocztowe: budka z daszkiem w paski; przyjmuje paczki obu drużyn
    { const g = new THREE.Group(), f = choragiewka('#35a7e8'); g.add(put(q => { q.add(rbox(2.6, 1.15, 1.7, .1), '#35a7e8', xf(0, .6, 0)); q.add(rbox(2.9, .16, 2, .06), '#fffaf0', xf(0, 1.22, 0)); for (const x of [-1.15, 1.15]) for (const z of [-.7, .7]) q.add(G.cyl, '#fffaf0', xf(x, 1.95, z, 0, 0, 0, .09, 1.5, .09)); for (let i = 0; i < 6; i++) q.add(rbox(.5, .14, 2.3, .05), i % 2 ? '#ffffff' : '#ff5a5f', xf(-1.25 + i * .5, 2.75, 0, .1, 0, 0)); q.add(rbox(.9, .6, .7, .06), '#d9a066', xf(-.55, 1.58, -.2)); q.add(rbox(.6, .42, .6, .06), '#ffd23f', xf(.5, 1.5, -.2)); }));
      const n = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .72), new THREE.MeshBasicMaterial({ map: tex(256, 80, x => { x.fillStyle = '#ffd23f'; x.fillRect(0, 0, 256, 80); x.strokeStyle = '#1d2b53'; x.lineWidth = 8; x.strokeRect(4, 4, 248, 72); x.font = '52px "Lilita One","Titan One",sans-serif'; x.textAlign = 'center'; x.fillStyle = '#1d2b53'; x.fillText('POCZTA', 128, 59); }) })); n.position.set(0, .62, .87); g.add(n); const n2 = n.clone(); n2.position.z = -.87; n2.rotation.y = Math.PI; g.add(n2); f.position.set(1.45, 1.9, 0); g.add(f); g.visible = false; scene.add(g); this.budka = { g, f, k: 0 }; }
    this.krag = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 8, 48).rotateX(Math.PI / 2), blask({ color: '#35c4ff', opacity: .9 })); this.krag.visible = false; scene.add(this.krag);
    this.slupB = new THREE.Mesh(slup(16, .9), blask({ color: '#35c4ff', vertexColors: true, side: THREE.DoubleSide, opacity: .42 })); this.slupB.visible = false; scene.add(this.slupB);
    // gwiazdki nad głową oszołomionego
    this.gwiazdki = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.13), new THREE.MeshBasicMaterial({ color: '#ffd23f', fog: false }), 40); this.gwiazdki.count = 0; this.gwiazdki.frustumCulled = false; this.gwiazdki.visible = false; scene.add(this.gwiazdki);
  },

  // obraz na karcie trybu w menu: skrzynka i stos paczek
  scenaKarty() {
    const g = new THREE.Group(), s = this.skrzynki[0].g.clone(); s.visible = true; s.position.set(-1.05, -.95, -.2); s.rotation.y = .55; s.scale.setScalar(.72); s.children[1].rotation.x = 0; g.add(s);
    for (const [x, y, z, a, i] of [[.3, -.95, .2, .3, 1], [1.2, -.95, -.1, -.4, 2], [.75, -.33, .05, .15, 0]]) { const p = this.K[i].g.clone(); p.visible = true; p.children[1].visible = false; p.position.set(x, y, z); p.rotation.y = a; p.scale.setScalar(.8); g.add(p); } return g;
  },

  // ---------- miejsca na mapie ----------
  // wysokość, na której stoi się w tym punkcie (także na moście)
  wys(x, z) { let y1 = 0; if (cur.graph) { let b = 1e9; for (const n of cur.graph.nodes) { const d = Math.hypot((n.lx ?? n.x) - x, (n.lz ?? n.z) - z); if (d < b) { b = d; y1 = n.y; } } } const y0 = cur.graph ? y1 : cur.navY ? poziomNav(x, z) : Math.max(0, groundY(x, z)), d0 = cur.graph || cur.navY ? y0 : groundY(x, z), q = rayWorld(V3(x, y0 + 2.3, z), V3(0, -1, 0), 6); return q.col ? Math.max(d0, y0 + 2.3 - q.t) : d0; },
  // czy boty dojdą dokładnie tutaj (także na most, pod którym jest rzeka)
  dojdzie(p) { if (cur.graph) return false; if (!cur.osiag) Ratunek.zasiegBotow(); const k = toJ(p.z) * NX + toI(p.x); return !!cur.osiag[k] && !grid[k] && Math.abs(this.wys(p.x, p.z) - p.y) < .7; },
  // powierzchnia wody w tym punkcie albo null; waterZone z opisu mapy
  woda(x, z) { const d = depthAt(x, z); if (d <= .05) return null; const y = (World.terrain && World.level != null ? World.level : -.12) + przybor; return rayWorld(V3(x, y + 2, z), V3(0, -1, 0), 1.9).col ? null : y; },
  // wszystkie pola opisu mapy; czego nie ma w listonosz-mapy.js, to liczy się z samej mapy
  opis() {
    if (cur.listonosz) return cur.listonosz; const D = LISTONOSZ_MAPY[cur.id] || {}, B = Tryb.spots().base, W = D.parcelSpawns ? null : this.wyznacz(), dorob = p => ({ ...p, y: p.y ?? this.wys(p.x, p.z) });
    if (!cur.osiag) Ratunek.zasiegBotow();
    return cur.listonosz = {
      footprintScale: D.footprintScale || 1, parcelSpawns: (D.parcelSpawns || W.parcelSpawns).map(dorob),
      dropOffZones: { green: B[0], orange: B[1], neutral: ((D.dropOffZones || W && W.dropOffZones).neutral).map(dorob) },
      waterZone: (x, z) => this.woda(x, z), puddleZones: (x, z) => Pogoda.lustro(x, z), catapults: cols.filter(c => c.bounce || c.net),
    };
  },
  // szuka miejsc: priorytety i okienka w połowie drogi między bazami, zwykłe paczki po równo bliżej jednej i drugiej
  wyznacz() {
    const B = Tryb.spots().base, kat = cols.filter(c => c.bounce || c.net), C = [];
    if (cur.graph) for (const n of cur.graph.nodes) { if ((n.r || Math.min(n.hx, n.hz)) < 1.6) continue; const x = n.lx ?? n.x, z = n.lz ?? n.z; C.push({ x, z, y: n.y, a: Math.hypot(x - B[0][0], z - B[0][1]) / 2, b: Math.hypot(x - B[1][0], z - B[1][1]) / 2 }); }
    else {
      const flood = b => { const F = new Int16Array(NX * NZ).fill(-1), Q = [freeCell(b[0], b[1])]; F[Q[0]] = 0; for (let q = 0; q < Q.length; q++) for (const e of [1, -1, NX, -NX]) { const k = Q[q] + e; if (k < 0 || k >= NX * NZ || Math.abs(k % NX - Q[q] % NX) > 1 || F[k] >= 0 || grid[k] || !wolnyKrok(Q[q], k)) continue; F[k] = F[Q[q]] + 1; Q.push(k); } return F; }, A = flood(B[0]), O = flood(B[1]);
      for (let k = 0; k < NX * NZ; k++) { if (A[k] < 0 || O[k] < 0) continue; const x = cellX(k % NX), z = cellZ((k / NX) | 0); if (Math.abs(x) > 55 || Math.abs(z) > 40 || floorBlocked(x, z, 1.3) || World.lava && World.lava(x, z) < 2.5) continue; const y = this.wys(x, z); if (depthAt(x, z) > .05 && this.woda(x, z) !== null) continue; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => Math.abs(this.wys(x + u, z + v) - y) > .5) || powerups.some(p => Math.hypot(p.x - x, p.z - z) < 2.4) || kat.some(c => Math.hypot(c.x - x, c.z - z) < (c.br || 2) + 1.5)) continue; C.push({ x, z, y, a: A[k], b: O[k] }); }
    }
    const daleko = (L, n, moze) => { const o = []; let odst = 26; while (o.length < n && odst > 3) { const K = L.filter(p => moze(p) && !this._w.some(q => Math.hypot(p.x - q.x, p.z - q.z) < Math.min(odst, 9)) && !o.some(q => Math.hypot(p.x - q.x, p.z - q.z) < odst)).sort((p, q) => Math.abs(p.a - p.b) + (p.a + p.b) * .2 - Math.abs(q.a - q.b) - (q.a + q.b) * .2); if (K.length) o.push(K[0]); else odst -= 3; } this._w.push(...o); return o; }; this._w = [];
    const srodek = p => Math.abs(p.a - p.b) <= 5, pr = daleko(C, 3, srodek), ok = daleko(C, 3, srodek), zw = [0, 1].map(t => daleko(C.map(p => ({ ...p, u: t ? p.b / (p.a + p.b) : p.a / (p.a + p.b) })).filter(p => p.u > .2 && p.u < .42 && Math.min(p.a, p.b) > 5).map(p => ({ ...p, a: p.u * 60, b: 20 })), 5, () => true)), cz = p => ({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), y: +p.y.toFixed(2) });
    return { parcelSpawns: [...pr.map(p => ({ ...cz(p), typ: 'priorytet' })), ...zw.flatMap((L, t) => L.map(p => ({ ...cz(p), typ: 'zwykla', strona: t })))], dropOffZones: { neutral: ok.map(cz) } };
  },

  // ---------- początek i koniec ----------
  start() {
    const O = this.mapa = this.opis(), B = Tryb.spots().base; this.skala = O.footprintScale; this.licznik = { doreczone: [0, 0], podania: 0, upuszczone: 0, przejete: 0, okienko: 0, przeniesione: 0 }; this.minelo = 0; this.okno = null; this.oknoT = LISTONOSZ.okienko.pierwsze; this.cel0 = null;
    for (const s of this.h.soldiers) { s.paczki = []; s.podania = s.dorecz = 0; s.patrol = null; s.rozped = s.zgubi = s.wrzutT = s.wezT = 0; }
    this.skrzynki.forEach((q, t) => { const b = B[t], o = B[1 - t], dx = b[0] - o[0], dz = b[1] - o[1], l = Math.hypot(dx, dz) || 1; let x = b[0] + dx / l * 1.9, z = b[1] + dz / l * 1.9; if (!cur.graph && floorBlocked(x, z, .5)) for (let i = 1; i < 12; i++) { const a = Math.atan2(dz, dx) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, u = b[0] + Math.cos(a) * 1.9, v = b[1] + Math.sin(a) * 1.9; if (!floorBlocked(u, v, .5)) { x = u; z = v; break; } } q.g.position.set(x, b[2] + .05, z); q.g.rotation.y = Math.atan2(b[0] - x, b[1] - z); q.g.visible = true; q.f.rotation.x = 0; q.k = 0; });
    for (const k of this.K) { this.zdejmij(k); k.pkt = null; this.naPoczte(k, k.nr ? .5 + k.nr * .5 : 6); } this.gwiazdki.visible = true;
  },
  stop() { if (!this.h) return; for (const k of this.K) { this.zdejmij(k); k.stan = 'brak'; k.g.visible = k.slup.visible = k.kolo.visible = false; } for (const q of this.skrzynki) q.g.visible = false; this.budka.g.visible = this.krag.visible = this.slupB.visible = this.gwiazdki.visible = false; this.okno = null; for (const s of this.h.soldiers) { s.paczki = null; s.rozped = 0; } },
  get wiaz() { return this.trwa('ewakuacja') ? LISTONOSZ.szybko : LISTONOSZ.wiaz; },
  trwa(id) { return Akcje.id === id && Akcje.faza === 'trwa'; },
  wartosc(k) { return LISTONOSZ.wartosc[k.typ] * (k.typ === 'priorytet' && this.trwa('goracy') ? 2 : 1); },
  tempo(s) { let v = 1; for (const k of s.paczki) v -= LISTONOSZ.tempo[k.typ]; return Math.max(LISTONOSZ.najwolniej, v); },

  // ---------- skąd się biorą paczki ----------
  zdejmij(k) { if (k.by) { const i = k.by.paczki ? k.by.paczki.indexOf(k) : -1; if (i >= 0) k.by.paczki.splice(i, 1); k.by = null; } if (k.g.parent !== scene) { scene.add(k.g); k.g.rotation.set(0, 0, 0); } k.lot = null; k.g.scale.setScalar(1); },
  naPoczte(k, t) { this.zdejmij(k); k.stan = 'czeka'; k.t = t; k.cel = null; k.g.visible = false; k.sztafeta = 0; k.ostatni = null; k.odboju = 0; k.omin = null; },
  wybierz(k) {
    const zaj = q => this.K.some(o => o !== k && (o.cel === q || o.stan === 'lezy' && Math.hypot(o.p.x - q.x, o.p.z - q.z) < 4)) || this.okno && Math.hypot(this.okno.x - q.x, this.okno.z - q.z) < 6, L = this.mapa.parcelSpawns.filter(q => q.typ === k.typ && (k.nr === 0 || q.strona === undefined || q.strona === k.strona)), W = L.filter(q => !zaj(q)), S = W.filter(q => q !== k.pkt); return k.pkt = pick(S.length ? S : W.length ? W : L);
  },
  pojaw(k) {
    const q = k.cel; k.stan = 'leci'; k.lot = { z0: V3(q.x, q.y + 9, q.z), cel: V3(q.x, q.y, q.z), T: .8, u: 0, h: 0, spada: true }; k.p.copy(k.lot.z0); k.czysta = true; if (k.nr === 0) Snd.power(k.p);
  },

  // ---------- podnoszenie, upuszczanie, podania ----------
  zaReka(s) { if (!s.alive || s.niesie || !s.paczki || s.paczki.length >= LISTONOSZ.plecak) return null; let b = null, bd = LISTONOSZ.zasieg; for (const k of this.K) { if (k.stan !== 'lezy' || Math.abs(k.p.y - s.p.y) > 2.2) continue; const d = Math.hypot(k.p.x - s.p.x, k.p.z - s.p.z) - (k.typ === 'priorytet' ? .3 : 0); if (d < bd) { bd = d; b = k; } } return b; },
  podnies(s) {
    const k = this.zaReka(s), ja = this.h.gracz(s); if (!k) { if (ja && s.alive && s.paczki.length >= LISTONOSZ.plecak && this.K.some(o => o.stan === 'lezy' && o.p.distanceTo(s.p) < 2)) this.h.toast('Więcej nie uniesiesz. Zanieś paczki do skrzynki!'); return false; }
    if (k.ostatni && k.ostatni.team !== s.team) this.licznik.przejete++; this.wez(s, k); k.czysta = false; burst(V3(k.p.x, k.p.y + .6, k.p.z), ['#ffffff', TEAMS[s.team].light], 9, 4, .13, .6); Snd.paczka(s.p);
    if (ja) this.h.toast(k.typ === 'priorytet' ? 'Masz priorytet! Do skrzynki!' : 'Masz ' + (s.paczki.length > 1 ? pNazwa(s.paczki.length) : 'paczkę') + '!'); else if (k.typ === 'priorytet') this.h.toast(s.team === this.h.me().team ? s.name + ' niesie priorytet. Osłaniaj!' : 'Rywale mają priorytet! Goń kuriera!'); return true;
  },
  wez(s, k) { this.zdejmij(k); k.stan = 'niesie'; k.by = k.ostatni = s; s.paczki.push(k); s.m.up.add(k.g); k.g.scale.setScalar(.5); k.g.rotation.set(0, Math.PI, 0); k.g.visible = true; k.aura.material.color.set(TEAMS[s.team].laser === '#ff2e5b' ? '#ff8a1c' : TEAMS[s.team].light); this.ulozNaPlecach(s); },
  ulozNaPlecach(s) { s.paczki.forEach((k, i) => k.g.position.set(0, .2 + i * .4, .66)); },
  // gdzie spada paczka puszczona w punkcie p: woda ją unosi, lawa, trampolina i przepaść odsyłają na najbliższą ścieżkę
  gdzie(p) {
    const M1 = q => { const m = Ratunek.miejsce(q); if (m) return m; const r = rayWorld(V3(q.x, q.y + .5, q.z), V3(0, -1, 0), 6); return V3(q.x, r.col ? q.y + .5 - r.t : q.y, q.z); }; if (cur.graph || p.y < -2.5 || Math.abs(p.x) > 57 || p.z > 42 || p.z < -50) return { p: M1(p) };
    const w = this.woda(p.x, p.z); if (w !== null && p.y > w - 3) { const q = V3(p.x, w, p.z); return { p: q, plywa: true, brzeg: Ratunek.miejsce(q) }; }
    if (World.lava && World.lava(p.x, p.z) < 1.4) return { p: M1(p) }; const r = rayWorld(V3(p.x, p.y + .5, p.z), V3(0, -1, 0), 40); if (!r.col || r.col.kin || r.col.bounce || r.col.net || r.col.ball) return { p: M1(p) };
    const q = V3(p.x, p.y + .5 - r.t, p.z), m = Ratunek.miejsce(q); return { p: q, wysoko: !!m && !this.dojdzie(q) && (Math.abs(m.y - q.y) > 1.2 || Math.hypot(m.x - q.x, m.z - q.z) > 2.2), brzeg: m };
  },
  poloz(k, z0, T = .55, h = 1.6) { const g = this.gdzie(z0); k.stan = 'leci'; k.lot = { z0: z0.clone(), cel: g.p, T, u: 0, h }; k.plywa = !!g.plywa; k.wysoko = !!g.wysoko; k.brzeg = g.brzeg; k.p.copy(z0); k.t = k.wysoko ? 12 : LISTONOSZ.lezy; k.g.visible = true; k.omin = null; },
  upusc(s, ile = 9) {
    if (!s.paczki || !s.paczki.length) return 0; let n = 0; const a0 = rnd(6.28); while (s.paczki.length && n < ile) { const k = s.paczki[s.paczki.length - 1]; this.zdejmij(k); k.ostatni = s; const a = a0 + n * 2.1, r = ile > 1 || n ? 1.1 : .9, x = s.p.x + Math.cos(a) * r, z = s.p.z + Math.sin(a) * r, o = V3(s.p.x, s.p.y + .9, s.p.z), wol = !rayWorld(o, V3(Math.cos(a), 0, Math.sin(a)), r + .5).col; this.poloz(k, wol ? V3(x, s.p.y + .9, z) : o); n++; }
    this.ulozNaPlecach(s); this.licznik.upuszczone += n; Snd.paczkaSpada(s.p); const me = this.h.me(); if (s === me) { if (s.hp > 0) this.h.toast(n > 1 ? 'Paczki upuszczone! Podnieś je!' : 'Paczka upuszczona! Podnieś ją!'); } else if (s.team !== me.team && s.p.distanceTo(me.p) < 30) this.h.toast('Rywal zgubił paczkę. Przejmij ją!'); return n;
  },
  // wypadł poza mapę albo stracił siły
  lose(s) { this.upusc(s); },
  // kurier z obitym plecakiem gubi po jednej
  trafiony(e, d, by) { if (!e.paczki || !e.paczki.length || e.hp <= 0) return; if (e.zgubiT > 3) e.zgubi = 0; e.zgubiT = 0; e.zgubi += d; if (e.zgubi < LISTONOSZ.gubi) return; e.zgubi = 0; this.upusc(e, 1); this.odrzuc(e, by, .55); },
  odrzuc(e, by, k) { const x = e.p.x - by.p.x, z = e.p.z - by.p.z, l = Math.hypot(x, z) || 1, v = LISTONOSZ.odrzut * k; e.v.set(x / l * v, 5 * k, z / l * v); if (e.ground) { e.p.y += .05; e.ground = null; } },
  padl(e, by) { e.zgubi = 0; this.odrzuc(e, by, 1); },
  upadek(s) { if (this.upusc(s) && s === this.h.me()) this.h.toast('Za wysoko! Ze spadochronem paczki nie wypadną'); },
  zasiegP() { return LISTONOSZ.podanie.zasieg * Math.min(1.1, this.skala) * (Akcje.wiatr ? LISTONOSZ.podanie.wiatr : 1); },
  moglbyZlapac(s, o) { if (o === s || !o.alive || o.team !== s.team || o.niesie || o.paczki.length >= LISTONOSZ.plecak) return false; const a = V3(s.p.x, s.p.y + 1.7, s.p.z), b = V3(o.p.x, o.p.y + 1.3, o.p.z), d = a.distanceTo(b); return d < this.zasiegP() && !rayWorld(a, b.sub(a).multiplyScalar(1 / (d || 1)), d - .4, true).col; },
  // kolega, na którego patrzy gracz
  adresat(s) { if (!s.paczki || !s.paczki.length || !s.alive) return null; const c = this.h.kamera(); let b = null, bk = LISTONOSZ.podanie.kat; for (const o of this.h.soldiers) { if (o === s || o.team !== s.team || !o.alive) continue; const v = V3(o.p.x - c.o.x, o.p.y + 1 - c.o.y, o.p.z - c.o.z).normalize(), k = Math.acos(clamp(v.dot(c.d), -1, 1)); if (k < bk && this.moglbyZlapac(s, o)) { bk = k; b = o; } } return b; },
  podaj(s, o) {
    if (!s.alive || !s.paczki) return; const ja = this.h.gracz(s); if (!s.paczki.length) { if (ja) { Snd.empty(); this.h.toast('Nie masz paczki do podania'); } return; }
    if (o === undefined) o = this.adresat(s); const k = s.paczki[s.paczki.length - 1], z0 = V3(s.p.x, s.p.y + 1.7, s.p.z), P = LISTONOSZ.podanie; this.zdejmij(k); k.ostatni = s; this.ulozNaPlecach(s); Snd.whoosh(s.p); k.g.visible = true; k.p.copy(z0); k.t = LISTONOSZ.lezy; k.plywa = k.wysoko = false;
    if (o) { const d = s.p.distanceTo(o.p); k.stan = 'leci'; k.lot = { z0, do: o, od: s, T: Math.max(.35, d / P.predkosc), u: 0, h: .5 + d * .09 }; if (ja) this.h.toast('Łap, ' + o.name + '!'); return; }
    // bez adresata: zwykły rzut przed siebie, tor liczony od razu, więc paczka ląduje dokładnie tam, gdzie upadnie
    const c = this.h.kamera().d, v = V3(c.x, 0, c.z).normalize().multiplyScalar(P.rzut * Math.cos(Math.asin(clamp(c.y, -1, 1)))); v.y = 5 + c.y * P.rzut * .8; const q = z0.clone(), tor = [z0.clone()], w = Akcje.wiatr, e = V3(); for (let i = 0; i < 90; i++) { v.y -= 24 * .05; if (w) { v.x += w.x * P.znos * .05; v.z += w.z * P.znos * .05; } e.copy(v); const L = e.length() * .05; e.normalize(); const r = rayWorld(q, e, L + .35); if (r.col && r.t < L + .35) { if (e.y < -.5 && Math.hypot(v.x, v.z) < 1 || r.col.floor || World.terrain && r.col === World.terrain.col) { q.addScaledVector(e, Math.max(0, r.t - .1)); tor.push(q.clone()); break; } const t = V3(q.x, q.y + .2, q.z), dol = rayWorld(t, V3(0, -1, 0), .8); if (dol.col && v.y < 0) { tor.push(q.clone()); break; } v.x *= -.15; v.z *= -.15; v.y = Math.min(v.y, 0); } else q.addScaledVector(v, .05); tor.push(q.clone()); const wd = this.woda(q.x, q.z); if (q.y < -3 || wd !== null && q.y < wd) break; }
    k.stan = 'leci'; k.lot = { tor, T: (tor.length - 1) * .05, u: 0 };
  },
  zlap(k, s, od) {
    this.wez(s, k); Snd.paczka(s.p); od.podania++; this.licznik.podania++; const P = LISTONOSZ.podanie, ja = this.h.me(); if (k.odboju <= 0) { k.odboju = P.przerwa; k.sztafeta++; for (const o of [s, od]) o.rozped = P.rozped; burst(V3(s.p.x, s.p.y + 1.4, s.p.z), RAINBOW, 16, 5, .15, .8); if (s === ja || od === ja) { Snd.pelny(s.p); this.h.toast(s === ja ? od.name + ' podaje ci paczkę! Biegniesz szybciej' : 'Sztafeta! Obaj biegniecie szybciej'); } } else if (s === ja) this.h.toast(od.name + ' podaje ci paczkę!');
  },

  // ---------- punkty odbioru ----------
  // wszystkie miejsca, do których drużyna może teraz oddać paczkę
  odbiory(t) { const b = Tryb.spots().base[t], L = [{ x: b[0], y: b[2], z: b[1], r: LISTONOSZ.strefa + (cur.graph ? .6 : 0), baza: true }]; if (this.okno) L.push(this.okno); return L; },
  najblizszy(s) { let b = null, bd = 1e9; for (const o of this.odbiory(s.team)) { const d = Math.hypot(o.x - s.p.x, o.z - s.p.z) + (o.baza ? 0 : Math.max(0, 8 - o.t) * 6); if (d < bd) { bd = d; b = o; } } return b; },
  oddaj(s, o) {
    const k = s.paczki[s.paczki.length - 1], w = this.wartosc(k), me = this.h.me(), ja = s === me, pr = k.typ === 'priorytet'; this.h.score[s.team] += w; s.pts += w; s.dorecz++; this.licznik.doreczone[s.team]++; if (!o.baza) this.licznik.okienko++; const q = o.baza ? this.skrzynki[s.team] : this.budka; q.k = 1.6;
    burst(V3(o.x, o.y + 2, o.z), pr ? RAINBOW : [TEAMS[s.team].light, '#ffffff', '#ffd23f'], pr ? 36 : 16, 6, .2, 1.1, .5); Snd.doreczona(s.p, pr); if (ja || pr) this.h.toast((ja ? 'Doręczone! ' : s.team === me.team ? 'Priorytet doręczony! ' : 'Rywale doręczyli priorytet: ') + '+' + w); this.naPoczte(k, LISTONOSZ.wraca[k.typ]); this.ulozNaPlecach(s);
  },
  okienkoKrok(dt) {
    const O = LISTONOSZ.okienko, B = this.budka; this.oknoT -= dt; if (this.okno) this.okno.t = this.oknoT;
    if (this.oknoT <= 0) {
      if (this.okno) { burst(V3(this.okno.x, this.okno.y + 1.5, this.okno.z), ['#35a7e8', '#ffffff'], 16, 5, .2, .8); this.okno = null; this.oknoT = O.przerwa; if (this.h.zegar() > 5) this.h.toast('Okienko pocztowe zamknięte'); }
      else if (this.h.zegar() < 15) this.oknoT = 1e9;
      else { const L = this.mapa.dropOffZones.neutral.filter(q => q !== this.okPkt && !this.K.some(k => { const p = k.stan === 'lezy' ? k.p : k.cel; return p && k.stan !== 'niesie' && Math.hypot(p.x - q.x, p.z - q.z) < 5; })), q = this.okPkt = pick(L.length ? L : this.mapa.dropOffZones.neutral), m = Tryb.spots().base; this.okno = { x: q.x, y: q.y, z: q.z, r: LISTONOSZ.strefa * 1.15, nazwa: q.nazwa }; this.oknoT = this.okno.t = O.trwa; B.g.position.set(q.x, q.y, q.z); B.g.rotation.y = Math.atan2(m[0][0] - m[1][0], m[0][1] - m[1][1]); B.k = 0; Snd.dzwonekPoczty(V3(q.x, q.y + 2, q.z)); this.h.toast('Okienko pocztowe' + (q.nazwa ? ' ' + q.nazwa : '') + ' jest otwarte!', 2.6); }
    }
    const o = this.okno, on = !!o; B.g.visible = this.krag.visible = this.slupB.visible = on; if (on) { const k = Math.min(1, (O.trwa - o.t) * 3, o.t * 3); B.g.scale.setScalar(Math.max(.01, k)); this.krag.position.set(o.x, o.y + .08, o.z); this.krag.scale.set(o.r, 1, o.r); this.slupB.position.set(o.x, o.y + 2.6, o.z); this.slupB.material.opacity = .42 * (1 - night * .5); }
  },

  // ---------- co klatkę ----------
  step(dt, time) {
    const L = LISTONOSZ, S = this.h.soldiers, me = this.h.me(); this.dt = dt; this.czas = time; Tryb.bar = null; this.minelo += dt; this.okienkoKrok(dt);
    for (const k of this.K) { k.odboju = Math.max(0, k.odboju - dt); this.krokPaczki(k, dt, time); }
    for (const s of S) {
      s.rozped = Math.max(0, s.rozped - dt); s.zgubiT = (s.zgubiT || 0) + dt; s.wrzutT = Math.max(0, s.wrzutT - dt); if (!s.alive) continue; if (!this.h.gracz(s)) this.botKrok(s, dt);
      // przez skrzynkę ani budkę nie da się przejść
      for (const [q, r] of [[this.skrzynki[0].g, .95], [this.skrzynki[1].g, .95], [this.budka.g, 1.75]]) { if (!q.visible || Math.abs(s.p.y - q.position.y) > 2) continue; const dx = s.p.x - q.position.x, dz = s.p.z - q.position.z, d = Math.hypot(dx, dz); if (d < r && d > .01) { s.p.x += dx / d * (r - d); s.p.z += dz / d * (r - d); } }
      if (s.paczki.length) for (const o of this.odbiory(s.team)) if (Math.hypot(s.p.x - o.x, s.p.z - o.z) < o.r && Math.abs(s.p.y - o.y) < 2.5) { if (s.wrzutT <= 0) { s.wrzutT = L.wrzut; this.oddaj(s, o); } break; }
    }
    this.skrzynki.forEach((q, t) => this.macha(q, dt, S.some(s => s.team === t && s.paczki.length))); this.macha(this.budka, dt, S.some(s => s.paczki.length));
    let n = 0; for (const s of S) if (s.tied && !s.coc) for (let i = 0; i < 3; i++) { const a = time * 5 + i * 2.094; if (n < 40) this.gwiazdki.setMatrixAt(n++, xf(s.p.x + Math.cos(a) * .42, s.p.y + 2.15 + Math.sin(a * 2) * .05, s.p.z + Math.sin(a) * .42, time * 3, a, 0)); } this.gwiazdki.count = n; this.gwiazdki.instanceMatrix.needsUpdate = true; this.napisy(me);
  },
  macha(q, dt, w) { q.k = Math.max(0, q.k - dt); const c = w || q.k > 0 ? 0 : Math.PI / 2; q.f.rotation.x += (c - q.f.rotation.x) * Math.min(1, dt * 7); if (q.k > 0) q.f.rotation.x = Math.sin(q.k * 14) * .3 * Math.min(1, q.k); },
  krokPaczki(k, dt, time) {
    const L = LISTONOSZ;
    if (k.stan === 'czeka') { k.t -= dt; if (k.t <= L.zapowiedz && !k.cel) { k.cel = this.wybierz(k); if (!k.nr) { this.h.toast('Priorytet ' + (k.cel.nazwa || 'na środku mapy') + '!', 2.6); Snd.dzwonekPoczty(null); } } if (k.t <= 0) this.pojaw(k); }
    else if (k.stan === 'leci') {
      const l = k.lot; l.u = Math.min(1, l.u + dt / l.T);
      if (l.tor) { const f = l.u * (l.tor.length - 1), i = Math.min(l.tor.length - 2, f | 0); k.p.lerpVectors(l.tor[i], l.tor[i + 1], f - i); if (l.u >= 1) this.poloz(k, k.p.clone(), .2, .25); }
      else if (l.do) { const o = l.do, ok = o.alive && o.paczki && o.paczki.length < L.plecak; k.p.lerpVectors(l.z0, V3(o.p.x, o.p.y + 1.3, o.p.z), l.u); k.p.y += Math.sin(l.u * Math.PI) * l.h; if (!ok) this.poloz(k, k.p.clone()); else if (l.u >= 1) return this.zlap(k, o, l.od); }
      else { const u = l.u; k.p.lerpVectors(l.z0, l.cel, l.spada ? u * u : u); if (!l.spada) k.p.y = lerp(l.z0.y, l.cel.y, u * u) + Math.sin(u * Math.PI) * l.h; if (u >= 1) { k.p.copy(l.cel); k.lot = null; k.stan = 'lezy'; k.ladT = .35; if (l.spada) { k.t = L.czeka; k.plywa = k.wysoko = false; k.brzeg = null; } if (k.plywa) { splash(k.p); Snd.chlup(k.p); } else { Snd.wood(k.p); Czastki.kurz(V3(k.p.x, k.p.y + .1, k.p.z), 5); } } }
    } else if (k.stan === 'lezy') {
      k.t -= dt; k.ladT = Math.max(0, (k.ladT || 0) - dt);
      if (k.plywa && k.brzeg && k.t < L.lezy - 5) { const x = k.brzeg.x - k.p.x, z = k.brzeg.z - k.p.z, d = Math.hypot(x, z); if (d > .3) { k.p.x += x / d * dt * 1.3; k.p.z += z / d * dt * 1.3; k.t += dt; const w = this.woda(k.p.x, k.p.z); if (w === null) { k.plywa = false; this.poloz(k, V3(k.brzeg.x, k.brzeg.y + .2, k.brzeg.z), .3, .3); return; } k.p.y = w; } }
      if (World.lava && !k.czysta && World.lava(k.p.x, k.p.z) < 1) this.poloz(k, k.p.clone());
      if (k.t <= 0) { if (k.wysoko && k.brzeg) { k.lot = null; const z = k.p.clone(); k.stan = 'leci'; k.lot = { z0: z, cel: k.brzeg.clone(), T: .7, u: 0, h: 1.5 }; k.wysoko = false; k.brzeg = null; k.t = L.lezy; } else { burst(V3(k.p.x, k.p.y + .5, k.p.z), ['#ffffff'], 8, 3, .12, .5); this.licznik.przeniesione++; this.naPoczte(k, 2); } }
    }
    this.rysuj(k, time);
  },
  rysuj(k, time) {
    const nies = k.stan === 'niesie', lezy = k.stan === 'lezy', zap = k.stan === 'czeka' && !!k.cel; k.aura.visible = nies && k.by !== this.h.me(); if (k.aura.visible) k.aura.scale.setScalar(.8 + Math.sin(time * 4 + k.f) * .06);
    if (!nies && k.stan !== 'czeka') { let y = k.p.y; if (lezy) { const w = k.plywa ? null : Pogoda.lustro(k.p.x, k.p.z); if (w !== null && w > y) y = w - .12; if (k.plywa || w !== null) { y += Math.sin(time * 2.2 + k.f) * .07 - (k.plywa ? .22 : 0); k.g.rotation.set(Math.sin(time * 1.7 + k.f) * .09, k.f, Math.cos(time * 1.9 + k.f) * .09); } else { k.g.rotation.set(0, k.f + Math.sin(time * 1.3 + k.f) * .25, 0); y += Math.abs(Math.sin(time * 2.6 + k.f)) * .12; } k.g.scale.set(1 + k.ladT * .5, 1 - k.ladT * .8, 1 + k.ladT * .5); } else { k.g.rotation.set(time * 3 % 6.283, k.f, 0); k.g.scale.setScalar(1); if (k.lot && k.lot.spada) k.g.rotation.x = 0; } k.g.position.set(k.p.x, y, k.p.z); k.g.visible = !lezy || k.czysta || k.t > 4 || time * 7 % 1 < .7; }
    const q = zap ? k.cel : k.p; k.slup.visible = lezy || zap || !!(k.lot && k.lot.spada); k.kolo.visible = lezy || zap; if (k.slup.visible) { const y = k.lot && k.lot.spada ? k.lot.cel.y : q.y; k.slup.position.set(q.x, y, q.z); k.slup.scale.set(1, zap ? .5 : 1, 1); k.slup.material.opacity = (k.nr ? .38 : .5) * (1 - night * .5) * (zap ? .5 + .4 * Math.sin(time * 9) : 1); k.kolo.position.set(q.x, Math.max(q.y, lezy ? k.g.position.y : -9) + .08, q.z); const r = zap ? 1 + (k.t / LISTONOSZ.zapowiedz) * 1.2 : 1 + Math.sin(time * 3 + k.f) * .07; k.kolo.scale.set(r, 1, r); if (!k.nr) { const g = this.trwa('goracy') ? '#ff5a3c' : '#ffc21f'; if (k.barwa !== g) { k.barwa = g; k.slup.material.color.set(g); k.kolo.material.color.set(g); } } }
  },

  // ---------- napisy i znaczniki ----------
  guzik(s) { return this.zaReka(s) ? 'Podnieś' : null; },
  // kierunek do skrzynki względem widoku gracza i odległość
  strzalka(s) { if (!s.paczki || !s.paczki.length || !s.alive) return null; const o = this.najblizszy(s), d = this.h.kamera().d, x = o.x - s.p.x, z = o.z - s.p.z; return { kat: Math.atan2(-x * d.z + z * d.x, x * d.x + z * d.z), m: Math.round(Math.hypot(x, z)) }; },
  napisy(me) {
    const K = Tryb.marks; K.length = 0; if (!me.paczki) return; const n = me.paczki.length, d = k => Math.hypot(k.p.x - me.p.x, k.p.z - me.p.z), pr = this.K[0], W = this.wartosc(pr), B = Tryb.spots().base[me.team], bl = n ? this.najblizszy(me) : null;
    Tryb.text = n >= LISTONOSZ.plecak ? 'Komplet paczek! Zanieś je do skrzynki' : n ? 'Zanieś do skrzynki: ' + pNazwa(n) : pr.stan === 'lezy' ? 'Priorytet ' + (pr.czysta && pr.cel && pr.cel.nazwa || 'czeka') + ': +' + W + ' punkty' : pr.by && pr.by.team !== me.team ? 'Goń kuriera z priorytetem!' : pr.by ? 'Osłaniaj kuriera z priorytetem' : 'Znajdź paczkę i zanieś ją do skrzynki';
    if (!me.alive) return; if (n) { K.push({ x: B[0], y: B[2] + 3.2, z: B[1], t: 'Skrzynka', c: 'cel' }); const o = this.adr = this.adresat(me); if (o) K.push({ x: o.p.x, y: o.p.y + 2.7, z: o.p.z, t: 'Podaj', c: 'pomoc' }); } else this.adr = null;
    if (this.okno) K.push({ x: this.okno.x, y: this.okno.y + 3.6, z: this.okno.z, t: 'Okienko ' + Math.ceil(this.okno.t) + ' s', c: n && bl === this.okno ? 'cel' : 'pomoc' });
    if (n < LISTONOSZ.plecak) { if (pr.stan === 'lezy') K.push({ x: pr.p.x, y: pr.p.y + 1.8, z: pr.p.z, t: 'Priorytet +' + W, c: 'cel' }); for (const k of this.K.filter(k => k.nr && k.stan === 'lezy' && !k.wysoko).sort((a, b) => d(a) - d(b)).slice(0, n ? 1 : 2)) K.push({ x: k.p.x, y: k.p.y + 1.7, z: k.p.z, t: 'Paczka', c: 'cel' }); }
    if (pr.by && pr.by !== me && (pr.by.team === me.team || !Sprzet.hides(World.cam.position, pr.by.p))) K.push({ x: pr.by.p.x, y: pr.by.p.y + 3, z: pr.by.p.z, t: pr.by.team === me.team ? 'Osłaniaj' : 'Goń kuriera', c: pr.by.team === me.team ? 'pomoc' : 'uwaga' });
  },

  // „Gorący cukier”: priorytet od razu czeka na mapie i iskrzy
  goracy() { const k = this.K[0]; if (k.stan === 'czeka') k.t = Math.min(k.t, LISTONOSZ.zapowiedz); },
  iskrzy(dt) { const k = this.K[0]; if (k.stan === 'czeka' || Math.random() > dt * 14) return; const p = k.by ? V3(k.by.p.x, k.by.p.y + 1.4, k.by.p.z) : k.p; burst(V3(p.x, p.y + .5, p.z), ['#ff5a1f', '#ffb52e', '#fff06a'], 2, 2.6, .12, .6, .4); },

  // krótsza ulewa z umiarkowaną ilością wody
  ulewa(o) { return { max: .45, rosnie: o.wzbiera, opada: o.schnie, mgla: o.schnie }; },

  // ---------- boty ----------
  botKrok(s, dt) {
    const P = LISTONOSZ.bot, k = this.zaReka(s); if (k) { s.wezT += dt; if (s.wezT > (s.team === this.h.me().team ? P.normalny : P[this.h.poziom()])) { s.wezT = 0; this.podnies(s); } } else s.wezT = 0;
    if (!s.paczki.length || (s.podT = (s.podT ?? rnd(1, 2)) - dt) > 0) return; s.podT = rnd(.7, 1.3); const o = this.najblizszy(s), D = q => Math.hypot(q.p.x - o.x, q.p.z - o.z), d = D(s); if (d < 12 || s.paczki[s.paczki.length - 1].odboju > 0) return;
    let b = null, bd = d - P.krok; for (const q of this.h.soldiers) { if (q.team !== s.team || q === s || !q.alive || q.bot.target || D(q) > bd || !this.moglbyZlapac(s, q)) continue; bd = D(q); b = q; } if (b && Math.random() < (s.bot.target ? .85 : .7)) { s.yaw = Math.atan2(s.p.x - b.p.x, s.p.z - b.p.z); this.podaj(s, b); }
  },
  mission(s) {
    if (!s.paczki) return null; const P = LISTONOSZ.bot, S = this.h.soldiers, n = s.paczki.length, o = this.najblizszy(s), dO = Math.hypot(o.x - s.p.x, o.z - s.p.z), c = this.h.zegar(), T = s.bot.target;
    let best = null, bv = -1e9; if (n < LISTONOSZ.plecak && !(n && (c < 20 || dO < 7))) for (const k of this.K) {
      if (k.stan !== 'lezy' && !(k.stan === 'leci' && k.lot && !k.lot.do) && !(k.stan === 'czeka' && k.cel && !n) || k.wysoko || k.omin && k.omin[s.name]) continue; const q = k.stan === 'czeka' ? k.cel : k.plywa && k.brzeg || k.stan === 'leci' && k.lot.cel || k.p, d = Math.hypot(q.x - s.p.x, q.z - s.p.z); if (n && d > 9 + (k.nr ? 0 : 6)) continue;
      let blizej = 0; for (const m of S) if (m !== s && m.alive && m.team === s.team && !this.h.gracz(m) && m.paczki.length < LISTONOSZ.plecak && Math.hypot(q.x - m.p.x, q.z - m.p.z) < d) blizej++; if (blizej >= (k.nr ? 1 : 2)) continue;
      const v = (k.nr ? 14 : 34) - d * (k.nr ? 1 : .7) - blizej * 14; if (v > bv) { bv = v; best = { k, q, d }; }
    }
    if (best) { const { k, q, d } = best; if (d < 4) { if (s.pacK !== k) { s.pacK = k; s.pacT = 0; } if (k.stan === 'lezy' && (s.pacT += this.dt || 0) > 4) (k.omin = k.omin || {})[s.name] = 1; } return { x: q.x, y: q.y, z: q.z, r: .7, carry: true, dym: !k.nr || n > 1, stay: k.stan === 'czeka' }; }
    if (n) return { x: o.x, y: o.y, z: o.z, r: 1.3, carry: true, stay: true, dym: dO < 12 };
    // wolne ręce: dwóch goni najbliższego kuriera rywali, reszta osłania swojego
    let g = null, gd = P.goni; for (const e of S) if (e.alive && e.team !== s.team && e.paczki.length) { const d = s.p.distanceTo(e.p) - (e.paczki.some(k => !k.nr) ? 12 : 0); if (d < gd) { gd = d; g = e; } } if (g && s.i % 2) return { x: g.p.x, y: g.p.y, z: g.p.z, r: 9 };
    for (const e of S) if (e !== s && e.alive && e.team === s.team && e.paczki.length && s.p.distanceTo(e.p) < 34) return { x: e.p.x, y: e.p.y, z: e.p.z, r: 6 }; if (g) return { x: g.p.x, y: g.p.y, z: g.p.z, r: 9 };
    // nic do zrobienia: patrol między miejscami, w których pojawiają się paczki
    if (!s.patrol || !this.mapa.parcelSpawns.includes(s.patrol) || this.minelo > s.patrolT || Math.hypot(s.patrol.x - s.p.x, s.patrol.z - s.p.z) < 5) { s.patrol = pick(this.mapa.parcelSpawns.filter(q => q !== s.patrol && (q.strona === undefined || s.i % 3 === 0 || q.strona === s.team))); s.patrolT = this.minelo + 12; }
    return { x: s.patrol.x, y: s.patrol.y, z: s.patrol.z, r: 4 };
  },

  // kto ile doręczył i podał; wołane przez tabelę wyników
  tabela(s) { return [s.dorecz || 0, s.podania || 0, s.tags]; },
};
