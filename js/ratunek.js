// Tryb „Do ostatniego”: kto padnie, czeka na kolegę. Kolega bierze go na ramię i niesie do ładowarki (lasery) albo rozplątywarki (sieci) przy swojej bazie.
// Przegrywa drużyna, w której nikt już nie stoi.

const RATUNEK = { sila: .45, zasieg: 1.8, chwila: 1, tempo: .78, stacja: 3, praca: 3, odloz: 2.5 };   // sila: o ile słabsze są trafienia, żeby mecz nie kończył się za szybko; potem: jak blisko podejść, po ilu sekundach można podnieść, prędkość z kolegą, zasięg stacji, ile trwa ładowanie, przerwa po odłożeniu

const Ratunek = {
  on: false, h: null, stacje: [],
  build(h) {
    this.h = h; const L = Math.PI / 2;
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
    for (const s of this.h.soldiers) this.czysc(s); this.licz();
  },
  stop() { this.on = false; for (const P of this.stacje) for (const q of P) q.g.visible = false; if (this.h) for (const s of this.h.soldiers) this.czysc(s); },
  czysc(s) { if (s.niesie) this.pusc(s); if (s.niosacy) this.pusc(s.niosacy); s.lezy = false; s.laduje = 0; s.lie = 0; s.odlozCd = 0; },

  // kratki, do których boty umieją dojść
  zasiegBotow() {
    const F = cur.osiag = new Uint8Array(NX * NZ); if (cur.graph) return; const b = Tryb.spots().base[0], Q = [freeCell(b[0], b[1])]; F[Q[0]] = 1;
    for (let q = 0; q < Q.length; q++) for (const e of [1, -1, NX, -NX]) { const k = Q[q] + e; if (k < 0 || k >= NX * NZ || Math.abs(k % NX - Q[q] % NX) > 1 || F[k] || grid[k] || wet[k] > 1) continue; F[k] = 1; Q.push(k); }
  },
  // gdzie położyć kogoś, kto padł w wodzie, na szafie albo w powietrzu
  miejsce(p) {
    if (cur.graph) { let b = null, bd = 1e9; for (const n of cur.graph.nodes) { const hx = n.r ? n.r * .8 : n.hx - .8, hz = n.r ? n.r * .8 : n.hz - .8, x = clamp(p.x, n.x - hx, n.x + hx), z = clamp(p.z, n.z - hz, n.z + hz), d = Math.hypot(p.x - x, (p.y - n.y) * .7, p.z - z); if (d < bd) { bd = d; b = Math.hypot(p.x - x, p.y - n.y, p.z - z) < .6 ? null : V3(n.lx ?? x, n.y + .02, n.lz ?? z); } } return b; }
    const k0 = toJ(p.z) * NX + toI(p.x), g = groundY(p.x, p.z), sucho = depthAt(p.x, p.z) < .4; if (cur.osiag[k0] && sucho && Math.abs(p.y - g) < .7) return null;
    let b = -1, bd = 1e9; for (let k = 0; k < NX * NZ; k++) if (cur.osiag[k] && !grid[k]) { const x = cellX(k % NX), z = cellZ((k / NX) | 0), d = Math.hypot(x - p.x, z - p.z); if (d < bd && depthAt(x, z) < .4 && !(World.lava && World.lava(x, z) < 1.3)) { bd = d; b = k; } }
    if (b < 0) return null; const x = cellX(b % NX), z = cellZ((b / NX) | 0); return V3(x, groundY(x, z) + .02, z);
  },

  padl(e) {
    if (e.niesie) this.pusc(e); e.lezy = true; e.lezyT = 0; e.lie = 0; e.fall = 0; e.laduje = 0; e.ko = null; e.niosacy = null; e.hop = this.miejsce(e.p); if (e.hop) { e.hop0 = V3().copy(e.p); }
    if (this.siec) { e.coc = Siec.wrap(e); e.m.g.visible = false; } this.licz();
  },
  podnies(s, o) {
    s.niesie = o; o.niosacy = s; o.hop = null; s.slide = s.want = 0; Snd.grab(s.p); const dym = Sprzet.puff(s), me = this.h.me();
    if (this.h.gracz(s)) this.h.toast('Transportuj do ' + this.stacjaN + '!'); else if (o === me && this.h.gracz(me)) this.h.toast(s.name + ' niesie cię do ' + this.stacjaN + '!'); return dym;
  },
  pusc(s) {
    const o = s.niesie; s.niesie = null; s.odlozCd = RATUNEK.odloz; if (!o) return; o.niosacy = null; if (!o.lezy) return; o.p.set(s.p.x, s.p.y + .05, s.p.z); o.lie = -Math.PI / 2; o.fall = 1; o.hop = this.miejsce(o.p); if (o.hop) o.hop0 = V3().copy(o.p); o.lezyT = 0;
  },
  stoi(t) { return this.h.soldiers.filter(s => s.team === t && (s.alive || s.laduje > 0)).length; },
  licz() { for (const t of [0, 1]) this.h.score[t] = this.stoi(t); },

  step(dt, time) {
    const S = this.h.soldiers, B = Tryb.spots().base, me = this.h.me();
    for (const P of this.stacje) P.forEach((q, k) => { if (!q.g.visible) return; if (k) { q.ruch[0].rotation.y = time * 3; q.ruch[1].rotation.y = -time * 3; q.ruch[2].rotation.z = time * 1.5; } else q.ruch[0].scale.setScalar(1 + Math.sin(time * 5) * .1); });
    for (const s of S) {
      s.odlozCd = Math.max(0, (s.odlozCd || 0) - dt);
      if (s.lezy) {
        s.lezyT += dt; if (s.hop && !s.niosacy) { const k = Math.min(1, s.lezyT / .9); s.p.lerpVectors(s.hop0, s.hop, k * k * (3 - 2 * k)); s.p.y += Math.sin(k * Math.PI) * 1.6; if (k >= 1) s.hop = null; }
        if (s.laduje > 0) { s.laduje -= dt; if ((s.iskra = (s.iskra || 0) - dt) <= 0) { s.iskra = .25; burst(V3(s.p.x, s.p.y + 1, s.p.z), this.siec ? RAINBOW : ['#41d95d', '#ffd23f', '#ffffff'], 6, 3, .13, .6, .2); this.siec ? Snd.tangle(s.p) : Snd.tone(300 + (RATUNEK.praca - s.laduje) * 260, 420 + (RATUNEK.praca - s.laduje) * 260, .16, 'triangle', .25, s.p); } if (s.laduje <= 0) { const by = s.ratownik; s.lezy = false; s.lie = 0; s.ratownik = null; this.h.wstan(s, by); } }
        continue;
      }
      if (!s.alive) continue;
      if (s.niesie) {
        const b = B[s.team]; if (Math.hypot(s.p.x - b[0], s.p.z - b[1]) < RATUNEK.stacja && Math.abs(s.p.y - b[2]) < 2.5) { const o = s.niesie; this.pusc(s); s.odlozCd = 0; o.hop = null; o.p.set(b[0], b[2] + .3, b[1]); o.yaw = o.m.ry = s.yaw + Math.PI; o.lie = 0; o.fall = 0; o.laduje = RATUNEK.praca; o.ratownik = s; Snd.power(o.p); if (this.h.gracz(s)) this.h.toast(this.siec ? 'Rozplątujemy!' : 'Ładujemy!'); }
        continue;
      }
      if (s.odlozCd > 0 || s.zip || s.swing || s.swim) continue;
      const o = S.find(o => o.lezy && !o.niosacy && !(o.laduje > 0) && o.team === s.team && o.lezyT > RATUNEK.chwila && Math.hypot(o.p.x - s.p.x, o.p.z - s.p.z) < RATUNEK.zasieg && Math.abs(o.p.y - s.p.y) < 1.8); if (o) this.podnies(s, o);
    }
    if (me.niesie && this.h.odklada()) { this.pusc(me); this.h.toast('Kolega odłożony'); }
    this.licz(); if (Math.min(...this.h.score) <= 0) Tryb.state = 'gotowe'; this.napisy(me, B[me.team]);
  },
  // po ruchu wszystkich: niesiony leży przewieszony przez lewe ramię
  ustaw(dt, time, animuj) {
    for (const s of this.h.soldiers) {
      if (!s.lezy) continue; const c = s.niosacy;
      if (c) { const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), sp = Math.hypot(c.v.x, c.v.z), bob = c.ground && sp > 1 ? Math.abs(Math.cos(c.m.ph)) * .07 : 0, h = this.siec ? .95 : .86; s.p.set(c.p.x + fx * h + fz * .36, c.p.y + (c.crouch ? 1.05 : 1.62) + bob, c.p.z + fz * h - fx * .36); s.yaw = s.m.ry = c.yaw + Math.PI; s.lie = -Math.PI / 2; s.fall = 1; }
      else if (s.laduje > 0) s.lie = 0; else s.lie = -Math.PI / 2 * Math.min(1, s.fall) ** 2;
      animuj(s, dt, time);
    }
    if (this.siec) Siec.draw(time);
  },
  napisy(me, b) {
    const S = this.h.soldiers, K = Tryb.marks, st = this.siec ? 'Rozplątywarka' : 'Ładowarka', kto = this.siec ? 'zaplątani' : 'bez baterii'; K.length = 0; Tryb.bar = null;
    if (me.niesie) { Tryb.text = 'Transportuj do ' + this.stacjaN + '! ' + me.niesie.name + ' na ramieniu (' + this.h.klawisz() + ' odkłada)'; K.push({ x: b[0], y: b[2] + 5.4, z: b[1], t: st, c: 'cel' }); }
    else if (me.lezy) { const r = this.kto(me); Tryb.text = me.laduje > 0 ? this.siec ? 'Zaraz będziesz wolny!' : 'Bateria się ładuje!' : me.niosacy ? me.niosacy.name + ' niesie cię do ' + this.stacjaN : r ? r.name + ' biegnie po ciebie: ' + Math.round(r.p.distanceTo(me.p)) + ' m' : 'Czekaj na kolegów'; if (me.laduje > 0) Tryb.bar = [this.siec ? 'Rozplątywanie' : 'Ładowanie', 1 - me.laduje / RATUNEK.praca]; else if (r && !me.niosacy) K.push({ x: r.p.x, y: r.p.y + 2.6, z: r.p.z, t: 'Ratownik', c: 'cel' }); }
    else { const n = S.filter(o => o.team === me.team && o.lezy && !o.niosacy && !(o.laduje > 0)).length; Tryb.text = n ? 'Podejdź do kolegi i zabierz go do ' + this.stacjaN : 'Zostańcie ostatnią drużyną na nogach!'; }
    if (!me.niesie) for (const o of S) if (o !== me && o.team === me.team && o.lezy && !(o.laduje > 0)) K.push({ x: o.p.x, y: o.p.y + 2.4, z: o.p.z, t: o.niosacy ? 'Niesiony' : 'Zabierz', c: o.niosacy ? 'cel' : 'pomoc' });
  },

  // ---------- boty ----------
  // kto idzie po leżącego: najbliższy wolny bot
  kto(o) { let b = null, bd = 1e9; for (const s of this.h.soldiers) if (s.alive && s.team === o.team && !s.niesie && !this.h.gracz(s)) { const d = s.p.distanceTo(o.p); if (d < bd) { bd = d; b = s; } } return b; },
  mission(s) {
    const b = Tryb.spots().base[s.team], me = this.h.me(); if (s.niesie) return { x: b[0], y: b[2], z: b[1], r: 1.6, carry: true };
    let best = null, bd = 1e9; for (const o of this.h.soldiers) if (o.lezy && o.team === s.team && !o.niosacy && !(o.laduje > 0) && this.kto(o) === s) { const d = s.p.distanceTo(o.p) - (o === me ? 15 : 0); if (d < bd) { bd = d; best = o; } }
    if (best) return { x: best.p.x, y: best.p.y, z: best.p.z, r: .8, help: true };
    if (me.niesie && me.team === s.team && s.i % 2) return { x: me.p.x, y: me.p.y, z: me.p.z, r: 6 };      // osłania gracza, który kogoś niesie
    // gdy przeciwników zostało najwyżej dwóch, część drużyny ich szuka, żeby mecz się nie dłużył
    if (this.stoi(1 - s.team) <= 2 && (s.i % 2 || this.stoi(s.team) < 3)) { let q = null, qd = 1e9; for (const o of this.h.soldiers) if (o.alive && o.team !== s.team) { const d = s.p.distanceTo(o.p); if (d < qd) { qd = d; q = o; } } if (q && qd > 14) return { x: q.p.x, y: q.p.y, z: q.p.z, r: 14 }; }
    return null;
  },
};
