// Muzyka: siedem krótkich utworów granych na żywo w Web Audio albo własne pliki z folderu muzyka.
// Melodie zapisane są stopniami liczonymi od podstawy akordu: 0 podstawa, 2 tercja, 4 kwinta, 7 oktawa; kropka to przerwa.
const Muz = (() => {
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIX = [0, 2, 4, 5, 7, 9, 10], DOR = [0, 2, 3, 5, 7, 9, 10], L = s => s.split(' ');
  // akordy: stopnie skali, po jednym na takt   A, B: melodia, po takcie (16 kroków)   b: bas   p: akompaniament   k, s, h: bębny
  const UTWORY = {
    menu:    { bpm: 112, ton: 60, sk: MAJ, sw: .1, ak: [0, 4, 5, 3, 0, 4, 3, 4], lead: 'flet', akomp: 'szarp',
      A: ['0 . . 2 4 . 2 . 4 . . 5 4 . . .', '2 . . 4 2 . 0 . 2 . . . . . . .', '4 . . 4 2 . 0 . 2 . . 4 7 . . .', '4 . 5 . 4 . 2 . 0 . . . . . . .'], B: ['7 . 7 . 4 . . . 5 . 4 . 2 . . .', '4 . 4 . 2 . . . 4 . 2 . 0 . . .', '2 . 4 . 7 . . . 6 . 4 . 2 . . .', '0 . 2 . 4 . 5 . 7 . . . . . . .'],
      b: '0 . . . 4 . . . 0 . . . 4 . . .', p: '. . x . . . x . . . x . . . x .', k: 'x . . . . . . . x . . . . . x .', s: '. . . . x . . . . . . . x . x x', h: 'x . x . x . x . x . x . x . x .' },
    // spokojna pozytywka na wyprawę po motyle, bez bębnów
    motyle:  { cicho: true, bpm: 76, ton: 60, sk: MAJ, sw: 0, ak: [0, 5, 3, 4, 0, 2, 3, 4], lead: 'pozytywka', akomp: 'marimba',
      A: ['0 . . . 4 . . . 2 . . . . . . .', '2 . . . 4 . . . 7 . . . . . . .', '4 . . . 2 . . . 0 . . . 2 . . .', '4 . . . . . . . 2 . . . . . . .'], B: ['7 . . . 4 . . . 5 . . . 4 . . .', '4 . . . . . 2 . 0 . . . . . . .', '2 . . . 4 . . . 7 . . . 4 . . .', '2 . . . . . . . 0 . . . . . . .'],
      b: '0 . . . . . . . 4 . . . . . . .', p: 'x . . . . . . . x . . . . . . .', k: '. . . . . . . . . . . . . . . .', s: '. . . . . . . . . . . . . . . .', h: '. . . . . . . . . . . . . . . .' },
    pokoj:   { bpm: 118, ton: 65, sk: MAJ, sw: 0, ak: [0, 5, 3, 4, 0, 5, 1, 4], lead: 'pozytywka', akomp: 'marimba',
      A: ['0 . 2 . 4 . 2 . 7 . 4 . 2 . . .', '0 . 2 . 4 . 2 . 4 . . . 2 . . .', '2 . 4 . 5 . 4 . 2 . 0 . 2 . . .', '4 . 2 . 0 . 2 . 4 . . . . . . .'], B: ['4 4 . 4 5 . 4 . 2 . . 2 4 . . .', '2 2 . 2 4 . 2 . 0 . . 0 2 . . .', '4 4 . 4 5 . 7 . 4 . . 2 0 . . .', '7 . 6 . 4 . 2 . 4 . . . . . . .'],
      b: '0 . . 0 . . 4 . 0 . . 0 . . 2 .', p: 'x . . x . . x . . . x . . x . .', k: 'x . . . x . . . x . . . x . . .', s: '. . . . x . . . . . . . x . . .', h: '. . x . . . x . . . x . . . x x' },
    sklep:   { bpm: 104, ton: 62, sk: MAJ, sw: .3, ak: [0, 3, 1, 4, 2, 5, 1, 4], lead: 'marimba', akomp: 'szarp',
      A: ['4 . . 2 . . 0 . 2 . 4 . . . . .', '4 . . 5 . . 4 . 2 . . . 0 . . .', '2 . . 4 . . 5 . 4 . 2 . . . . .', '0 . . 2 . . 4 . 6 . 4 . 2 . . .'], B: ['7 . 4 . . 7 . . 5 . 4 . 2 . . .', '4 . 2 . . 4 . . 2 . 0 . . . . .', '5 . 4 . . 2 . . 4 . 5 . 7 . . .', '6 . . 4 . . 2 . 4 . . . . . . .'],
      b: '0 . . . 2 . . . 4 . . . 5 . 4 .', p: '. . . . x . . . . . . . x . . x', k: 'x . . . . . x . x . . . . . . .', s: '. . . . x . . . . . . . x . . .', h: 'x . . x x . . x x . . x x . . x' },
    wulkan:  { bpm: 128, ton: 57, sk: DOR, sw: 0, ak: [0, 0, 3, 3, 0, 0, 6, 4], lead: 'marimba', akomp: 'marimba',
      A: ['0 . . 0 . . 2 . 4 . . 2 . . 0 .', '4 . . 5 . . 4 . 2 . . . . . . .', '0 . . 0 . . 2 . 4 . . 5 . . 7 .', '4 . 2 . 0 . . . 0 . . . . . . .'], B: ['7 . . 7 . . 5 . 4 . . . 2 . 4 .', '5 . . 4 . . 2 . 0 . . . . . . .', '7 . . 7 . . 8 . 7 . . . 5 . 4 .', '2 . 4 . 5 . 4 . 2 . 0 . . . . .'],
      b: '0 . . 0 . . 0 . 0 . 0 . 4 . . .', p: 'x . x . . x . x . . x . x . . .', k: 'x . . x . . x . x . . x . . x x', s: '. . . . . . x . . . . . . . x .', h: 'x x . x x . x x . x x . x x x x', beb: 1 },
    osiedle: { bpm: 100, ton: 67, sk: MAJ, sw: .16, ak: [0, 2, 3, 0, 5, 1, 3, 4], lead: 'flet', akomp: 'szarp', nizej: 1,
      A: ['4 . . . 2 . 4 . 5 . 4 . 2 . . .', '2 . . . 0 . 2 . 4 . . . . . . .', '4 . . . 5 . 4 . 2 . 0 . 2 . . .', '2 . . 1 0 . . . . . . . . . . .'], B: ['0 . 2 . 4 . . 4 7 . . . 4 . . .', '5 . 4 . 2 . . 2 4 . . . . . . .', '0 . 2 . 4 . . 5 4 . 2 . 0 . . .', '2 . . . 4 . . . 6 . . . . . . .'],
      b: '0 . . . . . 4 . 0 . . . 4 . . .', p: 'x . . x x . x . x . . x x . x .', k: 'x . . . . . . . x . x . . . . .', s: '. . . . x . . . . . . . x . . .', h: '. . x . . . x . . . x . . . x .' },
    malpi:   { bpm: 126, ton: 60, sk: MIX, sw: 0, ak: [0, 6, 3, 0, 0, 6, 3, 4], lead: 'flet', akomp: 'marimba',
      A: ['0 . 0 2 . 4 . . 7 . . 4 . . . .', '4 . 4 2 . 0 . . 2 . . . . . . .', '0 . 0 2 . 4 . . 5 . . 4 . 2 . .', '4 . 2 . 0 . . . . . . . . . . .'], B: ['7 . 4 . 7 . 4 . 8 . 7 . 4 . . .', '4 . 2 . 4 . 2 . 5 . 4 . 2 . . .', '7 . 4 . 7 . 8 . 9 . 7 . 4 . . .', '2 . . 4 . . 5 . 7 . . . . . . .'],
      b: '0 . . 0 . . 4 . . . 0 . 4 . 2 .', p: 'x . . x . . x . x . . x . . x .', k: 'x . . . x . . x . . x . x . . .', s: '. . . x . . . . . . x . . x . .', h: 'x . x x x . x x x . x x x . x x', beb: 1 },
    basn:    { bpm: 104, ton: 62, sk: DOR, sw: .1, ak: [0, 3, 0, 6, 2, 3, 4, 0], lead: 'pozytywka', akomp: 'szarp',
      A: ['0 . 2 . 4 . . 7 . . 6 . 4 . . .', '5 . 4 . 2 . . 4 . . . . . . . .', '0 . 2 . 4 . . 7 . . 9 . 7 . . .', '6 . 4 . 2 . 1 . 0 . . . . . . .'], B: ['7 . . 9 . . 7 . 6 . 4 . 6 . . .', '5 . . 7 . . 5 . 4 . . . . . . .', '7 . . 9 . . 11 . 9 . 7 . 6 . . .', '4 . 5 . 4 . 2 . 0 . . . . . . .'],
      b: '0 . . . 4 . . . 0 . . . 4 . 2 .', p: 'x . x . . x . . x . x . . x . .', k: 'x . . . . . x . x . . . . . . .', s: '. . . . x . . . . . . . x . . .', h: 'x . . . x . x . x . . . x . x .' },
    jezioro: { bpm: 108, ton: 57, sk: MAJ, sw: .08, ak: [3, 4, 2, 5, 3, 4, 0, 0], lead: 'pozytywka', akomp: 'szarp',
      A: ['2 . . 4 . . 7 . . . 6 . 4 . . .', '4 . . 2 . . 4 . . . . . . . . .', '2 . . 4 . . 7 . . . 9 . 7 . . .', '4 . . 2 . . 0 . . . . . . . . .'], B: ['7 . 7 . . 7 . 6 . 4 . . 2 . . .', '4 . 4 . . 4 . 2 . 0 . . 2 . . .', '7 . 7 . . 9 . 7 . 4 . . 7 . . .', '4 . . . 2 . . . 4 . . . . . . .'],
      b: '0 . . 0 . . 7 . 0 . . . 4 . 7 .', p: '. . x . . x . . . . x . . x . .', k: 'x . . . x . . . x . . . x . . .', s: '. . . . x . . . . . . . x . . .', h: '. . x . . . x . . . x . . . x .' },
  };
  for (const u of Object.values(UTWORY)) { u.A = u.A.map(L); u.B = u.B.map(L); for (const k of 'bpksh') u[k] = L(u[k]); }
  // układ utworu: kolejne ośmiotakty; m - melodia, p - akompaniament, r - rytm, w - druga melodia oktawę wyżej
  const UKLAD = [{ m: '', p: 1, r: 1 }, { m: 'A', p: 1, r: 2 }, { m: 'B', p: 1, r: 2 }, { m: 'A', p: 1, r: 2, w: 1 }, { m: '', p: 1, r: 1, bas: 0 }, { m: 'B', p: 1, r: 2, w: 1 }, { m: 'A', p: 1, r: 2 }];

  const PLIKI = typeof MUZYKA_PLIKI === 'undefined' ? {} : MUZYKA_PLIKI;
  let c = null, wy = null, filtr = null, echo = null, szum = null, gra = null, krok = 0, kiedy = 0, glos = .6, plik = null, plikId = '', cicho = 1;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const nuta = (u, stop, o = 0) => { const n = u.sk.length, i = ((stop % n) + n) % n; return u.ton + u.sk[i] + 12 * Math.floor(stop / n) + 12 * o; };
  const obw = (t, a, d, v, cel, e = 0) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(cel || filtr); if (e) { const s = c.createGain(); s.gain.value = e; g.connect(s); s.connect(echo); } return g; };
  const osc = (typ, f, t, d, cel, roz = 0) => { const o = c.createOscillator(); o.type = typ; o.frequency.value = f; o.detune.value = roz; o.connect(cel); o.start(t); o.stop(t + d + .05); return o; };
  const INSTR = {
    marimba(n, t, d, v) { const f = hz(n); osc('sine', f, t, .5, obw(t, .003, .42, v * .5, 0, .15)); osc('sine', f * 3.93, t, .12, obw(t, .002, .09, v * .16)); },
    pozytywka(n, t, d, v) { const f = hz(n + 12); osc('sine', f, t, 1.1, obw(t, .003, 1, v * .26, 0, .35)); osc('sine', f * 2.76, t, .5, obw(t, .002, .35, v * .07, 0, .2)); osc('triangle', f / 2, t, .4, obw(t, .004, .3, v * .12)); },
    flet(n, t, d, v) { const f = hz(n + 12), g = obw(t, .035, Math.max(.22, d * 1.15), v * .27, 0, .3), o = osc('triangle', f, t, d * 1.3 + .3, g), l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .006, t + .25); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d * 1.3 + .3); osc('sine', f * 2, t, d + .2, obw(t, .03, Math.max(.15, d * .8), v * .05)); },
    szarp(n, t, d, v) { const f = hz(n), g = obw(t, .003, .3, v * .3, 0, .12), b = c.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = 1.5; b.frequency.setValueAtTime(Math.min(6500, f * 9), t); b.frequency.exponentialRampToValueAtTime(f * 1.6, t + .2); b.connect(g); osc('sawtooth', f, t, .35, b, 4); osc('triangle', f, t, .35, b, -4); },
    bas(n, t, d, v) { const f = hz(n), g = obw(t, .008, d, v * .62); osc('triangle', f, t, d + .05, g); osc('sine', f, t, d + .05, g); },
  };
  const uderz = (f, q0, typ, t, d, v) => { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = szum; b.type = typ; b.frequency.value = f; b.Q.value = q0; s.connect(b); b.connect(obw(t, .001, d, v)); s.start(t, Math.random() * .5, d + .05); };
  const BEBNY = {
    k(t, v, u) { const g = obw(t, .002, u.beb ? .24 : .16, v * .85), o = osc('sine', 130, t, .3, g); o.frequency.setValueAtTime(u.beb ? 170 : 140, t); o.frequency.exponentialRampToValueAtTime(u.beb ? 62 : 48, t + .09); },
    s(t, v, u) { if (u.beb) { const g = obw(t, .002, .16, v * .5), o = osc('sine', 330, t, .2, g); o.frequency.setValueAtTime(380, t); o.frequency.exponentialRampToValueAtTime(210, t + .1); uderz(1800, 1.2, 'bandpass', t, .05, v * .3); } else { uderz(1900, .7, 'bandpass', t, .12, v * .45); osc('triangle', 200, t, .1, obw(t, .001, .07, v * .25)); } },
    h(t, v) { uderz(8200, .8, 'highpass', t, .035, v * .13); },
  };
  function zagraj(u, n, t, sek) {      // jeden krok, czyli szesnastka
    const takt = n / 16 | 0, i = n % 16, cz = UKLAD[(takt / 8 | 0) % UKLAD.length], a = u.ak[takt % 8], tt = t + (i % 4 === 2 ? 0 : i % 2 ? u.sw * sek * .7 : 0) + (i % 4 === 2 ? u.sw * sek : 0), ost = takt % 8 === 7, o = u.nizej ? -1 : 0;
    if (cz.r) { if (u.k[i] === 'x') BEBNY.k(tt, cz.r > 1 ? .62 : .5, u); if (cz.r > 1 && u.s[i] === 'x' || ost && i > 11 && !u.cicho) BEBNY.s(tt, ost && i > 11 ? .4 + (i - 12) * .15 : .8, u); if (u.h[i] === 'x') BEBNY.h(tt, i % 4 ? .7 : 1); if (i === 0 && takt % 8 === 0 && takt && !u.cicho) uderz(5200, .4, 'highpass', tt, .9, .13); }
    if (cz.bas !== 0 && u.b[i] !== '.') INSTR.bas(nuta(u, a + +u.b[i], -2 + (u.ton > 63 ? 0 : 0)) + (u.ton < 59 ? 0 : -0), tt, sek * 2.6, .56);
    if (cz.p && u.p[i] === 'x') for (const s of [0, 2, 4]) INSTR[u.akomp](nuta(u, a + s, (a > 3 ? -1 : 0) + o), tt + s * .004, sek * 2, .34);
    if (cz.m) { const M = u[cz.m][takt % 4], z = M[i]; if (z !== '.') { let d = 1; while (i + d < 16 && M[i + d] === '.' && d < 6) d++; const st = a + +z - (a > 4 ? 7 : 0); INSTR[u.lead](nuta(u, st, 1 + o - (u.lead === 'flet' ? 1 : u.lead === 'pozytywka' ? 1 : 0)), tt, d * sek, i % 4 ? .95 : 1.2); if (cz.w && i % 4 === 0) INSTR.pozytywka(nuta(u, st + 2, o), tt + .01, d * sek, .4); } }
  }
  let odtw = null;      // jeden odtwarzacz na wszystkie utwory, bo telefony ufają temu, który już raz zagrał
  const zle = new Set();      // pliki, których nie udało się wczytać: zamiast nich gra wbudowana melodia
  const puszczaj = (lista, i) => {      // utwory z listy po kolei, w kółko
    const n = lista[i % lista.length], a = plik = odtw = odtw || new Audio(); a.src = 'muzyka/' + encodeURIComponent(n); a.loop = lista.length === 1;
    a.onended = () => { if (plik === a) puszczaj(lista, i + 1); }; a.onerror = () => { zle.add(n); if (plik === a) { plik = null; plikId = ''; } }; api.glosnosc(); if (!document.hidden) a.play().catch(() => {});
  };
  const poziom = () => Snd.muted ? 0 : glos * cicho;
  const api = {
    UTWORY, podlacz(ctx, cel) {
      c = ctx; wy = c.createGain(); wy.gain.value = 0; filtr = c.createBiquadFilter(); filtr.type = 'lowpass'; filtr.frequency.value = 16000; filtr.Q.value = .3; filtr.connect(wy); wy.connect(cel);
      echo = c.createDelay(1); echo.delayTime.value = .27; const f = c.createGain(), b = c.createBiquadFilter(); f.gain.value = .32; b.type = 'lowpass'; b.frequency.value = 2600; echo.connect(b); b.connect(f); f.connect(echo); b.connect(filtr);
      szum = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = szum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; api.glosnosc();
    },
    get glos() { return glos; }, setGlos(v) { glos = v; api.glosnosc(); },
    glosnosc() { const v = poziom(); if (wy) wy.gain.setTargetAtTime(v * .5, c.currentTime, .08); if (plik) plik.volume = Math.min(1, v * .56); },
    // wołane w każdej klatce: pilnuje, co ma grać, i zapowiada nuty z małym wyprzedzeniem
    krok(stan, mapa, zegar) {
      if (!c || c.state !== 'running') return; const id = stan === 'menu' ? 'menu' : mapa, ci = stan === 'pause' || stan === 'end' ? .35 : 1;
      if (ci !== cicho) { cicho = ci; api.glosnosc(); filtr.frequency.setTargetAtTime(ci < 1 ? 900 : 16000, c.currentTime, .12); }
      const lista = [].concat(PLIKI[id] || []).filter(n => n && !zle.has(n)), naz = lista.join('|');
      if (naz !== plikId) { plikId = naz; if (plik) { plik.pause(); plik = null; } if (naz) puszczaj(lista, 0); }
      if (naz) { gra = null; return; }
      if (gra !== id) { gra = id; krok = 0; kiedy = c.currentTime + .12; }
      if (poziom() <= 0) { kiedy = Math.max(kiedy, c.currentTime); return; }
      const u = UTWORY[id] || UTWORY.menu, sek = 60 / (u.bpm * (stan === 'play' && zegar < 30 && zegar > 0 ? 1.12 : 1)) / 4;
      if (kiedy < c.currentTime - .2) kiedy = c.currentTime + .05;
      while (kiedy < c.currentTime + .22) { zagraj(u, krok++, kiedy, sek); kiedy += sek; }
    },
    // do sprawdzania poza grą: cały utwór do bufora
    async probka(id, s) { const o = new OfflineAudioContext(1, 44100 * s, 44100), st = c; api.podlacz(o, o.destination); wy.gain.cancelScheduledValues(0); wy.gain.value = .5; const u = UTWORY[id], sek = 60 / u.bpm / 4; for (let i = 0, t = .05; t < s - 1; i++, t += sek) zagraj(u, i, t, sek); const b = await o.startRendering(); c = st; return b.getChannelData(0); },
  };
  for (const z of ['pointerdown', 'keydown', 'touchend']) document.addEventListener(z, () => { if (plik && plik.paused && !document.hidden) plik.play().catch(() => {}); });
  document.addEventListener('visibilitychange', () => { if (plik) document.hidden ? plik.pause() : plik.play().catch(() => {}); });
  return api;
})();
