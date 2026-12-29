// Tryb „Gorący Posterunek”: jedna świecąca strefa, która co chwilę przeskakuje w inne miejsce, zawsze w tej samej kolejności.
// Punkt co sekundę dostaje drużyna, która jest w strefie sama. Wystarczy jeden rywal w środku, żeby strefa była sporna i nikt nie punktował.

// strefa: ile sekund świeci, zapowiedz: na ile sekund przed końcem widać następną, zmiana: ile sekund leci na nowe miejsce, ile: liczba stref na mapie,
// r: promień, seria: po ilu sekundach trzymania strefy jej odebranie daje rywalom punkt
const POSTERUNEK = { strefa: 30, zapowiedz: 11, zmiana: 2.5, ile: 5, r: 5, seria: 8, kolor: '#ffd23f', sporna: '#ff4f9a', duch: '#6fd0ff' };

const Posterunek = {
  L: [], nr: 0, faza: '', t: 0, stan: null, kto: [[], []],
  // wysokość podłoża; na mostach i podestach liczy się ich wierzch
  Y: (x, z) => cur.navY ? cur.navY(x, z) : groundY(x, z),

  build(h) {
    this.h = h; const L = [0, 1].map(() => {
      const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), o = new THREE.Mesh(new THREE.BufferGeometry(), m), n = 20, p = [], c = [], id = [];
      for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; for (const [y, k] of [[0, .55], [46, 0]]) { p.push(Math.cos(a) * .45, y, Math.sin(a) * .45); c.push(1, 1, 1, k); } if (i < n) { const q = i * 2; id.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } }
      const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); s.setIndex(id); const slup = new THREE.Mesh(s, m); o.renderOrder = slup.renderOrder = 3; g.add(o, slup); g.visible = false; scene.add(g); return { g, o, m, slup };
    }); [this.akt, this.duch] = L;
  },

  // ---------- pięć stref na mapie ----------
  strefy() {
    if (cur.posterunki) return cur.posterunki; const B = Tryb.spots().base, R = POSTERUNEK.r;
    if (cur.graph) {
      const N = cur.graph.nodes.map(n => ({ n, r: Math.min(R, n.r || Math.min(n.hx, n.hz)) })).filter(q => q.r >= 2.4 && B.every(b => Math.hypot(b[0] - q.n.x, b[1] - q.n.z) > 15)).map(({ n, r }) => ({ x: n.x, y: n.y, z: n.z, r, a: Math.hypot(B[0][0] - n.x, B[0][1] - n.z), b: Math.hypot(B[1][0] - n.x, B[1][1] - n.z), w: r / R }));
      return cur.posterunki = this.wybierz(N).map(q => ({ ...q, pkt: [0, 1, 2, 3, 4].map(i => { const a = i * 1.2566, d = i ? q.r * .5 : 0; return [q.x + Math.cos(a) * d, q.z + Math.sin(a) * d]; }) }));
    }
    if (!cur.osiag) Ratunek.zasiegBotow();
    const pola = b => { const F = new Int16Array(NX * NZ).fill(-1), Q = [freeCell(b[0], b[1])]; F[Q[0]] = 0; for (let q = 0; q < Q.length; q++) for (const e of [1, -1, NX, -NX]) { const k = Q[q] + e; if (k < 0 || k >= NX * NZ || Math.abs(k % NX - Q[q] % NX) > 1 || F[k] >= 0 || grid[k] || wet[k] > 1 || !wolnyKrok(Q[q], k)) continue; F[k] = F[Q[q]] + 1; Q.push(k); } return F; }, A = pola(B[0]), C = pola(B[1]), K = [], n = Math.ceil(R / 2);
    for (let k = 0; k < NX * NZ; k++) {
      if (!cur.osiag[k] || A[k] < 14 || C[k] < 14) continue; const i = k % NX, j = (k / NX) | 0, x = cellX(i), z = cellZ(j), y = this.Y(x, z); if (Math.abs(x) > 53 || Math.abs(z) > 39 || depthAt(x, z) > 0 && y < 0 || (World.lava && World.lava(x, z) < R + 1)) continue;
      let ok = 0, all = 0; for (let v = -n; v <= n; v++) for (let u = -n; u <= n; u++) { if (Math.hypot(u, v) * 2 > R) continue; all++; const a = i + u, b = j + v, q = b * NX + a; if (a >= 0 && b >= 0 && a < NX && b < NZ && cur.osiag[q] && !grid[q] && Math.abs(this.Y(cellX(a), cellZ(b)) - y) < 1 && depthAt(cellX(a), cellZ(b)) < .3) ok++; }
      K.push({ x, y, z, r: R, a: A[k], b: C[k], w: ok / all });
    }
    let prog = .86; while (prog > .4 && K.filter(q => q.w >= prog).length < 60) prog -= .08;
    return cur.posterunki = this.wybierz(K.filter(q => q.w >= prog)).map(q => {      // miejsca dla botów: wolne kratki w strefie, daleko od siebie
      const W = [], P = []; for (let k = 0; k < NX * NZ; k++) { const x = cellX(k % NX), z = cellZ((k / NX) | 0); if (cur.osiag[k] && !grid[k] && Math.hypot(x - q.x, z - q.z) < q.r * .8 && Math.abs(this.Y(x, z) - q.y) < 1) W.push([x, z]); }
      while (P.length < 5 && W.length) { W.sort((a, b) => { const d = o => P.length ? Math.min(...P.map(p => Math.hypot(p[0] - o[0], p[1] - o[1]))) : -Math.hypot(o[0] - q.x, o[1] - q.z); return d(b) - d(a); }); P.push(W.shift()); } while (P.length < 5) P.push(P[0] || [q.x, q.z]); return { ...q, pkt: P };
    });
  },
  // pierwsza jest pośrodku, następne daleko od poprzednich i na zmianę odrobinę bliżej jednej i drugiej bazy
  wybierz(K) {
    for (const q of K) q.u = (q.a - q.b) / (q.a + q.b); const out = [], bierz = f => { let b = null, bs = -1e9; for (const q of K) { const v = f(q); if (v > bs) { bs = v; b = q; } } if (b) out.push(b); }; bierz(q => -Math.abs(q.u) * 60 - (q.a + q.b) * .25 + q.w * 12);
    while (out.length < POSTERUNEK.ile && K.length) { const s = out.reduce((v, q) => v + q.u, 0), ost = out[out.length - 1]; bierz(q => { const d = Math.min(...out.map(o => Math.hypot(o.x - q.x, o.z - q.z))); return Math.min(d, 26) * 1.6 + Math.min(Math.hypot(ost.x - q.x, ost.z - q.z), 40) * .25 - Math.abs(q.u) * 34 - Math.abs(s + q.u) * 40 + q.w * 12 - (d < 12 ? 60 : 0); }); } return out;
  },

  // krąg, który układa się na podłodze, i niska świetlna zasłona nad jego brzegiem
  narysuj(o, z) {
    const n = 72, p = [], c = [], id = [], dn = z.y - 1.4, Y = (x, v) => cur.graph ? z.y : clamp(Math.max(this.Y(x, v), World.level != null && depthAt(x, v) > 0 ? World.level : -99), dn, z.y + 1.4), rz = [[0, .1, .1], [.55, .1, .12], [.9, .1, .2], [.9, .12, .95], [1, .12, .95], [1, .12, .5], [1, 2.3, 0]];
    rz.forEach(([k, h, a], j) => { for (let i = 0; i <= n; i++) { const w = i / n * 6.2832, x = Math.cos(w) * z.r * k, v = Math.sin(w) * z.r * k; p.push(x, Y(z.x + x, z.z + v) - z.y + h, v); c.push(1, 1, 1, a); if (j && i < n) { const q = j * (n + 1) + i; id.push(q - n - 1, q, q - n, q - n, q, q + 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(id); o.o.geometry.dispose(); o.o.geometry = g; o.g.position.set(z.x, z.y, z.z); o.z = z;
  },

  start() { this.L = this.strefy(); this.nr = 0; this.stan = null; this.kto = [[], []]; this.seria = 0; this.ulamek = 0; this.przerwane = 0; this.nowa(0); },
  stop() { this.faza = ''; if (this.akt) this.akt.g.visible = this.duch.g.visible = false; },
  nowa(i) { this.nr = i; this.faza = 'zmiana'; this.t = POSTERUNEK.zmiana; this.stan = this.mial = null; this.seria = this.ulamek = 0; this.kto = [[], []]; this.narysuj(this.akt, this.L[i]); this.narysuj(this.duch, this.L[(i + 1) % this.L.length]); this.duch.g.visible = false; this.akt.g.visible = true; },
  get teraz() { return this.L[this.nr]; }, get potem() { return this.L[(this.nr + 1) % this.L.length]; }, get zapowiada() { return this.faza === 'aktywna' && this.t <= POSTERUNEK.zapowiedz; },
  w(s, z) { return Math.hypot(s.p.x - z.x, s.p.z - z.z) < z.r && s.p.y > z.y - 2.6 && s.p.y < z.y + 5; },

  step(dt, time) {
    const T = POSTERUNEK, z = this.teraz, me = this.h.me(), h = this.h; if (!z) return; this.t -= dt; Tryb.bar = null;
    if (this.faza === 'zmiana') {
      const k = Math.max(0, this.t / T.zmiana); this.akt.g.position.y = z.y + k * k * 15; this.maluj(this.akt, T.kolor, .9); if (this.t <= 0) { this.akt.g.position.y = z.y; this.faza = 'aktywna'; this.t = T.strefa; burst(V3(z.x, z.y + 1, z.z), ['#ffffff', T.kolor], 40, 9, .24, 1.1, .8); ring(V3(z.x, z.y + .4, z.z), T.kolor, z.r * 2, .5); Snd.kasa(null); h.toast('Strefa świeci! Zajmijcie ją!'); }
    } else {
      // kto jest w środku; żołnierzyk pod ochroną nie zdobywa punktów, ale rywalom i tak je zatrzymuje
      const K = this.kto = [[], []], N = [0, 0]; for (const s of h.soldiers) if (s.alive && this.w(s, z)) { N[s.team]++; if (!(s.safe > 0)) K[s.team].push(s); } const byl = this.stan, a = K[0].length, b = K[1].length, nowy = N[0] && N[1] ? 'sporna' : a ? 0 : b ? 1 : null;
      if (nowy !== byl) {
        const r = nowy, mial = this.mial; if (typeof nowy === 'number' && mial === 1 - nowy && this.seria >= T.seria) { h.score[r]++; this.przerwane++; for (const s of K[r]) s.pts++; if (K[r].includes(me)) h.toast('Przerwana seria! Punkt!'); else if (mial === me.team) h.toast('Rywale przerwali naszą serię!'); }
        if (typeof nowy === 'number') { ring(V3(z.x, z.y + .4, z.z), TEAMS[nowy].light, z.r * 2, .4); if (K[nowy].includes(me) || nowy !== me.team && mial === me.team) Snd.tone(nowy === me.team ? 520 : 420, nowy === me.team ? 780 : 260, .18, 'triangle', .25); }
        if (nowy !== 'sporna' && nowy !== mial) { this.seria = this.ulamek = 0; this.mial = nowy; } this.stan = nowy;      // spór tylko wstrzymuje liczenie; seria przepada, gdy strefę zajmą rywale albo opustoszeje
      }
      if (typeof nowy === 'number') { this.seria += dt; this.ulamek += dt; if (this.ulamek >= 1) { this.ulamek -= 1; h.score[nowy]++; for (const s of K[nowy]) s.pts++; if (K[nowy].includes(me)) Snd.tone(880, 990, .06, 'sine', .12); } }
      this.maluj(this.akt, typeof nowy === 'number' ? TEAMS[nowy].light : nowy ? (Math.sin(time * 9) > 0 ? T.sporna : '#ffffff') : T.kolor, .8 + Math.sin(time * (this.zapowiada ? 9 : 3)) * .2);
      if (this.zapowiada) { if (!this.duch.g.visible) { this.duch.g.visible = true; Snd.radio(); h.toast('Zaraz nowa strefa!'); } this.maluj(this.duch, T.duch, .5 + Math.sin(time * 5) * .15); const s = Math.ceil(this.t); if (s <= 3 && s !== this.tyk) Snd.tone(660, 660, .08, 'square', .1); this.tyk = s; }
      if (this.t <= 0) { burst(V3(z.x, z.y + 1.5, z.z), ['#ffffff', T.duch], 30, 8, .2, .9, .8); Snd.gong(null); this.nowa((this.nr + 1) % this.L.length); }
    }
    this.napisy(me);
  },
  maluj(o, kolor, a) { o.m.color.set(kolor); o.m.opacity = a; },
  napisy(me) {
    const K = Tryb.marks, z = this.teraz, s = this.stan, t = Math.max(0, Math.ceil(this.t)), ja = me.alive && this.w(me, z); K.length = 0;
    if (this.faza === 'zmiana') { Tryb.text = 'Biegnij do nowej strefy!'; K.push({ x: z.x, y: z.y + 4, z: z.z, t: 'Nowa strefa', c: 'cel' }); return; }
    Tryb.text = this.zapowiada ? 'Nowa strefa za ' + t + ' s. ' + (s === me.team ? 'Ta jest nasza!' : s === 'sporna' ? 'W tej jest spór!' : s === null ? 'Ta jest wolna!' : 'Tę mają rywale!')
      : (s === me.team ? 'Strefa jest nasza! Brońcie jej' : s === 'sporna' ? ja ? 'Rywal w strefie, punkty stoją! Pokonaj go' : 'Spór w strefie, punkty stoją! Pomóż kolegom' : s === null ? 'Wejdź do świecącej strefy' : 'Rywale punktują! Wejdź do strefy') + ': ' + t + ' s';
    if (!ja) K.push({ x: z.x, y: z.y + 4, z: z.z, t: s === me.team ? 'Nasza strefa' : s === 'sporna' ? 'Sporna strefa' : s === null ? 'Wolna strefa' : 'Strefa rywali', c: s === me.team ? 'pomoc' : s === null ? 'cel' : 'uwaga' });
    if (this.zapowiada) { const n = this.potem; K.push({ x: n.x, y: n.y + 4, z: n.z, t: 'Następna za ' + t + ' s', c: 'duch' }); }
  },
  // miejsca powrotu przy świecącej i przy następnej strefie są gorsze, żeby nikt nie lądował od razu w tłumie
  kara(x, z) { let k = 0; for (const [q, m] of [[this.teraz, 70], [this.faza === 'aktywna' ? this.potem : null, 45]]) if (q) { const d = Math.hypot(q.x - x, q.z - z); if (d < 18) k += m * (1.3 - d / 18); else k += Math.max(0, d - 45) * .6; } return k; },
  blisko(x, z, d) { return this.L.some(q => Math.hypot(q.x - x, q.z - z) < q.r + d); },

  // role zmieniają się z każdą strefą: trzech broni, dwóch krąży dookoła, a pod koniec część biegnie zająć następną
  mission(s) {
    const z = this.teraz; if (!z) return null; const k = (s.i + this.nr * 2 + s.team) % 5, w = (q, i) => ({ x: q.pkt[i][0], y: q.y, z: q.pkt[i][1], r: 1.6, stay: true }), n = this.potem;
    if (this.zapowiada && (k === 4 || k === 3 && this.t < 8.5 || k === 2 && this.t < 4)) return w(n, k);
    if (k < 3 || this.faza === 'zmiana' || !this.kto[s.team].length || this.stan === 'sporna') return w(z, k); return { x: z.x, y: z.y, z: z.z, r: k === 3 ? 9 : 13 };
  },
};
