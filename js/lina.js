// Lina z hakiem (klawisz Ctrl albo X): zaczepia się o przedmiot, przyciąga żołnierzyka i na koniec lekko wyrzuca go w górę.

const LINA = {
  od: 4, do: 36,               // najbliższy i najdalszy cel w metrach
  hak: 95, ciag: 27, zryw: 85, // prędkość haka, najwyższa prędkość wciągania i jak szybko do niej dochodzi
  wyrzut: 8.5, ped: .32,       // wyrzut w górę na końcu i część pędu, która zostaje
  koszt: .5, czeka: 2, odnowa: 10,   // mana: jedno użycie to połowa, po 2 s zaczyna wracać, od 0 do 100% w 10 s
  najdluzej: 2.6,              // po tylu sekundach wciągania puszcza sama
};

const Lina = (() => {
  const N = 18, M = 5, o = V3(), k = V3(), reka = V3(), p = V3(), t = V3(), bok = V3(), gora = V3(), OS = V3(0, 0, -1);
  let sznur, poz, hak, wraca = null, H;

  function build(h) {      // h: funkcje z gra.js
    H = h;
    const g = new THREE.BufferGeometry(), idx = [], kol = new Float32Array(N * M * 3), c = new THREE.Color(); poz = new Float32Array(N * M * 3);
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { c.set(i % 2 ? '#ffffff' : '#ffb52e').toArray(kol, (i * M + j) * 3); if (i < N - 1) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); } }
    g.setAttribute('position', new THREE.BufferAttribute(poz, 3)); g.setAttribute('color', new THREE.BufferAttribute(kol, 3)); g.setIndex(idx);
    sznur = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); sznur.frustumCulled = false; sznur.visible = false; scene.add(sznur);
    const m = new Merge(); m.add(limb([0, 0, .5], [0, 0, -.12], .06), '#39405a'); m.add(G.sph, '#ffd23f', xf(0, 0, .5, 0, 0, 0, .11, .11, .11));      // czubek haka patrzy w -z
    for (let i = 0; i < 3; i++) { const a = i * 2.094, x = Math.cos(a), y = Math.sin(a), q = (r, z) => [x * r, y * r, z]; m.add(limb([0, 0, -.1], q(.24, -.16), .055), '#ff8a1f'); m.add(limb(q(.24, -.16), q(.34, .04), .055), '#ff8a1f'); m.add(limb(q(.34, .04), q(.3, .2), .04), '#ffd23f'); }
    hak = m.mesh(mat({ vertexColors: true, roughness: .3 }, .9)); hak.visible = false; scene.add(hak);
  }

  // Co jest pod celownikiem: { p, col, d } albo { nie: powód }
  function cel(s, z, w) {
    o.set(s.p.x, s.p.y + 1.4, s.p.z); k.copy(w); const start = Math.max(0, p.subVectors(o, z).dot(k)); p.copy(z).addScaledVector(k, start);
    let q = rayWorld(p, k, 170); if (q.col && (q.col.balloon || q.col.zar)) q = rayWorld(p, k, 170, true); if (!q.col) return { nie: 'pusto' };
    // kamera widzi trochę więcej niż postać, więc drugi promień idzie od żołnierzyka
    t.copy(p).addScaledVector(k, q.t); k.subVectors(t, o); let d = k.length(); if (d < .01) return { nie: 'blisko' }; k.multiplyScalar(1 / d); const r = rayWorld(o, k, d + .3); if (r.col && !r.col.balloon && r.t < d) { d = r.t; q = r; t.copy(o).addScaledVector(k, d); }
    if (d > LINA.do) return { nie: 'daleko' }; if (d < LINA.od) return { nie: 'blisko' };
    if ((q.col.floor || World.terrain && q.col === World.terrain.col) && t.y < s.p.y + 1) return { nie: 'ziemia' };
    if (Math.abs(t.x) > 61 || t.z > 46 || t.z < -56 || Ratunek.bariera(o, k, d) < d) return { nie: 'granica' };
    for (const c of cols) if (c.on && c.noRay && !c.floor && !c.ghost) { const u = rayCol(c, o, k, d); if (u >= 0 && u < d - 1.3) return { nie: 'granica' }; }
    return { p: t.clone(), col: q.col, d };
  }
  const POWOD = { pusto: 'Za daleko dla liny', daleko: 'Za daleko dla liny', blisko: 'Za blisko dla liny', ziemia: 'Zaczep linę o jakiś przedmiot', granica: 'Tam lina nie sięga' };
  const moze = s => s.alive && !s.tied && !s.lezy && !s.niesie && !s.lina && s.mana >= LINA.koszt - .001;

  function strzel(s, z, w, mow) {
    if (!s.alive || s.tied || s.lezy || s.lina) return false;
    if (s.niesie) { mow('Najpierw odnieś kolegę'); return false; }
    if (!moze(s)) { Snd.empty(); mow('Mana się jeszcze ładuje'); return false; }
    const c = cel(s, z, w); if (c.nie) { Snd.empty(); mow(POWOD[c.nie]); return false; }
    s.mana = Math.max(0, s.mana - LINA.koszt); s.manaT = LINA.czeka; if (s.chute) H.spadochron(s, false);
    s.lina = { p: c.p, col: c.col, x: c.p.x - c.col.x, y: c.p.y - c.col.y, z: c.p.z - c.col.z, rusza: !c.col.floor, d: c.d, leci: 0, ciag: false, v: 0, t: 0, stoi: 0, n: 0, skok: !!s.jump }; wraca = null; Snd.linaStrzal(s.p); return true;
  }
  function pusc(s) { const l = s.lina; if (!l) return; s.lina = null; wraca = { s, p: l.p.clone(), k: 1 }; }

  // jeden krok ruchu, gdy lina ciągnie; zwraca true, jeśli zwykły ruch ma się nie liczyć
  function ruch(s, dt) {
    const l = s.lina; if (!l) return false;
    if (l.rusza) { if (!l.col.on) { pusc(s); return false; } l.p.set(l.col.x + l.x, l.col.y + l.y, l.col.z + l.z); }
    if (!l.ciag) {
      l.leci += LINA.hak * dt; l.skok = !!s.jump; if (l.leci < l.d) return false;
      l.ciag = true; Snd.linaHak(l.p); burst(l.p, ['#ffd23f', '#ffffff', '#ff8a1f'], 9, 3.5, .13, .5); if (s.zip || s.swing) s.zip = s.swing = null; s.flip = null; s.roll = s.unA = 0; s.slide = s.want = 0;
    }
    s.wasGround = false; s.climbing = s.canClimb = s.swim = s.crouch = false; s.h = 1.8; l.t += dt; l.v = Math.min(LINA.ciag, l.v + LINA.zryw * dt); if ((l.n -= dt) <= 0) { l.n = .11; Snd.zip(s.p); }
    let koniec = false, bylo = Math.hypot(l.p.x - s.p.x, l.p.y - s.p.y - 1, l.p.z - s.p.z); const przed = bylo;
    for (let i = 0; i < 2 && !koniec; i++) {
      k.set(l.p.x - s.p.x, l.p.y - s.p.y - 1, l.p.z - s.p.z); const d = k.length(); if (d < 1.25) { koniec = true; break; } k.multiplyScalar(1 / d); s.v.copy(k).multiplyScalar(l.v); if (l.stoi > 0 && d > 2.2) s.v.y = Math.max(s.v.y, 13);      // zahaczył o coś po drodze: wciąga go górą
      s.ground = s.wall = null; const h = Math.min(dt / 2, d / l.v); s.oy = s.p.y; s.p.addScaledVector(s.v, h); collide(s, H.touchCol); collide(s, H.touchCol);
      s.p.x = clamp(s.p.x, -59.5, 59.5); s.p.z = clamp(s.p.z, -54, 44.5);
    }
    bylo = Math.hypot(l.p.x - s.p.x, l.p.y - s.p.y - 1, l.p.z - s.p.z); l.stoi = przed - bylo < l.v * dt * .25 ? l.stoi + dt : Math.max(0, l.stoi - dt * .5);
    const skok = s.jump && !l.skok; if (!s.jump) l.skok = false;
    if (koniec || l.stoi > (bylo < 2.2 ? .05 : .28) || l.t > LINA.najdluzej || skok) wyrzuc(s, l);
    s.ground = null; s.topY = s.p.y; s.ax = s.p.x; s.az = s.p.z; return true;
  }
  // pęd z wciągania zostaje w części, a reszta zamienia się w lekki wyrzut w górę
  function wyrzuc(s, l) {
    k.set(l.p.x - s.p.x, l.p.y - s.p.y - 1, l.p.z - s.p.z); const d = k.length(); if (d > .05) k.multiplyScalar(1 / d); else k.set(0, 1, 0); const v = l.v * LINA.ped;
    s.v.set(k.x * v, Math.min(12, LINA.wyrzut + Math.max(0, k.y) * v * .4), k.z * v); s.jumped = true; s.rcd = .5; pusc(s); Snd.linaKoniec(s.p); burst(s.p, ['#ffffff', '#e8dcc0'], 6, 2.6, .12, .45); H.trick(s, s.v.y);
  }

  function krok(dt, S) {
    for (const s of S) {
      if (s.lina && (!s.alive || s.tied || s.lezy)) pusc(s);
      if (s.mana === undefined) s.mana = 1; if (s.manaT > 0) s.manaT -= dt; else if (s.mana < 1) s.mana = Math.min(1, s.mana + dt / LINA.odnowa);
    }
    if (wraca && (wraca.k -= dt * 4.5) <= 0) wraca = null;
  }
  function czysc(s) { s.lina = null; s.mana = 1; s.manaT = 0; if (wraca && wraca.s === s) wraca = null; }

  // rysowanie sznura od ręki do haka; w locie faluje, przy ciągnięciu jest napięty
  function rysuj(S, time) {
    const s = S.find(s => s.lina) || wraca && wraca.s, l = s && s.lina; sznur.visible = hak.visible = !!s; if (!s) return;
    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw); reka.set(s.p.x - cy * .22 - sy * .5, s.p.y + 1.28, s.p.z + sy * .22 - cy * .5);
    if (l) { t.copy(l.p); if (!l.ciag) t.lerp(reka, 1 - Math.min(1, l.leci / l.d)); } else t.copy(reka).lerp(wraca.p, wraca.k * wraca.k);
    k.subVectors(t, reka); const L = Math.max(.01, k.length()); k.multiplyScalar(1 / L); hak.position.copy(t).addScaledVector(k, -.12); hak.quaternion.setFromUnitVectors(OS, k);
    bok.set(-k.z, 0, k.x); if (bok.lengthSq() < 1e-4) bok.set(1, 0, 0); bok.normalize(); gora.crossVectors(bok, k); const fala = l && l.ciag ? .05 * Math.max(0, 1 - l.t * 5) : .3;
    for (let i = 0; i < N; i++) { const u = i / (N - 1), f = Math.sin(u * Math.PI) * fala, a = u * 13 - time * 38, x = Math.sin(a) * f, y = Math.cos(a) * f; p.copy(reka).lerp(t, u).addScaledVector(bok, x).addScaledVector(gora, y).addScaledVector(k, u > .99 ? -.55 : 0);
      for (let j = 0; j < M; j++) { const b = j / M * 6.2832, c = Math.cos(b) * .045, e = Math.sin(b) * .045, n = (i * M + j) * 3; poz[n] = p.x + bok.x * c + gora.x * e; poz[n + 1] = p.y + gora.y * e; poz[n + 2] = p.z + bok.z * c + gora.z * e; } }
    sznur.geometry.attributes.position.needsUpdate = true; sznur.material.color.setScalar(lerp(1, .55, night));
  }
  return { build, cel, moze, strzel, ruch, krok, czysc, rysuj };
})();
