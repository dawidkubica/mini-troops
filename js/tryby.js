// Tryby rozgrywki: łapanie i słodka flaga (tort i lizak). Każdy działa na każdej mapie.
// Pozostałe mają własne pliki: ciasto.js, ratunek.js, posterunek.js, diament.js, listonosz.js i porzadek.js.

const TRYBY = {
  lapanie: { name: 'Łapanie', limit: 30, czas: 300, opis: { siec: 'Owijaj przeciwników siecią. Wygrywa drużyna, która pierwsza złapie 30.', laser: 'Nokautuj przeciwników laserem. Dron zabierze ich na start. Wygrywa drużyna, która pierwsza zrobi 30 nokautów.' } },
  flaga: { name: 'Słodka flaga', limit: 3, czas: 420, opis: 'Zabierz przeciwnikom ich smakołyk i zanieś go do swojej bazy. Wygrywają trzy dostawy.' },
  ratunek: { name: 'Do ostatniego', limit: 5, czas: 480, opis: { laser: 'Komu wyczerpie się bateria, ten jeszcze przez minutę się czołga. Podejdź, a weźmiesz go na ramię i zaniesiesz do ładowarki. Raz w meczu możesz wezwać drona. Wygrywa drużyna, w której ktoś jeszcze stoi.', siec: 'Kto się zaplącze, ten jeszcze przez minutę powoli kica. Podejdź, a weźmiesz go na ramię i zaniesiesz do rozplątywarki. Raz w meczu możesz wezwać drona. Wygrywa drużyna, w której ktoś jeszcze stoi.' } },
  ciasto: { name: 'Pieczenie ciasta', limit: 6, czas: 90, kolumna: 'Ciasta', opis: 'Każdy ma jedno życie na rundę. Jedna drużyna wkłada ciasto do piekarnika A albo B, druga pilnuje piekarników, a gdy ciasto już się piecze, musi je wyjąć. Po pięciu rundach zamiana. Wygrywa sześć rund.' },
  posterunek: { name: 'Gorący Posterunek', limit: 120, czas: 300, kolumna: 'Strefa', opis: 'Zajmijcie świecącą strefę: co sekundę punkt dostaje drużyna, która jest w niej sama. Jeden rywal w środku zatrzymuje punkty. Każdy ma dwa dymy na cały mecz. Strefa co pół minuty przeskakuje, a następną widać wcześniej. Wygrywa 120 punktów.' },
  diament: { name: 'Diamentowy skarb', limit: 40, czas: 300, kolumna: 'Skarb', opis: { laser: 'Rozładowany rywal gubi diament. Zbieraj je do plecaka i odnoś do swojej bazy, bo po nokaucie tracisz połowę. Diamenty kolegów ratuj przed rywalami. Wygrywa 40 punktów.', siec: 'Złapany rywal gubi diament. Zbieraj je do plecaka i odnoś do swojej bazy, bo gdy cię złapią, tracisz połowę. Diamenty kolegów ratuj przed rywalami. Wygrywa 40 punktów.' } },
  listonosz: { name: 'Listonosz', limit: LISTONOSZ.cel, czas: LISTONOSZ.czas, opis: { laser: 'Podnoś paczki i zanoś je do swojej skrzynki. Trafiony kurier gubi paczki i wtedy można je przejąć. Paczkę możesz podać koledze. Priorytet liczy się podwójnie. Wygrywa 15 punktów albo więcej po trzech minutach.', siec: 'Podnoś paczki i zanoś je do swojej skrzynki. Złapany kurier gubi paczki i wtedy można je przejąć. Paczkę możesz podać koledze. Priorytet liczy się podwójnie. Wygrywa 15 punktów albo więcej po trzech minutach.' } },
};

// „Łapanie motyli” nie jest na liście trybów w menu: ma własne podmenu i zasady w pliku laka.js.
TRYBY.motyle = { name: 'Łapanie motyli', limit: Infinity, czas: LAKA.czas, opis: 'Spokojna wyprawa z siatką.' };

// Cechy trybu: reszta gry pyta o nie, a nie o nazwę trybu, więc nowy tryb wystarczy opisać tutaj.
// bron - strzelanie, celowanie, zmiana broni; bez niej przycisk strzału woła uzyj() modułu trybu, a ładowanie odloz()
// narzedzia - zamiast broni pędzel i spray: strzał się trzyma, działa celowanie i zmiana narzędzia
// zycie - bateria i ochrona po powrocie   dron, dym - wzywanie drona i dymy   akcje - losowe akcje; zamiast „tak” może tu być własny zestaw trybu (patrz akcje.js)   noc - mecz może być w nocy
// wybuchy - erupcje wulkanu   slizgBotow - boty robią wślizgi   tlo - tryb działa też w tle menu   muzyka - własny utwór
const WOJSKO = { bron: true, zycie: true, dron: true, dym: true, akcje: true, noc: true, wybuchy: true, slizgBotow: true, tlo: false, muzyka: null };
TRYBY.farbka = { name: 'Bieg z kolorową farbką', limit: Infinity, czas: FARBKA.czas, opis: 'Malujcie podłogę bieganiem, a ściany pędzlem albo sprayem.' };
TRYBY.porzadek = { name: 'Porządek w pokoju', limit: PORZADEK.ile + PORZADEK.fala.ile, czas: PORZADEK.czas, opis: 'Zbierajcie śmieci i segregujcie je do koszy w swojej bazie.' };
for (const k in TRYBY) TRYBY[k].cechy = WOJSKO;
TRYBY.listonosz.cechy = { ...WOJSKO, dron: false, akcje: LISTONOSZ.akcje };
TRYBY.motyle.cechy = { bron: false, zycie: false, dron: false, dym: false, akcje: false, noc: false, wybuchy: false, slizgBotow: false, tlo: true, muzyka: 'motyle' };
TRYBY.farbka.cechy = { ...WOJSKO, bron: false, narzedzia: true, zycie: false, dron: false, akcje: FARBKA.akcje, wybuchy: false, tlo: true };
TRYBY.porzadek.cechy = { ...TRYBY.motyle.cechy, slizgBotow: true, muzyka: null };
// tryby z własną kartą na ekranie startowym i własnym podmenu; Listonosz też ma własną kartę, ale korzysta z podmenu laserów i sieci
const wlasny = id => id === 'motyle' || id === 'farbka' || id === 'porzadek';

const Tryb = {
  id: 'lapanie', on: false, h: null, items: [], ovens: [], pads: [], marks: [], text: '', bar: null,
  get lim() { return TRYBY[this.id].limit; }, get ratuje() { return this.on && this.id === 'ratunek'; },
  get modul() { return this.on ? this.id === 'posterunek' ? Posterunek : this.id === 'diament' ? Diament : this.id === 'ciasto' ? Ciasto : this.id === 'motyle' ? Laka : this.id === 'farbka' ? Farbka : this.id === 'listonosz' ? Listonosz : this.id === 'porzadek' ? Porzadek : null : null; },
  // dopóki tryb nie wystartował, obowiązują zwykłe zasady; cechy samego trybu są w TRYBY[id].cechy
  get cechy() { return this.on ? TRYBY[this.id].cechy : WOJSKO; },
  // tryb z jednym życiem na rundę
  get taktyka() { return this.on && this.id === 'ciasto'; }, stoi(s) { return this.taktyka && Ciasto.stoi(s); },

  build(h) {
    this.h = h; const put = (fn, m = M.plastic) => { const q = new Merge(); fn(q); const s = q.mesh(m); s.visible = false; scene.add(s); return s; };
    const tort = put(q => { q.add(G.cyl, '#ffffff', xf(0, .05, 0, 0, 0, 0, .85, .08, .85)); q.add(G.cyl, '#ffd9a0', xf(0, .3, 0, 0, 0, 0, .68, .44, .68)); q.add(G.cyl, '#ff8fc2', xf(0, .54, 0, 0, 0, 0, .7, .1, .7)); q.add(G.cyl, '#fff3d6', xf(0, .74, 0, 0, 0, 0, .46, .34, .46)); q.add(G.cyl, '#ff8fc2', xf(0, .93, 0, 0, 0, 0, .48, .08, .48)); for (let i = 0; i < 10; i++) { const a = i * .628; q.add(G.sphL, '#ffffff', xf(Math.cos(a) * .6, .62, Math.sin(a) * .6, 0, 0, 0, .1)); q.add(G.sphL, RAINBOW[i % 8], xf(Math.cos(a) * .69, .3, Math.sin(a) * .69, 0, 0, 0, .06)); } q.add(G.cyl, '#8fdcf5', xf(0, 1.12, 0, 0, 0, 0, .06, .36, .06)); q.add(G.sphL, '#ffb52e', xf(0, 1.38, 0, 0, 0, 0, .07, .12, .07)); for (const a of [0, 2.1, 4.2]) q.add(G.sphL, '#ff2e4d', xf(Math.cos(a) * .3, 1.04, Math.sin(a) * .3, 0, 0, 0, .1)); });
    const lizak = put(q => { q.add(G.cyl, '#ffffff', xf(0, .5, 0, 0, 0, 0, .07, 1, .07)); q.add(G.cyl, '#ff9f1c', xf(0, 1.35, 0, Math.PI / 2, 0, 0, .62, .2, .62)); for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 50; i++) { const a = i / 50 * 15.7, r = .04 + i / 50 * .53; pts.push(V3(Math.cos(a) * r, 1.35 + Math.sin(a) * r, s * .1)); } q.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .05, 6), '#fffaf0'); } for (const s of [-1, 1]) q.add(G.sph, '#ff5fa2', xf(s * .17, .8, 0, 0, 0, s * .5, .18, .1, .08)); q.add(G.sphL, '#ffd23f', xf(0, .8, 0, 0, 0, 0, .09)); });
    const blacha = put(q => { q.add(rbox(1.3, .12, .95, .05), '#aeb9cc', xf(0, .06, 0)); q.add(rbox(1.14, .3, .8, .12), '#ffe3a8', xf(0, .22, 0)); for (let i = 0; i < 7; i++) q.add(G.sphL, i % 2 ? '#ff5fa2' : '#7a4a2a', xf(-.42 + i * .14, .38, Math.sin(i * 2) * .22, 0, 0, 0, .07)); });
    this.meshes = { tort, lizak, blacha };
    this.pads = [0, 1].map(t => put(q => { const c = TEAMS[t]; q.add(new THREE.CylinderGeometry(2.3, 2.5, .14, 36), c.dark, xf(0, .05, 0)); q.add(new THREE.CylinderGeometry(1.95, 1.95, .16, 36), c.light, xf(0, .06, 0)); for (let i = 0; i < 12; i++) { const a = i * .5236; q.add(G.sphL, i % 2 ? '#ffffff' : c.body, xf(Math.cos(a) * 2.15, .16, Math.sin(a) * 2.15, 0, 0, 0, .16)); } }));
    // piekarnik: okienko świeci, a z komina leci para
    this.ovens = [0, 1].map(i => { const c = i ? '#35a7e8' : '#ff6fb5', g = new THREE.Group(), m = put(q => { q.add(rbox(2.1, 2, 1.7, .14), c, xf(0, 1.05, 0)); q.add(rbox(2.3, .16, 1.9, .07), '#fffaf0', xf(0, 2.1, 0)); q.add(rbox(1.75, 1.05, .1, .08), '#fffaf0', xf(0, .85, .86)); q.add(G.cyl, '#39405a', xf(0, 1.48, .98, 0, 0, Math.PI / 2, .05, 1.4, .05)); for (const x of [-.6, -.2, .2, .6]) q.add(G.cyl, '#ffd23f', xf(x, 1.78, .88, Math.PI / 2, 0, 0, .11, .12, .11)); q.add(G.cyl, '#aeb9cc', xf(.65, 2.7, -.4, 0, 0, 0, .2, 1.2, .2)); q.add(G.cone, c, xf(.65, 3.45, -.4, 0, 0, 0, .36, .35, .36)); for (const x of [-.8, .8]) for (const z of [-.6, .6]) q.add(G.cyl, '#39405a', xf(x, .06, z, 0, 0, 0, .12, .12, .12)); });
      m.visible = true; g.add(m); const glow = new THREE.Mesh(rbox(1.4, .72, .06, .05), new THREE.MeshBasicMaterial({ color: '#4a3550' })); glow.position.set(0, .85, .91); g.add(glow); const cake = tort.clone(); cake.position.set(-.35, 2.2, .1); cake.visible = false; g.add(cake); g.visible = false; scene.add(g); return { g, glow, cake, name: i ? 'B' : 'A' }; });
  },

  // ---------- miejsca na mapie ----------
  spots() {
    if (cur.spots) return this.modul === Laka && cur.sloikPoz ? { ...cur.spots, base: cur.sloikPoz } : cur.spots;
    if (cur.graph) { const y = cur.base[0][0][2]; return cur.spots = { base: [[-49.5, -.6, y], [49.5, .6, y]], oven: [[0, -38.8, 20, 0], [0, 38.8, 20, Math.PI]] }; }
    const flood = (x, z) => { const F = new Int16Array(NX * NZ).fill(-1), s = freeCell(x, z), Q = [s]; F[s] = 0; for (let k = 0; k < Q.length; k++) { const c = Q[k], i = c % NX, j = (c / NX) | 0; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (a >= 0 && b >= 0 && a < NX && b < NZ) { const q = b * NX + a; if (!grid[q] && F[q] < 0) { F[q] = F[c] + 1; Q.push(q); } } } return F; };
    const ok = (k, r) => { const x = cellX(k % NX), z = cellZ((k / NX) | 0), y = groundY(x, z); if (grid[k] || Math.abs(x) > 56 || Math.abs(z) > 41 || depthAt(x, z) > 0 || floorBlocked(x, z, r) || rayWorld(_a.set(x, y + .4, z).clone(), V3(0, 1, 0), 5).col) return false; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (Math.abs(groundY(x + a, z + b) - y) > .45) return false; for (const p of powerups) if (Math.hypot(p.x - x, p.z - z) < r + .8) return false; return true; };
    const mid = cur.base.map(b => [b.reduce((s, q) => s + q[0], 0) / b.length, b.reduce((s, q) => s + q[1], 0) / b.length]), F0 = mid.map(m => flood(...m)), base = [];
    for (const t of [0, 1]) { let best = null, bd = 1e9; for (let k = 0; k < NX * NZ; k++) { if (F0[0][k] < 0 || F0[1][k] < 0) continue; const x = cellX(k % NX), z = cellZ((k / NX) | 0), d = Math.hypot(x - mid[t][0], z - mid[t][1]); if (d < bd && ok(k, 2.2)) { bd = d; best = [x, z, groundY(x, z)]; } } base.push(best || [...mid[t], groundY(...mid[t])]); }
    const A = flood(base[0][0], base[0][1]), B = flood(base[1][0], base[1][1]), C = []; for (let k = 0; k < NX * NZ; k++) if (A[k] > 6 && B[k] > 6 && ok(k, 2.4)) C.push({ x: cellX(k % NX), z: cellZ((k / NX) | 0), a: A[k], b: B[k], u: Math.abs(A[k] - B[k]) });
    let lim = 6; while (lim < 60 && C.filter(c => c.u <= lim).length < 12) lim += 3; const K = C.filter(c => c.u <= lim); let best = [K[0], K[K.length - 1]], bs = -1e9; for (const p of K) for (const q of K) { const d = Math.hypot(p.x - q.x, p.z - q.z), v = Math.min(d, 46) - p.u - q.u - (p.a + p.b + q.a + q.b) * .12; if (v > bs) { bs = v; best = [p, q]; } }
    const m = [(base[0][0] + base[1][0]) / 2, (base[0][1] + base[1][1]) / 2]; return cur.spots = { base, oven: best.map(p => [p.x, p.z, groundY(p.x, p.z), Math.atan2(m[0] - p.x, m[1] - p.z)]) };
  },

  // w trybach bez wojska na mapie zostają tylko gwiazdki, a baterie i tarcze znikają
  gwiazdki(on) { if (cur) for (const p of powerups) if (on ? p.type !== 'gwiazda' : p.off > 1e8 && p.type !== 'dron') { p.off = on ? 1e9 : 0; p.m.visible = !on; } },

  // ---------- początek i koniec ----------
  stop() {
    this.state = ''; this.on = false; this.items = []; Ratunek.stop(); Posterunek.stop(); Diament.stop(); Ciasto.stop(); Laka.stop(); Farbka.stop(); Listonosz.stop(); Porzadek.stop(); this.marks.length = 0; this.text = ''; this.bar = null; for (const k in this.meshes) this.meshes[k].visible = false; for (const p of this.pads) p.visible = false; for (const o of this.ovens) o.g.visible = false;
    for (const m of MAPY) if (m.ovenCols) for (const c of m.ovenCols) if (c.on) { c.on = false; if (m === cur) buildGrid(); }
  },
  start() {
    this.stop(); this.on = this.id !== 'lapanie'; if (!this.on) return; if (this.modul === Laka) Laka.bazy(this.spots().base); const S = this.spots();
    this.pads.forEach((p, t) => { p.position.set(S.base[t][0], S.base[t][2], S.base[t][1]); p.visible = this.id !== 'posterunek'; });
    if (this.modul) this.modul.start(); else if (this.id === 'ratunek') Ratunek.start();
    else if (this.id === 'flaga') this.items = ['tort', 'lizak'].map((k, t) => this.home({ m: this.meshes[k], team: t, name: k, at: S.base[t] }));
  },
  home(it) { it.state = 'home'; it.by = null; it.p = V3(it.at[0], it.at[2] + .15, it.at[1]); it.t = 0; it.v = null; it.m.visible = true; return it; },

  // złapany albo wypadł poza mapę: smakołyk zostaje na miejscu
  lose(s) { if (!this.on) return; if (this.modul) { if (this.modul.lose) this.modul.lose(s); return; } for (const it of this.items) if (it.by === s) { it.by = null; it.state = 'down'; it.t = 0; it.p.copy(s.p); it.p.y += .3; it.v = V3(0, 4, 0); it.r = .5; it.h = .8; it.wn = { x: 0, z: 0 }; it.ground = null; this.h.toast(it.team === this.h.me().team ? 'Wasz ' + it.name + ' leży na ziemi!' : it.name === 'tort' ? 'Tort upuszczony!' : 'Lizak upuszczony!'); } },

  step(dt, time) {
    if (this.ratuje) return Ratunek.step(dt, time); if (this.modul) return this.modul.step(dt, time);
    if (!this.on) return; const S = this.h.soldiers, sp = this.spots(), me = this.h.me(); this.bar = null;
    for (const it of this.items) {
      if (it.state === 'held') { const s = it.by; it.p.copy(s.p); const f = s.crouch ? .75 : 1.05; it.m.position.set(s.p.x + Math.sin(s.yaw) * .62, s.p.y + f, s.p.z + Math.cos(s.yaw) * .62); it.m.rotation.set(0, s.yaw, 0); it.m.scale.setScalar(.62); continue; }
      if (it.state === 'oven') { it.m.visible = false; continue; }
      if (it.state === 'down') {
        it.t += dt; it.v.y -= 28 * dt; it.oy = it.p.y; it.ground = it.wall = null; it.p.addScaledVector(it.v, dt); collide(it); if (it.ground) it.v.set(0, 0, 0);
        const g = it.ground, bad = depthAt(it.p.x, it.p.z) > .6 || (World.lava && World.lava(it.p.x, it.p.z) < 1.1) || (g && (g.net || g.bounce)) || it.p.y < -3; if (bad || it.t > 18) { this.home(it); this.h.toast(it.name === 'tort' ? 'Tort wrócił do bazy' : 'Lizak wrócił do bazy'); Snd.power(it.p); continue; }
      }
      it.m.position.set(it.p.x, it.p.y + .12 + Math.sin(time * 2.5) * .1, it.p.z); it.m.rotation.set(0, time * 1.2, 0); it.m.scale.setScalar(1.15);
      for (const s of S) { if (!s.alive || Math.hypot(s.p.x - it.p.x, s.p.z - it.p.z) > 1.7 || Math.abs(s.p.y - it.p.y) > 2.2) continue;
        const own = s.team === it.team;
        if (!own) { it.state = 'held'; it.by = s; Snd.power(s.p); this.h.toast(s === me ? 'Masz go! Wracaj do bazy!' : own ? '' : s.team === me.team ? 'Mamy smakołyk! Osłaniaj!' : 'Zabrali wam ' + it.name + '!'); break; }
        if (own && it.state === 'down') { this.home(it); Snd.power(s.p); this.h.toast(it.team === me.team ? 'Odzyskany ' + it.name + '!' : (it.name === 'tort' ? 'Tort' : 'Lizak') + ' wrócił do bazy'); break; }
      }
    }
    this.flag(sp, me);
  },
  flag(sp, me) {
    for (const it of this.items) if (it.state === 'held') { const s = it.by, b = sp.base[s.team]; if (Math.hypot(s.p.x - b[0], s.p.z - b[1]) < 2.8 && Math.abs(s.p.y - b[2]) < 2.5) { this.h.score[s.team]++; s.pts++; burst(V3(b[0], b[2] + 2, b[1]), RAINBOW, 40, 8, .26, 1.6, .6); Snd.scored(); this.home(it); this.h.toast(s === me ? 'Dostarczone! Punkt!' : s.team === me.team ? 'Punkt dla nas!' : 'Punkt dla przeciwników'); } }
    const mine = this.items[me.team], his = this.items[1 - me.team], K = this.marks; K.length = 0; const b = sp.base[me.team];
    if (his.by === me) { this.text = 'Zanieś ' + (his.name === 'lizak' ? 'lizaka' : 'tort') + ' do swojej bazy!'; K.push({ x: b[0], y: b[2] + 2.6, z: b[1], t: 'Baza', c: 'cel' }); }
    else if (his.by) { this.text = 'Osłaniaj kolegę ze smakołykiem'; K.push({ x: his.p.x, y: his.p.y + 2.8, z: his.p.z, t: 'Osłaniaj', c: 'cel' }); }
    else { this.text = 'Zabierz przeciwnikom ' + (his.name === 'lizak' ? 'lizaka' : 'tort'); K.push({ x: his.p.x, y: his.p.y + 2.4, z: his.p.z, t: his.name === 'lizak' ? 'Lizak' : 'Tort', c: 'cel' }); }
    if (mine.state !== 'home') { K.push({ x: mine.p.x, y: mine.p.y + 2.8, z: mine.p.z, t: 'Odzyskaj', c: 'uwaga' }); if (his.by !== me) this.text = 'Odzyskaj ' + (mine.name === 'lizak' ? 'lizaka' : 'tort') + '!'; }
  },

  // ---------- zadania botów ----------
  // r: jak blisko trzeba podejść, stay: stój w miejscu, carry: niesie smakołyk
  mission(s) {
    if (this.ratuje) return Ratunek.mission(s); if (this.modul) return this.modul.mission(s);
    if (!this.on) return null; const sp = this.spots(), at = (p, r, o) => ({ x: p.x, y: p.y, z: p.z, r, ...o }), base = t => ({ x: sp.base[t][0], y: sp.base[t][2], z: sp.base[t][1] }), i = s.i;
    if (this.id === 'flaga') {
      const mine = this.items[s.team], his = this.items[1 - s.team]; if (his.by === s) return at(base(s.team), .8, { carry: true });
      if (mine.state === 'down' ? i >= 2 : mine.state === 'held' && i >= 3) return at(mine.p, .8);
      if (i < 3) return his.by ? at(his.p, 5) : at(his.p, .7); return i === 4 ? at(base(s.team), 11) : null;
    }
  },
};
