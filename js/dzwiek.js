// Wszystkie dźwięki powstają na żywo w Web Audio, bez plików.
const Snd = {
  ctx: null, out: null, buf: null, muted: false, glos: 1, last: {},
  ear: { x: 0, y: 0, z: 0, rx: 1, rz: 0 },

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const c = this.ctx = new AC();
      const comp = c.createDynamicsCompressor();
      this.out = c.createGain();
      this.out.gain.value = this.muted ? 0 : .5 * this.glos;
      this.out.connect(comp); comp.connect(c.destination);
      this.buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      Muz.podlacz(c, comp);
    } catch (e) { this.ctx = null; }
  },
  setMuted(m) { this.muted = m; if (this.out) this.out.gain.value = m ? 0 : .5 * this.glos; Muz.glosnosc(); },
  setGlos(v) { this.glos = v; if (this.out) this.out.gain.value = this.muted ? 0 : .5 * v; },

  // głośność i strona zależnie od miejsca w pokoju
  place(p) {
    if (!p) return { v: 1, pan: 0 };
    const e = this.ear, dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z, d = Math.hypot(dx, dy, dz);
    return { v: 1 / (1 + d * d / 260), pan: d < 1 ? 0 : Math.max(-.8, Math.min(.8, (dx * e.rx + dz * e.rz) / d)) };
  },
  chain(vol, dur, pan, at) {
    const c = this.ctx, g = c.createGain(), t = c.currentTime + at;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + .004);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.out); }
    else g.connect(this.out);
    return g;
  },
  tone(f0, f1, dur, type, vol, pos, at = 0) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;      // w uśpionym odtwarzaczu dźwięki odkładałyby się w pamięci
    const q = this.place(pos); if (q.v * vol < .004) return;
    const o = this.ctx.createOscillator(), t = this.ctx.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    o.connect(this.chain(vol * q.v, dur, q.pan, at)); o.start(t); o.stop(t + dur + .02);
  },
  noise(f, q0, dur, vol, pos, at = 0, type = 'bandpass') {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;      // w uśpionym odtwarzaczu dźwięki odkładałyby się w pamięci
    const q = this.place(pos); if (q.v * vol < .004) return;
    const s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(), t = this.ctx.currentTime + at;
    s.buffer = this.buf; b.type = type; b.frequency.value = f; b.Q.value = q0;
    s.connect(b); b.connect(this.chain(vol * q.v, dur, q.pan, at)); s.start(t, Math.random() * .4, dur + .02);
  },

  // łapanie motyli: miękkie dźwięki, bez fanfar
  machniecie(p) { this.noise(620, .9, .28, .2, p); },
  motyl(p, rz) { const n = { pospolity: [784, 988], rzadki: [784, 988, 1175], bardzo: [784, 988, 1175, 1568], legendarny: [659, 784, 988, 1175, 1568] }[rz] || [784]; n.forEach((f, i) => this.tone(f, f, .5, 'sine', .22, p, i * .13)); },
  sloik(p) { this.tone(1760, 1750, .5, 'sine', .14, p); this.tone(2640, 2630, .35, 'sine', .07, p, .05); this.tone(1320, 1318, .6, 'sine', .12, p, .22); },
  legenda() { [523, 659, 784, 1047].forEach((f, i) => { this.tone(f, f, 1.3, 'sine', .16, null, i * .28); this.tone(f * 2, f * 2, .7, 'sine', .05, null, i * .28 + .04); }); },
  koniecWyprawy() { [523, 659, 784, 659, 1047].forEach((f, i) => this.tone(f, f, .9, 'sine', .2, null, i * .26)); },

  // bieg z farbką: mokre, miękkie dźwięki; częste są ciche, żeby nie męczyły
  pedzel(p, nowe) { const k = nowe ? 1 : .45, f = 170 + Math.random() * 60; this.noise(640 + Math.random() * 180, 2.2, .13, .34 * k, p); this.tone(f * 1.9, f, .09, 'sine', .2 * k, p, .02); this.noise(1500, 1.6, .06, .14 * k, p, .1); },
  psik(p) { this.noise(6400, .5, .32, .075, p); this.noise(3100, .8, .26, .03, p, .02); },
  plusk(p, r) { this.noise(420, .7, .2 + r * .09, .32 + r * .1, p); this.tone(330 - r * 40, 85, .2 + r * .05, 'sine', .3, p); for (let i = 0; i < 2 + r * 2; i++) { const f = 520 + Math.random() * 700; this.tone(f, f * 1.5, .05, 'sine', .08, p, .14 + Math.random() * .28); } },
  chlap(p) { this.noise(900, .8, .16, .42, p); this.tone(480, 170, .13, 'sine', .28, p); this.tone(700, 1050, .05, 'sine', .1, p, .12); },
  bulgot(p) { [0, .1, .19, .31].forEach((a, i) => { const f = 250 - i * 34; this.tone(f, f * 1.9, .09, 'sine', .27, p, a); }); this.noise(300, 1.2, .3, .14, p); },
  pelny(p) { this.tone(420, 640, .1, 'sine', .16, p); this.tone(640, 860, .1, 'sine', .13, p, .09); },
  finalChlust() { [523, 659, 784].forEach((f, i) => this.tone(f, f, .13, 'triangle', .3, null, i * .1)); this.tone(1047, 1047, .4, 'triangle', .32, null, .32); this.noise(500, .7, .5, .3, null, .3); },
  koniecFarbki() { this.tone(988, 988, .5, 'triangle', .32); this.noise(700, .8, .35, .25, null, .02); },
  pasek(k) { const f = 330 * 2 ** (k * 1.5); this.tone(f, f * 1.02, .07, 'triangle', .16); },
  // ostrzeżenia przed losową akcją: gwizdek, szum radia, syrena
  // porządek w pokoju: szelest przy podnoszeniu, kłapnięcie pokrywy z dzwonkiem przy dobrym koszu i śmieszne „ptfu” złego kosza
  smiec(p) { this.noise(2200, 1.1, .12, .16, p); this.tone(520, 700, .07, 'sine', .12, p, .03); },
  koszDobry(p) { this.noise(260, 1.4, .08, .3, p); this.tone(160, 110, .09, 'sine', .3, p); [784, 1047].forEach((f, i) => this.tone(f, f, .22, 'triangle', .16, p, .08 + i * .09)); },
  wyplul(p) { this.noise(900, .6, .14, .26, p, .12); this.tone(300, 90, .16, 'square', .09, p, .12); this.tone(180, 520, .22, 'sine', .22, p, .3); this.tone(520, 380, .14, 'sine', .14, p, .5); },
  paczka(p) { this.tone(300, 420, .07, 'triangle', .32, p); this.tone(620, 900, .1, 'triangle', .22, p, .06); this.noise(1500, .8, .07, .2, p); },
  paczkaSpada(p) { this.tone(360, 120, .14, 'triangle', .4, p); this.noise(700, .7, .12, .35, p, .05); },
  doreczona(p, pr) { this.tone(1568, 1560, .3, 'sine', .26, p); this.tone(1175, 1170, .4, 'sine', .24, p, .12); if (pr) [784, 988, 1318, 1568].forEach((f, i) => this.tone(f, f, .16, 'triangle', .3, p, .24 + i * .07)); },
  dzwonekPoczty(p) { for (const a of [0, .09, .18, .42, .51, .6]) this.tone(1976, 1970, .12, 'sine', .2, p, a); },
  gwizdek() { for (const [a, d] of [[0, .16], [.24, .55]]) for (let t = 0; t < d; t += .045) { this.tone(2350, 2500, .05, 'sine', .3, null, a + t); this.tone(2480, 2360, .05, 'triangle', .12, null, a + t + .02); } this.noise(3400, 2, .5, .12, null, .24); },
  radio() { this.noise(1800, .6, .5, .5, null); this.noise(3200, 1.5, .35, .3, null, .4); [880, 1175, 880].forEach((f, i) => this.tone(f, f, .11, 'square', .13, null, .8 + i * .15)); this.noise(1600, .7, .4, .4, null, 1.3); },
  syrena() { for (let i = 0; i < 3; i++) { this.tone(420, 860, .5, 'sawtooth', .13, null, i * 1); this.tone(860, 420, .5, 'sawtooth', .13, null, i * 1 + .5); this.tone(424, 868, .5, 'triangle', .16, null, i * 1); } },
  ulewa() { this.noise(2600, .4, .9, .2, null); this.noise(700, .5, .9, .14, null, .1); },
  wiatr() { this.noise(520, .8, .9, .13, null); this.noise(1500, 1.4, .8, .04, null, .15); },
  chlup(p) { this.noise(900, .9, .14, .35, p); this.tone(260, 140, .1, 'sine', .2, p); },
  wentylator(p) { this.noise(260, .8, .5, .5, p); this.noise(900, .6, .45, .16, p, .1); },
  swist(p) { this.tone(1900, 600, .75, 'sine', .22, p); },
  pradOff() { this.tone(420, 40, 1.3, 'sawtooth', .22, null); this.noise(300, .7, .4, .5, null); }, pradOn() { this.tone(60, 520, .7, 'sawtooth', .14, null); [523, 784].forEach((f, i) => this.tone(f, f, .16, 'triangle', .3, null, .6 + i * .1)); },
  smoke(p) { this.noise(700, .5, .7, .5, p); this.noise(2400, .7, .35, .2, p, .05); },
  freed(p) { [392, 523, 659, 1047].forEach((f, i) => this.tone(f, f * 1.03, .13, 'triangle', .3, p, i * .06)); this.noise(2600, 1, .2, .25, p); },
  shield(p) { this.tone(1400, 900, .16, 'sine', .3, p); this.tone(2100, 1500, .12, 'triangle', .14, p, .03); },
  boing2(p) { this.tone(240, 460, .12, 'sine', .22, p); },
  tangle(p, mine) { this.tone(520, 300, .1, 'triangle', mine ? .42 : .24, p); this.tone(300, 560, .12, 'sine', mine ? .35 : .2, p, .07); },
  wrapped(p) { [523, 659, 784, 659, 880].forEach((f, i) => this.tone(f, f * 1.04, .11, 'triangle', .26, p, i * .07)); this.noise(1500, 1.2, .25, .2, p); [0, .1, .2].forEach(a => this.tone(1100, 1450, .07, 'sine', .14, p, .5 + a)); },
  shot(id, p) {
    if (SIECI.some(w => w.id === id)) { const k = { lasso: 700, klebki: 1100, odbijanka: 520, strzala: 900, wielka: 260, sieciomiot: 420 }[id]; this.noise(k * 2, 1.1, id === 'wielka' ? .3 : .13, .3, p); this.tone(k * .5, k, id === 'klebki' ? .06 : .14, 'sine', .3, p); return; }
    const r = 1 + Math.random() * .06;
    if (id === 'rkm') { this.tone(900 * r, 150, .11, 'sawtooth', .26, p); this.tone(1900 * r, 500, .06, 'square', .1, p); this.noise(700, .8, .07, .2, p); return; }
    if (id === 'pistolet') this.tone(1500 * r, 260, .16, 'square', .22, p);
    else if (id === 'pm') this.tone(2100 * r, 620, .075, 'square', .17, p);
    else if (id === 'ar') { this.tone(1250 * r, 210, .13, 'sawtooth', .24, p); this.tone(2500 * r, 700, .06, 'square', .08, p); }
    else if (id === 'sniperka') { this.tone(3200 * r, 90, .55, 'sawtooth', .34, p); this.tone(800, 60, .7, 'sine', .3, p); }
    else { for (let i = 0; i < 4; i++) this.tone((900 + i * 330) * r, 120, .22, 'square', .1, p, i * .008); this.noise(900, .7, .16, .3, p); }
  },
  hit(p, mine) { this.tone(1150, 1900, .09, 'triangle', mine ? .5 : .3, p); this.tone(1750, 2600, .1, 'sine', mine ? .35 : .2, p, .05); },
  hurt() { this.tone(420, 180, .16, 'triangle', .4); },
  tag(p) { [1320, 990, 740, 495].forEach((f, i) => this.tone(f, f * .96, .13, 'square', .16, p, i * .08)); },
  scored() { [784, 988, 1318].forEach((f, i) => this.tone(f, f, .16, 'triangle', .35, null, i * .07)); },
  glass(p) { this.noise(5200, .6, .4, .7, p); for (let i = 0; i < 9; i++) { const f = 2200 + Math.random() * 4200; this.tone(f, f * .97, .25, 'sine', .14, p, Math.random() * .35); } },
  // lampa: trzask żarówki, tłuczone szkło i odłamki dzwoniące o podłogę
  lampa(p) {
    this.noise(3200, .5, .07, .9, p); this.tone(1900, 240, .06, 'square', .18, p); this.noise(6200, .7, .32, .7, p, .015); this.noise(8800, 1.4, .5, .3, p, .05);
    for (let i = 0; i < 16; i++) { const a = i < 8 ? Math.random() * .16 : .28 + Math.random() * .75, f = 2600 + Math.random() * 5200, v = i < 8 ? .15 : .1 * (1.3 - a); this.tone(f, f * .985, .07 + Math.random() * .2, 'sine', v, p, a); this.tone(f * 1.51, f * 1.49, .06, 'sine', v * .5, p, a); }
  },
  crack(p) { this.noise(6000, 3, .07, .4, p); this.tone(3800, 3300, .08, 'sine', .15, p); },
  plastic(p) { this.tone(700 + Math.random() * 500, 300, .04, 'triangle', .14, p); },
  wood(p) { this.tone(330 + Math.random() * 120, 180, .08, 'triangle', .35, p); },
  pop(p) { this.noise(1400, .5, .1, .8, p); this.tone(600, 90, .1, 'sine', .5, p); },
  boing(p) { this.tone(140, 520, .28, 'sine', .55, p); this.tone(210, 700, .2, 'triangle', .2, p, .05); },
  jump(p) { this.tone(260, 480, .1, 'sine', .16, p); },
  land(p) { this.tone(190, 90, .08, 'triangle', .3, p); },
  step(p) { this.tone(420 + Math.random() * 90, 260, .03, 'triangle', .07, p); },
  grab(p) { this.tone(240 + Math.random() * 80, 330, .05, 'triangle', .12, p); },
  reload(p) { this.tone(500, 380, .05, 'square', .09, p); this.tone(380, 1400, .35, 'sine', .13, p, .1); },
  ready() { this.tone(1400, 1800, .07, 'square', .08); },
  empty() { this.tone(240, 200, .05, 'square', .12); },
  power(p) { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, .15, 'triangle', .35, p, i * .06)); },
  toot(p) { [0, .28].forEach(a => { this.tone(622, 616, .22, 'square', .15, p, a); this.tone(784, 778, .22, 'square', .15, p, a); }); },
  note(i, p) { const f = [523, 587, 659, 698, 784, 880, 988, 1047][i % 8]; this.tone(f, f, .7, 'sine', .5, p); this.tone(f * 4, f * 4, .15, 'sine', .15, p); },
  click(p) { this.tone(1100, 700, .04, 'square', .2, p); },
  splash(p) { this.noise(500, .8, .35, .6, p); this.tone(320, 90, .3, 'sine', .4, p); },
  blub(p) { const f = 170 + Math.random() * 120; this.tone(f, f * 2.1, .1, 'sine', .3, p); this.tone(f * 1.3, f * 2.6, .08, 'sine', .2, p, .09); },
  sizzle(p) { this.noise(4200, .7, .35, .4, p); },
  boom(p) { this.noise(160, .7, .6, 1.4, p, 0, 'lowpass'); this.tone(120, 38, .5, 'sine', .7, p); },
  rumble() { for (let i = 0; i < 5; i++) this.noise(90 + i * 14, .6, .9, .9, null, i * .4, 'lowpass'); this.tone(55, 34, 2.4, 'sine', .4, null); },
  alarm(p) { for (let i = 0; i < 4; i++) { this.tone(740, 735, .16, 'square', .13, p, i * .5); this.tone(554, 550, .16, 'square', .13, p, i * .5 + .22); } },
  quack(p) { [0, .16].forEach(a => { this.tone(720, 380, .12, 'sawtooth', .22, p, a); this.noise(1100, 3, .1, .25, p, a); }); },
  zip(p) { this.noise(2600, 5, .16, .22, p); this.tone(900, 980, .14, 'triangle', .06, p); },
  linaStrzal(p) { this.noise(1700, 1.2, .14, .5, p); this.tone(380, 1500, .13, 'triangle', .22, p); },
  linaHak(p) { this.tone(1500, 900, .05, 'square', .2, p); this.tone(2300, 2200, .16, 'triangle', .2, p, .02); },
  linaKoniec(p) { this.noise(1000, 1.2, .22, .3, p); this.tone(300, 780, .2, 'sine', .3, p); },
  roll(p) { this.noise(420, .8, .22, .35, p); this.tone(210, 110, .16, 'triangle', .25, p, .08); },
  drone(p) { this.tone(196, 204, .17, 'sawtooth', .05, p); this.tone(392, 410, .17, 'triangle', .07, p); },
  slide(p) { this.noise(900, .7, .5, .3, p); this.noise(340, .9, .4, .25, p, .06); },
  spadochron(p) { this.noise(420, .7, .16, .7, p); this.noise(1500, .8, .3, .35, p, .07); [.2, .32, .45].forEach(a => this.noise(800, 1.1, .09, .16, p, a)); },
  whoosh(p) { this.noise(900, 1.4, .24, .16, p); },
  gong(p) { [196, 293, 415, 554].forEach((f, i) => this.tone(f, f * .99, 1.6 - i * .25, 'sine', .4 / (i + 1), p)); },
  kasa(p) { [1568, 2093].forEach((f, i) => this.tone(f, f, .4, 'triangle', .35, p, .08 + i * .09)); this.noise(3000, 1, .08, .4, p); },
  jack(p) { [523, 659, 784, 659, 1047].forEach((f, i) => this.tone(f, f, .12, 'triangle', .3, p, .1 + i * .09)); this.boing(p); },
  end(win) { (win ? [523, 659, 784, 1047, 784, 1047] : [523, 494, 440, 392]).forEach((f, i) => this.tone(f, f, .3, 'triangle', .4, null, i * .15)); },
};
