// Losowe akcje w trakcie meczu: pogoda, zrzuty, awarie i ruch na mapie.
// Zawsze najwyżej jedna naraz. Każda zaczyna się od kilkusekundowego ostrzeżenia: baner na ekranie i własny dźwięk.

const AKCJE = {
  uwaga: 4,      // ile sekund trwa ostrzeżenie
  start: [2, 5],      // po ilu sekundach meczu przychodzi pierwsza akcja; zawsze jest to pogoda albo awaria (te z dopiskiem pogoda)
  // [pierwsza akcja po zmianie ustawienia od, do, przerwa między akcjami od, do] w sekundach
  czestosc: { rzadkie: [40, 60, 65, 95], czeste: [12, 20, 18, 32] },
  ulewa:   { nazwa: 'Ulewa', zapowiedz: 'Woda przybiera, szukaj wyższych miejsc', dzwiek: 'gwizdek', czas: 90, pogoda: true },
  snieg:   { nazwa: 'Śnieżyca', zapowiedz: 'Zaspy spowalniają, wydeptane ścieżki nie', zapowiedzL: 'Woda zamarza, a zaspy spowalniają', dzwiek: 'gwizdek', czas: 100, pogoda: true },
  sok:     { nazwa: 'Rozlany sok', zapowiedz: 'Plamy spowalniają bieg', dzwiek: 'gwizdek', czas: 35, plamy: 15, tempo: .5 },
  ksiezyc: { nazwa: 'Niska grawitacja', nazwaW: 'Wentylator', zapowiedz: 'Skaczesz jak na Księżycu', zapowiedzW: 'Skaczesz jak na Księżycu', dzwiek: 'radio', czas: 35, g: 9 },
  zrzut:   { nazwa: 'Zrzut broni', zapowiedz: 'Kto pierwszy złapie paczkę, dostanie super broń', dzwiek: 'syrena', czas: 45, wys: 26, opada: 3.6 },
  awaria:  { nazwa: 'Awaria zasilania', zapowiedz: 'Zostanie tylko lampka na hełmie', dzwiek: 'syrena', czas: 60, widok: 15, pogoda: true },
  dymy:    { nazwa: 'Deszcz dymu', zapowiedz: 'Spadają świece dymne', dzwiek: 'gwizdek', czas: 40, co: .5, wisi: [15, 75] },
  magnes:  { nazwa: 'Magnetyczne sieci', zapowiedz: 'Sieci same lecą do celu', dzwiek: 'radio', czas: 30, moc: 1.9 },
  cukier:  { nazwa: 'Cukier puder', zapowiedz: 'Słabo widać, słuchaj kroków', dzwiek: 'radio', czas: 80, pogoda: true },
  szczyt:  { nazwa: 'Godziny szczytu', zapowiedz: 'Uważaj na pojazdy i zamknięte przejścia', dzwiek: 'syrena', czas: 40, pojazdy: 5, zapory: 3, lawa: 7 },
  // tylko w trybie Listonosz; zasady są w listonosz.js
  ewakuacja: { nazwa: 'Wielka ewakuacja', zapowiedz: 'Wszyscy wstają prawie od razu', dzwiek: 'syrena', czas: 25, osobna: true },
  goracy: { nazwa: 'Gorący cukier', zapowiedz: 'Priorytet liczy się teraz podwójnie', dzwiek: 'radio', czas: 35, osobna: true },
  // w biegu z farbką i w trybie Listonosz; znos: o ile metrów wiatr przesuwa strumień sprayu na końcu zasięgu, zasieg: dokąd wtedy sięga spray i Wielka dysza
  przeciag: { nazwa: 'Przeciąg', zapowiedz: 'Wiatr znosi spray, pędzel działa normalnie', dzwiek: 'gwizdek', czas: 25, znos: 1.5, zasieg: { spray: 6, dysza: 7.5 }, osobna: true },
};
// Tryb może mieć własny zestaw akcji: cecha „akcje” jest wtedy listą { id: { waga, czas, … } }, a reszta danych pochodzi z AKCJE.
// waga: jak często akcja jest losowana   schnie: na ile sekund przed końcem ulewa przestaje padać i woda opada
// obrazki przy napisach
const IKONY = {
  ulewa: '<path d="M18 38a11 11 0 0 1 1-22 15 15 0 0 1 28 3 10 10 0 0 1-1 19z" fill="#dfeaf7"/><path d="M20 45l-4 9M32 45l-4 9M44 45l-4 9" stroke="#4db8ff"/>',
  sok: '<path d="M18 18h24l-4 30H22z" fill="#ff9a1f"/><path d="M16 18h28" /><path d="M32 18l6-12h7" stroke="#ff4f6d"/><path d="M36 54c6-5 18-3 20 1s-6 5-12 4-10-2-8-5z" fill="#ff9a1f"/>',
  ksiezyc: '<path d="M42 44A20 20 0 1 1 34 9a16 16 0 0 0 8 35z" fill="#fff0a8"/><path d="M50 32V12M43 19l7-8 7 8" stroke="#7fe0ff"/>',
  zrzut: '<path d="M8 28a24 22 0 0 1 48 0z" fill="#ff5a5f"/><path d="M8 28l18 14M56 28L38 42M32 28v12"/><rect x="21" y="40" width="22" height="17" rx="3" fill="#ffd23f"/>',
  awaria: '<path d="M36 5L15 36h14l-4 23 23-33H33z" fill="#ffd23f"/><path d="M9 9l46 46" stroke="#ff4a4a"/>',
  dymy: '<path d="M17 47a10 10 0 0 1-1-20 11 11 0 0 1 18-9 11 11 0 0 1 16 11 9 9 0 0 1-3 18z" fill="#e9ffe3"/><path d="M22 36c4-5 8 4 12 0s7-2 9 0" stroke="#7fc77f"/>',
  magnes: '<path d="M12 10h13v23a7 7 0 0 0 14 0V10h13v23a20 20 0 0 1-40 0z" fill="#ff5a5f"/><path d="M12 20h13M39 20h13"/><path d="M12 10h13v9H12zM39 10h13v9H39z" fill="#fff"/>',
  cukier: '<path d="M18 26h28l4 31H14z" fill="#ffd3e6"/><path d="M20 26c0-18 24-18 24 0z" fill="#fff"/><path d="M27 18h.1M34 15h.1M38 20h.1" stroke="#ff6fb5"/><path d="M24 40h.1M32 46h.1M40 39h.1M28 51h.1M39 51h.1" stroke="#fff" stroke-width="5"/>',
  snieg: '<path d="M32 6v52M9.5 19l45 26M54.5 19l-45 26" stroke="#1d2b53" stroke-width="11"/><path d="M32 6v52M9.5 19l45 26M54.5 19l-45 26M25 10l7 7 7-7M25 54l7-7 7 7M9 28l9-3-2-9M55 36l-9 3 2 9M55 28l-9-3 2-9M9 36l9 3-2 9" stroke="#dff5ff" stroke-width="4.5"/>',
  przeciag: '<path d="M32 58V20" stroke="#1d2b53" stroke-width="15"/><path d="M32 5L12 29h40z" fill="#7fe0ff"/><path d="M32 58V24" stroke="#7fe0ff" stroke-width="8"/>',
  ewakuacja: '<path d="M10 8h26v48H10z" fill="#5fd068"/><circle cx="36" cy="18" r="5" fill="#fff"/><path d="M36 25l-6 12 8 5-3 12M34 28l10 6 7-3M31 37l-8 9" stroke="#1d2b53" stroke-width="11"/><path d="M36 25l-6 12 8 5-3 12M34 28l10 6 7-3M31 37l-8 9" stroke="#fff" stroke-width="5"/>',
  goracy: '<path d="M32 4c4 11 18 15 18 33a18 18 0 0 1-36 0c0-8 5-12 7-18 3 3 5 5 5 9 4-6 7-13 6-24z" fill="#ff6a2a"/><path d="M32 30c2 6 9 8 9 15a9 9 0 0 1-18 0c0-6 7-8 9-15z" fill="#ffe27a"/>',
  szczyt: '<path d="M8 42V31l8-3 6-11h20l8 11 6 3v11z" fill="#ff9f1c"/><path d="M20 28h26l-6-9H25z" fill="#cfeaff"/><circle cx="19" cy="44" r="6.5" fill="#fff"/><circle cx="45" cy="44" r="6.5" fill="#fff"/>',
};
const AKCJE_LISTA = Object.keys(AKCJE).filter(k => AKCJE[k].nazwa && !AKCJE[k].osobna);

const Akcje = {
  poziom: 'rzadkie', id: null, faza: '', t: 0, czekaj: 0, ostatnia: [], h: null, on: false,
  g: 28, widok: 95, ciemno: 0, chmury: 0, mgla: 0, moc: 1,      // co akcje zmieniają w grze: grawitacja, zasięg wzroku botów, ciemność, mgła, siła naprowadzania
  plamy: [], zapory: [], pojazdy: [], baseny: [], paczka: null, swiece: [],

  // h: { soldiers, me(), gracz(s), toast(t), dajRkm(s) }
  build(h) {
    this.h = h;
    // mgła jest zawsze włączona, tylko zwykle bardzo daleko: dzięki temu jej pojawienie się nie zacina gry
    scene.fog = new THREE.Fog('#ffffff', 5e3, 1e4);
    // aureola na hełmie gracza podczas awarii
    this.aureola = new THREE.Mesh(new THREE.TorusGeometry(.42, .035, 8, 36), Graf.swieci(new THREE.MeshBasicMaterial({ color: '#fff6c8' }), 2.4)); this.aureola.rotation.x = Math.PI / 2; this.aureola.visible = false; scene.add(this.aureola);
    // deszcz i cukier liczy karta graficzna: pozycja kropli wynika tylko z czasu i numeru
    const pole = (n, kreska, platki) => {
      const p = new Float32Array(n * 3 * (kreska ? 2 : 1)), k = new Float32Array(n * (kreska ? 2 : 1)); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); if (kreska) { p.set([x, y, z, x, y, z], i * 6); k[i * 2 + 1] = 1; } else { p.set([x, y, z], i * 3); k[i] = Math.random(); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('kon', new THREE.BufferAttribute(k, 1)); g.boundingSphere = new THREE.Sphere(V3(), 1e5);
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uOko: { value: V3() }, uA: { value: 0 }, uP: { value: 1 }, uK: { value: new THREE.Color('#dff1ff') } },
        vertexShader: kreska ? `attribute float kon; uniform float uT; uniform vec3 uOko; varying float vA; void main() { vec3 B = vec3(30., 22., 30.); vec3 p = position * B; p.y -= uT * (30. + position.x * 8.); p.x += uT * 3.; p = mod(p - uOko, B) - B * .5 + uOko; p += vec3(-.12, 1.15, 0.) * kon; vA = .75 - .5 * kon; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`
          : `attribute float kon; uniform float uT, uP; uniform vec3 uOko; varying float vA; void main() { vec3 B = vec3(30., 18., 30.); vec3 p = position * B; p.y -= uT * (1.1 + kon); p.x += sin(uT * .7 + kon * 40.) * .7; p.z += cos(uT * .6 + kon * 70.) * .7; p = mod(p - uOko, B) - B * .5 + uOko; vec4 v = viewMatrix * vec4(p, 1.); vA = smoothstep(.6, 2., -v.z) * smoothstep(15., 9., -v.z); gl_Position = projectionMatrix * v; gl_PointSize = uP * (.05 + kon * .05) / max(.2, -v.z); }`.replace('(1.1 + kon)', platki ? '(2.6 + kon * 2.)' : '(1.1 + kon)').replace('(.05 + kon * .05)', platki ? '(.12 + kon * .13)' : '(.05 + kon * .05)'),
        fragmentShader: `uniform vec3 uK; uniform float uA; varying float vA; void main() { float d = ${kreska ? '0.' : 'length(gl_PointCoord - .5)'}; gl_FragColor = vec4(uK, uA * vA * smoothstep(.5, .3, d)); }` });
      const o = kreska ? new THREE.LineSegments(g, m) : new THREE.Points(g, m); o.visible = false; o.frustumCulled = false; scene.add(o); return o;
    };
    this.deszcz = pole(9000, true); this.puder = pole(1500, false); this.puder.material.uniforms.uK.value.set('#ffffff'); this.platki = pole(11000, false, true); this.platki.material.uniforms.uK.value.set('#ffffff');
  },
  // czy akcja ma sens na tej mapie i w tej rozgrywce
  pasuje(id) {
    const mokro = Pogoda.woda > .03, bialo = Pogoda.zaspy > .03; if (id === 'ulewa') return !bialo; if (id === 'snieg') return !mokro; if ((id === 'sok' || id === 'szczyt' && World.lava) && (Pogoda.woda > .2 || Pogoda.zaspy > .2)) return false; if (id === 'ksiezyc') return !cur.graph; if (id === 'magnes') return !!BRONIE[0].net; return true;
  },
  // pierwszy raz narysowany materiał musi się skompilować, a to przycina grę. Dlatego wszystko, co akcje mogą pokazać,
  // rysuje się raz na początku meczu: malutkie i schowane pod kamerą.
  probki() {
    const g = new THREE.Group(), p = { x: 0, y: 0, z: 0, r: 2 }, r0 = root; root = g; for (const [k, o] of [['#7fb4d6', { krycie: .5, woda: true }], ['#ff4f6d', { krycie: .88, gladkosc: .12 }], ['#ff4a0c', { lawa: true, krycie: 1, gladkosc: .5 }]]) if (!o.lawa || World.lava) this.plama(p, k, o);
    if (cur.id === 'wulkan' || cur.id === 'jezioro') for (const z of [1, 2, 3]) for (const L of [4, 6, 8, 10, 12]) { const l = Geo.zaporaZGlazow(L, z); if (z === 1 && L === 4) g.add(l); }
    { const q = new Merge(); q.add(G.sphL, '#ffffff', xf(0, 0, 0)); g.add(q.mesh(makeSoldier.czasza)); }
    root = r0; return g;
  },
  rozgrzej() {
    this.zimne(); const g = this.cieple = this.probki(); g.traverse(m => { m.frustumCulled = false; }); g.scale.setScalar(1e-4); g.position.copy(World.cam.position); scene.add(g); this.cieplo = 3; this.deszcz.visible = this.puder.visible = this.platki.visible = true; Pogoda.przygotuj();
  },
  // to samo w tle podmenu: przeglądarka kompiluje bez zatrzymywania obrazu, więc „Graj” nie przycina
  podgrzej(R) {
    if (cur.podgrzana === Graf.q) return; cur.podgrzana = Graf.q; Pogoda.przygotuj(); const g = this.probki(), P = Pogoda.pole, cel = Graf.q.fx ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }) : null, byl = R.getRenderTarget(); R.setRenderTarget(cel);
    const L = [g, this.deszcz, this.puder, this.platki, P.s.o, P.w.o].map(o => R.compileAsync(o, World.cam, scene)); R.setRenderTarget(byl); return Promise.all(L).then(() => { if (cel) cel.dispose(); g.traverse(m => { if (m.geometry && !m.userData.stala) m.geometry.dispose(); }); });
  },
  zimne() { if (!this.cieple) return; scene.remove(this.cieple); this.cieple.traverse(m => { if (m.geometry && !m.userData.stala) m.geometry.dispose(); }); this.cieple = null; },
  start() { this.stop(); this.rozgrzej(); this.on = true; this.ostatnia = []; this.pierwsza = true; this.czekaj = AKCJE.czestosc[this.poziom] ? rnd(...(this.zestaw ? this.zestaw.start : AKCJE.start)) : 1e9; },
  losuj(k) { const c = AKCJE.czestosc[this.poziom]; return c ? rnd(c[k], c[k + 1]) : 1e9; },
  // zmiana ustawienia w trakcie meczu
  ustaw(v) { this.poziom = v === 'wylaczone' || AKCJE.czestosc[v] ? v : 'rzadkie'; if (this.on) { if (v === 'wylaczone') this.koniec(); this.czekaj = this.losuj(0); } },
  stop() { this.koniec(); if (zamarzniete) this.lod(false); Pogoda.zeruj(); this.on = false; this.widokA = 95; this.czekaj = 1e9; this.ciemno = this.mgla = this.deszczK = this.sniegK = this.lodK = 0; this.obraz(0); },
  // własny zestaw akcji trybu albo null
  get zestaw() { const w = Tryb.cechy.akcje; return w && typeof w === 'object' ? w : null; },
  get dane() { const w = this.zestaw && this.zestaw[this.id]; return w ? w.pelne || (w.pelne = { ...AKCJE[this.id], ...w }) : AKCJE[this.id]; },
  // losuje akcję z zestawu trybu: tylko taką, która zdąży się skończyć przed końcówką meczu
  zZestawu() {
    const Z = this.zestaw, zostalo = this.h.zegar() - AKCJE.uwaga - Z.koncowka, L = Object.keys(Z).filter(k => AKCJE[k] && Z[k].waga && this.pasuje(k) && Z[k].czas + (Z[k].potem || 0) <= zostalo), S = L.filter(k => !this.ostatnia.includes(k)), K = S.length ? S : L;
    let r = Math.random() * K.reduce((s, k) => s + Z[k].waga, 0); return K.find(k => (r -= Z[k].waga) < 0) || null;
  },
  nazwa() { return cur.wnetrze && this.dane.nazwaW || this.dane.nazwa; },

  zapowiedz(id) {
    this.koniec(); this.id = id; this.faza = 'uwaga'; this.t = AKCJE.uwaga; this.czas = this.dane.czas; this.ostatnia.push(id); if (this.ostatnia.length > 3) this.ostatnia.shift(); Snd[this.dane.dzwiek]();
  },
  uruchom() { this.faza = 'trwa'; this.t = this.czas; const f = this['w_' + this.id]; if (f) f.call(this); if (this.plamy.length || this.zapory.length || this.baseny.length) for (const s of this.h.soldiers) s.bot.plamy = null; },
  koniec() {
    if (!this.id) return; const f = this['k_' + this.id]; if (f && this.faza === 'trwa') f.call(this); this.sprzataj(); this.id = null; this.faza = ''; this.g = 28; this.widokA = 95; this.moc = 1; this.wiatr = null; this.czekaj = this.losuj(2);
  },
  sprzataj() {
    const zdejmij = o => { if (!o) return; o.parent && o.parent.remove(o); o.traverse(m => { if (m.geometry && !m.userData.stala) m.geometry.dispose(); }); };
    const precz = c => { const K = this.lista || cols, i = K.indexOf(c); if (i >= 0) K.splice(i, 1); };
    for (const p of this.plamy) zdejmij(p.m); for (const z of this.zapory) { zdejmij(z.m); precz(z.c); } for (const v of this.pojazdy) { Graf.nieruchomy(v.m); zdejmij(v.m); precz(v.c); } for (const b of this.baseny) zdejmij(b.m); for (const w of this.swiece) zdejmij(w.m); if (this.paczka) zdejmij(this.paczka.m); if (this.wiatrak) { zdejmij(this.wiatrak); this.wiatrak = null; }
    if (this.baseny.length) { World.lava = this.lawa0; World.lavaOut = this.lawaOut0; } if (this.zapory.length || this.baseny.length) buildGrid();
    this.praca = null; this.plamy = []; this.zapory = []; this.pojazdy = []; this.baseny = []; this.swiece = []; this.paczka = null;
  },

  step(dt, time) {
    if (!this.on) return;
    if (!this.id) { this.czekaj -= dt; if (this.czekaj <= 0 && this.zestaw) { const k = this.zZestawu(); if (k) this.zapowiedz(k); else this.czekaj = 5; } else if (this.czekaj <= 0) { const L = AKCJE_LISTA.filter(k => this.pasuje(k) && (!this.pierwsza || AKCJE[k].pogoda)), S = L.filter(k => !this.ostatnia.includes(k)); this.pierwsza = false; this.zapowiedz(pick(S.length ? S : L)); } }
    else { this.t -= dt; if (this.faza === 'uwaga') { if (this.t <= 0) this.uruchom(); } else { const f = this['s_' + this.id]; if (f) f.call(this, dt, time); if (this.id && this.t <= 0) this.koniec(); } }
    const w = this.faza === 'trwa' && !(this.id === 'ulewa' && this.t <= (this.dane.schnie || 0)) ? this.id : '', do_ = (v, c, k) => v + clamp(c - v, -dt * k, dt * k); this.ciemno = do_(this.ciemno, w === 'awaria' ? 1 : 0, w ? 2.2 : 1.2); Pogoda.krok(dt, w, this.t, this.h.soldiers, this.pojazdy); this.mgla = Pogoda.mCukier; this.widok = Math.min(this.widokA ?? 95, Pogoda.zasieg * POGODA.bot);
    if (w !== 'snieg' && zamarzniete) { if (!this.peka && Pogoda.zaspy < .36) { this.peka = true; this.h.toast('Lód zaraz stopnieje!'); Snd.crack(null); } if (Pogoda.zaspy < .31) this.lod(false); }
    this.deszczK = do_(this.deszczK || 0, w === 'ulewa' ? 1 : 0, w ? .3 : .08); this.sniegK = do_(this.sniegK || 0, w === 'snieg' ? 1 : 0, w ? .3 : .08); this.lodK = do_(this.lodK || 0, zamarzniete ? 1 : 0, .7); this.mokro(dt); this.brnie(dt);
  },
  // mgła, ciemność, deszcz i lampka; wołane przed narysowaniem klatki
  obraz(dt) {
    const f = scene.fog; if (!f) return; const c = this.ciemno, m = this.mgla, oko = World.cam.position, t = performance.now() / 1000 % 1000;
    Sprzet.rysuj(dt, c); Pogoda.obraz(dt, c, !!this.cieple);
    if (this.cieple) { this.cieple.position.copy(oko); if (--this.cieplo <= 0) this.zimne(); }
    if (this.ciemnoP !== c) { this.ciemnoP = c; applyNight(night); }
    const h = Math.round(Math.max(Pogoda.mDeszcz, Pogoda.mSnieg * .6) * 20) / 20; if (this.chmury !== h) { this.chmury = h; applyNight(night); }
    const L = this.baseny.length ? this.baseny : this.plamy, U = Graf.jednostki; U.uSnieg.value = Math.min(1, Pogoda.zaspy * 7); U.uLod.value = this.lodK || 0; U.uIlePlam.value = Math.min(16, L.length); for (let i = 0; i < 16 && i < L.length; i++) U.uPlamy.value[i].set(L[i].x, L[i].z, L[i].r * L[i].m.scale.x);
    // pod dachem deszcz nie pada
    const pada = this.deszczK > .01 || this.sniegK > .01; if (pada && (this.dachT = (this.dachT || 0) - dt) <= 0) { this.dachT = .25; this.dach = rayWorld(oko, V3(0, 1, 0), cur.wnetrze ? 24 : 40).col ? 1 : 0; } this.dachK = lerp(this.dachK || 0, this.dach || 0, Math.min(1, dt * 6));
    for (const [o, a] of [[this.deszcz, pada ? this.deszczK * (1 - this.dachK) * .8 : 0], [this.puder, m * .9], [this.platki, pada ? this.sniegK * (1 - this.dachK) * .95 : 0]]) { o.visible = a > .01 || !!this.cieple; if (!o.visible) continue; const u = o.material.uniforms; u.uT.value = t; u.uOko.value.copy(oko); u.uA.value = a; u.uP.value = Graf.piksel || 700; }
    const s = this.h && this.h.me(); this.aureola.visible = !!s && c > .3 && !s.m.g.visible === false && s.alive; if (this.aureola.visible) this.aureola.position.set(s.p.x, s.p.y + (s.crouch ? 1.35 : 2.12) + Math.sin(t * 3) * .02, s.p.z);
  },

  // ---------- wspólne: miejsca na mapie ----------
  // równe, dostępne pola podłogi z dala od baz i od siebie nawzajem; w małpim gaju platformy
  miejsca(ile, r, odst, warunek) {
    const B = Tryb.spots().base, out = [], wolne = (x, z) => !out.some(p => Math.hypot(p.x - x, p.z - z) < odst);
    if (cur.graph) { const N = cur.graph.nodes.slice().sort(() => Math.random() - .5); for (const n of N) { const R = Math.min(r, (n.r || Math.min(n.hx, n.hz)) * .8); if (R < Math.min(1.4, r) || !wolne(n.x, n.z) || B.some(b => Math.hypot(b[0] - n.x, b[1] - n.z) < 5)) continue; out.push({ x: n.lx ?? n.x, z: n.lz ?? n.z, y: n.y, r: R }); if (out.length >= ile) break; } return out; }
    if (!cur.osiag) Ratunek.zasiegBotow(); const K = []; for (let k = 0; k < NX * NZ; k++) if (cur.osiag[k] && !grid[k]) K.push(k);
    for (let i = 0; i < 900 && out.length < ile && K.length; i++) {
      if (i === 450) { r *= .75; odst *= .75; }      // na pagórkach szukamy mniejszych równych miejsc
      const k = K[Math.random() * K.length | 0], x = cellX(k % NX) + rnd(-.8, .8), z = cellZ((k / NX) | 0) + rnd(-.8, .8); if (Math.abs(x) > 57 || Math.abs(z) > 43 || !wolne(x, z) || depthAt(x, z) > 0 || (World.lava && World.lava(x, z) < r + 1.5) || B.some(b => Math.hypot(b[0] - x, b[1] - z) < 7 + r)) continue;
      const y = groundY(x, z); let krzywo = 0; for (let a = 0; a < 8; a++) krzywo = Math.max(krzywo, Math.abs(groundY(x + Math.cos(a * .785) * r, z + Math.sin(a * .785) * r) - y)); if (krzywo > .45 || floorBlocked(x, z, Math.min(r * .7, 1.6)) || (warunek && !warunek(x, z, y))) continue; out.push({ x, y, z, r });
    } return out;
  },
  // nieregularna plama leżąca na ziemi
  plama(p, kolor, o = {}) {
    const f = rnd(6.28), brzeg = a => p.r * (.82 + .11 * Math.sin(a * 3 + f) + .07 * Math.sin(a * 5 + f * 2)), n = 36, P = [0, 0, 0], I = [], W = [0], Y = (x, z) => (cur.graph ? 0 : groundY(p.x + x, p.z + z) - p.y) + .035;
    P[1] = Y(0, 0); [.5, .88, 1].forEach((k, j) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, x = Math.cos(a) * brzeg(a) * k, z = Math.sin(a) * brzeg(a) * k; P.push(x, Y(x, z), z); W.push(k); const u = 1 + j * n + i, v = 1 + j * n + (i + 1) % n; if (!j) I.push(0, v, u); else I.push(u - n, v - n, v, u - n, v, u); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('brzeg', new THREE.Float32BufferAttribute(W, 1)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.mokry(kolor, o)); m.position.set(p.x, p.y, p.z); m.receiveShadow = true; m.renderOrder = 1; root.add(m); m.scale.set(.01, 1, .01); if (o.woda) Graf.tafla(m); return { ...p, m, brzeg };
  },
  mokry(kolor, o) { this.mokre = this.mokre || {}; const k = kolor + (o.lawa ? 'L' : ''); if (this.mokre[k]) return this.mokre[k]; let m = mat({ color: kolor, roughness: o.gladkosc ?? .06, transparent: true, opacity: o.krycie ?? .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...(o.lawa ? { emissive: '#ff3c00', emissiveIntensity: 1.1 } : {}) }, 1.6); if (o.woda) Graf.stroj(m, 'woda'); return this.mokre[k] = m; },
  // wysokość najbliższej kałuży: na niej ustawia się odbicie
  taflaKaluzy(o) { return Pogoda.tafla(o); },
  rosnij(dt, w = 1.6) { for (const p of this.plamy) { const k = Math.min(1, (p.k = (p.k || 0) + dt / w)), z = Math.min(1, this.t / 1.5); p.m.scale.x = p.m.scale.z = Math.max(.01, k * (2 - k) * z); } },
  // na czym stoi żołnierzyk: 'woda', 'sok' albo nic
  pod(s) { if (!s.ground) return ''; if (Pogoda.woda > .01) { const g = Pogoda.glebia(s.p.x, s.p.z, s.p.y); if (g > .015) return g < .4 ? 'woda' : 'gleboka'; } if (!this.plamy.length) return ''; for (const p of this.plamy) { const x = s.p.x - p.x, z = s.p.z - p.z, d = Math.hypot(x, z); if (d < p.r && Math.abs(s.p.y - p.y) < .5 && d < p.brzeg(Math.atan2(z, x)) * p.m.scale.x) return p.typ; } return ''; },
  // dodatkowy koszt drogi dla botów
  koszt(x, z) { for (const p of this.plamy) if (p.typ === 'sok' && Math.hypot(p.x - x, p.z - z) < p.r + .6) return 2.5; return 0; },

  // ---------- a) ulewa i kałuże ----------
  w_ulewa() { if (this.dane.schnie) Pogoda.tempo2 = Tryb.modul.ulewa(this.dane); },
  s_ulewa(dt) { if (this.t > (this.dane.schnie || 0) && (this.szumT = (this.szumT || 0) - dt) <= 0) { this.szumT = .4; Snd.ulewa(); } },
  k_ulewa() { if (this.dane.schnie) Pogoda.woda = 0; },
  // kręgi od kropli i rozbryzgi pod nogami; trwają tak długo, jak długo stoi woda
  mokro(dt) {
    if (Pogoda.woda < .02) return; const o = World.cam.position;
    if (this.deszczK > .1) for (let i = 0; i < 3; i++) if (Math.random() < dt * 14 * this.deszczK) { const a = rnd(6.28), r = 2 + Math.sqrt(Math.random()) * 15, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r, y = Pogoda.lustro(x, z); if (y !== null) krag(x, y + .03, z, '#e8f6ff'); }
    for (const s of this.h.soldiers) if (s.alive && s.ground && Math.hypot(s.v.x, s.v.z) > 2.5 && Math.random() < dt * 14) { const p = this.pod(s); if (p !== 'woda' && p !== 'gleboka') continue; const g = Pogoda.glebia(s.p.x, s.p.z, s.p.y); Czastki.krople(tmpA.set(s.p.x, s.p.y + g + .08, s.p.z), ['#dff1ff', '#9fd0ee', '#ffffff'], 7); if (Math.random() < .25) { Snd.chlup(s.p); krag(s.p.x, s.p.y + g + .03, s.p.z, '#ffffff'); } }
  },
  // śnieg sypie się spod nóg, gdy ktoś przedziera się przez zaspę
  brnie(dt) { if (Pogoda.zaspy > .05) for (const s of this.h.soldiers) if (s.alive && s.wZaspie > .1 && Math.hypot(s.v.x, s.v.z) > 1 && Math.random() < dt * 16) Czastki.dodaj(tmpA.set(s.p.x, s.p.y + s.wZaspie * .8, s.p.z), 3, 1, ['#ffffff', '#eaf2ff'], { v: 1.8, y0: .6, y1: 1.8, t: .6, r: .22, rozrzut: .35 }); },
  // ---------- śnieżyca: biało dookoła, a woda zmienia się w lód ----------
  get jestWoda() { return !!World.terrain && World.level != null; },
  w_snieg() { this.lodT = 2.5; this.peka = false; Graf.wysokosci(); },
  // zamraża albo topi wodę: boty dostają nową siatkę dróg, a łódki stają się zwykłymi przeszkodami
  lod(v) {
    zamarzniete = v; for (const c of cols) if (c.lodz) c.nav = v; buildGrid(); if (v) Snd.crack(null); else Snd.splash(null);
    for (const s of this.h.soldiers) { s.bot.path = []; s.bot.repath = 0; const w = World.terrain.at(s.p.x, s.p.z) < World.level - .02; if (!w) continue; if (v && s.p.y < World.level) { s.p.y = s.oy = World.level; s.v.y = Math.max(0, s.v.y); s.swim = false; s.dive = 0; } if (!v && s.lezy && !s.niosacy && !s.ko && !(s.laduje > 0)) { s.hop = Ratunek.miejsce(s.p); if (s.hop) { s.hop0 = V3().copy(s.p); s.lezyT = 0; } } }
  },
  s_snieg(dt) {
    if (this.jestWoda && !zamarzniete && this.t > 5 && (this.lodT -= dt) <= 0) this.lod(true);
    if ((this.szumT = (this.szumT || 0) - dt) <= 0) { this.szumT = .5; Snd.wiatr(); }
    if (zamarzniete) for (const s of this.h.soldiers) if (s.alive && s.naLodzie && Math.hypot(s.v.x, s.v.z) > 3 && Math.random() < dt * 12) Czastki.kurz(tmpA.set(s.p.x, s.p.y + .08, s.p.z), 1);
  },
  // ---------- b) rozlany sok ----------
  w_sok() { const K = ['#ff4f6d', '#ff9a1f', '#8a3bd8', '#ffd21f', '#ff6fb5']; this.plamy = this.miejsca(AKCJE.sok.plamy, 3, 7).map((p, i) => { p.r *= rnd(.8, 1.25); burst(V3(p.x, p.y + 1.5, p.z), [K[i % 5]], 12, 5, .22, 1); return { ...this.plama(p, K[i % 5], { krycie: .88, gladkosc: .12 }), typ: 'sok' }; }); Snd.splash(null); },
  s_sok(dt) { this.rosnij(dt); for (const s of this.h.soldiers) { if (s.alive && this.pod(s)) { if (!s.lepi) { s.lepi = true; Snd.chlup(s.p); if (this.h.gracz(s)) this.h.toast('Klei się!'); } } else s.lepi = false; } },
  // ---------- c) niska grawitacja albo wentylator ----------
  w_ksiezyc() {
    this.g = AKCJE.ksiezyc.g; if (!cur.wnetrze) return;
    const g = new THREE.Group(), q = new Merge(), r = new Merge(); q.add(G.cyl, '#fffaf0', xf(0, 1.6, 0, 0, 0, 0, .25, 3.4, .25)); q.add(G.sph, '#35a7e8', xf(0, 0, 0, 0, 0, 0, 1.1, .8, 1.1)); for (let i = 0; i < 5; i++) { const a = i * 1.2566; r.add(rbox(6.4, .16, 1.7, .08), RAINBOW[i], xf(Math.cos(a) * 3.9, 0, -Math.sin(a) * 3.9, .22, a, 0)); } const lop = r.mesh(M.plastic); g.add(q.mesh(M.plastic), lop); g.userData.lop = lop;
    const y = Math.min(24, rayWorld(V3(0, 9, 0), V3(0, 1, 0), 60).t + 9 - 3.6); g.position.set(0, y, 0); root.add(g); this.wiatrak = g;
  },
  s_ksiezyc(dt, time) {
    if (this.wiatrak) { this.wiatrak.userData.lop.rotation.y = -time * 9; if ((this.szumT = (this.szumT || 0) - dt) <= 0) { this.szumT = .4; Snd.wentylator(this.wiatrak.position); } }
    const m = this.h.me().p; if (Math.random() < dt * 26) { const a = rnd(6.28), r = rnd(2, 13); unos(V3(m.x + Math.cos(a) * r, m.y + rnd(0, 2), m.z + Math.sin(a) * r)); }
  },
  // ---------- d) zrzut super broni ----------
  w_zrzut() {
    const B = Tryb.spots().base, poziom = (x, z) => Math.abs(Math.hypot(x - B[0][0], z - B[0][1]) - Math.hypot(x - B[1][0], z - B[1][1])), D = V3(0, 1, 0);
    let L = cur.zrzuty ? cur.zrzuty.slice() : cur.graph ? cur.graph.nodes.filter(n => (n.r || Math.min(n.hx, n.hz)) > 2 && rayWorld(V3(n.x + .8, n.y + 2.5, n.z + .8), D, 40).t > 12).map(n => ({ x: n.lx ?? n.x, y: n.y, z: n.lz ?? n.z })) : this.miejsca(24, 1.8, 4, (x, z, y) => cur.wnetrze || !rayWorld(V3(x, y + 1, z), D, 60).col); if (!L.length) L = this.miejsca(5, 1.2, 3); if (!L.length) return this.koniec();
    L.sort((a, b) => poziom(a.x, a.z) - poziom(b.x, b.z)); const p = pick(cur.zrzuty ? L : L.slice(0, Math.max(1, Math.ceil(L.length / 4)))), y0 = p.y + Math.min(AKCJE.zrzut.wys, Math.max(4, rayWorld(V3(p.x, p.y + 2.5, p.z), D, 60).t - 1.5));
    const g = new THREE.Group(), q = new Merge(), kop = new Merge(); q.add(rbox(1.5, 1.1, 1.5, .12), '#ffd23f', xf(0, .55, 0)); for (const s of [0, Math.PI / 2]) q.add(rbox(1.56, .26, 1.56, .06), '#ff5a5f', xf(0, .55, 0, 0, s, 0)); q.add(rbox(.3, 1.16, 1.56, .05), '#ff5a5f', xf(0, .55, 0)); q.add(G.sph, '#fff6b0', xf(0, 1.25, 0, 0, 0, 0, .28));
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; kop.add(new THREE.SphereGeometry(2.2, 5, 7, a, Math.PI / 5, 0, 1.25), i % 2 ? '#ffffff' : '#ff5a5f', xf(0, 2.6, 0, 0, 0, 0, 1, .8, 1)); kop.add(limb([Math.cos(a) * 2, 3.2, Math.sin(a) * 2], [Math.cos(a) * .6, 1.1, Math.sin(a) * .6], .016), '#fff6d8'); }
    const m = (this.dane.puszka ? this.puszka() : q).mesh(M.plastic), k = kop.mesh(makeSoldier.czasza), slup = new THREE.Mesh(new THREE.CylinderGeometry(.5, .8, 40, 18, 1, true), this.slupM = this.slupM || new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide })); slup.position.y = 20; g.add(m, k, slup); g.position.set(p.x, y0, p.z); root.add(g);
    this.paczka = { m: g, kop: k, x: p.x, y: p.y, z: p.z, lezy: false, ph: rnd(6) }; Snd.drone(null);
  },
  // paczka w kształcie wiadra z farbą
  puszka() {
    const q = new Merge(); q.add(G.cyl, '#e9edf7', xf(0, .62, 0, 0, 0, 0, .72, 1.24, .72)); for (const y of [.06, 1.2]) q.add(G.cyl, '#aeb9cc', xf(0, y, 0, 0, 0, 0, .78, .12, .78)); q.add(G.cyl, '#ffd23f', xf(0, .62, 0, 0, 0, 0, .74, .6, .74)); q.add(G.cyl, FARBA.kolory[0], xf(0, 1.27, 0, 0, 0, 0, .66, .06, .66));
    for (let i = 0; i < 7; i++) { const a = i * .9, h = .3 + i % 3 * .16; q.add(limb([Math.cos(a) * .76, 1.26, Math.sin(a) * .76], [Math.cos(a) * .78, 1.26 - h, Math.sin(a) * .78], .09), FARBA.kolory[i % 2]); } for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI, b = (i + 1) / 8 * Math.PI; q.add(limb([Math.cos(a) * .8, 1.2 + Math.sin(a) * .7, 0], [Math.cos(b) * .8, 1.2 + Math.sin(b) * .7, 0], .045), '#59627a'); } return q;
  },
  s_zrzut(dt, time) {
    const q = this.paczka; if (!q) return; const p = q.m.position;
    if (!q.lezy) { p.y -= AKCJE.zrzut.opada * dt; q.m.rotation.z = Math.sin(time * 1.6 + q.ph) * .1; if (p.y <= q.y) { p.y = q.y; q.lezy = true; q.kop.visible = false; q.m.rotation.z = 0; Snd.wood(p); burst(p, ['#ffffff', '#ffd23f', '#ff5a5f'], 24, 6, .22, 1); this.t = Math.max(this.t, Math.min(25, this.czas)); } }
    else q.m.children[0].position.y = Math.abs(Math.sin(time * 3)) * .14;
    for (const s of this.h.soldiers) if (s.alive && !s.niesie && Math.hypot(s.p.x - p.x, s.p.z - p.z) < 1.5 && Math.abs(s.p.y - p.y) < 1.8) { burst(V3(p.x, p.y + 1, p.z), RAINBOW, 30, 7, .22, 1.2); Snd.power(p); if (this.dane.puszka) Tryb.modul.paczka(s); else this.h.dajRkm(s); this.koniec(); return; }
  },
  // dwóch najbliższych botów z każdej drużyny biegnie po paczkę
  misja(s) {
    const q = this.paczka; if (!q || this.faza !== 'trwa' || s.rkm || s.duze || (!cur.graph && q.y - groundY(q.x, q.z) > 2)) return null; if (!q.lezy) return null; const D = o => Math.hypot(o.p.x - q.x, o.p.z - q.z); let n = 0; for (const o of this.h.soldiers) if (o !== s && o.alive && o.team === s.team && !this.h.gracz(o) && D(o) < D(s)) n++; return n < 2 ? { x: q.x, y: q.y, z: q.z, r: .5 } : null;
  },
  // ---------- e) awaria zasilania ----------
  w_awaria() { this.widokA = AKCJE.awaria.widok; Snd.pradOff(); if (this.h.soldiers) for (const s of this.h.soldiers) s.bot.target = null; },
  k_awaria() { Snd.pradOn(); },
  // ---------- f) deszcz świec dymnych ----------
  s_dymy(dt) {
    this.dymT = (this.dymT || 0) - dt; if (this.dymT <= 0 && this.t > 1.5) { this.dymT = AKCJE.dymy.co * rnd(.7, 1.3); let p = null, bd = -1; for (let i = 0; i < 4; i++) { const q = this.miejsca(1, 1, 0)[0]; if (!q) continue; let d = 14; for (const c of Sprzet.clouds) if (c.t > 0) d = Math.min(d, c.p.distanceTo(tmpA.set(q.x, q.y, q.z))); for (const w of this.swiece) d = Math.min(d, Math.hypot(w.p.x - q.x, w.p.z - q.z)); if (d > bd) { bd = d; p = q; } }
      if (p) { const q = new Merge(); q.add(G.cyl, '#5fd068', xf(0, 0, 0, 0, 0, 0, .2, .6, .2)); q.add(G.cyl, '#ffffff', xf(0, .1, 0, 0, 0, 0, .21, .12, .21)); q.add(G.cyl, '#39405a', xf(0, .36, 0, 0, 0, 0, .1, .12, .1)); const m = q.mesh(M.plastic); m.position.set(p.x, p.y + 15, p.z); root.add(m); this.swiece.push({ m, p, t: 0 }); Snd.swist(m.position); } }
    this.swiece = this.swiece.filter(w => { w.t += dt; w.m.position.y -= 19 * dt; w.m.rotation.x += dt * 7; w.m.rotation.z += dt * 4; if (w.m.position.y > w.p.y + .2) return true; Sprzet.chmura(w.p, pick(['#ffe3f2', '#e3f4ff', '#fff4d6', '#e9ffe3']), this.t + rnd(...this.dane.wisi)); root.remove(w.m); w.m.geometry.dispose(); return false; });
  },
  // ---------- g) magnetyczne sieci ----------
  w_magnes() { this.moc = AKCJE.magnes.moc; },
  s_magnes(dt) { if (Math.random() < dt * 8) { const s = pick(this.h.soldiers); if (s.alive) ring(tmpA.set(s.p.x, s.p.y + 1, s.p.z), '#9fd0ff', 1.6, .4); } },
  // ---------- h) cukier puder: samą mgłę robi Pogoda ----------
  // ---------- i) godziny szczytu: pojazdy, zapory, lawa albo latające piłki ----------
  w_szczyt() {
    this.lista = cols; const o = AKCJE.szczyt;
    if (cur.graph) { this.pilki(); return; }
    if (!cur.osiag) Ratunek.zasiegBotow(); if (World.lava) this.wylejLawe(o.lawa); const t = this;
    this.praca = (function* () { yield; yield* t.stawZapory(o.zapory); yield; yield* t.wypuscPojazdy(World.lava ? 2 : o.pojazdy); })();      // po kawałku w kolejnych klatkach, żeby gra nie przycięła
  },
  // zamyka wąskie przejścia, ale tylko takie, które da się obejść
  *stawZapory(ile) {
    const B = Tryb.spots().base, S = Tryb.spots().oven, wolna = k => k >= 0 && k < NX * NZ && !grid[k], K = [];
    for (let j = 2; j < NZ - 2; j++) for (let i = 2; i < NX - 2; i++) { const k = j * NX + i; if (grid[k] || !cur.osiag || !cur.osiag[k]) continue; for (const [d, os] of [[NX, 'z'], [1, 'x']]) { let a = 0, b = 0; while (a < 5 && wolna(k - d * (a + 1))) a++; while (b < 5 && wolna(k + d * (b + 1))) b++; if (a + b + 1 > 5 || a > b || b - a > 1) continue; const e = os === 'z' ? 1 : NX; if (!wolna(k + e) || !wolna(k - e) || !wolna(k + 2 * e) || !wolna(k - 2 * e)) continue; K.push({ k, a, b, d, os, x: cellX(i), z: cellZ(j) }); } }
    const dosieg = () => { const F = new Uint8Array(NX * NZ), Q = [freeCell(B[0][0], B[0][1])]; F[Q[0]] = 1; for (let q = 0; q < Q.length; q++) for (const e of [1, -1, NX, -NX]) { const k = Q[q] + e; if (k < 0 || k >= NX * NZ || Math.abs(k % NX - Q[q] % NX) > 1 || F[k] || grid[k] || wet[k] > 1) continue; F[k] = 1; Q.push(k); } return { F, n: Q.length }; }; let baza = dosieg().n;
    for (let pr = 0; pr < 60 && this.zapory.length < ile && K.length; pr++) {
      if (pr % 2) yield; const q = K.splice(Math.random() * K.length | 0, 1)[0]; if (this.zapory.some(z => Math.hypot(z.x - q.x, z.z - q.z) < 16) || B.concat(S).some(b => Math.hypot(b[0] - q.x, b[1] - q.z) < 9) || (Tryb.modul === Posterunek && Posterunek.blisko(q.x, q.z, 2)) || this.h.soldiers.some(s => Math.hypot(s.p.x - q.x, s.p.z - q.z) < 5)) continue;
      const zm = []; for (let i = -q.a; i <= q.b; i++) { zm.push(q.k + i * q.d); } for (const k of zm) grid[k] = 1; const n = dosieg(); if (baza - n.n > zm.length + 6 || !n.F[freeCell(B[1][0], B[1][1])]) { for (const k of zm) grid[k] = 0; continue; } baza = n.n;
      const L = (q.a + q.b + 1) * 2 + 1.6, sr = (q.b - q.a) * 1, x = q.x + (q.os === 'x' ? sr : 0), z = q.z + (q.os === 'z' ? sr : 0), y = groundY(x, z), yaw = q.os === 'x' ? 0 : Math.PI / 2, g = new Merge(), H = 3;
      for (let i = 0; i < 3; i++) for (let k = 0; k < Math.round(L); k++) g.add(rbox(L / Math.round(L), .62, .26, .05), (k + i) % 2 ? '#ffffff' : '#ff5a5f', xf(-L / 2 + (k + .5) * L / Math.round(L), .7 + i * .92, 0)); for (const s of [-1, 0, 1]) g.add(rbox(.3, H, .5, .08), '#ffd23f', xf(s * (L / 2 - .5), H / 2, 0)); for (const s of [-1, 1]) g.add(G.sph, '#ffb52e', xf(s * (L / 2 - .5), H + .15, 0, 0, 0, 0, .24));
      const m = cur.id === 'wulkan' || cur.id === 'jezioro' ? Geo.zaporaZGlazow(L, this.zapory.length + 1) : g.mesh(M.plastic); m.position.set(x, y - 3.4, z); m.rotation.y = yaw; root.add(m); const c = colBox(x, y + H / 2, z, L, H, .6, yaw, { climb: false }); this.zapory.push({ m, c, x, y, z, k: 0 }); Snd.wood(m.position);
    }
    if (this.zapory.length) buildGrid();
  },
  wylejLawe(ile) {
    const L = this.miejsca(ile, 2.2, 9, (x, z) => !this.h.soldiers.some(s => Math.hypot(s.p.x - x, s.p.z - z) < 5) && !(Tryb.modul === Posterunek && Posterunek.blisko(x, z, 3))), l0 = this.lawa0 = World.lava, o0 = this.lawaOut0 = World.lavaOut; if (!L.length) return;
    this.baseny = L.map(p => { const q = this.plama({ ...p, r: p.r * rnd(.8, 1.1) }, '#ff4a0c', { lawa: true, krycie: 1, gladkosc: .5 }); q.k = 0; return q; });
    const blisko = (x, z) => { let b = null, d = 1e9; for (const q of this.baseny) { const e = Math.hypot(q.x - x, q.z - z) - q.r * .86 * q.m.scale.x; if (e < d) { d = e; b = q; } } return [d + .92, b]; };
    World.lava = (x, z) => Math.min(l0(x, z), blisko(x, z)[0]); World.lavaOut = (x, z) => { const [d, q] = blisko(x, z); if (l0(x, z) < d) return o0(x, z); const a = x - q.x, b = z - q.z, l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
    this.siatkaT = 1.8;
  },
  // pojazdy jeżdżą po pętlach tam, gdzie jest szeroko
  *wypuscPojazdy(ile) {
    const szer = new Uint8Array(NX * NZ), B = Tryb.spots().base, L = []; for (let k = 0; k < NX * NZ; k++) { const x = cellX(k % NX), z = cellZ((k / NX) | 0); if (cur.osiag[k] && !grid[k] && depthAt(x, z) === 0 && !floorBlocked(x, z, 1.9) && (!World.lava || World.lava(x, z) > 3) && !B.some(b => Math.hypot(b[0] - x, b[1] - z) < 8.5) && !this.zapory.some(q => Math.hypot(q.x - x, q.z - z) < 4) && Math.abs(groundY(x + 1, z) - groundY(x - 1, z)) < .9 && Math.abs(groundY(x, z + 1) - groundY(x, z - 1)) < .9) { szer[k] = 1; L.push(k); } }
    const bfs = a => { const f = new Int32Array(NX * NZ).fill(-2), Q = [a]; f[a] = -1; for (let q = 0; q < Q.length; q++) for (const e of [1, -1, NX, -NX]) { const k = Q[q] + e; if (k < 0 || k >= NX * NZ || Math.abs(k % NX - Q[q] % NX) > 1 || f[k] !== -2 || !szer[k]) continue; f[k] = Q[q]; Q.push(k); } return { f, Q }; }, droga = (f, k) => { const o = []; while (k >= 0) { o.push(k); k = f[k]; } return o.reverse(); };
    for (let pr = 0; pr < 40 && this.pojazdy.length < ile && L.length; pr++) {
      yield; const a = pick(L), A = bfs(a); if (A.Q.length < 26) continue; const b = A.Q[A.Q.length - 1 - (Math.random() * A.Q.length * .3 | 0)], c = A.Q[Math.random() * A.Q.length | 0], BB = bfs(b), C = bfs(c), ks = [...droga(A.f, b), ...droga(BB.f, c).slice(1), ...droga(C.f, a).slice(1)]; if (ks.length < 16) continue;
      const pts = []; for (let i = 0; i < ks.length - 1; i += 2) { const p = V3(cellX(ks[i] % NX), 0, cellZ((ks[i] / NX) | 0)); if (!pts.length || pts[pts.length - 1].distanceTo(p) > 1) pts.push(p); } if (pts.length < 6 || this.pojazdy.some(v => v.p0.distanceTo(pts[0]) < 7)) continue;
      const kr = new THREE.CatmullRomCurve3(pts, true, 'centripetal'), D = kr.getLength(), P = kr.getSpacedPoints(Math.ceil(D / .8)); this.pojazdy.push(this.pojazd(P, D, this.pojazdy.length));
    }
  },
  pojazd(P, D, i) {
    const g = new Merge(), K = ['#ff5a5f', '#35a7e8', '#ffd23f', '#5fd068', '#b07bff'][i % 5], sklep = cur.id === 'sklep';
    if (sklep) { g.add(rbox(3, .3, 2, .1), '#aeb9cc', xf(0, .75, 0)); for (const s of [-1, 1]) { g.add(rbox(3, 1, .12, .05), K, xf(0, 1.4, s * .95)); g.add(rbox(.12, 1, 1.9, .05), K, xf(s * 1.45, 1.4, 0)); } for (let k = 0; k < 7; k++) g.add(G.sph, RAINBOW[k % 7], xf(-1 + k % 4 * .65, 1.35 + (k > 3 ? .5 : 0), k % 2 ? .4 : -.4, 0, 0, 0, .42)); g.add(limb([-1.5, 1.9, -.9], [-2, 2.3, -.9], .06), '#39405a'); g.add(limb([-1.5, 1.9, .9], [-2, 2.3, .9], .06), '#39405a'); g.add(limb([-2, 2.3, -.9], [-2, 2.3, .9], .08), K); }
    else { g.add(rbox(3.4, .8, 1.9, .28), K, xf(0, .95, 0)); g.add(rbox(1.7, .75, 1.6, .25), '#fffaf0', xf(-.25, 1.6, 0)); g.add(rbox(1.5, .45, 1.66, .1), '#59627a', xf(-.25, 1.6, 0)); for (const s of [-1, 1]) { g.add(G.sph, '#fff6b0', xf(1.65, 1, s * .6, 0, 0, 0, .2)); g.add(G.sph, '#ff3b3b', xf(-1.68, 1, s * .6, 0, 0, 0, .15)); } g.add(G.cyl, '#ffb52e', xf(-.25, 2.1, 0, 0, 0, 0, .2, .3, .2)); }
    for (const a of [-1.05, 1.05]) for (const s of [-1, 1]) { g.add(G.cyl, '#39405a', xf(a, .45, s * .92, Math.PI / 2, 0, 0, .45, .34, .45)); g.add(G.cyl, '#e9edf7', xf(a, .45, s * 1.02, Math.PI / 2, 0, 0, .2, .2, .2)); }
    const m = Graf.ruchomy(g.mesh(M.plastic)); root.add(m); const c = colBox(P[0].x, -50, P[0].z, 3.4, 2, 2, 0, { kin: true, nav: false, climb: false }); return { m, c, P, D, d: 0, v: rnd(5, 7), p0: P[0], k: 0, tr: 0 };
  },
  // w małpim gaju między platformami krążą wielkie dmuchane piłki
  pilki() {
    const N = cur.graph.nodes.filter(n => (n.r || Math.min(n.hx, n.hz)) > 2.4); for (let i = 0; i < 6; i++) { const n = pick(N), q = new Merge(), k = RAINBOW[i], r = 1.3; for (let j = 0; j < 6; j++) q.add(new THREE.SphereGeometry(r, 5, 14, j * Math.PI / 3, Math.PI / 3), j % 2 ? '#ffffff' : k); const m = Graf.ruchomy(q.mesh(M.plastic)); root.add(m); const c = colSph(n.x, -50, n.z, r, { nav: false, climb: false, ghost: true }); this.pojazdy.push({ m, c, pilka: true, n, a: rnd(6.28), v: rnd(.5, .9) * pick([-1, 1]), R: (n.r || Math.max(n.hx, n.hz)) + rnd(-1.5, .5), k: 0, tr: 0 }); }
  },
  s_szczyt(dt, time) {
    if (this.praca && this.praca.next().done) this.praca = null;
    for (const z of this.zapory) { z.k = Math.min(1, z.k + dt * 1.6); z.m.position.y = z.y - 3.4 * (1 - z.k) ** 2 - (this.t < .8 ? (1 - this.t / .8) * 3.4 : 0); }
    if (this.baseny.length) { for (const p of this.baseny) { p.k = Math.min(1, p.k + dt / 1.6); p.m.scale.x = p.m.scale.z = Math.max(.01, p.k * Math.min(1, this.t / 1.5)); } if (this.siatkaT > 0 && (this.siatkaT -= dt) <= 0) buildGrid(); if (Math.random() < dt * 6) { const p = pick(this.baseny); burst(V3(p.x + rnd(-1, 1), p.y + .2, p.z + rnd(-1, 1)), ['#ff5a1f', '#ffb52e'], 3, 3, .16, .7); } }
    for (const v of this.pojazdy) {
      const c = v.c; c.px = c.x; c.pz = c.z; c.pa = c.yaw || 0; v.k = Math.min(1, v.k + dt * 1.2); let y;
      if (v.pilka) { v.a += v.v * dt; c.x = v.n.x + Math.cos(v.a) * v.R; c.z = v.n.z + Math.sin(v.a) * v.R; y = v.n.y + 1.5 + Math.abs(Math.sin(time * 2.4 + v.a)) * 1.2; v.m.position.set(c.x, y, c.z); v.m.rotation.set(time * 1.5, v.a, 0); c.y = y; }
      else { v.d = (v.d + v.v * dt) % v.D; const n = v.P.length - 1, f = v.d / v.D * n, i = f | 0, a = v.P[i], b = v.P[Math.min(n, i + 1)], e = v.P[(i + 3) % n], w = f - i, x = lerp(a.x, b.x, w), z = lerp(a.z, b.z, w), yaw = Math.atan2(-(e.z - z), e.x - x); c.x = x; c.z = z; y = groundY(x, z); setYaw(c, v.start ? c.yaw + kat(yaw - c.yaw) * Math.min(1, dt * 7) : yaw); v.start = true; if ((v.pyl = (v.pyl || 0) - dt) <= 0) { v.pyl = .16; Czastki.kurz(tmpA.set(x - Math.cos(c.yaw) * 1.6, y + .15, z + Math.sin(c.yaw) * 1.6), 1); } const cx = Math.cos(c.yaw), sz = -Math.sin(c.yaw); c.y = y + 1.05; v.m.position.set(x, y, z); v.m.rotation.set(0, c.yaw, Math.atan2(groundY(x + cx, z + sz) - groundY(x - cx, z - sz), 2), 'YXZ'); }
      v.m.scale.setScalar(Math.max(.01, v.k * Math.min(1, this.t / .8))); c.on = v.k > .6; v.tr -= dt;
      for (const s of this.h.soldiers) { if (!s.alive || !c.on || s.zip || s.swing || s.niosacy) continue; const dx = s.p.x - c.x, dz = s.p.z - c.z, d = Math.hypot(dx, dz) || .01; if (Math.abs(s.p.y + .8 - c.y) > 1.7 || s.ground === c) continue; let traf; if (v.pilka) traf = d < 1.95; else { const u = dx * c.c - dz * c.s, w = dx * c.s + dz * c.c; traf = Math.abs(u) < 2.3 && Math.abs(w) < 1.55; } if (!traf || v.tr > 0) continue; v.tr = .5; const k = v.pilka ? 7 : 9; s.v.x += dx / d * k; s.v.z += dz / d * k; s.v.y = Math.max(s.v.y, 6); s.ground = null; v.pilka ? Snd.boing(s.p) : Snd.toot(s.p); if (this.h.gracz(s)) this.h.toast(v.pilka ? 'Boing!' : 'Uwaga, pojazd!'); }
    }
  },

  // ---------- tryb Listonosz: szybkie wstawanie i podwójny priorytet ----------
  s_ewakuacja(dt) { if (Math.random() < dt * 5) { const s = pick(this.h.soldiers); if (s.alive) ring(tmpA.set(s.p.x, s.p.y + 1, s.p.z), '#8dff9a', 1.5, .4); } },
  w_goracy() { Tryb.modul.goracy(); },
  s_goracy(dt) { Tryb.modul.iskrzy(dt); },
  // ---------- j) przeciąg: znosi strumień sprayu ----------
  w_przeciag() { const a = rnd(6.2832); this.wiatr = { x: Math.cos(a), z: Math.sin(a) }; Snd.wiatr(); },
  s_przeciag(dt) {
    if ((this.szumT = (this.szumT || 0) - dt) <= 0) { this.szumT = .5; Snd.wiatr(); }
    const m = this.h.me().p, w = this.wiatr; if (Math.random() < dt * 40) { const u = rnd(-13, 13); porwij(V3(m.x - w.x * 9 - w.z * u, m.y + rnd(.6, 4.5), m.z - w.z * 9 + w.x * u), w); }
  },

  // ---------- ekran ----------
  znaki() { const q = this.paczka; return q ? [{ x: q.x, y: q.m.position.y + 3.2, z: q.z, t: this.dane.znak || 'Super broń', c: 'cel' }] : []; },
  hud() {
    const el = document.getElementById('akcja'); if (!el) return; const f = this.faza === 'trwa' && !document.getElementById('przerwa').hidden ? '' : this.faza; if (el.hidden !== !f) el.hidden = !f; if (!f) return; const kl = f === 'uwaga' ? 'uwaga' : 'trwa'; if (!el.classList.contains(kl)) el.className = kl; if (el.dataset.a !== this.id) { el.dataset.a = this.id; el.children[0].innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${IKONY[this.id]}</svg>`; }
    { const w = f === 'trwa' && this.wiatr, D = World.cam.getWorldDirection(tmpA), o = w ? 'rotate(' + Math.round(Math.atan2(-w.x * D.z + w.z * D.x, w.x * D.x + w.z * D.z) * 57.3) + 'deg)' : '', e = el.children[0]; if (e.style.transform !== o) e.style.transform = o; el.classList.toggle('wiatr', !!w); }
    const a = this.nazwa() + (f === 'uwaga' ? '!' : ''), b = f === 'uwaga' ? (cur.wnetrze && this.dane.zapowiedzW || this.jestWoda && this.dane.zapowiedzL || this.dane.zapowiedz) : Math.ceil(this.t) + ' s'; if (el.children[1]._v !== a) el.children[1].textContent = el.children[1]._v = a; if (el.children[2]._v !== b) el.children[2].textContent = el.children[2]._v = b;
    el.children[3].firstElementChild.style.width = clamp(this.t / (f === 'uwaga' ? AKCJE.uwaga : this.czas), 0, 1) * 100 + '%';
  },
};
const tmpA = V3(), kat = a => Math.atan2(Math.sin(a), Math.cos(a));
// krąg na wodzie w dowolnym miejscu
function krag(x, y, z, kolor) { const q = ripples[rpi = (rpi + 1) % ripples.length]; q.t = 1.1; q.m.position.set(x, y, z); q.m.material.color.set(kolor); q.m.visible = true; }
// drobinka porwana w górę przez wiatr
function unos(p) { const k = bitN = (bitN + 1) % BITS, b = bitS[k]; b.t = rnd(1, 1.8); b.p.copy(p); b.v.set(rnd(-1, 1), rnd(14, 19), rnd(-1, 1)); b.r.set(rnd(6), rnd(6), rnd(6)); b.w.set(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)); b.s = rnd(.08, .16); bits.setColorAt(k, _c.set(pick(['#ffffff', '#fff3b0', '#cfeaff']))); bits.instanceColor.needsUpdate = true; }
// drobinka niesiona wiatrem
function porwij(p, w) { const k = bitN = (bitN + 1) % BITS, b = bitS[k]; b.t = rnd(.8, 1.3); b.p.copy(p); b.v.set(w.x * rnd(13, 18), rnd(4, 8), w.z * rnd(13, 18)); b.r.set(rnd(6), rnd(6), rnd(6)); b.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); b.s = rnd(.09, .17); bits.setColorAt(k, _c.set(pick(['#ffffff', '#cfeaff', '#7fe0ff']))); bits.instanceColor.needsUpdate = true; }
