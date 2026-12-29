// Tryb „Diamentowy skarb”: po każdym rozładowanym (albo złapanym) żołnierzyku zostaje diament w kolorze jego drużyny.
// Diamenty rywali zbiera się do plecaka i odnosi do swojej bazy. Diament kolegi można uratować: wtedy znika i rywale go nie dostaną.

// plecak: ile diamentów można nieść, zyje: po ilu sekundach diament znika, mruga: ile sekund przed zniknięciem mruga, wrzut: co ile sekund wpada do skarbca jeden,
// premia: [od ilu oddanych naraz, ile dodatkowych punktów], cenny: od ilu diamentów paczkę i niosącego widać z daleka, baza: promień skarbca
const DIAMENT = { plecak: 10, zyje: 22, mruga: 6, wrzut: .22, premia: [[10, 3], [5, 1]], cenny: 5, baza: 2.8, paczek: 40 };
const dNazwa = n => n + ' ' + (n === 1 ? 'diament' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'diamenty' : 'diamentów');

const Diament = {
  K: [], licznik: {},
  build(h) {
    this.h = h; const g = new THREE.LatheGeometry([[0, -.5], [.44, .1], [.28, .34], [0, .34]].map(p => new THREE.Vector2(...p)), 8).toNonIndexed(); g.deleteAttribute('uv'); g.computeVertexNormals();
    const sl = new THREE.CylinderGeometry(.16, .3, 9, 10, 4, true); sl.translate(0, 4.5, 0); { const p = sl.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = 1 - p.getY(i) / 9; c.push(k, k, k); } sl.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
    const blask = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o }), siatka = (q, m, n, r) => { const o = new THREE.InstancedMesh(q, m, n); o.setColorAt(0, _c.set('#fff')); o.count = 0; o.frustumCulled = false; o.visible = false; o.renderOrder = r; scene.add(o); return o; };
    this.M = { gem: siatka(g, mat({ roughness: .12, flatShading: true }, 1.7), 256, 4), aura: siatka(g, blask({}), 256, 5), kolo: siatka(new THREE.TorusGeometry(.62, .07, 8, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ fog: false }), 64, 4), slup: siatka(sl, blask({ vertexColors: true, side: THREE.DoubleSide }), 64, 5) }; this.M.gem.castShadow = true;
  },
  start() { this.K = []; this.licznik = { upadly: 0, wziete: 0, uratowane: 0, stracone: 0, oddane: 0, premie: 0, zgasly: 0 }; if (!cur.osiag) Ratunek.zasiegBotow(); for (const s of this.h.soldiers) { s.stos = s.oddal = 0; s.wrzutT = 0; } for (const k in this.M) this.M[k].visible = true; },
  stop() { this.K = []; if (this.M) for (const k in this.M) { this.M[k].count = 0; this.M[k].visible = false; } if (this.h) for (const s of this.h.soldiers) s.stos = s.oddal = 0; },

  // rozładowany gubi swój diament i połowę niesionych, zaokrągloną w dół: z 1 nie traci nic, z 5 traci 2. Kto wypadł poza mapę, gubi tylko połowę plecaka
  lose(s) {
    if (!s.alive) return; const lup = Math.floor(s.stos / 2), wl = s.hp <= 0 ? 1 : 0; s.stos -= lup; s.oddal = 0; this.licznik.stracone += lup; if (wl + lup) this.upusc(s.p, s.team, wl, lup);
    if (lup && s === this.h.me()) this.h.toast('Zgubione: ' + dNazwa(lup) + '!');
  },
  // wl: własny diament żołnierzyka, lup: zdobyczne z jego plecaka
  upusc(p, team, wl, lup) {
    const q = Ratunek.miejsce(p), B = q || V3(p.x, cur.graph ? p.y : Math.max(groundY(p.x, p.z), Math.min(p.y, groundY(p.x, p.z) + .7)), p.z), a = rnd(6.28); if (!q && cur.graph) B.y = p.y; let zy = B.y; if (World.level != null && World.terrain && depthAt(B.x, B.z) > 0) zy = Math.max(zy, World.level);
    // obok innej paczki, a nie w niej
    for (const k of this.K) if (Math.hypot(k.p.x - B.x, k.p.z - B.z) < .9) { const x = B.x + Math.cos(a) * 1.1, z = B.z + Math.sin(a) * 1.1; if (cur.graph || !floorBlocked(x, z, .4)) { B.x = x; B.z = z; } break; }
    if (this.K.length >= DIAMENT.paczek) this.K.shift(); this.K.push({ p: V3(B.x, zy, B.z), z0: V3(p.x, p.y + 1, p.z), hop: 0, team, wl, lup, t: DIAMENT.zyje, f: rnd(6) }); this.licznik.upadly += wl + lup;
  },
  wezmie(s, k) { return s.team === k.team ? k.wl > 0 || k.lup > 0 && s.stos < DIAMENT.plecak : s.stos < DIAMENT.plecak; },
  podnies(s, k) {
    const ja = s === this.h.me(), wolne = DIAMENT.plecak - s.stos;
    if (s.team === k.team) {      // swój: własny diament znika bezpiecznie, a zdobycze przejmuje kolega
      if (k.wl) { this.licznik.uratowane += k.wl; k.wl = 0; s.pts++; } const n = Math.min(wolne, k.lup); s.stos += n; k.lup -= n; burst(V3(k.p.x, k.p.y + .8, k.p.z), ['#ffffff', TEAMS[k.team].light], 12, 4, .14, .7); Snd.freed(k.p); if (ja) this.h.toast(n ? 'Uratowane! Masz ' + dNazwa(s.stos) : 'Diament uratowany!');
    } else { let n = Math.min(wolne, k.wl + k.lup); s.stos += n; this.licznik.wziete += n; const w = Math.min(n, k.lup); k.lup -= w; k.wl -= n - w; burst(V3(k.p.x, k.p.y + .8, k.p.z), [TEAMS[k.team].light, '#ffffff'], 12, 5, .14, .7); Snd.tone(900 + s.stos * 60, 1500 + s.stos * 60, .14, 'triangle', .3, k.p); if (ja) this.h.toast(s.stos >= DIAMENT.plecak ? 'Plecak pełny! Do bazy!' : 'Masz ' + dNazwa(s.stos) + '!'); }
  },

  step(dt, time) {
    const S = this.h.soldiers, B = Tryb.spots().base, me = this.h.me(), D = DIAMENT; R = cur.graph ? D.baza + .9 : D.baza; Tryb.bar = null; this.blokada = false; this.dt = dt;
    for (const k of this.K) {
      k.hop = Math.min(1, k.hop + dt / .55); k.t -= dt; if (k.hop < 1) continue;
      let b = null, bd = 9; for (const s of S) { if (!s.alive || Math.abs(s.p.y - k.p.y) > 2.2 || !this.wezmie(s, k)) continue; const d = Math.hypot(s.p.x - k.p.x, s.p.z - k.p.z); if (d < (s.slide > 0 ? 2.2 : 1.5) && d < bd) { bd = d; b = s; } }      // przy dwóch chętnych wygrywa bliższy; we wślizgu sięga się dalej
      if (b) this.podnies(b, k); else if (k.t <= 0) { this.licznik.zgasly += k.wl + k.lup; burst(V3(k.p.x, k.p.y + .7, k.p.z), ['#ffffff'], 6, 2, .1, .5); if (k.lup + k.wl >= 3) this.h.toast('Paczka diamentów zgasła'); k.wl = k.lup = 0; }
    }
    this.K = this.K.filter(k => k.wl + k.lup > 0);
    // skarbiec: diamenty wpadają po jednym, a rywal w bazie to zatrzymuje
    for (const s of S) {
      if (!s.stos) continue; const b = B[s.team]; if (!s.alive || Math.hypot(s.p.x - b[0], s.p.z - b[1]) > R || Math.abs(s.p.y - b[2]) > 2.5) { s.oddal = 0; continue; }
      if (S.some(o => o.alive && o.team !== s.team && Math.hypot(o.p.x - b[0], o.p.z - b[1]) < R + .6 && Math.abs(o.p.y - b[2]) < 2.5)) { if (s === me) this.blokada = true; continue; }
      s.wrzutT = (s.wrzutT || 0) - dt; if (s === me) Tryb.bar = ['Oddajesz diamenty', s.oddal / (s.oddal + s.stos)]; if (s.wrzutT > 0) continue; s.wrzutT = D.wrzut; s.stos--; s.oddal++; s.pts++; this.h.score[s.team]++; this.licznik.oddane++; Snd.tone(700 + s.oddal * 70, 1100 + s.oddal * 70, .13, 'triangle', .3, s.p); burst(V3(b[0], b[2] + 1.4, b[1]), [TEAMS[1 - s.team].light, '#ffffff'], 8, 5, .16, .8, .4);
      if (!s.stos) { const n = s.oddal, p = (D.premia.find(q => n >= q[0]) || [0, 0])[1]; s.oddal = 0; this.h.score[s.team] += p; this.licznik.premie += p; if (n >= 3) { Snd.scored(); burst(V3(b[0], b[2] + 2, b[1]), RAINBOW, 34, 8, .24, 1.4, .6); } if (s === me) this.h.toast('W skarbcu: ' + dNazwa(n) + (p ? '! Premia +' + p : '!')); else if (n >= D.cenny) this.h.toast(s.team === me.team ? s.name + ' oddaje ' + dNazwa(n) + '!' : 'Rywale oddali ' + dNazwa(n)); }
    }
    this.rysuj(time); this.napisy(me, B[me.team]);
  },

  rysuj(time) {
    const M = this.M, n = { gem: 0, aura: 0, kolo: 0, slup: 0 }, daj = (w, m, kolor, k = 1) => { const o = M[w], i = n[w]; if (i >= o.instanceMatrix.count) return; o.setMatrixAt(i, m); o.setColorAt(i, _c.set(kolor).multiplyScalar(k)); n[w]++; }, moj = this.h.me().team;
    for (const k of this.K) {
      const v = k.wl + k.lup, kol = TEAMS[k.team], u = k.hop, x = lerp(k.z0.x, k.p.x, u), z = lerp(k.z0.z, k.p.z, u), y = lerp(k.z0.y, k.p.y + .85, u * u) + Math.sin(u * Math.PI) * 1.8 + Math.sin(time * 2.4 + k.f) * .14 * u; if (k.t < DIAMENT.mruga && Math.sin(time * (k.t < 2.5 ? 22 : 12)) < -.2) continue;
      const ile = Math.min(5, v), s = v > 1 ? .85 : 1; for (let i = 0; i < ile; i++) { const a = time * .9 + i / ile * 6.2832, d = ile > 1 ? .42 : 0, m = xf(x + Math.cos(a) * d, y + (i % 2) * .16, z + Math.sin(a) * d, 0, time * 1.6 + i, .12, s); daj('gem', m, kol.body, 1.25); daj('aura', xf(x + Math.cos(a) * d, y + (i % 2) * .16, z + Math.sin(a) * d, 0, time * 1.6 + i, .12, s * 1.4), kol.body, .14); }
      if (k.team === moj) daj('kolo', xf(x, y - .1, z, .25, time, 0, 1 + (ile > 1 ? .5 : 0)), '#ffffff'); if (v >= 3) daj('slup', xf(k.p.x, k.p.y, k.p.z), kol.body, .45 * u);
    }
    for (const s of this.h.soldiers) if (s.stos && s.m.g.visible | 0 && !s.tied) { const kol = TEAMS[1 - s.team], ile = Math.min(5, s.stos), ja = s === this.h.me(), sk = ja ? .24 : .4 + s.stos * .018, y = s.p.y + (s.crouch ? 1.9 : 2.75); for (let i = 0; i < ile; i++) { const a = time * 1.8 + i / ile * 6.2832, d = ile > 1 ? ja ? .36 : .5 : 0, x = s.p.x + Math.cos(a) * d, z = s.p.z + Math.sin(a) * d; daj('gem', xf(x, y, z, 0, time * 3, 0, sk), kol.body, 1.25); if (!ja) daj('aura', xf(x, y, z, 0, time * 3, 0, sk * (1.3 + s.stos * .06)), kol.body, .08 + s.stos * .025); } if (s.stos >= DIAMENT.cenny && !ja) daj('slup', xf(s.p.x, s.p.y + 3, s.p.z, 0, 0, 0, 1, .45, 1), kol.body, .1 + s.stos * .03); }
    for (const k in M) { M[k].count = n[k]; M[k].instanceMatrix.needsUpdate = M[k].instanceColor.needsUpdate = true; }
  },

  napisy(me, b) {
    const L = Tryb.marks, D = DIAMENT, n = me.stos, d = k => Math.hypot(k.p.x - me.p.x, k.p.z - me.p.z), c = this.h.zegar(); L.length = 0;
    Tryb.text = this.blokada ? 'Przepędź rywala z bazy, wtedy oddasz diamenty!' : n >= D.plecak ? 'Plecak pełny! Wracaj do bazy' : n && c < 30 ? 'Koniec blisko! Oddaj diamenty w bazie' : n ? 'Masz ' + dNazwa(n) + '. Zanieś do swojej bazy' : BRONIE[0].net ? 'Łap przeciwników i zbieraj ich diamenty' : 'Nokautuj przeciwników i zbieraj ich diamenty';
    if (n) L.push({ x: b[0], y: b[2] + 2.6, z: b[1], t: n >= D.cenny ? 'Oddaj ' + n : 'Baza', c: 'cel' });
    const E = this.K.filter(k => k.hop >= 1), najbl = (T, f) => T.filter(f).sort((a, q) => d(a) - (a.wl + a.lup) * 6 - d(q) + (q.wl + q.lup) * 6);
    for (const k of najbl(E, k => k.team !== me.team && n < D.plecak && (d(k) < 28 || k.wl + k.lup >= 3)).slice(0, 2)) L.push({ x: k.p.x, y: k.p.y + 2, z: k.p.z, t: 'Weź' + (k.wl + k.lup > 1 ? ' ' + (k.wl + k.lup) : ''), c: 'cel' });
    for (const k of najbl(E, k => k.team === me.team && (d(k) < 20 || k.lup >= 2)).slice(0, 1)) L.push({ x: k.p.x, y: k.p.y + 2, z: k.p.z, t: 'Uratuj' + (k.wl + k.lup > 1 ? ' ' + (k.wl + k.lup) : ''), c: 'pomoc' });
    // rywala z dużym skarbem widać z daleka, chyba że schowa się w dymie
    for (const s of this.h.soldiers) if (s.alive && s.team !== me.team && s.stos >= D.cenny && !Sprzet.hides(World.cam.position, s.p)) { L.push({ x: s.p.x, y: s.p.y + 3.6, z: s.p.z, t: 'Skarb ' + s.stos, c: 'uwaga' }); break; }
  },

  mission(s) {
    const D = DIAMENT, b = Tryb.spots().base[s.team], db = Math.hypot(s.p.x - b[0], s.p.z - b[1]), c = this.h.zegar(), n = s.stos, dom = { x: b[0], y: b[2], z: b[1], r: 1.4, carry: true, stay: true };
    if (n && (n >= 3 + s.i % 3 || db < 14 || c < 32 || this.h.score[s.team] + n >= Tryb.lim)) return dom;
    let best = null, bv = 0; for (const k of this.K) { if (k.hop < 1 || !this.wezmie(s, k) || k.omin && k.omin[s.name]) continue; const w = k.wl + k.lup, d = Math.hypot(k.p.x - s.p.x, k.p.z - s.p.z), zas = (k.team === s.team ? 14 : 24) + w * 4; if (d > zas) continue; if (this.h.soldiers.some(o => o !== s && o.alive && o.team === s.team && !this.h.gracz(o) && this.wezmie(o, k) && Math.hypot(k.p.x - o.p.x, k.p.z - o.p.z) < d)) continue; const v = w * 6 + zas - d; if (v > bv) { bv = v; best = k; } }
    // do diamentu, do którego nie da się dojść, bot po chwili przestaje biec
    if (best && Math.hypot(best.p.x - s.p.x, best.p.z - s.p.z) < 4) { if (s.gemK !== best) { s.gemK = best; s.gemT = 0; } if ((s.gemT += this.dt || 0) > 3) (best.omin = best.omin || {})[s.name] = 1; }
    if (best) return { x: best.p.x, y: best.p.y, z: best.p.z, r: .6 }; if (n && Math.random() < .002) return dom;
    let q = null, qd = 42; for (const o of this.h.soldiers) if (o.alive && o.team !== s.team && o.stos >= D.cenny) { const d = s.p.distanceTo(o.p); if (d < qd) { qd = d; q = o; } } return q && s.i % 2 ? { x: q.p.x, y: q.p.y, z: q.p.z, r: 10 } : null;
  },
};
