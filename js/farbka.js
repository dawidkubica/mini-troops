// Tryb „Bieg z kolorową farbką”: drużyny malują podłogę samym bieganiem, a ściany pędzlem albo sprayem. Wygrywa ta, która zamaluje większą część mapy.
// Pola, liczenie i obraz farby są w farba.js, tutaj są zasady: ślady, rozpryski, narzędzia do ścian, zbiornik, chlapnięcie, bazy, wynik i zadania botów.

// final: ile sekund przed końcem zaczyna się Finałowy chlust i ile razy szerszy jest wtedy ślad   mapy: na których mapach tryb już działa
// slad: szerokość śladu w metrach   ladowanie: od ilu metrów spadku jest rozprysk, promień, ile rośnie na metr spadku, największy promień i najkrótsza przerwa w sekundach
// wypycha: z jaką prędkością baza odpycha rywala   bot: spośród ilu najlepszych miejsc wybiera ile sekund odpoczywa i po ilu biegach; poziom dotyczy rywali gracza, a jego koledzy zawsze grają normalnie
// narz: zasieg w metrach (wsp: podczas wspinania, 0 = nie działa), r: promień śladu w kolejnych odległościach [metry, promień], co: co ile sekund nakłada farbę,
//   moc: ile warstw naraz, zuzycie i pelni: ile ze 100 w zbiorniku ubywa i przybywa na sekundę   celuj: ile razy węższy ślad przy celowaniu
// zbiornik: po ilu sekundach zaczyna się napełniać, od ilu znowu działa po opróżnieniu, ile razy szybciej w Finałowym chluście
// chlap: ile sekund rywal biegnie wolniej i jaką częścią prędkości, jak długo widać plamy, jak długo jest potem odporny, pas przy bazie bez chlapania
// duze: narzędzia ze zrzutu, jak: którego zwykłego narzędzia używa się tak samo, czas: na ile sekund; nie zużywają zbiornika
// akcje: losowe akcje w tym trybie (patrz akcje.js), waga: jak często, koncowka: ile sekund przed końcem meczu ma już być spokój, potem: ile jeszcze działa nagroda
//   ulewa: wzbiera, trzyma, przez ostatnie „schnie” sekund opada; zaleje najwyżej taką część liczonych pól
// woda: od jakiej głębokości nie da się malować, od jakiej i po ilu sekundach zmywa, po ilu sekundach blednie farba w pianie przy brzegu
const FARBKA = {
  duze: { czas: 20, walek: { nazwa: 'Szeroki wałek', jak: 'pedzel', zasieg: 2.6, wsp: 1.8, r: [[0, 1.3]], co: .05, moc: 2, zuzycie: 0, pelni: 0 }, dysza: { nazwa: 'Wielka dysza', jak: 'spray', zasieg: 11, wsp: 0, r: [[2, .75], [6, 1.65], [9, 2.1]], co: .15, moc: 1, zuzycie: 0, pelni: 0 } },
  akcje: {
    start: [18, 28], koncowka: 20,
    ulewa: { waga: 3, czas: 35, wzbiera: 12, schnie: 15, zalewa: .15, zapowiedz: 'Kałuże zmywają farbę', zapowiedzL: 'Woda się podnosi i zmywa farbę' },
    dymy: { waga: 2, czas: 25, wisi: [4, 12], zapowiedz: 'Chmury zasłonią widok' },
    awaria: { waga: 2, czas: 25, zapowiedz: 'Będzie ciemno, a farba zaświeci' },
    przeciag: { waga: 2, czas: 25 },
    ksiezyc: { waga: 2, czas: 25, zapowiedz: 'Wyższe skoki i większe rozpryski', zapowiedzW: 'Wyższe skoki i większe rozpryski', rozprysk: 1.4 },
    zrzut: { waga: 3, czas: 45, potem: 20, nazwa: 'Zrzut narzędzi', zapowiedz: 'Kto pierwszy złapie wiadro, dostanie duże narzędzie', znak: 'Duże narzędzie', puszka: true },
  },
  woda: { nog: .05, zmywa: .04, po: 1.5, piana: 12 },
  narz: {
    pedzel: { nazwa: 'Pędzel', zasieg: 2.6, wsp: 1.8, r: [[0, .7]], co: .05, moc: 2, zuzycie: 10, pelni: 40 },
    spray: { nazwa: 'Spray', zasieg: 9, wsp: 0, r: [[2, .5], [6, 1.1], [9, 1.4]], co: .15, moc: 1, zuzycie: 20, pelni: 33 },
  },
  celuj: .6, najwiecej: 60, zbiornik: { przerwa: .4, rusza: 15, final: 2 }, chlap: { czas: .6, tempo: .75, plamy: 3, odporny: 4, pas: 3 },
  czas: 180, final: { od: 20, slad: 1.25 }, mapy: ['pokoj', 'sklep', 'wulkan', 'osiedle', 'jezioro', 'basn', 'forteca', 'dywan', 'wanna', 'ogrod', 'lozko'], slad: { kucki: .8, bieg: 1.2, slizg: 2 }, ladowanie: { od: 1.2, r: .9, rosnie: .18, max: 2.6, co: 1.5 }, spadochron: 2.4, wypycha: 6,
  sektor: 6, bot: { latwy: { z: 6, przerwa: 1.6, co: 2 }, normalny: { z: 3, przerwa: .6, co: 4 }, trudny: { z: 1, przerwa: 0, co: 4 } },
};

const Farbka = {
  h: null, on: false, skala: 1, final: false, obrecze: null, plan: null,
  // h: { renderer, soldiers, score, me(), gracz(s), toast(t), wGrze(), zegar(), poziom(), patrz(s, yaw) }
  build(h) { this.h = h; },
  // liczby narzędzia, które ktoś ma w rękach; ze zrzutu może to być wałek albo wielka dysza
  narz(s) { return s.duze ? FARBKA.duze[s.duze] : FARBKA.narz[s.narz]; },
  get mozna() { return this.h.renderer.capabilities.isWebGL2; },

  // ---------- początek i koniec ----------
  start() {
    this.stop(); this.on = true; const S = Tryb.spots().base; Farba.start(this.h.renderer, S); this.skala = (FARBKA_MAPY[cur.id] || {}).footprintScale || clamp(Math.sqrt(Farba.podloga * .25 / FARBA.wagi.podloga / 8500), .75, 1.2);
    this.final = false; this.tik = 9; this.kol = 0; this.czas = 0; this.liczT = this.czasT = 0; this.plan = cur.farbkaPlan = cur.farbkaPlan || this.zaplanuj(); this.h.score[0] = this.h.score[1] = 0; Tryb.gwiazdki(true); this.obrecz(S);
    this.obrysy = this.obrysy || this.obrys();
    for (const t of [0, 1]) this.h.soldiers.filter(s => s.team === t).forEach((s, i) => { s.rola = s !== this.h.me() && i > 2 ? 'sciany' : 'bieg'; s.narz = s === this.h.me() ? this.h.wybrane() : i === 4 ? 'spray' : 'pedzel'; });      // w drużynie trzech biega, jeden maluje ściany pędzlem i jeden sprayem
    for (const s of this.h.soldiers) { malarz(s, s.narz); s.m2 = s.m2s = s.rozpryski = s.rozprysk = s.bieg = s.biegMax = 0; s.sek = -1; s.przerwa = rnd(.4); s.chlap = s.odporny = s.plamyT = 0; s.duze = null; s.poPaczke = false; this.wBazie(s); }
    this.pianaStart();
    if (!this.h.wGrze()) { clearTimeout(this.cieploT); this.cieploT = setTimeout(() => { if (this.on && !this.h.wGrze()) Akcje.podgrzej(this.h.renderer); }, 700); }
  },
  stop() {
    if (!this.on) return; this.on = false; Farba.stop(); Tryb.gwiazdki(false); this.pianaStop(); for (const s of this.h.soldiers) { s.duze = null; malarz(s, null); s.m.kropki.visible = false; s.pracuje = s.trzyma = false; s.chlap = 0; if (s.mgla) s.mgla.visible = false; } for (const o of this.obrysy || []) o.visible = false;
    if (this.obrecze) { scene.remove(this.obrecze); this.obrecze.geometry.dispose(); this.obrecze = null; }
  },
  // cała drużyna zaczyna w swojej bazie, twarzą do środka mapy
  wBazie(s) { const [x, z, y] = Tryb.spots().base[s.team], a = s.i * 1.257; s.p.set(x + Math.cos(a) * 1.9, y + .15, z + Math.sin(a) * 1.9); s.v.set(0, 0, 0); s.oy = s.topY = s.p.y; s.ax = s.p.x; s.az = s.p.z; s.safe = 0; this.h.patrz(s, Math.atan2(s.p.x, s.p.z)); s.zb = 100; s.zbP = s.tN = 0; s.pusty = s.trzyma = false; s.ost = s.st = s.aim = null; this.zapomnij(s); },
  powrot(s) { this.wBazie(s); s.safe = MECZ.ochrona; },      // po wypadnięciu z mapy
  // ślad zaczyna się od nowa: po powrocie do bazy, w powietrzu i w wodzie
  zapomnij(s) { s.slad = null; s.szczyt = s.p.y; s.lot = 0; s.naCzaszy = false; s.cel = null; },
  obca(t, x, z) { if (!this.on) return false; const b = Tryb.spots().base[1 - t]; return Math.hypot(x - b[0], z - b[1]) < FARBA.baza + 1.5; },
  // granica bazy: kolorowy pasek na ziemi
  obrecz(S) {
    const q = new Merge(), R = FARBA.baza; S.forEach(([x, z, y], t) => { for (let i = 0; i < 56; i++) { const a = i / 56 * 6.2832, u = x + Math.cos(a) * R, v = z + Math.sin(a) * R, g = groundY(u, v); if (Math.abs(g - y) < 2 && depthAt(u, v) <= 0) q.add(rbox(.22, .08, .5, .03), i % 2 ? TEAMS[t].light : TEAMS[t].body, xf(u, g + .04, v, 0, -a, 0)); } });
    this.obrecze = q.mesh(M.plastic); this.obrecze.castShadow = false; scene.add(this.obrecze);
  },

  // ---------- co krok gry ----------
  step(dt, time) {
    const h = this.h, S = h.soldiers, gra = h.wGrze(), B = Tryb.spots().base, F = FARBKA; Farba.krok(dt); this.czas += dt; this.czasT += dt;
    if (gra) {
      const z = h.zegar(); if (!this.final && z <= F.final.od) { this.final = true; h.toast('Finałowy chlust!'); Snd.finalChlust(); h.drgaj(300, .5, .4); }
      const c = Math.ceil(z); if (c <= 5 && c < this.tik) { this.tik = c; Snd.tone(c > 1 ? 660 : 990, c > 1 ? 660 : 990, .12, 'triangle', .3); }
    } else if (this.czas > 90) { this.czas = 0; Farba.czysc(); }      // w tle menu co jakiś czas czysta podłoga
    // kolejność się zmienia, żeby przy malowaniu tego samego miejsca żadna drużyna nie miała pierwszeństwa
    this.kol = (this.kol + 1) % S.length; for (let k = 0; k < S.length; k++) this.maluj(S[(k + this.kol) % S.length], dt, B);
    for (let k = 0; k < S.length; k++) this.narzedzie(S[(k + this.kol) % S.length], dt, B);
    const P = this.plan; if (P.licz) for (const t = performance.now(); performance.now() - t < 4;) if (P.licz.next().done) { P.licz = null; break; }
    this.zmywanie(dt);
    if ((this.liczT -= dt) <= 0) { this.liczT = 1; this.przelicz(); }
    h.score[0] = Farba.suma[0]; h.score[1] = Farba.suma[1]; const me = h.me(); Tryb.marks.length = 0; Tryb.bar = null; Tryb.text = !gra || !h.uczy() || h.zegar() < F.czas - 60 ? '' : me.m2 < 30 ? 'Biegaj, żeby malować podłogę' : me.m2s < 5 ? 'Ściany maluj ' + (me.narz === 'spray' ? 'sprayem' : 'pędzlem') : '';
  },
  maluj(s, dt, B) {
    const F = FARBKA; s.rozprysT = Math.max(0, (s.rozprysT || 0) - dt); if (s.przerwa > 0) s.przerwa -= dt; if (s.celT > 0) s.celT -= dt; if (!s.alive) return this.zapomnij(s);
    // do cudzej bazy nie da się wejść: granica zatrzymuje i odsuwa
    const b = B[1 - s.team], dx = s.p.x - b[0], dz = s.p.z - b[1], d = Math.hypot(dx, dz); if (d < FARBA.baza + .3) { const l = d || 1, x = d ? dx / l : 1, z = d ? dz / l : 0, v = s.v.x * x + s.v.z * z, q = Math.min(FARBA.baza + .3 - d, (Math.max(0, -v) + F.wypycha) * dt); s.p.x += x * q; s.p.z += z * q; if (v < 0) { s.v.x -= x * v; s.v.z -= z * v; } if (s.slide > 0) s.slide = 0; }
    if (depthAt(s.p.x, s.p.z) > .05 && s.p.y < groundY(s.p.x, s.p.z) + .3 || s.swim || Pogoda.woda > .01 && s.ground && Pogoda.glebia(s.p.x, s.p.z, s.p.y) > F.woda.nog) { s.mokry = 1; return this.zapomnij(s); } s.mokry = Math.max(0, (s.mokry || 0) - dt);
    if (!s.ground || s.climbing) { s.lot += dt; s.szczyt = Math.max(s.szczyt, s.p.y); s.naCzaszy = s.naCzaszy || !!s.chute; return; }
    const wys = s.szczyt - s.p.y, k = this.skala * (this.final ? F.final.slad : 1), L = F.ladowanie; let ile = 0;
    if (s.lot > .15) s.slad = null;      // krótkie oderwanie na progu nie przerywa śladu, skok tak
    if (s.mokry <= 0) {
      if (s.lot > .15 && (s.naCzaszy || wys >= L.od && s.rozprysT <= 0)) { const r = (s.naCzaszy ? F.spadochron : Math.min(L.max, L.r + L.rosnie * wys)) * k * (Akcje.id === 'ksiezyc' && Akcje.faza === 'trwa' ? Akcje.dane.rozprysk : 1), n = s.naCzaszy ? this.gwiazda(s.p, r, s.team) : Farba.slad(s.p, s.p, r * 2, s.team); s.rozprysT = L.co; ile += n; if (n) { s.rozpryski++; s.rozprysk = Math.max(s.rozprysk, n * FARBA.pole ** 2); this.chlust(s, r, s.naCzaszy); } }
      const a = s.slad || s.p; s.bieg = s.slad ? s.bieg + Math.hypot(a.x - s.p.x, a.z - s.p.z) : 0; s.biegMax = Math.max(s.biegMax, s.bieg); if (!s.slad || Math.hypot(a.x - s.p.x, a.z - s.p.z) < 3) ile += Farba.slad(a, s.p, (s.slide > 0 ? F.slad.slizg : s.crouch ? F.slad.kucki : F.slad.bieg) * k, s.team);
      if (s.slide > 0 && Math.random() < dt * 24) burst(V3(s.p.x, s.p.y + .15, s.p.z), [FARBA.kolory[s.team]], 2, 2.6, .13, .5, .3);
    }
    s.m2 += ile * FARBA.pole ** 2; s.pts = Math.round(s.m2 + s.m2s); s.slad = (s.slad || V3()).copy(s.p); s.szczyt = s.p.y; s.lot = 0; s.naCzaszy = false;
  },
  // lądowanie na spadochronie: koło z siedmioma promieniami
  gwiazda(p, r, t) { let n = Farba.slad(p, p, r * 1.6, t); for (let i = 0; i < 7; i++) { const a = i * .8976 + p.x, q = V3(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r); n += Farba.slad(p, q, .8, t); } return n; },
  chlust(s, r, gw) {
    if (gw) for (let i = 0; i < 14; i++) { const a = Math.floor(i / 2) * .8976 + s.p.x, d = r * (.5 + i % 2 * .5); burst(V3(s.p.x + Math.cos(a) * d, s.p.y + .15, s.p.z + Math.sin(a) * d), [FARBA.kolory[s.team]], 2, 2.4, .15, .7, .1); }
    burst(V3(s.p.x, s.p.y + .15, s.p.z), [FARBA.kolory[s.team], TEAMS[s.team].light], 8 + Math.round(r * 6), 3 + r * 1.6, .17, .7, r * .4);
    if (this.h.wGrze()) { Snd.plusk(s.p, r); if (this.h.gracz(s)) this.h.drgaj(60 + r * 50, .3, .15 + r * .15); }
  },

  // ---------- pędzel i spray ----------
  uzyj() {}, odloz() {},      // strzał trzyma się wciśnięty (s.trzyma), a zbiornik napełnia się sam
  wSwojej(s) { const b = Tryb.spots().base[s.team]; return Math.hypot(s.p.x - b[0], s.p.z - b[1]) < FARBA.baza + .3; },
  zmien(s, id, cicho) {
    if (!this.on || !FARBKA.narz[id] || s.duze || id === s.narz) return; if (this.h.wGrze() && !this.wSwojej(s)) { if (!cicho) this.h.toast('Narzędzie zmienisz w swojej bazie'); return; }
    s.narz = id; s.ost = null; malarz(s, id); if (s === this.h.me()) { this.h.zapisz(id); if (this.h.wGrze()) { this.h.toast(FARBKA.narz[id].nazwa); Snd.whoosh(s.p); } }
  },
  // zrzut: na chwilę wałek albo wielka dysza; bot przez ten czas maluje ściany
  paczka(s) {
    if (s.duze) this.oddaj(s); const id = s.duze = Math.random() < .5 ? 'walek' : 'dysza', D = FARBKA.duze[id]; s.duzeT = FARBKA.duze.czas; s.narz0 = s.narz; s.rola0 = s.rola; s.narz = D.jak; if (!this.h.gracz(s)) s.rola = 'sciany'; s.zb = 100; s.pusty = false; s.ost = s.st = s.aim = null; malarz(s, id); this.h.toast(this.h.gracz(s) ? D.nazwa + '!' : s.name + ': ' + D.nazwa.toLowerCase());
  },
  oddaj(s) { s.duze = null; s.narz = s.narz0; s.rola = s.rola0; s.zb = 100; s.ost = s.st = s.aim = null; malarz(s, s.narz); },

  // ---------- woda ----------
  // Ulewa zalewa tylko część mapy: szuka takiego poziomu wody, przy którym pod wodą jest najwyżej o.zalewa liczonych pól, i zapamiętuje te pola.
  ulewa(o) {
    const f = Farba.o, m = FARBKA.woda.zmywa, pod = i => Pogoda.glebia(f.px[i], f.pz[i], f.py[i]) > m, ile = (v, co) => Pogoda.przyWodzie(v, () => { let n = 0, w = 0; for (let i = 0; i < f.n; i += co) { w++; if (pod(i)) n++; } return n / w; });
    let a = 0, b = 1; if (ile(1, 5) > o.zalewa * .97) for (let k = 0; k < 7; k++) { const c = (a + b) / 2; if (ile(c, 5) > o.zalewa * .97) b = c; else a = c; } else a = 1; const max = Math.max(.02, a);
    this.mokre = Pogoda.przyWodzie(max, () => { const L = []; for (let i = 0; i < f.n; i++) if (pod(i)) L.push(i); return L; }); this.mokreT = new Float32Array(this.mokre.length); return { max, rosnie: o.wzbiera, opada: o.schnie, mgla: o.schnie };
  },
  // cztery razy na sekundę: pole pod wodą traci farbę, a w pianie przy brzegu farba blednie sama
  zmywanie(dt) {
    this.pianaKrok(dt); if ((this.zmywT = (this.zmywT || 0) - dt) > 0) return; this.zmywT += .25; const f = Farba.o, W = FARBKA.woda, zm = [[], []]; if (this.zmywT < 0) this.zmywT = .25;
    if (this.mokre) {
      const L = this.mokre, T = this.mokreT, sucho = Pogoda.woda < .004; for (let k = 0; k < L.length; k++) { const i = L[k], z = !sucho && Pogoda.glebia(f.px[i], f.pz[i], f.py[i]) > W.zmywa; Farba.zalej(i, z); if (!z) { T[k] = 0; continue; } if ((T[k] += .25) >= W.po) { const t = Farba.zmyj(i); if (t >= 0) zm[t].push(i); } }
      if (sucho && !(Akcje.id === 'ulewa')) this.mokre = null;
    }
    for (const i of this.wPianie || []) if (Farba.stan[i] && Farba.wiek(i) > W.piana + (i * 7 % 10) * .3) { const t = Farba.zmyj(i); if (t >= 0) zm[t].push(i); }
    for (const t of [0, 1]) for (let k = 0; k < Math.min(14, zm[t].length); k++) this.babel(pick(zm[t]), t);
  },
  // piana: krążki w kolorze zmytej farby na wodzie i białe bąbelki w strefach przy brzegu
  pianaStart() {
    this.pianaStop(); this.mokre = null; const f = Farba.o, S = (FARBKA_MAPY[cur.id] || {}).piana || [], w = (x, z, r = 1) => S.some(q => ((x - q[0]) / q[2]) ** 2 + ((z - q[1]) / q[3]) ** 2 < r); this.wPianie = []; if (S.length) for (let i = 0; i < f.n; i++) if (!f.nx[i] && !f.nz[i] && f.py[i] < Laka.dol(f.px[i], f.pz[i]) + .3 && w(f.px[i], f.pz[i])) this.wPianie.push(i);
    if (!this.piana) { const g = new THREE.CircleGeometry(1, 14); g.rotateX(-Math.PI / 2); this.piana = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 160); this.piana.frustumCulled = false; this.piana.renderOrder = 2; this.babelki = Array.from({ length: 160 }, () => ({ t: 0, r: 0, p: V3() })); this.babelN = 0; for (let i = 0; i < 160; i++) this.piana.setColorAt(i, _c.set('#fff')); }
    for (const b of this.babelki) b.t = 0; this.piana.visible = false; scene.add(this.piana);
    if (S.length) { const q = new Merge(), G2 = new THREE.SphereGeometry(1, 8, 6); let s = 7; const los = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const [x, z, a, b] of S) for (let i = 0; i < 46; i++) { const k = los() * 6.2832, d = i < 30 ? .92 + los() * .12 : Math.sqrt(los()) * .85, u = x + Math.cos(k) * a * d, v = z + Math.sin(k) * b * d, r = .1 + los() * .17; if (depthAt(u, v) > .3 || floorBlocked(u, v, .1)) continue; q.add(G2, los() < .6 ? '#ffffff' : '#dff1ff', xf(u, Math.max(Laka.dol(u, v), World.level ?? -99) + r * .3, v, 0, 0, 0, r, r * .75, r)); } this.strefy = q.mesh(M.plastic); this.strefy.castShadow = false; scene.add(this.strefy); }
  },
  pianaStop() { if (this.piana) scene.remove(this.piana); if (this.strefy) { scene.remove(this.strefy); this.strefy.geometry.dispose(); this.strefy = null; } this.mokre = this.wPianie = null; },
  babel(i, t) { const f = Farba.o, b = this.babelki[this.babelN = (this.babelN + 1) % 160]; b.t = 2; b.r = rnd(.16, .42); b.p.set(f.px[i] + f.nx[i] * .3 + rnd(-.25, .25), Math.max(f.py[i], f.py[i] + Pogoda.glebia(f.px[i], f.pz[i], f.py[i])) + .04, f.pz[i] + f.nz[i] * .3 + rnd(-.25, .25)); this.piana.setColorAt(this.babelN, _c.set(FARBA.kolory[t])); this.piana.instanceColor.needsUpdate = true; },
  pianaKrok(dt) {
    let zyje = false; const m = this.macierz = this.macierz || new THREE.Matrix4(); this.babelki.forEach((b, i) => { if (b.t > 0) { b.t -= dt; zyje = true; } const r = b.t > 0 ? b.r * Math.min(1, b.t, (2 - b.t) * 5) : 0; m.makeScale(r, 1, r); m.setPosition(b.p); this.piana.setMatrixAt(i, m); }); if (zyje || this.piana.visible) this.piana.instanceMatrix.needsUpdate = true; this.piana.visible = zyje;
  },
  promien(N, d) { const R = N.r; let r = R[0][1]; for (let i = 1; i < R.length; i++) r = lerp(r, R[i][1], clamp((d - R[i - 1][0]) / (R[i][0] - R[i - 1][0]), 0, 1)); return r; },
  zasieg(s) { const z = this.narz(s).zasieg; return s.narz === 'spray' && Akcje.wiatr ? Math.min(z, AKCJE.przeciag.zasieg[s.duze || 'spray']) : z; },
  // dokąd sięga narzędzie: p - trafione miejsce, kon - gdzie kończy się strumień, ok - czy trafił w ścianę w zasięgu, r - promień
  cel(s) {
    const N = this.narz(s), oko = V3(s.p.x, s.p.y + (s.crouch ? 1.05 : 1.55), s.p.z), zas = s.climbing ? N.wsp : this.zasieg(s); let o = oko, d;
    if (this.h.gracz(s)) ({ o, d } = this.h.celuj()); else if (s.aim) d = V3().subVectors(s.aim, oko).normalize(); else return null;
    let q = rayWorld(o, d, 30), c = q.col, p = o.clone().addScaledVector(d, q.t), k = V3().subVectors(p, oko), dl = k.length() || 1; k.divideScalar(dl);
    // przeciąg znosi strumień sprayu w bok; bot częściowo to poprawia
    const wi = s.narz === 'spray' && Akcje.wiatr; if (wi) { const m = AKCJE.przeciag.znos * Math.min(1, dl / zas) * (this.h.gracz(s) ? 1 : .4); p.x += wi.x * m; p.z += wi.z * m; k.subVectors(p, oko).normalize(); q = rayWorld(oko, k, 30); c = q.col; dl = q.t || .1; p = oko.clone().addScaledVector(k, dl); }
    let l = Math.min(dl, zas); const sciana = !!c && (c.t === 'box' || c.t === 'cyl') && !c.floor && p.y < c.y + c.hy - .03, z = rayWorld(oko, k, l); if (z.col && z.t < l - .12) l = z.t;
    // strumień zatrzymuje się na granicy cudzej bazy
    const b = Tryb.spots().base[1 - s.team], x = oko.x - b[0], y = oko.z - b[1], A = k.x * k.x + k.z * k.z, B = x * k.x + y * k.z, D = B * B - A * (x * x + y * y - FARBA.baza ** 2); if (D > 0 && B < 0 && A > 1e-4) l = Math.min(l, Math.max(0, (-B - Math.sqrt(D)) / A));
    return { oko, k, p, dl, sciana, ok: sciana && l > dl - .13, l, kon: oko.clone().addScaledVector(k, l), r: this.promien(N, dl) * (s.ads ? FARBKA.celuj : 1) };
  },
  narzedzie(s, dt, B) {
    if (s.duze && (s.duzeT -= dt) <= 0) this.oddaj(s); const h = this.h, F = FARBKA, N = this.narz(s), Z = F.zbiornik, gracz = h.gracz(s), gra = h.wGrze();
    if (!gracz && s.alive) this.utknal(s, dt); if (s.stT > 0) s.stT -= dt; if (s.aim && s.st && !gracz) { const x = s.aim.x - s.p.x, z = s.aim.z - s.p.z, k = Math.min(1, dt * 9); s.yaw += angleOf(Math.atan2(-x, -z) - s.yaw) * k; s.pitch += (Math.atan2(s.aim.y - s.p.y - 1.55, Math.hypot(x, z)) - s.pitch) * k; }
    if (s.chlap > 0) s.chlap -= dt; if (s.odporny > 0) s.odporny -= dt; if (s.plamyT > 0) s.plamyT -= dt; s.m.kropki.visible = s.plamyT > 0;
    const pracuje = s.pracuje = !!s.trzyma && !s.pusty && s.alive && !s.swim && !(s.climbing && !N.wsp);
    if (pracuje) { s.zb -= N.zuzycie * dt; s.zbP = Z.przerwa; if (s.zb <= 0) { s.zb = 0; s.pusty = true; if (gracz) { Snd.bulgot(s.p); this.h.drgaj(140, .4, 0); } } }
    else if (s.zbP > 0) s.zbP -= dt; else s.zb = Math.min(100, s.zb + N.pelni * (this.final ? Z.final : 1) * dt);
    if (s.pusty && s.zb >= Z.rusza) { s.pusty = false; if (gracz && gra) Snd.pelny(s.p); } s.tN = pracuje ? s.tN + dt : Math.min(N.co, s.tN + dt); const c = pracuje || gracz && gra ? this.cel(s) : null; if (gracz) this.rysujObrys(s, c, pracuje);
    this.strumien(s, pracuje ? c : null); if (!pracuje || !c) { s.ost = null; return; } if (s.tN < N.co - 1e-6) return; s.tN = Math.min(s.tN - N.co, N.co / 2);
    let ile = 0;
    if (c.ok) {
      // pędzel przy szybkim ruchu maluje też to, co było między dwoma położeniami
      const P = [c.p]; if (s.narz === 'pedzel' && s.ost) { const m = s.ost.distanceTo(c.p); if (m < 3) for (let a = .4; a < m; a += .4) P.push(s.ost.clone().lerp(c.p, a / m)); }
      const o = Farba.o, k = V3(), w = V3(), widac = i => { w.set(o.px[i] + o.nx[i] * .06, o.py[i], o.pz[i] + o.nz[i] * .06); k.subVectors(w, c.oko); const l = k.length(); return !rayWorld(c.oko, k.divideScalar(l), l).col; };
      for (const p of P) ile += Farba.sciany(Farba.celuj(p, V3().subVectors(p, c.oko).normalize(), c.r, c.oko, F.najwiecej, widac), s.team, N.moc); s.ost = c.p;
      s.m2s += ile * FARBA.pole ** 2; s.pts = Math.round(s.m2 + s.m2s);
    } else s.ost = null;
    s.pudla = ile ? 0 : (s.pudla || 0) + N.co; if (gra) this.odglos(s, c, ile); this.chlapnij(s, c, B);
  },
  odglos(s, c, ile) {
    s.odgT = (s.odgT || 0) - 1; if (s.odgT > 0) return; const K = FARBA.kolory[s.team];
    if (s.narz === 'spray') { s.odgT = 1; Snd.psik(s.p); if (c.ok) burst(c.p, [K], 2, 1.6, .09, .4, c.r * .6); }
    else { s.odgT = 6; if (c.ok) { burst(c.p, [K], 4, 2.2, .1, .5, .4); Snd.pedzel(s.p, ile); } }
  },
  // rywal dotknięty farbą przez chwilę biegnie wolniej
  chlapnij(s, c, B) {
    const F = FARBKA.chlap; for (const e of this.h.soldiers) {
      if (e.team === s.team || !e.alive || e.odporny > 0 || e.safe > 0) continue; const b = B[e.team]; if (Math.hypot(e.p.x - b[0], e.p.z - b[1]) < FARBA.baza + F.pas) continue;
      const x = e.p.x - c.oko.x, y = e.p.y + .9 - c.oko.y, z = e.p.z - c.oko.z, t = clamp(x * c.k.x + y * c.k.y + z * c.k.z, 0, c.l), r = c.r * .5 * t / Math.max(1, c.l); if (Math.hypot(x - c.k.x * t, z - c.k.z * t) > .45 + r || Math.abs(y - c.k.y * t) > .9 + r) continue;
      e.chlap = F.czas; e.odporny = F.czas + F.odporny; e.plamyT = F.plamy; if (this.h.wGrze()) { burst(V3(e.p.x, e.p.y + 1.1, e.p.z), [FARBA.kolory[s.team]], 12, 3.2, .14, .6, .3); Snd.chlap(e.p); if (this.h.gracz(e)) { this.h.toast('Chlap!'); this.h.drgaj(180, .5, .3); } }
    }
  },
  // mgiełka sprayu: stożek od dyszy do ściany
  strumien(s, c) {
    if (!c || s.narz !== 'spray') { if (s.mgla) s.mgla.visible = false; return; }
    if (!s.mgla) { const g = new THREE.CylinderGeometry(1, .06, 1, 14, 1, true); g.translate(0, .5, 0); s.mgla = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: FARBA.kolory[s.team], transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide })); s.mgla.renderOrder = 4; scene.add(s.mgla); }
    const o = s.m.dysza.getWorldPosition(V3()), k = V3().subVectors(c.kon, o), l = k.length() || .1, r = Math.min(c.r, .2 + l * .24); s.mgla.visible = s.m.g.visible; s.mgla.position.copy(o); s.mgla.quaternion.setFromUnitVectors(V3(0, 1, 0), k.divideScalar(l)); s.mgla.scale.set(r, l, r);
  },
  // obrys na ścianie: pełny, gdy można malować, przerywany, gdy za daleko, pod złym kątem albo gdy to podłoga
  obrys() {
    const m = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), J = m('#f4f4f4'), C = m('#1d2b53');
    return [0, 1].map(prz => { const g = new THREE.Group(); for (const [a, b, q, z] of [[.9, 1.02, C, 0], [.925, .995, J, .004]]) for (let i = 0; i < (prz ? 10 : 1); i++) { const o = new THREE.Mesh(new THREE.RingGeometry(a, b, prz ? 6 : 48, 1, i * .6283, prz ? .36 : 6.2832), q); o.position.z = z; o.renderOrder = 5 + (z ? 1 : 0); g.add(o); } g.visible = false; scene.add(g); return g; });
  },
  rysujObrys(s, c, pracuje) {
    const [A, P] = this.obrysy; A.visible = P.visible = false; if (!c || !s.alive || c.dl > 14 || !c.sciana && !pracuje) return;
    const L = c.sciana ? Farba.celuj(c.p, c.k, c.r, c.oko, 60) : [], o = Farba.o, i = L[0], n = i !== undefined ? V3(o.nx[i], 0, o.nz[i]) : c.sciana ? c.k.clone().setY(0).negate().normalize() : V3(0, 1, 0), g = c.ok && L.length ? A : P;
    s.moze = g === A; g.visible = true; g.scale.setScalar(c.r); g.position.copy(c.p).addScaledVector(n, .05); g.quaternion.setFromUnitVectors(V3(0, 0, 1), n);
  },

  // ---------- wynik ----------
  procent(t) { return Farba.suma[t] / Farba.calosc * 100; },
  // zwykle jedno miejsce po przecinku, a gdy przez to wynik wygląda na równy, dokładniej
  wynik() {
    const [a, b] = Farba.suma, f = (t, n) => this.procent(t).toFixed(n).replace('.', ',') + '%'; for (const n of [1, 2]) if (a === b || f(0, n) !== f(1, n)) return f(0, n) + ' : ' + f(1, n);
    return `${f(0, 2)}, różnica ${(Math.abs(a - b) / FARBA.wagi.podloga * FARBA.pole ** 2).toFixed(2).replace('.', ',')} m²`;
  },

  // Wyróżnienia po meczu, każdy gracz najwyżej jedno. Gdy ktoś jest najlepszy w kilku rzeczach, zostaje mu ta,
  // w której wygrywa najwyraźniej, a w pozostałych wyróżnienie dostaje następny.
  wyroznienia() {
    let K = [['m2s', 'Malarz ścian', 'm²'], ['rozprysk', 'Największy rozprysk', 'm²'], ['biegMax', 'Najdłuższy bieg', 'm']], S = this.h.soldiers.slice(); const W = {};
    while (K.length) {
      const L = K.map(k => { const [a, b] = S.slice().sort((x, y) => y[k[0]] - x[k[0]]); return { k, s: a, ile: a[k[0]], zapas: a[k[0]] ? 1 - b[k[0]] / a[k[0]] : -1 }; }).sort((a, b) => b.zapas - a.zapas)[0]; K = K.filter(k => k !== L.k);
      if (Math.round(L.ile) > 0) { S = S.filter(s => s !== L.s); W[L.k[0]] = { s: L.s, nazwa: L.k[1], ile: Math.round(L.ile) + ' ' + L.k[2] }; }
    }
    return ['m2s', 'rozprysk', 'biegMax'].map(k => W[k]).filter(Boolean);
  },
  // prostokąt, w którym leży prawie cała malowana podłoga: [środek x, środek z, pół szerokości, pół głębokości]
  obszar() { const o = Farba.o, X = [], Z = []; for (let i = 0; i < o.n; i += 7) if (!o.nx[i] && !o.nz[i]) { X.push(o.px[i]); Z.push(o.pz[i]); } const f = A => { A.sort((a, b) => a - b); const a = A[A.length * .01 | 0], b = A[A.length * .99 | 0]; return [(a + b) / 2, (b - a) / 2]; }, [x, w] = f(X), [z, d] = f(Z); return [x, z, w, d]; },

  // ---------- boty ----------
  bot(s) { return FARBKA.bot[s.team === this.h.me().team ? 'normalny' : this.h.poziom()]; },
  // czy bot umie dojść w to miejsce; poza siatką dróg nie umie
  dojdzie(x, z) { const i = toI(x), j = toJ(z); return Math.abs(cellX(i) - x) < CELL * .75 && Math.abs(cellZ(j) - z) < CELL * .75 && !!cur.osiag[j * NX + i]; },
  // mapa podzielona na kwadraty; na liście są tylko pola, do których bot umie dojść. tu: które pole leży w danym miejscu
  zaplanuj() {
    if (!cur.osiag) Ratunek.zasiegBotow(); const K = FARBKA.sektor, W = 20, o = Farba.o, L = Array.from({ length: W * 17 }, () => []), tu = new Int32Array(240 * 198).fill(-1), drogi = new Uint8Array(o.n);
    // sektory z pól, do których prowadzi siatka dróg; do prostych biegów (tu) wystarczy, że siatka jest tuż obok
    const obok = (x, z) => [0, 1, -1].some(a => [0, 1, -1].some(b => this.dojdzie(x + a * CELL, z + b * CELL)));
    for (let i = 0; i < o.n; i++) if (!o.nx[i] && !o.nz[i] && Math.abs(o.py[i] - Laka.dol(o.px[i], o.pz[i])) < .3) { const d = this.dojdzie(o.px[i], o.pz[i]); if (d) drogi[i] = 1; if (d) L[clamp((o.pz[i] + 54) / K | 0, 0, 16) * W + clamp((o.px[i] + 60) / K | 0, 0, W - 1)].push(i); if (d || obok(o.px[i], o.pz[i])) tu[((o.pz[i] + 54) * 2 | 0) * 240 + ((o.px[i] + 60) * 2 | 0)] = i; }
    return { tu, drogi, sektory: L.filter(l => l.length >= 12).map(l => ({ pola: l, x: l.reduce((s, i) => s + o.px[i], 0) / l.length, z: l.reduce((s, i) => s + o.pz[i], 0) / l.length, moje: [0, 0] })), sciany: [], licz: this.stanowiska() };
  },
  // ściany podzielone na kawałki około 3 m, każdy z miejscem, z którego bot może malować pędzlem i sprayem
  // Szuka ich po kawałku, żeby nie zatrzymywać obrazu.
  *stanowiska() {
    const o = Farba.o, M = new Map(); for (let i = 0; i < o.n; i++) if (o.nx[i] || o.nz[i]) { const k = [Math.round(o.nx[i] * 2), Math.round(o.nz[i] * 2), Math.floor(o.px[i] / 3), Math.floor(o.pz[i] / 3)].join(); (M.get(k) || M.set(k, []).get(k)).push(i); }
    for (const pola of M.values()) {
      yield;       if (pola.length < 8) continue; const sr = A => pola.reduce((s, i) => s + A[i], 0) / pola.length, x = sr(o.px), z = sr(o.pz); let a = sr(o.nx), b = sr(o.nz); const l = Math.hypot(a, b); if (l < .5) continue; a /= l; b /= l; const q = { x, z, skad: {}, waga: pola.reduce((s, i) => s + o.waga[i], 0), moje: [0, 0], nie: [0, 0] };
      for (const [n, D] of [['pedzel', [1.4, 1.8, 1.1]], ['spray', [5, 4, 3]]]) for (const d of D) {
        const u = cellX(toI(x + a * d)), v = cellZ(toJ(z + b * d)); if ((u - x) * a + (v - z) * b < .6 || Math.abs(u) > 59 || v < -53 || v > 44 || !cur.osiag[toJ(v) * NX + toI(u)] || floorBlocked(u, v, .6)) continue; const g = Laka.dol(u, v), P = pola.filter(i => o.py[i] > g && o.py[i] < g + 4.2); if (P.length < 8) continue;
        const oko = V3(u, g + 1.55, v), k = V3(x - u, Math.min(1.55, sr(o.py) - g) - 1.55, z - v), dl = k.length(); if (rayWorld(oko, k.divideScalar(dl), dl - .5).col) continue; q.skad[n] = { x: u, y: g, z: v }; q.pola = P; break;
      }
      if (q.pola) this.plan.sciany.push(q);
    }
  },
  przelicz() { const st = Farba.stan; for (const k of this.plan.sektory) { k.moje[0] = k.moje[1] = 0; for (const i of k.pola) if (st[i]) k.moje[st[i] < 3 ? 0 : 1]++; } for (const k of this.plan.sciany) { k.moje[0] = k.moje[1] = 0; for (const i of k.pola) if (st[i]) k.moje[st[i] < 3 ? 0 : 1]++; } },
  // prosty bieg z miejsca, w którym stoi bot: sprawdza 24 kierunki i liczy, ile nowych pól zamaluje na metr
  pasy(s) {
    const st = Farba.stan, mok = Farba.zalane, y = Farba.o.py, tu = this.plan.tu, drogi = this.plan.drogi, G = [], vx = s.v.x, vz = s.v.z, v = Math.hypot(vx, vz) || 1, pole = (x, z) => x < -60 || x >= 60 || z < -54 || z >= 45 ? -1 : tu[((z + 54) * 2 | 0) * 240 + ((x + 60) * 2 | 0)];
    for (let k = 0; k < 24; k++) {
      const a = k * .2618 + s.i * .05, x = Math.cos(a), z = Math.sin(a), skret = 1 - (x * vx + z * vz) / v; let nowe = 0, best = 0, bd = 0, h = s.p.y;
      for (let d = .5; d <= 16; d += .5) { const c = pole(s.p.x + x * d, s.p.z + z * d), l = pole(s.p.x + x * d - z * .5, s.p.z + z * d + x * .5), p = pole(s.p.x + x * d + z * .5, s.p.z + z * d - x * .5); if (c < 0 || l < 0 || p < 0 || Math.abs(y[c] - h) > .55) break; h = y[c]; for (const i of [c, l, p]) if (!mok[i] && !(st[i] && (st[i] < 3 ? 0 : 1) === s.team)) nowe += 1 / 3; if (d >= 4 && drogi[c]) { const q = nowe * .5 / (d + 1.5 + skret * 1.5) * Math.min(1, d / 9); if (q >= best) { best = q; bd = d; } } }
      if (bd) G.push({ v: best, x: s.p.x + x * bd, z: s.p.z + z * bd });
    }
    return G.sort((a, b) => b.v - a.v);
  },
  // malarz ścian: idzie do kawałka ściany z największą ilością wolnego miejsca, staje i zamalowuje pole po polu
  sciana(s) {
    const o = Farba.o, st = Farba.stan, T = this.bot(s), mok = Farba.zalane, obce = i => !mok[i] && !(st[i] && (st[i] < 3 ? 0 : 1) === s.team); let q = s.st; s.trzyma = false;
    if (!q) {
      const O = this.plan.sciany.filter(e => e.skad[s.narz] && e.nie[s.team] < this.czasT && e.moje[s.team] < e.pola.length * .7).map(e => ({ e, v: (e.pola.length - e.moje[s.team]) * e.waga / (Math.hypot(e.x - s.p.x, e.z - s.p.z) + 8) * (this.h.soldiers.some(k => k !== s && k.team === s.team && k.st && Math.hypot(k.st.x - e.x, k.st.z - e.z) < 5) ? .4 : 1) })).sort((a, b) => b.v - a.v);
      if (!O.length) return null; q = s.st = pick(O.slice(0, T.z)).e; s.stT = 22; s.pudla = 0; s.aim = null; s.slepe = new Set(); s.bot.repath = 0; s.namysl = T.przerwa * .7;
    }
    const m = q.skad[s.narz], d = Math.hypot(m.x - s.p.x, m.z - s.p.z), M = { x: m.x, y: m.y, z: m.z, r: 1.6, stay: true }; if (s.stT <= 0) { q.nie[s.team] = this.czasT + 15; s.st = s.aim = null; return M; } if (d > 1.7 || !s.ground) return M;
    if ((s.aimT = (s.aimT || 0) - 1) <= 0 || !s.aim) {      // następne pole blisko poprzedniego, żeby ręka nie skakała
      s.aimT = 8; const y = s.p.y + 1.55, z = this.zasieg(s) - .15; let b = -1, bd = 1e9; for (const i of q.pola) { if (!obce(i) || s.slepe.has(i)) continue; const x = s.p.x - o.px[i], w = s.p.z - o.pz[i], h = y - o.py[i], l = Math.hypot(x, h, w); if (l > z || x * o.nx[i] + w * o.nz[i] < .26 * l) continue; const k = s.aim ? Math.hypot(o.px[i] - s.aim.x, o.py[i] - s.aim.y, o.pz[i] - s.aim.z) : l; if (k < bd) { bd = k; b = i; } }
      // pole zasłonięte czymś po drodze omija
      if (b >= 0) { const e = V3(s.p.x, y, s.p.z), k = V3(o.px[b] + o.nx[b] * .06, o.py[b], o.pz[b] + o.nz[b] * .06).sub(e), l = k.length(), c = rayWorld(e, k.divideScalar(l), l + .4); if (Math.abs(c.t - l) > .3) { s.slepe.add(b); s.aimT = 0; if (s.slepe.size < 14) return M; b = -1; } }
      if (b < 0 || s.pudla > 1) { q.nie[s.team] = this.czasT + 12; s.st = s.aim = null; return M; } s.aim = V3(o.px[b], o.py[b], o.pz[b]);
    }
    if (s.namysl > 0) s.namysl -= 1 / 60;
    s.trzyma = !s.pusty && s.zb > 5 && !(s.namysl > 0) && Math.abs(angleOf(Math.atan2(s.p.x - s.aim.x, s.p.z - s.aim.z) - s.yaw)) < .4; return M;
  },
  // bot, który przez kilka sekund nie rusza się z miejsca, choć powinien iść, wraca do bazy
  utknal(s, dt) {
    if ((s.utkT = (s.utkT || 0) + dt) < 1) return; s.utkT = 0; const m = s.st && s.st.skad[s.narz], ma = s.przerwa > 0 || m && Math.hypot(m.x - s.p.x, m.z - s.p.z) < 2;
    if (ma || s.ux === undefined || Math.hypot(s.p.x - s.ux, s.p.z - s.uz) > 1.5) { s.ux = s.p.x; s.uz = s.p.z; s.utk = 0; } else if (++s.utk >= 5) { s.utk = 0; if (this.wSwojej(s)) return; this.powrot(s); s.ux = s.p.x; s.uz = s.p.z; }
  },
  mission(s) {
    // po wiadro ze zrzutu biegnie tylko ten, kto ma blisko
    const Z = Akcje.misja(s); if (Z && Math.hypot(Z.x - s.p.x, Z.z - s.p.z) < 28) { if (!s.poPaczke) { s.poPaczke = true; s.bot.repath = 0; s.bot.path = []; s.st = s.aim = null; } s.cel = null; s.trzyma = false; return Z; } s.poPaczke = false;
    if (s.rola === 'sciany') { const M = this.sciana(s); if (M) return M; } else s.trzyma = false;
    const o = Farba.o, st = Farba.stan, T = this.bot(s), stoj = () => ({ x: s.p.x, y: s.p.y, z: s.p.z, r: 3 }); if (s.przerwa > 0) return stoj();
    // zaczepił się o coś: wybiera inny kierunek
    if ((s.stoiT = (s.stoiT || 0) - 1) <= 0) { s.stoiT = 50; if (s.cel && s.sx0 !== undefined && Math.hypot(s.p.x - s.sx0, s.p.z - s.sz0) < 1) { s.celT = 0; s.zator = 3; } s.sx0 = s.p.x; s.sz0 = s.p.z; }
    const c = s.cel; if (c && s.celT > 0 && Math.hypot(c.x - s.p.x, c.z - s.p.z) > 1.8) return c;
    if (c) { s.cel = null; s.biegi = (s.biegi || 0) + 1; if (T.przerwa && s.biegi % T.co === 0) { s.przerwa = T.przerwa; return stoj(); } }
    s.bot.repath = 0; if (s.zator > 0) s.zator--; const G = this.pasy(s), g = G.length && G[0].v > .3 ? pick((s.zator > 0 ? G : G.slice(0, T.z)).filter(q => s.zator > 0 || q.v > G[0].v * .6)) : null; if (g) { s.celT = 5; s.sek = -1; s.bot.path = [{ x: s.p.x, z: s.p.z }, { x: g.x, z: g.z }]; s.bot.pi = 1; s.bot.repath = 5; return s.cel = { x: g.x, y: Laka.dol(g.x, g.z), z: g.z, r: 1.4 }; }
    // w pobliżu wszystko już zamalowane: biegnie tam, gdzie jest najwięcej do zrobienia, najlepiej z dala od kolegów
    const O = this.plan.sektory.map((q, i) => ({ i, v: (q.pola.length - q.moje[s.team]) / (Math.hypot(q.x - s.p.x, q.z - s.p.z) + 8) * (this.h.soldiers.some(e => e !== s && e.team === s.team && (e.sek === i || Math.hypot(e.p.x - q.x, e.p.z - q.z) < 7)) ? .4 : 1) })).sort((a, b) => b.v - a.v);
    s.sek = pick(O.slice(0, T.z)).i; const P = this.plan.sektory[s.sek].pola; let i = pick(P); for (let n = 0; n < 12 && st[i] && (st[i] < 3 ? 0 : 1) === s.team; n++) i = pick(P); s.celT = 12; return s.cel = { x: o.px[i], y: o.py[i], z: o.pz[i], r: 1.4 };
  },
};
