// Tryb „Łapanie motyli”: spokojna zabawa bez broni. Żołnierzyki zamieniają się w podróżników z siatkami,
// łapią motyle po jednym i wpuszczają je do szklanego słoika w swojej bazie. Boty też łapią, ale legendarne motyle zostawiają graczowi.

// ile: motyli naraz na mapie   nowy: po ilu sekundach przylatuje następny [od, do]   zasieg: jak daleko sięga siatka gracza w metrach   oddaje: jak blisko słoika trzeba podejść
// czas: długość wyprawy w sekundach   sloik: ile razy słoik jest większy od podstawowego (3,9 m)
// wlasne: jak często wypada gatunek z tej mapy zamiast wspólnego   nieznane: ile razy chętniej przylatuje gatunek, którego gracz jeszcze nie ma
// legenda: szansa na pierwszego i drugiego legendarnego w meczu, sekundy meczu, w których przylatuje [od, do], i ile sekund zostaje
// bot: przerwa między motylami [od, do] i szansa, że machnięcie się uda
const LAKA = { czas: 180, sloik: 1.65, ile: 12, nowy: [2, 6], zasieg: 3.1, oddaje: 5.8, macha: .42, wlasne: .42, nieznane: 1.7, szybko: { pospolity: 2.2, rzadki: 2.6, bardzo: 3, legendarny: 3.3 },
  legenda: { szansa: [.45, .1], kiedy: [[25, 80], [115, 130]], zostaje: 50 }, bot: { przerwa: [14, 30], umie: .6 } };

// album gracza: co już złapał; zapisany na tym urządzeniu
const Album = {
  K: 'mini-troops-motyle', d: {},
  wczytaj() { try { const o = JSON.parse(localStorage.getItem(this.K) || '{}'); for (const m of MOTYLE) if (o[m.id] && o[m.id].n > 0) this.d[m.id] = { n: o[m.id].n | 0, kiedy: +o[m.id].kiedy || 0 }; } catch (e) {} },
  ma(id) { return !!this.d[id]; }, get ile() { return Object.keys(this.d).length; },
  dodaj(id) { const nowy = !this.d[id], q = this.d[id] = this.d[id] || { n: 0, kiedy: Date.now() }; q.n++; try { localStorage.setItem(this.K, JSON.stringify(this.d)); } catch (e) {} return nowy; },
};
const motyleMapy = id => MOTYLE.filter(m => !m.mapa || m.mapa === id);

const Laka = {
  h: null, on: false, nowe: new Set(), wolne: [], sloiki: [], zmiana: null,
  // h: { soldiers, score, me(), gracz(s), toast(t), wGrze(), karta(m, typ) }
  build(h) {
    this.h = h; Album.wczytaj(); Skrzydla.build();
    // słoik: szkło, metalowy brzeg, trawa z gałązką w środku i pokrywka, która się unosi, gdy motyl wlatuje
    this.szklo = mat({ color: '#d8f4ff', transparent: true, opacity: .09, roughness: .03, depthWrite: false, side: THREE.DoubleSide }, 1.3);
    const profil = [[1.2, .1], [1.32, .22], [1.32, 2.75], [1.2, 3.05], [1.02, 3.2], [1.02, 3.42]].map(p => new THREE.Vector2(...p));
    this.sloiki = [0, 1].map(t => {
      const g = new THREE.Group(), c = TEAMS[t], q = new Merge(), w = new THREE.Mesh(new THREE.LatheGeometry(profil, 40), this.szklo); w.renderOrder = 2; g.add(w);
      q.add(new THREE.CylinderGeometry(1.24, 1.3, .16, 32), '#8a5f3c', xf(0, .16, 0)); q.add(new THREE.CylinderGeometry(1.2, 1.24, .12, 32), '#6fbf4a', xf(0, .28, 0)); q.add(new THREE.TorusGeometry(1.34, .07, 8, 40), c.body, xf(0, .16, 0, Math.PI / 2, 0, 0)); q.add(new THREE.TorusGeometry(1.05, .06, 8, 36), c.body, xf(0, 3.22, 0, Math.PI / 2, 0, 0));
      q.add(limb([-.35, .3, .1], [.05, 1.5, -.05], .07, .05), '#8a5f3c'); q.add(limb([.05, 1.5, -.05], [.55, 2.2, .1], .05, .03), '#8a5f3c'); q.add(limb([-.05, 1.2, 0], [-.55, 1.9, -.2], .045, .03), '#8a5f3c'); for (const [x, y, z, a] of [[.55, 2.2, .1, .5], [.34, 1.95, .16, -.6], [-.55, 1.9, -.2, 2.4], [-.36, 1.7, .02, 1], [.12, 1.6, .16, .2]]) q.add(G.sphL, '#5fc24a', xf(x, y, z, .4, a, .3, .2, .035, .11));
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .25 + (i * .37 % 1) * .85; q.add(G.cone, i % 2 ? '#7fd45a' : '#5fb83f', xf(Math.cos(a) * r, .47, Math.sin(a) * r, .12 * Math.sin(i), 0, .12 * Math.cos(i), .035, .3 + i % 3 * .1, .035)); } for (const [x, z, k] of [[.7, .5, '#ff8fc2'], [-.75, .4, '#ffd23f'], [.2, -.8, '#ffffff']]) { q.add(limb([x, .3, z], [x, .75, z], .025), '#4a9a3a'); for (let i = 0; i < 5; i++) q.add(G.sphL, k, xf(x + Math.cos(i * 1.257) * .09, .78, z + Math.sin(i * 1.257) * .09, 0, 0, 0, .075, .04, .075)); q.add(G.sphL, '#f0a020', xf(x, .8, z, 0, 0, 0, .05)); }
      g.add(q.mesh(M.plastic)); const p = new Merge(); p.add(new THREE.CylinderGeometry(1.14, 1.14, .3, 36), c.body, xf(0, .15, 0)); p.add(new THREE.TorusGeometry(1.14, .04, 8, 36), c.light, xf(0, .02, 0, Math.PI / 2, 0, 0)); p.add(new THREE.CylinderGeometry(.9, .98, .08, 32), c.light, xf(0, .33, 0)); for (let i = 0; i < 6; i++) p.add(G.cyl, c.dark, xf(Math.cos(i * 1.05) * .55, .36, Math.sin(i * 1.05) * .55, 0, 0, 0, .07, .05, .07)); p.add(G.sph, '#ffd23f', xf(0, .48, 0, 0, 0, 0, .16));
      const wieko = p.mesh(M.plastic); wieko.position.y = 3.42; g.add(wieko); g.scale.setScalar(LAKA.sloik); g.visible = false; scene.add(g); return { g, wieko, otw: 0, w: [] };
    });
    // kwiaty: jeden wspólny model na mecz, stawiany w wylosowanych miejscach
    this.kwiaty = null;
  },
  // ziemia pod nogami: na mapach piętrowych liczy się pomost
  dol(x, z) { return cur.navY ? Math.max(groundY(x, z), cur.navY(x, z)) : groundY(x, z); },

  // słoik jest szeroki, więc staje w najbliższym bazie miejscu, gdzie jest równo, nic nie zasłania i da się go obejść; wynik zapamiętuje mapa
  bazy(B) {
    if (cur.graph) return B; if (cur.sloikPoz) return cur.sloikPoz; if (!cur.osiag) Ratunek.zasiegBotow(); const R = 1.32 * LAKA.sloik, H = 4.2 * LAKA.sloik, gora = V3(0, 1, 0);
    const pasuje = (x, z, y0, luz) => { const y = groundY(x, z); if (Math.abs(x) > 57 || Math.abs(z) > 43 || Math.abs(y - y0) > 2 || !cur.osiag[toJ(z) * NX + toI(x)] || depthAt(x, z) > 0 || (World.lava && World.lava(x, z) < R + 1.5) || floorBlocked(x, z, R + luz)) return false; for (let a = 0; a < 9; a++) { const r = a < 8 ? R : 0, u = x + Math.cos(a * .785) * r, v = z + Math.sin(a * .785) * r; if (Math.abs(groundY(u, v) - y) > .35 || rayWorld(V3(u, y + .6, v), gora, H).col) return false; } return true; };
    return cur.sloikPoz = B.map(b => { for (const luz of [1.7, .9, .3]) for (let d = 0; d <= 11; d += .75) for (let i = 0, n = d ? 20 : 1; i < n; i++) { const x = b[0] + Math.cos(i * 6.283 / n) * d, z = b[1] + Math.sin(i * 6.283 / n) * d; if (pasuje(x, z, b[2], luz)) return [x, z, groundY(x, z)]; } return b; });
  },

  // ---------- początek i koniec ----------
  start() {
    this.stop(); this.on = true; const S = Tryb.spots(), h = this.h; Skrzydla.od(); this.czas = 0; this.czekaj = 0; this.leg = null; this.zlapane = 0; this.nowe = new Set();
    for (const p of powerups) if (p.type !== 'gwiazda') { p.off = 1e9; p.m.visible = false; }      // zostają tylko gwiazdki
    // na mapach z siatką dróg słoik jest twardy; w małpim gaju nie, żeby nikogo nie zrzucał z platformy
    if (!cur.graph) { if (!cur.sloikCols) cur.sloikCols = S.base.map(([x, z, y]) => colBox(x, y + 1.7 * LAKA.sloik, z, 2.1 * LAKA.sloik, 3.4 * LAKA.sloik, 2.1 * LAKA.sloik, .785)); for (const c of cur.sloikCols) c.on = true; buildGrid(); }
    this.sloiki.forEach((q, t) => { const [x, z, y] = S.base[t]; q.g.position.set(x, y + .1, z); q.g.visible = true; q.w = []; q.otw = 0; q.wieko.position.y = 3.42; q.wieko.rotation.z = 0; });
    for (const s of h.soldiers) { ubierz(s, true); this.czysc(s); s.lista = []; s.spacer = null; s.safe = 0; s.przerwa = rnd(1, 25); const b = S.base.find(b => Math.hypot(s.p.x - b[0], s.p.z - b[1]) < LAKA.sloik * 1.5 + .4 && Math.abs(s.p.y - b[2]) < 3); if (b) { const a = Math.atan2(s.p.z - b[1], s.p.x - b[0]); s.p.x = b[0] + Math.cos(a) * (LAKA.sloik * 1.5 + .7); s.p.z = b[1] + Math.sin(a) * (LAKA.sloik * 1.5 + .7); } }
    // miejsca z kwiatami, na których siadają motyle
    let K = Akcje.miejsca(14, 1.2, cur.graph ? 7 : 12); if (K.length < 6) K = K.concat(Akcje.miejsca(8, .9, 6)); if (!K.length) K = S.base.map(b => ({ x: b[0] + 4, y: b[2], z: b[1], r: 1 })); this.miejsca = K; this.posadz(K);
    const L = LAKA.legenda; this.plan = L.kiedy.map((k, i) => Math.random() < L.szansa[i] ? rnd(...k) : 1e9);
    for (let i = 0; i < LAKA.ile; i++) this.przylot(null, true);
  },
  stop() {
    this.on = false; this.wolne = []; this.leg = null; this.znak = null; for (const q of this.sloiki) { q.g.visible = false; q.w = []; } if (this.h) for (const s of this.h.soldiers) { this.czysc(s); ubierz(s, false); }
    if (this.kwiaty) { scene.remove(this.kwiaty); this.kwiaty.geometry.dispose(); this.kwiaty = null; } if (this.sloiki.length) { Skrzydla.od(); Skrzydla.gotowe(); }
    for (const m of MAPY) if (m.sloikCols) for (const c of m.sloikCols) if (c.on) { c.on = false; if (m === cur) buildGrid(); }
    if (cur) for (const p of powerups) if (p.off > 1e8 && p.type !== 'dron') { p.off = 0; p.m.visible = true; }
  },
  czysc(s) { s.motyl = null; s.mach = 0; s.cel = null; s.machnal = false; },
  posadz(K) {
    const q = new Merge(), P = new THREE.SphereGeometry(1, 8, 5), KOL = ['#ff8fc2', '#ffd23f', '#ffffff', '#b58cff', '#ff7a5a', '#7fc4ff'];
    K.forEach((m, k) => { m.kw = []; for (let i = 0; i < 4; i++) { const a = k + i * 1.571 + rnd(-.4, .4), r = Math.min(m.r, 1.2) * (i ? rnd(.55, .9) : .1), x = m.x + Math.cos(a) * r, z = m.z + Math.sin(a) * r, y = cur.graph ? m.y : groundY(x, z), H = i ? rnd(.5, .85) : 1.05, c = KOL[(k + (i % 2) * 2) % 6], R = i ? .2 : .28, u = x + rnd(-.1, .1), v = z + rnd(-.1, .1);
      q.add(limb([x, y - .05, z], [u, y + H, v], .04, .03), '#4f9d3a'); for (const s of [-1, 1]) q.add(P, '#6cc24a', xf(x + s * .13, y + H * .4, z, 0, a, s * .5, .16, .03, .07));
      for (let j = 0; j < 6; j++) { const b = j * 1.047; q.add(P, c, xf(u + Math.cos(b) * R * .75, y + H, v + Math.sin(b) * R * .75, 0, -b, .25, R * .62, R * .16, R * .4)); } q.add(P, '#f5a623', xf(u, y + H + .03, v, 0, 0, 0, R * .4, R * .28, R * .4)); m.kw.push(V3(u, y + H + .1, v)); } });
    this.kwiaty = q.mesh(M.matte); scene.add(this.kwiaty);
  },

  // ---------- jakie motyle i kiedy ----------
  losuj() {
    const L = motyleMapy(cur.id), n = k => this.wolne.filter(m => m.g.rz === k).length, R = Object.keys(RZADKOSCI).filter(k => RZADKOSCI[k].waga && n(k) < RZADKOSCI[k].naraz); let w = rnd(R.reduce((s, k) => s + RZADKOSCI[k].waga, 0)), rz = R[0]; for (const k of R) if ((w -= RZADKOSCI[k].waga) <= 0) { rz = k; break; }
    return this.zRzadkich(L.filter(m => m.rz === rz));
  },
  zRzadkich(L) {
    const W = L.filter(m => m.mapa), O = L.filter(m => !m.mapa), Z = W.length && (!O.length || Math.random() < LAKA.wlasne) ? W : O, wg = m => (Album.ma(m.id) ? 1 : LAKA.nieznane) / (1 + this.wolne.filter(q => q.g === m).length * 2); let w = rnd(Z.reduce((s, m) => s + wg(m), 0)); for (const m of Z) if ((w -= wg(m)) <= 0) return m; return Z[0];
  },
  przylot(g, odrazu) {
    g = g || this.losuj(); const me = this.h.me(), zaj = m => this.wolne.filter(q => q.m === m).length, K = this.miejsca.slice().sort((a, b) => zaj(a) - zaj(b) + rnd(-.9, .9)).filter(m => Math.hypot(m.x - me.p.x, m.z - me.p.z) > 9), m = K[0] || pick(this.miejsca), o = this.nowy(g, V3(m.x + rnd(-1, 1), m.y + (odrazu ? rnd(1, 2) : 9), m.z + rnd(-1, 1))); o.m = m; this.krazy(o); this.wolne.push(o); return o;
  },
  // sk: rozpiętość połowy skrzydeł; małe gatunki są trochę powiększone, żeby było je widać
  nowy(g, p) { return { g, p, v: V3(), yaw: rnd(6.28), st: 'leci', t: 0, faza: rnd(6), sk: .34 + g.mm / 260 * .62, cel: p.clone(), droga: [], kat: 0, ile: 0, z: rnd(9) }; },
  // krótki przelot nad tą samą kępą albo na inny kwiat
  krazy(o) { const m = o.m; o.st = 'leci'; o.t = 0; if (o.ile++ > 2 + rnd(3) && !o.siada) { o.siada = pick(m.kw); o.cel.copy(o.siada); } else { o.siada = null; const a = rnd(6.28), r = rnd(.4, 1.7) * Math.min(1, m.r / 1.2 + .15); o.cel.set(m.x + Math.cos(a) * r, 0, m.z + Math.sin(a) * r); o.cel.y = (cur.graph ? m.y : this.dol(o.cel.x, o.cel.z)) + rnd(1, 2); } },
  // przelot na inną kępę tą samą drogą, którą da się tam dojść, więc nie przez ściany
  dalej(o) {
    const K = this.miejsca.filter(m => m !== o.m); if (!K.length) return this.krazy(o); K.sort((a, b) => Math.hypot(a.x - o.p.x, a.z - o.p.z) - Math.hypot(b.x - o.p.x, b.z - o.p.z)); const m = o.m = pick(K.slice(0, 5)); o.ile = 0; o.siada = null; o.st = 'leci'; o.t = 0;
    o.droga = cur.graph ? [] : findPath(o.p.x, o.p.z, m.x, m.z).filter((q, i) => i).map(q => V3(q.x, this.dol(q.x, q.z) + rnd(1.3, 2.2), q.z)); o.droga.push(V3(m.x, m.y + 1.7, m.z)); o.cel.copy(o.droga.shift());
  },

  step(dt, time) {
    if (!this.on) return; this.czas += dt; const h = this.h, S = h.soldiers, me = h.me(), sp = Tryb.spots(); Skrzydla.od();
    // nowe motyle i legendarny gość
    if (this.wolne.length < LAKA.ile && (this.czekaj -= dt) <= 0) { this.czekaj = rnd(...LAKA.nowy); this.przylot(); }
    if (h.wGrze() && !this.leg) { const i = this.plan.findIndex(t => this.czas >= t); if (i >= 0) { this.plan[i] = 1e9; const g = this.zRzadkich(motyleMapy(cur.id).filter(m => m.rz === 'legendarny')); this.leg = this.przylot(g); this.leg.ma = LAKA.legenda.zostaje; this.znak = 9; h.karta(g, 'legenda'); Snd.legenda(); } }
    if (this.znak > 0) this.znak -= dt;
    // machanie siatką
    for (const s of S) {
      s.przerwa = Math.max(0, (s.przerwa || 0) - dt); if (s.mach > 0) { s.mach -= dt; const k = 1 - s.mach / LAKA.macha; if (!s.machnal && k > .15 && k < .85) this.sprobuj(s); }
      if (s.motyl) this.wSiatce(s, dt, time, sp.base[s.team]);
    }
    for (let i = this.wolne.length - 1; i >= 0; i--) { const o = this.wolne[i]; if (!this.lot(o, dt, time)) { this.wolne.splice(i, 1); if (o === this.leg) this.leg = null; } }
    this.sloiki.forEach((q, t) => this.sloik(q, dt, time, sp.base[t])); Skrzydla.gotowe(); this.napisy(me, sp);
  },
  // jeden wolny motyl; fałsz oznacza, że odleciał
  lot(o, dt, time) {
    o.t += dt; const S = this.h.soldiers, d = _v.subVectors(o.cel, o.p), L = d.length(), leg = o === this.leg;
    if (leg && !o.pa && (o.ma -= dt) <= 0) { o.pa = true; o.st = 'leci'; o.siada = null; o.droga = []; o.cel.set(o.p.x + 6, o.p.y + 22, o.p.z + 4); this.znak = 0; }
    if (o.pa && (L < 1 || o.t > 14)) { if (o.st !== 'koniec') this.h.toast('Legendarny motyl odleciał. Jeszcze wróci!'); return false; }
    // ktoś biegnie prosto na motyla: podrywa się i odfruwa kawałek
    o.strach = Math.max(0, (o.strach || 0) - dt); if (!o.pa && !o.strach) for (const s of S) if (s.sprint && Math.hypot(s.p.x - o.p.x, s.p.z - o.p.z) < 2.6 && Math.abs(s.p.y - o.p.y) < 3 && Math.hypot(s.v.x, s.v.z) > 9) { o.strach = 3; if (o.st === 'siedzi') this.krazy(o); break; }
    if (o.st === 'siedzi') {
      o.kat += ((.75 + Math.sin(time * 1.5 + o.faza) * .62) - o.kat) * Math.min(1, dt * 7); if (o.t > o.dl) { o.siada = null; if (Math.random() < .5) this.dalej(o); else { o.ile = 0; this.krazy(o); } }
    } else {
      const v = LAKA.szybko[o.g.rz] * (o.pa ? 1.6 : o.strach > 1.6 ? 1.7 : 1) * (o.siada && L < 1 ? .45 : 1), k = Math.min(1, dt * 3.2); if (L > .01) d.multiplyScalar(v / L); o.v.lerp(d, k); const f = o.siada && L < .8 ? L : 1;
      o.p.addScaledVector(o.v, dt); o.p.y += Math.cos(time * 3.1 + o.faza) * .55 * f * dt; o.p.x += Math.sin(time * 2.3 + o.z) * .5 * f * dt; o.p.z += Math.cos(time * 2.7 + o.z) * .5 * f * dt;
      if (Math.hypot(o.v.x, o.v.z) > .25) { let a = Math.atan2(-o.v.x, -o.v.z) - o.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); o.yaw += a * Math.min(1, dt * 5); o.roll = (o.roll || 0) + (clamp(a, -.8, .8) * .5 - (o.roll || 0)) * Math.min(1, dt * 5); }
      if (!o.pa) { if (o.siada && L < .12) { o.st = 'siedzi'; o.t = 0; o.dl = rnd(2.5, 6); o.p.copy(o.siada); o.v.set(0, 0, 0); o.roll = 0; } else if (o.droga.length ? L < .8 : L < .45 || o.t > 5 && !o.siada) { if (o.droga.length) o.cel.copy(o.droga.shift()); else this.krazy(o); } if (o.t > 40) this.krazy(o); }
      // duże motyle machają wolno i czasem szybują
      const w = lerp(26, 11, clamp((o.g.mm - 30) / 180, 0, 1)), szyb = Math.sin(time * .9 + o.z) > .55 ? .25 : 1; o.fz = (o.fz ?? o.faza) + w * dt * (.45 + .55 * szyb); o.kat += (.28 + Math.sin(o.fz) * .95 * szyb - o.kat) * Math.min(1, dt * 30);
    }
    if (leg && Math.random() < dt * 14) Czastki.dodaj(o.p, 1, 0, ['#ffd23f', '#fff3b0', '#ffffff'], { v: .7, t: .9, r: .07, rozrzut: .3 });
    Skrzydla.daj(o.g, o.p, o.yaw, o.st === 'siedzi' ? 0 : -.12, o.roll || 0, o.kat, o.sk); return true;
  },

  // ---------- łapanie ----------
  machnij(s) { if (s.cd > 0 || !s.alive) return; s.mach = LAKA.macha; s.machnal = false; s.cd = .55; Snd.machniecie(s.p); if (this.h.gracz(s) && s.motyl) { this.h.toast('Masz już motyla. Zanieś go do słoika!'); s.machnal = true; } },
  // najbliższy motyl w zasięgu siatki, przed podróżnikiem
  wZasiegu(s) {
    const g = this.h.gracz(s), R = g ? LAKA.zasieg : 2.4, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw); let best = null, bd = R;
    for (const o of this.wolne) { if (o.pa || !g && o === this.leg) continue; const x = o.p.x - s.p.x, y = o.p.y - s.p.y - 1.3, z = o.p.z - s.p.z, d = Math.hypot(x, y * .8, z), l = Math.hypot(x, z); if (d < bd && (l < 1.1 || (x * fx + z * fz) / l > .3)) { bd = d; best = o; } } return best;
  },
  sprobuj(s) {
    if (s.motyl) return; const o = this.wZasiegu(s), g = this.h.gracz(s); if (!o) return; s.machnal = true; if (!g && Math.random() > LAKA.bot.umie) { o.strach = 3; this.krazy(o); return; }
    this.wolne.splice(this.wolne.indexOf(o), 1); if (o === this.leg) { this.leg = null; this.znak = 0; } s.motyl = o; o.st = 'siatka'; o.t = 0; s.cel = null; if (this.wolne.length === LAKA.ile - 1) this.czekaj = rnd(...LAKA.nowy);
    burst(o.p, ['#ffffff', RZADKOSCI[o.g.rz].kolor, '#ffe27a'], g ? 12 : 5, 2.4, .1, .9, .2); if (g) { const nowy = Album.dodaj(o.g.id); if (nowy) this.nowe.add(o.g.id); this.h.karta(o.g, nowy ? 'nowy' : 'zlapany'); Snd.motyl(null, o.g.rz); if (this.zmiana) this.zmiana(); } else Snd.motyl(s.p);
  },
  wypusc(s) { const o = s.motyl; if (!o || o.st !== 'siatka') return false; s.motyl = null; o.sk = o.sk0 || o.sk; o.strach = 2; o.t = 0; o.pa = false; o.m = this.miejsca.reduce((a, b) => Math.hypot(b.x - o.p.x, b.z - o.p.z) < Math.hypot(a.x - o.p.x, a.z - o.p.z) ? b : a); o.v.set(0, 3, 0); if (o.g.rz === 'legendarny') { this.leg = o; o.ma = 25; } this.krazy(o); this.wolne.push(o); Snd.machniecie(s.p); return true; },
  wSiatce(s, dt, time, b) {
    const o = s.motyl; o.t += dt; o.sk0 = o.sk0 || o.sk; s.m.kosz.updateWorldMatrix(true, false); s.m.kosz.getWorldPosition(_v); o.p.lerp(_v, Math.min(1, dt * 22)); if (o.p.distanceTo(_v) > 3) o.p.copy(_v); o.yaw = s.yaw + Math.sin(time * 1.3 + o.z) * .7; o.kat = .75 + Math.sin(time * 11 + o.faza) * .4; o.sk += (Math.min(o.sk0, .42) - o.sk) * Math.min(1, dt * 8); Skrzydla.daj(o.g, o.p, o.yaw, .2, 0, o.kat, o.sk);
    if (Math.hypot(s.p.x - b[0], s.p.z - b[1]) < LAKA.oddaje && s.p.y - b[2] > -1.5 && s.p.y - b[2] < 5) this.oddaj(s, o, b);
  },
  oddaj(s, o, b) {
    const q = this.sloiki[s.team], g = this.h.gracz(s); s.motyl = null; s.przerwa = rnd(...LAKA.bot.przerwa); s.pts++; s.lista.push(o.g.id); this.h.score[s.team]++; o.st = 'wlot'; o.t = 0; o.od = o.p.clone(); q.w.push(o); q.otw = 1.5; if (this.h.wGrze()) Snd.sloik(g ? null : s.p); if (g && this.h.wGrze()) this.h.toast(this.zlapane++ ? pick(['Pięknie!', 'Brawo!', 'Jest w słoiku!']) : 'Jest w słoiku! Szukaj następnego');
  },
  // czas minął: motyle niesione w siatkach też się liczą
  koniec() { const S = Tryb.spots().base; for (const s of this.h.soldiers) if (s.motyl) this.oddaj(s, s.motyl, S[s.team]); },
  // motyle w słoiku fruwają w kółko, siadają na gałązce i zostają do końca meczu
  sloik(q, dt, time, b) {
    q.otw = Math.max(0, q.otw - dt); const u = clamp(Math.min(q.otw, 1.5 - q.otw) * 3.5, 0, 1); q.wieko.position.y = 3.42 + u * .75; q.wieko.position.x = u * .55; q.wieko.rotation.z = -u * .55; const Y = b[2] + .1, K = LAKA.sloik, ile = q.w.length, sk = K * clamp(2.35 / Math.sqrt(ile + 3), .36, .56), brzeg = 1.24 - sk / K * .85;
    for (const o of q.w) {
      o.t += dt; if (o.st === 'wlot') { const k = Math.min(1, o.t / 1.1), e = k * k * (3 - 2 * k); _v.set(b[0], Y + 4.3 * K, b[1]); if (k < .6) o.p.lerpVectors(o.od, _v, Math.min(1, e / .648)); else o.p.lerpVectors(_v, V3(b[0], Y + 2 * K, b[1]), (k - .6) / .4); o.yaw = Math.atan2(o.od.x - b[0], o.od.z - b[1]); o.kat = .3 + Math.sin(time * 24) * .8; if (k >= 1) { o.st = 'sloik'; o.a = o.yaw; o.r = .1; o.wys = 2; o.kier = Math.random() < .5 ? -1 : 1; } }
      else { const w = Math.sin(time * .23 + o.z * 3) > .35 && ile > 0, pr = o.kier * (w ? .12 : .75 + o.z * .05); o.a += pr * dt; const r = brzeg * (.45 + .55 * (.5 + .5 * Math.sin(time * .5 + o.z * 2))), h = .85 + 2.1 * (.5 + .5 * Math.sin(time * (.31 + o.z * .02) + o.z * 5)); o.r += (r - o.r) * dt * 1.5; o.wys += (h - o.wys) * dt * (w ? .2 : 1); o.p.set(b[0] + Math.cos(o.a) * o.r * K, Y + o.wys * K + Math.sin(time * 3 + o.z) * .05, b[1] + Math.sin(o.a) * o.r * K); o.yaw = o.kier > 0 ? -o.a : -o.a + Math.PI; o.kat = w ? .7 + Math.sin(time * 1.6 + o.z) * .6 : .3 + Math.sin(time * 14 + o.faza) * .85; }
      o.sk += (sk * (.72 + .28 * Math.min(1, o.g.mm / 200)) - o.sk) * Math.min(1, dt * 4); Skrzydla.daj(o.g, o.p, o.yaw, 0, 0, o.kat, o.sk);
    }
  },
  napisy(me, sp) {
    const K = Tryb.marks, b = sp.base[me.team], c = me.motyl; K.length = 0; Tryb.bar = null; Tryb.text = c ? 'Zanieś motyla do swojego słoika' : this.zlapane < 2 ? 'Podejdź do motyla i machnij siatką' : '';
    if (c) K.push({ x: b[0], y: b[2] + 4 * LAKA.sloik + 1, z: b[1], t: 'Słoik', c: 'cel' }); if (this.leg && this.znak > 0) K.push({ x: this.leg.p.x, y: this.leg.p.y + 1.2, z: this.leg.p.z, t: 'Legendarny', c: 'legenda' });
  },

  // ---------- boty ----------
  mission(s) {
    const sp = Tryb.spots().base[s.team], me = this.h.me(), at = (p, y, r, o) => ({ x: p.x, y, z: p.z, r, ...o }); if (s.motyl) return at({ x: sp[0], z: sp[1] }, sp[2], LAKA.oddaje - .9, { carry: true });
    const spacer = () => { if (!s.spacer || Math.hypot(s.spacer.x - s.p.x, s.spacer.z - s.p.z) < 3) s.spacer = pick(this.miejsca); return at(s.spacer, s.spacer.y, 1.5); }; if (s.przerwa > 0) return spacer();
    s.celT = (s.celT || 0) - .017; if (s.cel && (s.celT <= 0 || !this.wolne.includes(s.cel))) s.cel = null;
    // nie zabiera motyla, do którego idzie już ktoś inny albo przy którym stoi gracz
    if (!s.cel) { let bd = 1e9; const G = this.h.gracz(me); for (const o of this.wolne) { if (o === this.leg || this.h.soldiers.some(q => q !== s && q.cel === o) || G && !me.motyl && Math.hypot(o.p.x - me.p.x, o.p.z - me.p.z) < 9) continue; const d = Math.hypot(o.p.x - s.p.x, o.p.z - s.p.z) + rnd(12); if (d < bd) { bd = d; s.cel = o; } } s.celT = rnd(14, 22); }
    const o = s.cel; if (!o) return spacer(); if (o.p.distanceTo(s.p) < 2.6 && Math.random() < .08) this.machnij(s); return at(o.p, cur.graph ? o.m.y : this.dol(o.p.x, o.p.z), .9);
  },
};
