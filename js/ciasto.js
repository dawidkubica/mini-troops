// Tryb „Pieczenie ciasta”: rundy z jednym życiem. Jedna drużyna niesie ciasto do piekarnika A albo B, druga ma do tego nie dopuścić,
// a gdy ciasto już się piecze, musi je wyjąć. Kto odpadnie, wraca dopiero w następnej rundzie. Po pięciu rundach drużyny zamieniają się rolami.

// rundy: ile rund do zamiany, narada: ile sekund niosący czekają na starcie (obrona może już iść), czas: na włożenie ciasta, wklada i wyjmuje: ile sekund trzeba trzymać klawisz,
// piecze: ile piecze się ciasto, przerwa: między rundami, spokoj: po ilu sekundach bez walki bateria zaczyna się ładować, laduje: ile procent na sekundę
const CIASTO = { rundy: 5, narada: 5, czas: 90, wklada: 3, piecze: 35, wyjmuje: 7, przerwa: 5, spokoj: 10, laduje: 2 };

const Ciasto = {
  h: null, state: '', runda: 0, team: 0, zegar: 0, postoj: 0, ile: [5, 5],
  build(h) { this.h = h; },
  get wszystkich() { return CIASTO.rundy * 2; },

  // ---------- przebieg ----------
  start() {
    const S = Tryb.spots(); if (!cur.osiag) Ratunek.zasiegBotow();
    if (!cur.ovenCols) cur.ovenCols = S.oven.map(([x, z, y, r]) => colBox(x, y + 1.1, z, 2.2, 2.2, 1.8, r)); for (const c of cur.ovenCols) c.on = true; buildGrid();
    Tryb.ovens.forEach((o, i) => { const [x, z, y, r] = S.oven[i]; o.g.position.set(x, y, z); o.g.rotation.y = r; o.g.visible = true; Object.assign(o, { x: x + Math.sin(r) * 1.7, z: z + Math.cos(r) * 1.7, y, i }); });
    if (!cur.taktyka) cur.taktyka = Tryb.ovens.map(o => this.miejsca(o, S)); this.runda = 0; this.przegrane = [0, 0]; this.it = { by: null, state: 'home', p: V3() }; this.nowa();
  },
  stop() { this.state = ''; this.it = null; for (const s of this.h ? this.h.soldiers : []) s.praca = false; },
  nowa() {
    this.runda++; this.team = Math.floor((this.runda - 1) / CIASTO.rundy) % 2; this.state = 'nies'; this.zegar = CIASTO.czas; this.postoj = CIASTO.narada; this.postep = 0; this.kto = null; this.piec = null; this.alarm = null; this.slad = null; this.wchodza = false; this.pik = 0;
    const h = this.h, S = h.soldiers, me = h.me(), it = this.it, ours = this.team === me.team; it.by = null; it.state = 'home'; if (this.runda > 1) h.regroup();
    for (const p of powerups) if (p.type !== 'dron') { p.off = 0; p.m.visible = true; }      // znajdźki są raz na rundę
    for (const s of S) { s.praca = false; s.spokoj = 0; s.bot.poz = null; }
    for (const o of Tryb.ovens) { o.cake.visible = false; o.glow.material.color.set('#4a3550'); }
    // ciasto niesie na zmianę gracz i któryś z kolegów
    const druz = S.filter(s => s.team === this.team), boty = druz.filter(s => !h.gracz(s)); it.by = ours && h.gracz(me) && this.runda % 2 ? me : pick(boty.length ? boty : druz); it.state = 'held';
    // plan ataku: chętniej piekarnik, przy którym rzadziej się nie udało
    const P = this.przegrane; this.cel = Tryb.ovens[Math.random() < (P[1] + 1) / (P[0] + P[1] + 2) ? 0 : 1]; this.plan = pick(['razem', 'razem', 'zmylka', 'szybko']); this.zbiorka = CIASTO.czas - (this.plan === 'szybko' ? 14 : this.plan === 'zmylka' ? 36 : rnd(24, 34));
    // obrona: po dwóch przy piekarnikach, a piąty między nimi; czasem trzech przy jednym
    const ob = S.filter(s => s.team !== this.team).sort(() => Math.random() - .5), a = Math.random() < .5 ? 0 : 1, uk = Math.random() < .6 ? [a, 1 - a, a, 1 - a, 2] : [a, 1 - a, a, 1 - a, a]; let n = 0; for (const s of ob) if (!h.gracz(s)) { s.bot.piec = uk[n]; s.bot.kotwica = n < 2; n++; }
    this.licz(); h.toast((this.runda === CIASTO.rundy + 1 ? 'Zamiana! ' : 'Runda ' + this.runda + ': ') + (ours ? 'pieczecie ciasto!' : 'bronicie piekarników!')); if (this.runda === CIASTO.rundy + 1) Snd.gong ? Snd.gong(me.p) : 0;
  },
  licz() { for (const t of [0, 1]) this.ile[t] = this.h.soldiers.filter(s => s.team === t && s.alive).length; },
  wygrywa(t, napis) {
    if (t !== this.team && this.state === 'nies') this.przegrane[this.cel.i]++; const me = this.h.me(); this.h.score[t]++; this.state = 'koniec'; this.zostalo = CIASTO.przerwa; this.napis = (t === me.team ? 'Runda dla was! ' : 'Runda dla rywali. ') + napis; this.h.toast(t === me.team ? 'Wygrana runda!' : 'Przegrana runda'); t === me.team ? Snd.power() : Snd.end(false); for (const s of this.h.soldiers) s.praca = false;
  },
  // stoi w miejscu: narada przed rundą albo praca przy piekarniku
  stoi(s) { return !!s.praca || this.state === 'nies' && this.postoj > 0 && s.team === this.team; },
  przy(o, s) { return s.alive && Math.hypot(s.p.x - o.x, s.p.z - o.z) < 2.7 && Math.abs(s.p.y - o.y) < 2; },
  mozeRobic(s, o) { return this.przy(o, s) && !!(s.ground || s.praca) && !s.lina && !s.zip && !s.swing; },
  // ciasto zostaje tam, gdzie padł niosący, a jeśli nie da się tam dojść, to w najbliższym dostępnym miejscu
  lose(s) {
    const it = this.it; s.praca = false; if (!it || it.by !== s) return; it.by = null; it.state = 'down'; it.p.copy(Ratunek.miejsce(s.p) || s.p); if (!cur.graph) it.p.y = Math.max(groundY(it.p.x, it.p.z), Math.min(it.p.y, groundY(it.p.x, it.p.z) + .7)); if (this.state === 'nies') { this.h.toast('Ciasto leży na ziemi!'); Snd.power(it.p); }
  },

  step(dt, time) {
    const it = this.it, T = CIASTO, S = this.h.soldiers, me = this.h.me(), m = Tryb.meshes.blacha; Tryb.bar = null; if (this.state === 'gotowe') return; this.licz();
    if (it.state === 'held') { const s = it.by; it.p.copy(s.p); m.position.set(s.p.x + Math.sin(s.yaw) * .62, s.p.y + (s.crouch ? .75 : 1.05), s.p.z + Math.cos(s.yaw) * .62); m.rotation.set(0, s.yaw, 0); m.scale.setScalar(.62); }
    else { m.position.set(it.p.x, it.p.y + .12 + Math.sin(time * 2.5) * .1, it.p.z); m.rotation.set(0, time * 1.2, 0); m.scale.setScalar(1.15); } m.visible = it.state !== 'oven';
    if (this.state === 'koniec') { if ((this.zostalo -= dt) <= 0) { if (Math.max(...this.h.score) >= Tryb.lim || this.runda >= this.wszystkich) this.state = 'gotowe'; else this.nowa(); } return this.napisy(me); }
    if (this.postoj > 0) { this.postoj -= dt; if (this.postoj <= 0) { Snd.gwizdek(); if (this.team === me.team) this.h.toast('Ruszajcie!'); } return this.napisy(me); }
    this.zegar -= dt;
    if (it.state !== 'held' && it.state !== 'oven') for (const s of S) if (s.alive && s.team === this.team && Math.hypot(s.p.x - it.p.x, s.p.z - it.p.z) < 1.7 && Math.abs(s.p.y - it.p.y) < 2.2) { it.state = 'held'; it.by = s; Snd.power(s.p); this.h.toast(s === me ? 'Masz ciasto! Do piekarnika!' : this.team === me.team ? s.name + ' ma ciasto' : ''); break; }
    this.wypatruj(dt); const [a, b] = [this.ile[this.team], this.ile[1 - this.team]];
    if (this.state === 'nies') {
      if (!a) return this.wygrywa(1 - this.team, 'Cała drużyna z ciastem odpadła.'); if (!b) return this.wygrywa(this.team, 'Obrona piekarników odpadła.');
      const s = it.by, o = s && Tryb.ovens.find(o => this.mozeRobic(s, o)); if (s) s.praca = !!o && this.chce(s, true);
      if (s && s.praca) { this.pracuj(s, dt, T.wklada); if (this.postep >= T.wklada) { s.praca = false; s.pts++; it.by = null; it.state = 'oven'; this.state = 'piecze'; this.zegar = T.piecze; this.piec = o; this.postep = 0; this.kto = null; for (const q of S) q.bot.poz = null; o.glow.material.color.set('#ffb52e'); Snd.kasa(s.p); this.h.toast(this.team === me.team ? 'Piecze się! Pilnujcie piekarnika!' : 'Wyjmijcie ciasto z piekarnika ' + o.name + '!'); return this.napisy(me); } } else { this.postep = 0; this.kto = null; }
      if (this.zegar <= 0) { if (s) s.praca = false; return this.wygrywa(1 - this.team, 'Czas minął, ciasto nie trafiło do piekarnika.'); }
    } else {
      const o = this.piec, zostalo = this.zegar / T.piecze; o.glow.material.color.set('#ffb52e').multiplyScalar(.85 + Math.sin(time * 6) * .15); if (Math.random() < dt * 5) burst(_a.copy(o.g.localToWorld(V3(.65, 3.7, -.4))), ['#ffffff', '#fff3d6'], 1, 1.4, .3, 1.1, .1);
      if ((this.pik -= dt) <= 0) { this.pik = lerp(.13, 1, zostalo); Snd.tone(1250, 1250, .07, 'sine', .34, V3(o.x, o.y + 1, o.z)); }      // minutnik tyka coraz szybciej
      if (!b) return this.upieczone('Nie ma kto wyjąć ciasta.');
      // wyjmuje jedna osoba naraz; kto puści klawisz, zaczyna od nowa
      if (!(this.kto && this.mozeRobic(this.kto, o) && this.chce(this.kto, false))) { if (this.kto) this.kto.praca = false; this.postep = 0; this.kto = S.filter(s => s.team !== this.team && this.mozeRobic(s, o) && this.chce(s, false)).sort((x, y) => (y === me) - (x === me))[0] || null; }
      if (this.kto) { const s = this.kto; s.praca = true; this.pracuj(s, dt, T.wyjmuje); if (this.postep >= T.wyjmuje) { s.praca = false; s.pts++; o.glow.material.color.set('#4a3550'); it.p.set(o.x, o.y + .3, o.z); it.state = 'home'; return this.wygrywa(1 - this.team, 'Ciasto wyjęte z piekarnika.'); } }
      if (this.zegar <= 0) return this.upieczone('Ciasto upieczone, pycha!');
    }
    this.napisy(me);
  },
  pracuj(s, dt, ile) { if (this.kto !== s) { this.kto = s; this.postep = 0; } const p = this.postep; this.postep += dt; if ((p / .5 | 0) !== (this.postep / .5 | 0) || !p) Snd.tone(520 + this.postep / ile * 380, 560 + this.postep / ile * 380, .08, 'triangle', .22, s.p); },
  upieczone(napis) { const o = this.piec; o.cake.visible = true; o.glow.material.color.set('#7be36b'); burst(V3(o.g.position.x, o.y + 3, o.g.position.z), RAINBOW, 60, 9, .28, 1.8, .8); this.wygrywa(this.team, napis); },

  // ---------- ekran ----------
  // czy gracz może teraz wkładać albo wyjmować: podpis przycisku albo null
  guzik(s) {
    if (this.postoj > 0 || !s.alive) return null; if (this.state === 'nies') return this.it.by === s && Tryb.ovens.some(o => this.przy(o, s)) ? 'Włóż' : null;
    return this.state === 'piecze' && s.team !== this.team && this.przy(this.piec, s) ? 'Wyjmij' : null;
  },
  napisy(me) {
    const K = Tryb.marks, it = this.it, ours = this.team === me.team, T = CIASTO, g = this.guzik(me), k = this.h.klawisz(g); K.length = 0; const znak = (o, t, c) => Math.hypot(o.x - me.p.x, o.z - me.p.z) < 5 && me.alive || K.push({ x: o.g.position.x, y: o.y + 4.2, z: o.g.position.z, t, c });
    if (this.state === 'koniec') { Tryb.text = this.napis; return; } if (this.state === 'gotowe') return;
    if (this.state === 'nies') {
      for (const o of Tryb.ovens) znak(o, 'Piekarnik ' + o.name, ours ? 'cel' : 'uwaga');
      if (ours && it.by !== me) K.push({ x: it.p.x, y: it.p.y + 2.8, z: it.p.z, t: it.by ? 'Osłaniaj' : 'Weź ciasto', c: 'cel' });
      if (!ours && (it.state === 'down' || this.slad)) { const p = it.state === 'down' ? it.p : this.slad.p; K.push({ x: p.x, y: p.y + 2.8, z: p.z, t: 'Ciasto', c: 'uwaga' }); }
      if (this.postoj > 0) { Tryb.bar = [ours ? 'Narada' : 'Rywale ruszą za chwilę', 1 - this.postoj / T.narada]; Tryb.text = ours ? 'Plan: piekarnik ' + this.cel.name + (it.by === me ? '. Ty niesiesz ciasto!' : '') : 'Zajmij dobre miejsce przy piekarniku'; }
      else if (me.praca) { Tryb.bar = ['Wkładasz ciasto', this.postep / T.wklada]; Tryb.text = 'Nie puszczaj!'; }
      else Tryb.text = g ? 'Trzymaj ' + k + ', żeby włożyć ciasto' : it.by === me ? 'Zanieś ciasto do piekarnika A albo B. Koledzy idą na ' + this.cel.name : ours ? it.by ? 'Osłaniaj kolegę z ciastem. Plan: piekarnik ' + this.cel.name : 'Podnieś ciasto!' : it.state === 'down' ? 'Ciasto leży na ziemi, pilnuj go!' : this.alarm ? 'Rywale idą na piekarnik ' + this.alarm.o.name + '!' : 'Pilnuj piekarników, nie daj włożyć ciasta';
    } else {
      const o = this.piec; znak(o, ours ? 'Pilnuj' : 'Wyjmij ciasto', ours ? 'cel' : 'uwaga');
      Tryb.bar = me.praca ? ['Wyjmujesz ciasto', this.postep / T.wyjmuje] : ours && this.kto ? ['Ktoś wyjmuje ciasto!', this.postep / T.wyjmuje] : ['Ciasto się piecze', 1 - this.zegar / T.piecze];
      Tryb.text = me.praca ? 'Nie puszczaj!' : ours ? 'Pilnuj piekarnika ' + o.name + ', aż ciasto się upiecze' : g ? this.kto ? this.kto.name + ' wyjmuje ciasto, osłaniaj!' : 'Trzymaj ' + k + ', żeby wyjąć ciasto' : 'Biegnij do piekarnika ' + o.name + ' i wyjmij ciasto';
    }
  },

  // ---------- co wie obrona ----------
  // kto zobaczy niosącego albo kilku rywali przy piekarniku, ten daje znać kolegom
  wypatruj(dt) {
    if (this.slad && (this.slad.t -= dt) <= 0) this.slad = null; if (this.alarm && (this.alarm.t -= dt) <= 0) this.alarm = null; if (this.state !== 'nies' || (this.widT = (this.widT || 0) - dt) > 0) return; this.widT = .3;
    const S = this.h.soldiers, it = this.it, me = this.h.me(), O = S.filter(s => s.alive && s.team !== this.team), widzi = s => this.h.gracz(s) ? this.h.widze(s, it.by) : s.bot.target === it.by, d = (o, p) => Math.hypot(o.x - p.x, o.z - p.z); let o = null;
    if (it.by && O.some(widzi)) { this.slad = { p: V3().copy(it.by.p), t: 3 }; o = Tryb.ovens.reduce((a, b) => d(b, it.p) < d(a, it.p) ? b : a); if (d(o, it.p) > 34) o = null; }
    if (!o) o = Tryb.ovens.find(o => new Set(O.map(s => s.bot.target).filter(e => e && e.alive && d(o, e.p) < 26)).size >= 2);
    if (o) { if ((!this.alarm || this.alarm.o !== o) && me.alive && me.team !== this.team) this.h.toast('Idą na piekarnik ' + o.name + '!'); this.alarm = { o, t: 12 }; }
  },

  // ---------- miejsca taktyczne przy piekarniku; liczone raz na mapę ----------
  miejsca(o, S) {
    const L = [], a = V3(o.x, o.y + 1.3, o.z), d = V3(), wzdluz = (P, ile) => { for (let i = P.length - 1; i > 0; i--) { const l = Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); if (l >= ile) { const k = ile / l; return { x: lerp(P[i].x, P[i - 1].x, k), z: lerp(P[i].z, P[i - 1].z, k) }; } ile -= l; } return P[0]; };
    if (cur.graph) {
      const N = cur.graph.nodes.filter(n => Math.abs(n.y - o.y) < 14).map(n => ({ x: n.lx ?? n.x, y: n.y, z: n.lz ?? n.z, d: Math.hypot(n.x - o.x, n.z - o.z) })).sort((p, q) => p.d - q.d); const blisko = N.filter(n => n.d > 4 && n.d < 40).slice(0, 7);
      return { L: blisko.length ? blisko : N.slice(0, 5), dojscie: [0, 1].map(t => N.filter(n => n.d > 10 && n.d < 44).sort((p, q) => Math.hypot(p.x - S.base[t][0], p.z - S.base[t][1]) - Math.hypot(q.x - S.base[t][0], q.z - S.base[t][1]))[0] || N[0]) };
    }
    for (let k = 0; k < NX * NZ; k++) {
      const i = k % NX, j = (k / NX) | 0, x = cellX(i), z = cellZ(j), r = Math.hypot(x - o.x, z - o.z); if ((i + j) % 2 || r < 5 || r > 19 || !cur.osiag[k] || grid[k] || depthAt(x, z) > .1 || (World.lava && World.lava(x, z) < 2) || floorBlocked(x, z, .6)) continue;
      const y = groundY(x, z); if (Math.abs(y - o.y) > 5) continue; d.set(x, y + 1.5, z).sub(a); const l = d.length(); if (rayWorld(a, d.multiplyScalar(1 / l), l, true).col) continue;
      let os = 0; const e = V3(x, y + 1, z); for (let q = 0; q < 8; q++) if (rayWorld(e, V3(Math.cos(q * .785), 0, Math.sin(q * .785)), 5).col) os++; L.push({ x, y, z, v: Math.min(os, 5) + Math.random() - Math.abs(r - 11) * .12 });
    }
    L.sort((p, q) => q.v - p.v); const W = []; for (const p of L) { if (W.every(q => Math.hypot(p.x - q.x, p.z - q.z) > 4)) W.push(p); if (W.length >= 9) break; } if (!W.length) W.push({ x: o.x, y: o.y, z: o.z });
    return { L: W, dojscie: S.base.map(b => { const p = wzdluz(findPath(b[0], b[1], o.x, o.z), 21); return { x: p.x, y: groundY(p.x, p.z), z: p.z }; }) };
  },
  // własne miejsce bota przy piekarniku, inne niż u kolegów
  pozycja(s, o) {
    const b = s.bot; if (b.poz && b.poz.o === o) return b.poz; const L = cur.taktyka[o.i].L, zajete = this.h.soldiers.filter(q => q !== s && q.alive && q.team === s.team && q.bot.poz && q.bot.poz.o === o).map(q => q.bot.poz.m), W = L.filter(m => !zajete.includes(m)); return b.poz = { o, m: pick((W.length ? W : L).slice(0, 5)) };
  },

  // ---------- zadania botów ----------
  // czy ten żołnierzyk chce teraz pracować przy piekarniku
  chce(s, wklada) {
    if (this.h.gracz(s)) return this.h.trzyma(); const t = s.bot.target && s.bot.target.alive ? s.bot.target : null; if (s.praca) return !(t && s.hurtT < .3 && s.hp < 45 && this.zegar > 14);
    if (!wklada && s !== this.saper()) return false; if (!t) return true; const obok = this.h.soldiers.filter(q => q !== s && q.alive && q.team === s.team && q.p.distanceTo(s.p) < 16).length;
    return wklada ? obok >= 2 || this.zegar < 14 : obok >= 2 || this.zegar < CIASTO.wyjmuje + 3.5;
  },
  // kto wyjmuje: bot stojący najbliżej, chyba że robi to gracz
  saper() { let b = null, bd = 1e9; for (const s of this.h.soldiers) if (s.alive && s.team !== this.team) { if (this.h.gracz(s)) { if (s.praca) return s; continue; } const d = s.p.distanceTo(this.piec); if (d < bd) { bd = d; b = s; } } return b; },
  mission(s) {
    const it = this.it, b = s.bot, me = this.h.me(), t = b.target && b.target.alive, d = p => Math.hypot(p.x - s.p.x, p.z - s.p.z), at = (p, r, o) => ({ x: p.x, y: p.y, z: p.z, r, ...o }), stoj = (o, patrz) => at(this.pozycja(s, o).m, 1.6, { stay: true, px: patrz.x, pz: patrz.z });
    if (this.state !== 'nies' && this.state !== 'piecze') return null; if (this.stoi(s)) return at(s.p, 3, { stay: true });
    if (b.hide && s.hp < 75 && this.zegar > 25) return null;      // ładuje baterię w ukryciu
    const druz = this.h.soldiers.filter(q => q.alive && q.team === s.team), walcz = t && s.p.distanceTo(b.target.p) < 30;
    if (this.state === 'piecze') {
      const o = this.piec, D = cur.taktyka[o.i]; if (s.team === this.team) return walcz && d(o) < 22 ? null : this.kto && !t ? at(o, 3, { carry: true }) : stoj(o, o);      // słychać wyjmowanie: biegną przeszkodzić
      const pilne = this.zegar < 19, zebrani = druz.filter(q => Math.hypot(q.p.x - o.x, q.p.z - o.z) < 27).length; if (!pilne && !this.kto && zebrani < Math.min(3, druz.length)) return walcz ? null : at(D.dojscie[s.team], 5);
      if (this.saper() === s) return walcz && !pilne && druz.length > 1 ? null : at(o, 1.7, { stay: true, carry: pilne }); return walcz ? null : stoj(o, D.dojscie[this.team]);
    }
    if (s.team === this.team) {
      const reszta = this.zegar, pilne = reszta < 24;
      if (it.state !== 'held') { const kto = druz.filter(q => !this.h.gracz(q)).sort((p, q) => p.p.distanceTo(it.p) - q.p.distanceTo(it.p))[0]; return kto === s ? walcz && !pilne ? null : at(it.p, .7, { carry: pilne }) : walcz ? null : at(it.p, 6); }
      const gracz = it.by === me && this.h.gracz(me); if (gracz) for (const o of Tryb.ovens) if (Math.hypot(me.p.x - o.x, me.p.z - o.z) < 26) this.cel = o;      // koledzy idą tam, gdzie gracz
      const o = this.cel, D = cur.taktyka[o.i], zb = D.dojscie[this.team], przy = druz.filter(q => Math.hypot(q.p.x - zb.x, q.p.z - zb.z) < 11 || Math.hypot(q.p.x - o.x, q.p.z - o.z) < 20).length;
      if (!this.wchodza && (gracz ? Math.hypot(me.p.x - o.x, me.p.z - o.z) < 25 : reszta < this.zbiorka || this.plan !== 'zmylka' && przy >= Math.min(4, druz.length)) || pilne) { if (!this.wchodza) this.wejscie = reszta; this.wchodza = true; }
      if (it.by === s) { if (!this.wchodza) return walcz ? null : at(zb, 4); if (reszta > this.wejscie - 3 && !pilne && druz.length > 1) return walcz ? null : at(zb, 4); return walcz && !pilne && d(o) > 4 ? null : at(o, 1.6, { stay: true, carry: true }); }
      if (walcz) return null; if (this.wchodza) return stoj(o, D.dojscie[1 - this.team]);
      if (gracz) return s.i % 2 ? at(me.p, 6) : at(zb, 5); if (this.plan === 'zmylka' && s.i % 2 && reszta > this.zbiorka + 9) return at(cur.taktyka[1 - o.i].dojscie[this.team], 5); return at(zb, 5);
    }
    // obrona
    if (walcz) return null; if (it.state === 'down') { const L = druz.filter(q => !this.h.gracz(q)).sort((p, q) => p.p.distanceTo(it.p) - q.p.distanceTo(it.p)); if (L.indexOf(s) < 2) return at(it.p, 8); }
    let k = b.piec ?? s.i % 2; if (this.alarm && k !== this.alarm.o.i && !b.kotwica) k = this.alarm.o.i;
    if (k === 2) { const A = cur.taktyka[0].dojscie[s.team], B = cur.taktyka[1].dojscie[s.team], c = Math.sin(this.zegar * .12 + s.i) > 0 ? A : B; return at(c, 5); }
    return stoj(Tryb.ovens[k], cur.taktyka[k].dojscie[this.team]);
  },
};
