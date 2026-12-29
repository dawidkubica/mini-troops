// Tryb „Do ostatniego”: kto padnie, czeka na kolegę. Kolega bierze go na ramię i niesie do ładowarki (lasery) albo rozplątywarki (sieci) przy swojej bazie.
// Przez minutę po padnięciu działa zasilanie awaryjne: można się powoli czołgać na rękach (w sieci: kicać), najlepiej do swojej stacji.
// Stacja stoi w strefie ochronnej: przeciwnik do niej nie wejdzie, a lasery i sieci nie przelatują przez jej kopułę w żadną stronę.
// Przegrywa drużyna, w której nikt już nie stoi.

// Dron: każdy ma na mecz jedno wezwanie. Zabiera leżącego (siebie albo najbliższego kolegę) prosto do stacji. Rzadko drugie wezwanie leży na mapie.
// ile: wezwań na start, najwiecej: ile można mieć naraz, pierwsza i kolejna: po ilu sekundach pojawia się znajdźka [od, do], lezy: ile sekund czeka, bot: po ilu sekundach leżenia bot wzywa drona [od, do], szansa: ile sekund na wezwanie, gdy nikt już nie stoi
const WEZWANIE = { ile: 1, najwiecej: 2, pierwsza: [75, 120], kolejna: [90, 150], lezy: 50, bot: [9, 20], szansa: 5 };
const RATUNEK = { sila: .6, zasieg: 1.8, chwila: 1, tempo: .78, stacja: 3, praca: 3, odloz: 2.5, awaria: 60, czolg: 1 };   // sila: o ile słabsze są trafienia, żeby mecz nie kończył się za szybko; potem: jak blisko podejść, po ilu sekundach można podnieść, prędkość z kolegą, zasięg stacji, ile trwa ładowanie, przerwa po odłożeniu, ile sekund działa zasilanie awaryjne, prędkość czołgania w metrach na sekundę

const Ratunek = {
  on: false, h: null, stacje: [],
  build(h) {
    this.h = h; const L = Math.PI / 2;
    this.kopuly = [0, 1].map(t => {
      const g = new THREE.Group(), kol = TEAMS[t].light, linie = new Merge(); for (let i = 0; i < 8; i++) linie.add(new THREE.TorusGeometry(1, .006, 4, 40, Math.PI), kol, xf(0, 0, 0, 0, i * Math.PI / 8, 0)); for (const a of [.35, .8]) linie.add(new THREE.TorusGeometry(Math.cos(a), .006, 4, 48), kol, xf(0, Math.sin(a), 0, L)); linie.add(new THREE.TorusGeometry(1, .02, 6, 64), kol, xf(0, .02, 0, L));
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, 6.2832, 0, 1.62), new THREE.MeshBasicMaterial({ color: kol, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide })), k = linie.mesh(new THREE.MeshBasicMaterial({ color: kol, transparent: true, opacity: .55, depthWrite: false }), false); k.receiveShadow = false; g.add(m, k); g.visible = false; scene.add(g); return { g, m };
    });
    // [drużyna][0 ładowarka, 1 rozplątywarka]
    this.stacje = [0, 1].map(t => [0, 1].map(siec => {
      const c = TEAMS[t], g = new THREE.Group(), q = new Merge(), W = '#fffaf0', ruch = [];
      for (const s of [-1, 1]) { q.add(G.cyl, c.body, xf(s * 2.3, 1.8, -1.2, 0, 0, 0, .24, 3.6, .24)); q.add(G.cyl, W, xf(s * 2.3, 1.2, -1.2, 0, 0, 0, .27, .5, .27)); q.add(G.cyl, W, xf(s * 2.3, 2.6, -1.2, 0, 0, 0, .27, .5, .27)); q.add(G.sph, c.light, xf(s * 2.3, 3.75, -1.2, 0, 0, 0, .36)); }
      q.add(rbox(5, .7, .7, .25), c.dark, xf(0, 3.7, -1.2)); q.add(new THREE.CylinderGeometry(1.35, 1.5, .22, 28), W, xf(0, .16, 0)); q.add(new THREE.CylinderGeometry(1.1, 1.1, .24, 28), siec ? '#ff8fc2' : '#7be36b', xf(0, .17, 0));
      const dodaj = (fn, x, y, z) => { const m = new Merge(); fn(m); const o = m.mesh(M.plastic); o.position.set(x, y, z); g.add(o); ruch.push(o); return o; };
      if (siec) {      // szczotki, które się kręcą, i szpulka z nitką na górze
        for (const s of [-1, 1]) dodaj(m => { m.add(G.cyl, '#8f6bff', xf(0, 0, 0, 0, 0, 0, .14, 2.6, .14)); for (let i = 0; i < 9; i++) for (let k = 0; k < 5; k++) { const a = k * 1.257 + i * .5; m.add(limb([0, -1.1 + i * .27, 0], [Math.cos(a) * .55, -1.1 + i * .27, Math.sin(a) * .55], .05), RAINBOW[(i + k) % 8]); } }, s * 1.6, 1.8, -.9);
        dodaj(m => { m.add(G.cyl, '#ffd23f', xf(0, 0, 0, L, 0, 0, .75, .16, .75)); m.add(G.cyl, '#ffd23f', xf(0, 0, .7, L, 0, 0, .75, .16, .75)); m.add(G.cyl, '#ff6fb5', xf(0, 0, .35, L, 0, 0, .55, .6, .55)); }, 0, 4.7, -1.5);
      } else {         // wielka bateria z błyskawicą i dwa kable
        q.add(rbox(1.5, 2, 1, .25), W, xf(0, 5, -1.2)); q.add(rbox(.6, .3, .5, .1), '#aeb9cc', xf(0, 6.1, -1.2)); q.add(rbox(1.2, 1.2, 1.06, .15), '#41d95d', xf(0, 4.75, -1.2));
        dodaj(m => { const s = new THREE.Shape(); [[.1, .75], [-.42, -.08], [-.04, -.08], [-.14, -.75], [.42, .14], [.04, .14]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const e = new THREE.ExtrudeGeometry(s, { depth: .16, bevelEnabled: false }); m.add(e, '#ffd23f'); }, 0, 4.95, -.66);
        for (const s of [-1, 1]) { q.add(limb([s * 2.1, 3.4, -1], [s * 1.5, 2.2, -.6], .08), '#39405a'); q.add(limb([s * 1.5, 2.2, -.6], [s * 1.15, 1.5, -.3], .08), '#39405a'); q.add(G.sph, '#ffd23f', xf(s * 1.1, 1.42, -.28, 0, 0, 0, .2)); }
      }
      g.add(q.mesh(M.plastic)); g.visible = false; scene.add(g); return { g, ruch };
    }));
  },
  get siec() { return !!BRONIE[0].net; },
  get stacjaN() { return this.siec ? 'rozplątywarki' : 'ładowarki'; },
  start() {
    this.on = true; const B = Tryb.spots().base; if (!cur.osiag) this.zasiegBotow();
    this.stacje.forEach((P, t) => P.forEach((q, k) => { q.g.visible = k === +this.siec; q.g.position.set(B[t][0], B[t][2] + .05, B[t][1]); q.g.rotation.y = Math.atan2(B[1 - t][0] - B[t][0], B[1 - t][1] - B[t][1]); }));
    if (!cur.strefy) this.licStrefy(); this.kopuly.forEach((q, t) => { q.g.visible = true; q.g.position.set(B[t][0], B[t][2], B[t][1]); q.g.scale.setScalar(cur.strefy[t]); });
    for (const s of this.h.soldiers) { this.czysc(s); s.bot.plamy = null; s.wezwania = WEZWANIE.ile; } this.szansa = [0, 0]; this.znajdzkaT = rnd(...WEZWANIE.pierwsza); this.licz();
  },
  // jak duża może być strefa, żeby nie zagrodzić przeciwnikowi drogi do reszty mapy
  licStrefy() {
    const B = Tryb.spots().base; if (cur.graph) { cur.strefy = [4.6, 4.6]; return; }
    cur.strefy = [0, 1].map(t => { const [x, z] = B[t], o = B[1 - t], s = freeCell(o[0], o[1]); for (let r = 6; r > 3.6; r -= .4) {
      const F = new Uint8Array(NX * NZ), Q = [s], wsr = k => Math.hypot(cellX(k % NX) - x, cellZ((k / NX) | 0) - z) < r + .8; F[s] = 1; for (let q = 0; q < Q.length; q++) for (const e of [1, -1, NX, -NX]) { const k = Q[q] + e; if (k < 0 || k >= NX * NZ || Math.abs(k % NX - Q[q] % NX) > 1 || F[k] || grid[k] || wsr(k)) continue; F[k] = 1; Q.push(k); }
      let zgub = 0; for (let k = 0; k < NX * NZ; k++) if (cur.osiag[k] && !F[k] && !wsr(k)) zgub++; if (zgub <= 6) return r; } return 3.6; });
  },
  // czy punkt leży w strefie przeciwnika drużyny t
  obca(t, x, z, zapas = 0) { const b = Tryb.spots().base[1 - t]; return !!cur.strefy && Math.hypot(x - b[0], z - b[1]) < cur.strefy[1 - t] + zapas; },
  omin(t, x, z) { if (!this.obca(t, x, z, 1.4)) return [x, z]; const b = Tryb.spots().base[1 - t], o = Tryb.spots().base[t], r = cur.strefy[1 - t] + 2.2; let u = x - b[0], v = z - b[1]; if (Math.hypot(u, v) < .5) { u = o[0] - b[0]; v = o[1] - b[1]; } const l = Math.hypot(u, v); return [b[0] + u / l * r, b[1] + v / l * r]; },
  // odległość, po której strzał trafia w kopułę (z zewnątrz albo od środka)
  bariera(o, d, max) {
    if (!this.on || !cur.strefy) return Infinity; let best = Infinity; const B = Tryb.spots().base;
    for (const t of [0, 1]) { const x = o.x - B[t][0], y = o.y - B[t][2], z = o.z - B[t][1], b = x * d.x + y * d.y + z * d.z, c = x * x + y * y + z * z - cur.strefy[t] ** 2, q = b * b - c; if (q <= 0) continue; const k = c > 0 ? -b - Math.sqrt(q) : -b + Math.sqrt(q); if (k > 0 && k < max && k < best) best = k; } return best;
  },
  pac(p) { const k = this.kopuly[+(Math.hypot(p.x - Tryb.spots().base[1][0], p.z - Tryb.spots().base[1][1]) < cur.strefy[1] + .5)]; k.blysk = 1; ring(p, '#ffffff', 1.6, .3); Snd.plastic(p); },
  stop() { this.on = false; const z = this.znajdzka(); if (z) { z.off = 1e9; z.m.visible = false; } for (const k of this.kopuly) k.g.visible = false; for (const P of this.stacje) for (const q of P) q.g.visible = false; if (this.h) for (const s of this.h.soldiers) this.czysc(s); },
  czysc(s) { if (s.lezy && s.ko) Dron.stop(s); if (s.niesie) this.pusc(s); if (s.niosacy) this.pusc(s.niosacy); s.lezy = s.czolga = s.wStrefie = false; s.awaria = 0; s.laduje = 0; s.lie = 0; s.odlozCd = 0; },

  // kratki, do których boty umieją dojść
  zasiegBotow() {
    const F = cur.osiag = new Uint8Array(NX * NZ); if (cur.graph) return; const b = Tryb.spots().base[0], Q = [freeCell(b[0], b[1])]; F[Q[0]] = 1;
    for (let q = 0; q < Q.length; q++) for (const e of [1, -1, NX, -NX]) { const k = Q[q] + e; if (k < 0 || k >= NX * NZ || Math.abs(k % NX - Q[q] % NX) > 1 || F[k] || grid[k] || wet[k] > 1 || !wolnyKrok(Q[q], k)) continue; F[k] = 1; Q.push(k); }
  },
  // gdzie położyć kogoś, kto padł w wodzie, na szafie albo w powietrzu
  miejsce(p) {
    if (cur.graph) { let b = null, bd = 1e9; for (const n of cur.graph.nodes) { const hx = n.r ? n.r * .8 : n.hx - .8, hz = n.r ? n.r * .8 : n.hz - .8, x = clamp(p.x, n.x - hx, n.x + hx), z = clamp(p.z, n.z - hz, n.z + hz), d = Math.hypot(p.x - x, (p.y - n.y) * .7, p.z - z); if (d < bd) { bd = d; b = Math.hypot(p.x - x, p.y - n.y, p.z - z) < .6 ? null : V3(n.lx ?? x, n.y + .02, n.lz ?? z); } } return b; }
    const k0 = toJ(p.z) * NX + toI(p.x), g = groundY(p.x, p.z), sucho = depthAt(p.x, p.z) < .4; if (cur.osiag[k0] && sucho && Math.abs(p.y - g) < .7) return null;
    let b = -1, bd = 1e9; for (let k = 0; k < NX * NZ; k++) if (cur.osiag[k] && !grid[k]) { const x = cellX(k % NX), z = cellZ((k / NX) | 0), d = Math.hypot(x - p.x, z - p.z); if (d < bd && depthAt(x, z) < .4 && !(World.lava && World.lava(x, z) < 1.3)) { bd = d; b = k; } }
    if (b < 0) return null; const x = cellX(b % NX), z = cellZ((b / NX) | 0); return V3(x, groundY(x, z) + .02, z);
  },

  padl(e) {
    if (e.niesie) this.pusc(e); e.lezy = true; e.lezyT = 0; e.awaria = RATUNEK.awaria; e.czolga = false; e.bot.path = []; e.bot.repath = 0; e.lie = 0; e.fall = 0; e.laduje = 0; e.ko = null; e.niosacy = null; e.wezwieT = rnd(...WEZWANIE.bot); e.hop = this.miejsce(e.p); if (e.hop) { e.hop0 = V3().copy(e.p); }
    if (this.siec) { e.coc = Siec.wrap(e); e.m.g.visible = false; } this.licz();
  },
  podnies(s, o) {
    s.niesie = o; o.niosacy = s; o.hop = null; s.slide = s.want = 0; Snd.grab(s.p); const dym = Sprzet.puff(s), me = this.h.me();
    if (this.h.gracz(s)) this.h.toast('Transportuj do ' + this.stacjaN + '!'); else if (o === me && this.h.gracz(me)) this.h.toast(s.name + ' niesie cię do ' + this.stacjaN + '!'); return dym;
  },
  pusc(s) {
    const o = s.niesie; s.niesie = null; s.odlozCd = RATUNEK.odloz; if (!o) return; o.niosacy = null; if (!o.lezy) return; o.p.set(s.p.x, s.p.y + .05, s.p.z); o.lie = -Math.PI / 2; o.fall = 1; o.hop = this.miejsce(o.p); if (o.hop) o.hop0 = V3().copy(o.p); o.lezyT = 0;
  },
  // ---------- wezwanie drona ----------
  znajdzka: () => powerups.find(p => p.type === 'dron'),
  // po kogo poleci: najpierw ja sam, jeśli leżę, a jak stoję, to najbliższy leżący kolega
  doZabrania(s) { const wolny = o => o.lezy && !o.ko && !o.niosacy && !(o.laduje > 0); if (s.lezy) return wolny(s) ? s : null; let b = null, bd = 1e9; for (const o of this.h.soldiers) if (o !== s && o.team === s.team && wolny(o)) { const d = s.p.distanceTo(o.p); if (d < bd) { bd = d; b = o; } } return b; },
  wezwij(s) {
    const ja = this.h.gracz(s); if (!this.on) return false; if (!(s.wezwania > 0)) { if (ja) { Snd.empty(); this.h.toast('Dron już wykorzystany'); } return false; }
    const o = this.doZabrania(s); if (!o) { if (ja && !s.lezy) this.h.toast('Dron czeka, aż ktoś będzie go potrzebował'); return false; }
    s.wezwania--; Dron.start(o); o.lie = -Math.PI / 2 * Math.min(1, o.fall) ** 2; o.czolga = false; o.ratownik = o === s ? null : s; Snd.radio(); const me = this.h.me();
    if (ja) this.h.toast(o === s ? 'Dron już po ciebie leci!' : 'Dron leci po: ' + o.name); else if (o === me) this.h.toast(s.name + ' wysyła po ciebie drona!'); return true;
  },
  lot(s, dt, b) { if (!Dron.step(s, dt, () => ({ x: b[0], y: b[2] + .3, z: b[1] }))) return; const r = s.ratownik; Dron.leave(s); s.fall = 0; s.hop = null; s.laduje = RATUNEK.praca; s.ratownik = r; Snd.power(s.p); if (this.h.gracz(s)) this.h.toast(this.siec ? 'Rozplątujemy!' : 'Ładujemy!'); },
  // rzadka znajdźka: za każdym razem w innym miejscu i tylko na chwilę
  stepZnajdzka(dt) {
    const z = this.znajdzka(); if (!z || (this.znajdzkaT -= dt) > 0) return;
    if (z.off <= 0) { z.off = 1e9; z.m.visible = false; this.znajdzkaT = rnd(...WEZWANIE.kolejna); return; }
    const p = Akcje.miejsca(1, 1.2, 0)[0]; if (!p) { this.znajdzkaT = 5; return; } z.x = p.x; z.y = p.y; z.z = p.z; z.m.position.set(p.x, p.y + 1.1, p.z); z.off = 0; z.m.visible = true; this.znajdzkaT = WEZWANIE.lezy; Snd.radio(); this.h.toast('Na mapie pojawiło się wezwanie drona!');
  },
  wzial(s, z) { s.wezwania++; z.off = 1e9; z.m.visible = false; this.znajdzkaT = rnd(...WEZWANIE.kolejna); if (this.h.gracz(s)) this.h.toast('Masz wezwanie drona!'); },
  stoi(t) { return this.h.soldiers.filter(s => s.team === t && (s.alive || s.laduje > 0 || s.lezy && s.ko)).length; },
  licz() { for (const t of [0, 1]) this.h.score[t] = this.stoi(t); },

  step(dt, time) {
    const S = this.h.soldiers, B = Tryb.spots().base, me = this.h.me();
    for (const P of this.stacje) P.forEach((q, k) => { if (!q.g.visible) return; if (k) { q.ruch[0].rotation.y = time * 3; q.ruch[1].rotation.y = -time * 3; q.ruch[2].rotation.z = time * 1.5; } else q.ruch[0].scale.setScalar(1 + Math.sin(time * 5) * .1); });
    this.kopuly.forEach(k => { k.blysk = Math.max(0, (k.blysk || 0) - dt * 4); k.m.material.opacity = .1 + Math.sin(time * 2) * .02 + k.blysk * .22; });
    this.stepZnajdzka(dt);
    for (const s of S) {
      this.pilnuj(s, B); s.odlozCd = Math.max(0, (s.odlozCd || 0) - dt);
      if (s.lezy) {
        s.lezyT += dt; if (!s.niosacy && !s.ko && !(s.laduje > 0)) { s.awaria = Math.max(0, s.awaria - dt); this.czolgaj(s, dt, B[s.team]); } else s.czolga = false;
        if (s.hop && !s.niosacy) { const k = Math.min(1, s.lezyT / .9); s.p.lerpVectors(s.hop0, s.hop, k * k * (3 - 2 * k)); s.p.y += Math.sin(k * Math.PI) * 1.6; if (k >= 1) s.hop = null; }
        if (s.ko) { this.lot(s, dt, B[s.team]); continue; }
        // bot wzywa drona, gdy długo leży i nikt nie jest już blisko
        if (s.wezwania > 0 && !this.h.gracz(s) && s.lezyT > s.wezwieT && !s.niosacy && !(s.laduje > 0)) { const r = this.kto(s); if (r && r.p.distanceTo(s.p) < 10) s.wezwieT += 4; else { this.wezwij(s); continue; } }
        if (s.laduje > 0) { s.laduje -= dt; if ((s.iskra = (s.iskra || 0) - dt) <= 0) { s.iskra = .25; burst(V3(s.p.x, s.p.y + 1, s.p.z), this.siec ? RAINBOW : ['#41d95d', '#ffd23f', '#ffffff'], 6, 3, .13, .6, .2); this.siec ? Snd.tangle(s.p) : Snd.tone(300 + (RATUNEK.praca - s.laduje) * 260, 420 + (RATUNEK.praca - s.laduje) * 260, .16, 'triangle', .25, s.p); } if (s.laduje <= 0) { const by = s.ratownik; s.lezy = false; s.lie = 0; s.ratownik = null; this.h.wstan(s, by); } }
        continue;
      }
      if (!s.alive) continue;
      if (s.niesie) {
        const b = B[s.team]; if (Math.hypot(s.p.x - b[0], s.p.z - b[1]) < RATUNEK.stacja && Math.abs(s.p.y - b[2]) < 2.5) { const o = s.niesie; this.pusc(s); s.odlozCd = 0; o.hop = null; o.p.set(b[0], b[2] + .3, b[1]); o.yaw = o.m.ry = s.yaw + Math.PI; o.lie = 0; o.fall = 0; o.laduje = RATUNEK.praca; o.ratownik = s; Snd.power(o.p); if (this.h.gracz(s)) this.h.toast(this.siec ? 'Rozplątujemy!' : 'Ładujemy!'); }
        continue;
      }
      if (s.odlozCd > 0 || s.zip || s.swing || s.lina || s.swim) continue;
      const o = S.find(o => o.lezy && !o.ko && !o.niosacy && !(o.laduje > 0) && o.team === s.team && o.lezyT > RATUNEK.chwila && Math.hypot(o.p.x - s.p.x, o.p.z - s.p.z) < RATUNEK.zasieg && Math.abs(o.p.y - s.p.y) < 1.8); if (o) this.podnies(s, o);
    }
    if (me.niesie && this.h.odklada()) { this.pusc(me); this.h.toast('Kolega odłożony'); }
    // gdy nikt już nie stoi, ratuje jeszcze niewykorzystany dron
    this.licz(); for (const t of [0, 1]) {
      if (this.h.score[t] > 0) { this.szansa[t] = 0; continue; } const L = S.filter(s => s.team === t && s.wezwania > 0 && this.doZabrania(s)), bot = L.find(s => !this.h.gracz(s));
      if (bot) { if (bot.lezyT > 1) this.wezwij(bot); } else if (!L.length || (this.szansa[t] += dt) > WEZWANIE.szansa) Tryb.state = 'gotowe';
    }
    this.licz(); this.napisy(me, B[me.team]);
  },
  // przeciwnika wypycha ze strefy, a swoich w niej chroni
  pilnuj(s, B) {
    const t = 1 - s.team, r = cur.strefy[t]; s.wStrefie = false; if (s.niosacy || s.lezy && s.ko) return;
    const x = s.p.x - B[t][0], z = s.p.z - B[t][1], d = Math.hypot(x, z) || .01; if (d < r + .4 && s.p.y > B[t][2] - 3 && s.p.y < B[t][2] + r + .3) { const ja = B[s.team], w0 = Math.hypot(ja[0] - B[t][0], ja[1] - B[t][1]), u = d > .1 ? x / d : (ja[0] - B[t][0]) / w0, v = d > .1 ? z / d : (ja[1] - B[t][1]) / w0; if (s.zip || s.swing) s.zip = s.swing = null; if (s.lina) s.lina.t = 9; s.p.x += u * (r + .42 - d); s.p.z += v * (r + .42 - d); const w = s.v.x * u + s.v.z * v; if (w < 0) { s.v.x -= u * w; s.v.z -= v * w; } if (this.h.gracz(s) && !(this.uwaga > this.h.czas())) { this.uwaga = this.h.czas() + 4; this.h.toast('To strefa przeciwnika'); } }
    if (s.alive && Math.hypot(s.p.x - B[s.team][0], s.p.y - B[s.team][2], s.p.z - B[s.team][1]) < cur.strefy[s.team]) { s.wStrefie = true; s.safe = Math.max(s.safe, .25); }
  },
  // czy pod punktem jest zwykłe podłoże (nie woda, lawa ani trampolina)
  pewny(p) { const c = rayWorld(V3(p.x, p.y + .7, p.z), V3(0, -1, 0), 1.9); return !!c.col && !c.col.net && !c.col.bounce && depthAt(p.x, p.z) <= .4 && !(World.lava && World.lava(p.x, p.z) < 1.2); },
  czolgaj(s, dt, b) {
    s.czolga = false; if (s.hop || s.lezyT < 1.2) return;
    if (Math.hypot(s.p.x - b[0], s.p.z - b[1]) < 2.4 && Math.abs(s.p.y - b[2]) < 2.5) { s.p.set(b[0], b[2] + .3, b[1]); s.lie = 0; s.fall = 0; s.laduje = RATUNEK.praca; s.ratownik = null; Snd.power(s.p); if (this.h.gracz(s)) this.h.toast('Udało się! ' + (this.siec ? 'Rozplątujemy!' : 'Ładujemy!')); return; }
    if (s.awaria <= 0) return; const ja = this.h.gracz(s), y0 = s.yaw; s.wish.x = s.wish.z = 0;
    if (ja) { this.h.gracz2(s, dt); s.yaw = y0; } else { if (cur.graph || this.h.soldiers.some(o => o.alive && o.team === s.team && !o.niesie && o.p.distanceTo(s.p) < 5)) return; this.h.idz(s, dt); }      // gdy kolega stoi obok, bot czeka na podniesienie
    s.jump = s.low = s.sprint = s.ads = s.crouch = false; let l = Math.hypot(s.wish.x, s.wish.z);
    if (l > .1) { const u = s.wish.x / l, v = s.wish.z / l, o = V3(s.p.x + u * .9, s.p.y, s.p.z + v * .9); if (!this.pewny(o)) { s.wish.x = s.wish.z = 0; l = 0; } else this.h.skrec(s, Math.atan2(-u, -v), dt); }
    if (l > .1) { s.czolgF = (s.czolgF || 0) + dt * .85; s.szarp = .45 + 1.1 * Math.abs(Math.sin(s.czolgF * 6.283)) ** 1.5; if ((s.czolgD = (s.czolgD || 0) - dt) <= 0) { s.czolgD = .59; Snd.grab(s.p); } }
    s.m.ry = s.yaw; s.fall = Math.max(s.fall, .98); s.czolga = !this.siec; const px = s.p.x, py = s.p.y, pz = s.p.z, stal = this.pewny(s.p); this.h.rusz(s, dt); if (stal && !this.pewny(s.p)) { s.p.set(px, py, pz); s.v.set(0, 0, 0); }      // z krawędzi nie spadnie
  },
  // po ruchu wszystkich: niesiony leży przewieszony przez lewe ramię
  ustaw(dt, time, animuj) {
    for (const s of this.h.soldiers) {
      if (!s.lezy) continue; const c = s.niosacy;
      if (c) { const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), sp = Math.hypot(c.v.x, c.v.z), bob = c.ground && sp > 1 ? Math.abs(Math.cos(c.m.ph)) * .07 : 0, h = this.siec ? .95 : .86; s.p.set(c.p.x + fx * h + fz * .36, c.p.y + (c.crouch ? 1.05 : 1.62) + bob, c.p.z + fz * h - fx * .36); s.yaw = s.m.ry = c.yaw + Math.PI; s.lie = -Math.PI / 2; s.fall = 1; }
      else if (s.ko) ; else if (s.laduje > 0) s.lie = 0; else s.lie = -Math.PI / 2 * Math.min(1, s.fall) ** 2;
      animuj(s, dt, time);
    }
    if (this.siec) Siec.draw(time);
  },
  napisy(me, b) {
    const S = this.h.soldiers, K = Tryb.marks, st = this.siec ? 'Rozplątywarka' : 'Ładowarka', kto = this.siec ? 'zaplątani' : 'bez baterii'; K.length = 0; Tryb.bar = null; const dr = me.wezwania > 0 ? this.h.klawiszD() : '', zn = this.znajdzka();
    if (me.niesie) { Tryb.text = 'Transportuj do ' + this.stacjaN + '! ' + me.niesie.name + ' na ramieniu (' + this.h.klawisz() + ' odkłada)'; K.push({ x: b[0], y: b[2] + 5.4, z: b[1], t: st, c: 'cel' }); }
    else if (me.lezy) { const r = this.kto(me); Tryb.text = me.ko ? 'Dron zabiera cię do ' + this.stacjaN : me.laduje > 0 ? this.siec ? 'Zaraz będziesz wolny!' : 'Bateria się ładuje!' : me.niosacy ? me.niosacy.name + ' niesie cię do ' + this.stacjaN : this.szansa[me.team] > 0 && dr ? 'Ostatnia szansa! Wezwij drona: ' + dr : dr ? 'Wezwij drona: ' + dr + (r ? ' albo czekaj, ' + r.name + ' już biegnie' : ' albo czekaj na kolegów') : r ? r.name + ' biegnie po ciebie: ' + Math.round(r.p.distanceTo(me.p)) + ' m' : 'Czekaj na kolegów'; if (me.laduje > 0) Tryb.bar = [this.siec ? 'Rozplątywanie' : 'Ładowanie', 1 - me.laduje / RATUNEK.praca]; else if (!me.niosacy && !me.ko) { if (r) K.push({ x: r.p.x, y: r.p.y + 2.6, z: r.p.z, t: 'Ratownik', c: 'cel' }); if (me.awaria > 0) { Tryb.bar = [this.siec ? 'Resztka sił' : 'Zasilanie awaryjne', me.awaria / RATUNEK.awaria]; K.push({ x: b[0], y: b[2] + 5.4, z: b[1], t: st, c: 'cel' }); } } }
    else { const n = S.filter(o => o.team === me.team && o.lezy && !o.ko && !o.niosacy && !(o.laduje > 0)).length; Tryb.text = n ? 'Zabierz kolegę do ' + this.stacjaN + (dr ? ' albo wyślij drona: ' + dr : '') : 'Zostańcie ostatnią drużyną na nogach!'; }
    if (!me.niesie) for (const o of S) if (o !== me && o.team === me.team && o.lezy && !o.ko && !(o.laduje > 0)) K.push({ x: o.p.x, y: o.p.y + 2.4, z: o.p.z, t: o.niosacy ? 'Niesiony' : 'Zabierz', c: o.niosacy ? 'cel' : 'pomoc' });
    if (zn && zn.off <= 0 && me.alive) K.push({ x: zn.x, y: zn.y + 2.4, z: zn.z, t: 'Dron', c: 'cel' });
  },

  // ---------- boty ----------
  // kto idzie po leżącego: najbliższy wolny bot
  kto(o) { let b = null, bd = 1e9; for (const s of this.h.soldiers) if (s.alive && s.team === o.team && !s.niesie && !this.h.gracz(s)) { const d = s.p.distanceTo(o.p); if (d < bd) { bd = d; b = s; } } return b; },
  mission(s) {
    const b = Tryb.spots().base[s.team], me = this.h.me(); if (s.niesie) return { x: b[0], y: b[2], z: b[1], r: 1.6, carry: true };
    let best = null, bd = 1e9; for (const o of this.h.soldiers) if (o.lezy && !o.ko && o.team === s.team && !o.niosacy && !(o.laduje > 0) && this.kto(o) === s) { const d = s.p.distanceTo(o.p) - (o === me ? 15 : 0); if (d < bd) { bd = d; best = o; } }
    if (best) return { x: best.p.x, y: best.p.y, z: best.p.z, r: .8, help: true };
    if (me.niesie && me.team === s.team && s.i % 2) return { x: me.p.x, y: me.p.y, z: me.p.z, r: 6 };      // osłania gracza, który kogoś niesie
    // gdy przeciwników zostało najwyżej dwóch, część drużyny ich szuka, żeby mecz się nie dłużył
    if (this.stoi(1 - s.team) <= 2 && (s.i % 2 || this.stoi(s.team) < 3)) { let q = null, qd = 1e9; for (const o of this.h.soldiers) if (o.alive && o.team !== s.team && !this.obca(s.team, o.p.x, o.p.z, 1)) { const d = s.p.distanceTo(o.p); if (d < qd) { qd = d; q = o; } } if (q && qd > 14) return { x: q.p.x, y: q.p.y, z: q.p.z, r: 14 }; }
    return null;
  },
};
