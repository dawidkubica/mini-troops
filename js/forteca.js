// Ósma mapa: „Forteca w Piaskownicy” (Toybox Dust). Trzy drogi między bazami: przez piaskownicę, przez kartonowy zamek i wzdłuż klocków z dominem.
// Arena 64 x 64 stoi na drewnianym blacie w pokoju. Bazy są w przeciwnych narożnikach, a cała mapa odbija się wzdłuż przekątnej: (x, z) zamienia się w (-z, -x).
// Dzięki temu obie drużyny mają dokładnie takie same odległości, choć każda flanka wygląda inaczej.

const FORTECA = { id: 'forteca', name: 'Forteca w Piaskownicy', opis: 'Zamek z kartonu i mosty z linijek', light: .8,
  blat: .75, bok: 32, piasek: 9, wieza: 3.2,      // wysokość blatu nad podłogą pokoju, połowa boku areny, połowa boku piaskownicy, wysokość stosu książek
  base: [[[-29.5, -23.5], [-23.5, -29.5], [-30, -30], [-26.5, -23], [-23, -26.5]], [[23.5, 29.5], [29.5, 23.5], [30, 30], [23, 26.5], [26.5, 23]]],
  spawns: [[-29.5, -23.5], [29.5, 23.5], [-24, -29.5], [24, 29.5], [-29.5, 14], [-14, 29.5], [14, -29.5], [29.5, -14], [-22, -6], [6, 22], [-9, -29], [29, 9], [-15.5, 9], [-9, 15.5]],
  flagSpots: [[-27, -27], [27, 27]],                       // bazy: flaga, lizak i stacja
  cakeIngredientSpots: [[28.6, -28.6], [-12.6, 12.6]],     // piekarniki, oba tak samo daleko od każdej bazy
  dropZones: [[-6.4, 6.4], [6.4, -6.4], [-4, 7.2], [-7.2, 4], [7.2, -4], [4, -7.2], [-8.15, -8.15, 1], [8.15, 8.15, 1]],      // zrzut broni: piaskownica i (z jedynką) mosty
  puddleZones: [[-6, 6, 2.2], [6, -6, 2.2], [-5.6, -4.6, 1.9], [4.6, 5.6, 1.9], [0, -6.6, 1.6], [6.6, 0, 1.6], [-15.4, 8.6, 1.6], [-8.6, 15.4, 1.6], [8.6, -15, 1.7], [15, -8.6, 1.7], [-28.8, -13, 2.4], [13, 28.8, 2.4], [-12, -28.8, 2.4], [28.8, 12, 2.4], [-22, 9, 2], [-9, 22, 2]] };      // kałuże w czasie ulewy: x, z, promień

// skleja pudełka z teksturą w jedną siatkę; tekstura ma wszędzie tę samą skalę, a kolor wierzchołków ją barwi
class Zlep {
  constructor(skala) { this.k = skala; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  dodaj(g, kolor, m, uv) {
    const P = g.attributes.position, N = g.attributes.normal, T = uv || g.attributes.uv, b = this.p.length / 3; _c.set(kolor); _m3.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, i).applyMatrix3(_m3).normalize(); this.n.push(_v.x, _v.y, _v.z); this.u.push(T.getX(i), T.getY(i)); this.c.push(_c.r, _c.g, _c.b); }
    for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); return this;
  }
  // słoje biegną wzdłuż najdłuższego boku
  box(w, h, d, kolor, m) {
    const g = new THREE.BoxGeometry(w, h, d), U = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], a = srnd(1), b = srnd(1);
    for (let i = 0; i < U.count; i++) { const [p, q] = s[i >> 2], x = U.getX(i) * p / this.k + a, y = U.getY(i) * q / this.k + b; p >= q ? U.setXY(i, x, y) : U.setXY(i, y, x); } return this.dodaj(g, kolor, m);
  }
  siatka(material) { const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(this.i); const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; root.add(m); return m; }
}

// tekstura razem z wypukłościami rysowana tym samym przepisem
const obie = (w, h, draw) => { const map = tex(w, h, c => draw(c, false), true), bumpMap = tex(w, h, c => draw(c, true), true); bumpMap.colorSpace = THREE.NoColorSpace; return { map, bumpMap }; };
// malowane drewno: słoje z tekstury, kolor z wierzchołków
let drewnoM_ = null;
function drewnianyMat() {
  if (drewnoM_) return drewnoM_;
  const drewnoT = obie(512, 512, (c, b) => { c.fillStyle = b ? '#aaa' : '#fff'; c.fillRect(0, 0, 512, 512); const z = seed; seed = 91; for (let i = 0; i < 90; i++) { const y = srnd(512), a = srnd(2, 9), v = srnd(.05, .3); c.strokeStyle = b ? `rgba(40,40,40,${v})` : `rgba(150,88,36,${v})`; c.lineWidth = srnd(1, 4); for (const o of [-512, 0, 512]) { c.beginPath(); for (let x = 0; x <= 512; x += 16) c.lineTo(x, y + o + Math.sin(x / 512 * 6.2832) * a + Math.sin(x / 512 * 12.566 + i) * a * .4); c.stroke(); } } for (let i = 0; i < 3; i++) { const x = srnd(60, 450), y = srnd(60, 450); for (let r = 14; r > 2; r -= 3) { c.strokeStyle = b ? 'rgba(30,30,30,.4)' : 'rgba(130,70,26,.35)'; c.beginPath(); c.ellipse(x, y, r * 1.9, r, 0, 0, 7); c.stroke(); } } seed = z; });
  return drewnoM_ = mat({ ...drewnoT, bumpScale: 1.2, roughness: .62, vertexColors: true }, .5);
}
function drabinka(dr, x, Y, z, h, a) { const C = Math.cos(a), s = Math.sin(a); for (const e of [-.62, .62]) dr.box(.18, h + .4, .18, '#f3cd9c', xf(x + e * C, Y + h / 2 + .2, z - e * s, 0, a)); for (let y = .45; y < h; y += .55) dr.box(1.2, .14, .14, '#f3cd9c', xf(x, Y + y, z, 0, a)); colBox(x, Y + h / 2, z, 1.4, h, .24, a, { ladder: true, nav: false }); }

// pokój dziecięcy z oknem wokół mapy, która stoi na podłodze; kostki do gry i szklane kulki leżą tam, gdzie wskaże mapa
function pokojZabaw(dr, kostki, kulki, o = {}) {
  const N = Math.PI / 2, W = '#fffaf0', P = () => deco.plastic;
  const X = 84, Z0 = -62, Z1 = 74, HP = 64, dl = Z1 - Z0;
  const pod = tex(1024, 1024, (c, w) => { const t = o.pod || ['#c98f58', '#bf8450', '#d29a64', '#c48a55']; for (let r = 0; r < 8; r++) for (let k = -1; k < 3; k++) { const x = k * 512 + r % 2 * 256, y = r * 128; c.fillStyle = t[(r * 3 + k + 4) % 4]; c.fillRect(x, y, 512, 128); c.strokeStyle = 'rgba(110,62,24,.25)'; c.lineWidth = 2; for (let q = 0; q < 6; q++) { const v = y + 12 + q * 20; c.beginPath(); c.moveTo(x + 6, v); c.bezierCurveTo(x + 170, v + srnd(-10, 10), x + 330, v + srnd(-10, 10), x + 506, v); c.stroke(); } c.strokeStyle = 'rgba(84,44,16,.6)'; c.lineWidth = 3; c.strokeRect(x, y, 512, 128); } }, true);
  sheet(X * 2, dl, pod, { roughness: .5 }, 0, 0, (Z0 + Z1) / 2, -N, 0, 44);
  const tap = tex(512, 512, (c, w) => { if (o.tap) { c.fillStyle = o.tap; c.fillRect(0, 0, w, w); return; } c.fillStyle = '#bfe0ea'; c.fillRect(0, 0, w, w); c.fillStyle = '#c9e7ef'; for (let i = 0; i < 4; i++) c.fillRect(i * 128, 0, 64, w); c.fillStyle = '#fff'; cloud(c, 130, 130, 30); cloud(c, 390, 380, 36); c.fillStyle = '#ffe9a0'; star(c, 380, 120, 18); star(c, 120, 380, 15); }, true), sc = mat({ map: tap, roughness: .95 }, .8);
  sheet(dl, HP, sc, 0, -X, HP / 2, (Z0 + Z1) / 2, 0, N, 26); sheet(dl, HP, sc, 0, X, HP / 2, (Z0 + Z1) / 2, 0, -N, 26); sheet(X * 2, HP, sc, 0, 0, HP / 2, Z1, 0, Math.PI, 26);
  const o0 = -30, o1 = 42, y0 = 15, y1 = 50; for (const [a, b, c, d] of [[-X, o0, 0, HP], [o1, X, 0, HP], [o0, o1, 0, y0], [o0, o1, y1, HP]]) sheet(b - a, d - c, sc, 0, (a + b) / 2, (c + d) / 2, Z0, 0, 0, 26, a, c);
  sheet(X * 2, dl, mat({ color: '#fffaf0', roughness: 1 }, .9), 0, 0, HP, (Z0 + Z1) / 2, N);
  for (const [x, z, a] of [[-X + .4, 6, N], [X - .4, 6, N], [0, Z1 - .4, 0], [0, Z0 + .4, 0]]) deco.matte.add(G.box, '#ffffff', xf(x, 1.8, z, 0, a, 0, a ? dl : X * 2, 3.6, .8));
  const w = { climb: false, nav: false, wallpaper: true }; colBox(-X - 1, 32, 6, 2, 64, dl, 0, w); colBox(X + 1, 32, 6, 2, 64, dl, 0, w); colBox(0, 32, Z1 + 1, X * 2, 64, 2, 0, w); colBox(0, y0 / 2, Z0 - 1, X * 2, y0, 2, 0, w);
  // okno i widok za nim
  for (const x of [o0, (o0 + o1) / 2, o1]) P().add(rbox(2.2, y1 - y0, 1.8, .3), W, xf(x, (y0 + y1) / 2, Z0 + .3)); for (const y of [y0, (y0 + y1) / 2 + 4, y1]) P().add(rbox(o1 - o0 + 2, 2, 1.8, .3), W, xf((o0 + o1) / 2, y, Z0 + .3)); P().add(rbox(o1 - o0 + 8, 1.4, 6, .4), W, xf((o0 + o1) / 2, y0 - 1.2, Z0 + 2.6));
  const sk = tex(1024, 768, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#6fc6ff'); q.addColorStop(.6, '#dff5ff'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; cloud(c, 230, 150, 50); cloud(c, 700, 220, 44); for (let i = 0; i < 260; i++) { const x = srnd(w), y = 330 + Math.abs(srnd(-1, 1)) * 330 + Math.sin(x / 130) * 50; c.fillStyle = ['rgba(120,196,92,.8)', 'rgba(160,220,120,.8)', 'rgba(92,170,80,.8)', 'rgba(196,236,150,.7)'][i % 4]; c.beginPath(); c.arc(x, y, srnd(24, 64), 0, 7); c.fill(); } });
  World.sky = new THREE.Mesh(new THREE.PlaneGeometry(150, 100), new THREE.MeshBasicMaterial({ map: sk })); World.sky.position.set(6, 34, Z0 - 30); root.add(World.sky);
  // zabawki poza areną: szafka, miś, puzzle piankowe, kostki i szklane kulki
  dr.box(34, 1.6, 15, '#e8bd88', xf(58, 24, 62)); for (const x of [42, 74]) dr.box(1.8, 23, 15, '#e8bd88', xf(x, 11.7, 62)); for (const [x, k] of [[50.5, '#f3ead8'], [65.8, '#ffd7e4']]) { deco.fuzzy.add(rbox(14, 14, 13, .8), k, xf(x, 7.4, 62)); P().add(rbox(4, 1.4, .3, .1), '#59627a', xf(x, 11, 55.4)); }
  if (o.mis !== false) plush(-56, 0, 50, 2.3, 1.25, '#c98a4b', '#f6d9a8', 'mis'); plush(66, 0, -40, -1, .8, '#d9b8ff', '#fff0fb', 'krolik');
  const PU = ['#f0584f', '#ffcf3a', '#3f9be0', '#5cc46a']; if (o.puzzle !== false) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -20 + i * 11, z = 45.6 + j * 11, k = PU[(i + j * 2) % 4]; deco.fuzzy.add(rbox(10.7, .7, 10.7, .2), k, xf(x, .36, z)); for (const s of [-3, 0, 3]) { deco.fuzzy.add(G.cyl, k, xf(x + s, .36, z - 5.6, 0, 0, 0, .8, .68, .8)); deco.fuzzy.add(G.cyl, k, xf(x + 5.6, .37, z + s, 0, 0, 0, .8, .68, .8)); } deco.fuzzy.add(new THREE.TorusGeometry(2.4, .7, 6, 24, i % 2 ? 6.28 : 4.4), PU[(i + j * 2 + 1) % 4], xf(x, .5, z, N, 0, i, 1, 1, .5)); }
  const kos = (x, z, s, k, a) => { P().add(rbox(s, s, s, s * .12), k, xf(x, s / 2, z, 0, a)); const C = Math.cos(a), q = Math.sin(a); for (const [u, v] of [[-.25, -.25], [.25, .25], [0, 0], [.25, -.25], [-.25, .25]]) { P().add(G.sphL, W === k ? '#262a3a' : W, xf(x + (u * C + v * q) * s, s, z + (-u * q + v * C) * s, 0, 0, 0, s * .09, s * .03, s * .09)); P().add(G.sphL, W === k ? '#262a3a' : W, xf(x + (u * C + .5 * q) * s, s / 2 + v * s, z + (-u * q + .5 * C) * s, 0, a, 0, s * .09, s * .09, s * .03)); } };
  for (const k of kostki) kos(...k);
  const szkl = mat({ color: '#e8fbff', roughness: .05, transparent: true, opacity: .4, depthWrite: false }, 1.6); kulki.forEach(([x, z], i) => { const m = new THREE.Mesh(G.sph, szkl); m.scale.setScalar(1.5); m.position.set(x, 1.5, z); root.add(m); P().add(new THREE.TorusGeometry(.7, .22, 6, 18, 3.6), RAINBOW[i % 8], xf(x, 1.5, z, i, i * 2, 0)); P().add(new THREE.TorusGeometry(.5, .16, 6, 18, 3.2), W, xf(x, 1.5, z, i + 1.4, i, 0)); });
}

function buildToyboxDust(map) {
  const Y = FORTECA.blat, B = FORTECA.bok, S = FORTECA.piasek, W = '#fffaf0', N = Math.PI / 2, Q = Math.PI / 4, P = () => deco.plastic, D = '#ecc08a', K = '#cf9d66';
  const wys = (x, z) => Math.max(Math.abs(x), Math.abs(z)) > 37 ? 0 : Y * clamp((Math.max(Math.abs(x), Math.abs(z)) - S + 1.4) / 1.4, 0, 1);
  World.terrain = { at: wys, col: colBox(0, -5, 0, 200, 2, 200, 0, { climb: false, nav: false, floor: true, noRay: true }) }; World.starMin = 0;
  // buduje to samo dla obu drużyn; T przelicza położenie i obrót
  const para = f => { f((x, z, a = 0) => [x, z, a], 0); f((x, z, a = 0) => [-z, -x, N - a], 1); };
  const baza = f => para((T, t) => { f(T, t); f((x, z, a = 0) => T(z, x, -N - a), t); });      // baza jest jeszcze symetryczna sama w sobie

  // ---------- tekstury ----------
  const szumT = (c, w, h, n, f) => { for (let i = 0; i < n; i++) f(srnd(w), srnd(h), srnd()); };
  const kartonT = obie(256, 256, (c, b) => { c.fillStyle = b ? '#999' : '#fff'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 8) { c.fillStyle = b ? 'rgba(0,0,0,.18)' : 'rgba(120,74,30,.06)'; c.fillRect(0, y, 256, 3); } szumT(c, 256, 256, 500, (x, y, v) => { c.fillStyle = v > .5 ? 'rgba(255,240,210,.35)' : 'rgba(110,66,26,.2)'; c.fillRect(x, y, 2 + v * 9, 1); }); });
  const piasekT = obie(512, 512, (c, b) => { c.fillStyle = b ? '#888' : '#f3d9a4'; c.fillRect(0, 0, 512, 512); const z = seed; seed = 37; for (let i = 0; i < 16; i++) { const y = i * 32; for (const [o, f] of [[0, b ? 'rgba(255,255,255,.5)' : 'rgba(255,240,204,.5)'], [13, b ? 'rgba(0,0,0,.4)' : 'rgba(214,170,106,.28)']]) { c.strokeStyle = f; c.lineWidth = 9; c.beginPath(); for (let x = -8; x <= 520; x += 8) c.lineTo(x, y + o + Math.sin(x / 512 * 6.2832 + Math.sin(i * .7854) * 1.2) * 9 + Math.sin(x / 512 * 18.85 + i * 1.571) * 3); c.stroke(); } } szumT(c, 512, 512, 9000, (x, y, v) => { c.fillStyle = v > .5 ? 'rgba(255,250,228,.7)' : 'rgba(176,124,62,.5)'; c.fillRect(x, y, 1.6, 1.6); }); seed = z; });
  const wm = (t, r, b) => mat({ ...t, bumpScale: b, roughness: r, vertexColors: true }, .5), drewnoM = drewnianyMat(), kartonM = wm(kartonT, .92, .8), piasekM = wm(piasekT, .97, 3);
  const dr = new Zlep(6), ka = new Zlep(3), pi = new Zlep(6);
  // bryły: widok trafia do jednej siatki, a obok powstaje jedna prosta kolizja
  const klocek = (z, x, y, q, w, h, d, kolor, a = 0, o = {}) => { z.box(w, h, d, kolor, xf(x, y + h / 2, q, 0, a)); return o.col === false ? null : colBox(x, y + h / 2, q, w, h, d, a, o); };

  // ---------- blat i piaskownica ----------
  { const e = 37; dr.box(74, .1, 74, '#c98f52', xf(0, -.12, 0)); for (const [a, b, c, f] of [[-e, -e, e, -S], [-e, S, e, e], [-e, -S, -S, S], [S, -S, e, S]]) { const m = Math.ceil((c - a) / 19), w = (c - a) / m, r = Math.ceil((f - b) / 7), h = (f - b) / r; for (let i = 0; i < m; i++) for (let j = 0; j < r; j++) dr.box(w - .03, .5, h - .03, ['#eec28e', '#e9b980', '#f2ca99'][(i + j * 2) % 3], xf(a + (i + .5) * w, Y - .25, b + (j + .5) * h)); } for (const s of [-1, 1]) { dr.box(74.6, .9, .5, '#d9a366', xf(0, .35, s * 37)); dr.box(.5, .9, 74.6, '#d9a366', xf(s * 37, .35, 0)); }
    const n = 44, g = new THREE.PlaneGeometry(S * 2, S * 2, n, n), V = g.attributes.position, U = g.attributes.uv; g.rotateX(-N); for (let i = 0; i < V.count; i++) { const x = V.getX(i), z = V.getZ(i); V.setY(i, wys(x, z) + .1 * clamp((S - .1 - Math.max(Math.abs(x), Math.abs(z))) * 2, 0, 1) - .01 + (Math.max(Math.abs(x), Math.abs(z)) < 7.4 ? (Math.sin(x * 1.1 + Math.sin(z * .8)) + Math.sin(z * 1.3 - x * .5)) * .035 : 0)); U.setXY(i, x / 6, z / 6); } g.computeVertexNormals(); pi.dodaj(g, '#ffffff', xf(0, 0, 0)); }
  // deski dookoła piasku mają przerwy na wejścia; są tak niskie, że się przez nie przechodzi
  para(T => { for (const [x, z, L, a] of [[-S - .25, -5.4, 6.4, N], [-S - .25, 4.6, 6.6, N], [-4.4, -S - .25, 6, 0], [5.4, -S - .25, 5, 0]]) { const [u, v, b] = T(x, z, a); klocek(dr, u, Y, v, L, .5, .5, D, b, { climb: false }); } });

  // wiaderko z piaskiem, łopatka, deseczki i opony
  { const pr = [[0, 0], [1.9, 0], [1.95, .15], [2.45, 3.3], [2.7, 3.35], [2.7, 3.7], [2.42, 3.72], [2.3, 3.2]].map(a => new THREE.Vector2(...a)); P().add(new THREE.LatheGeometry(pr, 40), '#f23b34', xf(0, 0, 0)); P().add(new THREE.CylinderGeometry(2.29, 2.16, .55, 40, 1, true), '#ffd23f', xf(0, 1.75, 0)); const g = new THREE.SphereGeometry(2.36, 28, 8, 0, 6.2832, 0, N); pi.dodaj(g, '#ffffff', xf(0, 3.2, 0, 0, 0, 0, 1, .28, 1)); const h = new THREE.TorusGeometry(2.72, .13, 10, 40, Math.PI); P().add(h, '#ffd23f', xf(0, 3.35, 0, 2.25, Q, 0)); for (const s of [-1, 1]) P().add(G.sph, '#ffd23f', xf(s * 2.68 * Math.cos(Q), 3.35, -s * 2.68 * Math.sin(Q), 0, 0, 0, .27)); colCyl(0, 0, 0, 2.5, 3.7); }
  { const x = 3.9, z = -3.9, c = '#ff8a24'; P().add(limb([x, .1, z], [x + .55, 3, z - .55], .15), c); P().add(rbox(1.3, 1.5, .16, .07), c, xf(x - .05, .45, z + .05, 0, -Q, 0)); P().add(new THREE.TorusGeometry(.42, .13, 8, 18), c, xf(x + .62, 3.4, z - .62, 0, Q, 0)); }
  const opona = (x, y, z, r = .85) => { deco.matte.add(new THREE.TorusGeometry(r * .68, r * .33, 10, 22), '#34363f', xf(x, y + r * .33, z, N)); for (let i = 0; i < 14; i++) { const a = i * .4488; deco.matte.add(G.box, '#23252c', xf(x + Math.cos(a) * r, y + r * .33, z + Math.sin(a) * r, 0, -a, 0, .1, r * .5, .14)); } };
  para(T => {
    for (const [x, z, a, k] of [[-5.9, .9, .3, 1], [-.9, -5.9, -.2, 1]]) { const [u, v, b] = T(x, z, a); for (const s of [-1, 1]) dr.box(1.25, 1.35 + s * .12, .75, s > 0 ? D : '#f3cd9c', xf(u + Math.cos(b) * s * .66, .68 + s * .06, v - Math.sin(b) * s * .66, 0, b + s * .06)); colBox(u, .7, v, 2.6, 1.4, .8, b); }
    for (const [x, z, n] of [[-6.3, -1.7, 2], [2, -6.2, 1]]) { const [u, v] = T(x, z); for (let i = 0; i < n; i++) opona(u, i * .56, v); colCyl(u, 0, v, .85, n * .56); }
  });

  // ---------- ściany z klocków z wypustkami ----------
  const wyp = new THREE.CylinderGeometry(1, 1, 1, 10), LEGO = ['#f23b34', '#ffcf24', '#2f7fe0', '#39b54a'];
  const lego = (x, z, L, rz, g = 1.4, a = 0, o = {}) => { const h = 1.15, C = Math.cos(a), s = Math.sin(a); for (let r = 0, q = 0; r < rz; r++) { let u = -L / 2; const off = r % 2 ? 1.4 : 0; while (u < L / 2 - .05) { let w = Math.min(u === -L / 2 && off ? off : 2.8, L / 2 - u); if (L / 2 - u - w < .7) w = L / 2 - u; const m = u + w / 2, k = LEGO[(q++ * 3 + r * 2 + (Math.abs(x * 3 + z) | 0)) % 4]; P().add(rbox(w - .04, h - .03, g, .07), k, xf(x + m * C, Y + r * h + h / 2, z - m * s, 0, a)); if (r === rz - 1) { const n = Math.max(1, Math.round(w / .7)); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const p = u + (i + .5) * w / n; P().add(wyp, k, xf(x + p * C + e * g * .24 * s, Y + rz * h + .08, z - p * s + e * g * .24 * C, 0, 0, 0, .22, .2, .22)); } } u += w; } } return colBox(x, Y + rz * h / 2, z, L, rz * h, g, a, { climb: false, ...o }); };
  const legoP = (x, z, L, rz, g, a) => para(T => { const [u, v, b] = T(x, z, a); lego(u, v, L, rz, g, b); });
  legoP(-18, -4, 20, 3, 1.4, N); legoP(-18, 12.5, 3, 3, 1.4, N); lego(-16, 16, 6.6, 3, 1.4, -Q);      // oddziela prawą flankę od środka
  { const o = -28.5; for (const [x, z, w, d] of [[o, -o, 7, 7]]) { for (let i = 0; i < 5; i++) lego(x, z - 2.8 + i * 1.4, w, i > 0 && i < 4 ? 3 : 4, 1.4, 0, { nav: true }); } }      // wypełniony narożnik skraca drogę
  // kolorowy łuk nad przejściem na środek
  para(T => { for (const [z, k] of [[6, '#2f7fe0'], [11, '#f23b34']]) { const [u, v] = T(-18, z); P().add(rbox(1.7, 4.6, 1.7, .12), k, xf(u, Y + 2.3, v)); colBox(u, Y + 2.3, v, 1.7, 4.6, 1.7, 0, { climb: false }); } const [u, v, a] = T(-18, 8.5, N); P().add(rbox(6.8, 1.1, 1.7, .12), '#39b54a', xf(u, Y + 5.15, v, 0, a)); P().add(new THREE.CylinderGeometry(.85, .85, 2, 3, 1), '#ffcf24', xf(u, Y + 6.1, v, N, 0, a ? N : 0)); colBox(u, Y + 5.15, v, 6.8, 1.1, 1.7, a, { climb: false }); });

  // ---------- domino ----------
  const kropki = (c, x, y, n) => { const q = 34; for (const [i, j] of [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]][n]) { c.beginPath(); c.arc(x + i * q, y + j * q, 13, 0, 7); c.fill(); } };
  const domino = (x, z, a, n1, n2, H = 5.4) => { P().add(rbox(H / 2 + .5, H, .9, .16), '#fffdf6', xf(x, Y + H / 2, z, 0, a)); const t = tex(160, 320, c => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 160, 320); c.fillStyle = '#262a3a'; kropki(c, 80, 80, n1); kropki(c, 80, 240, n2); c.fillRect(18, 157, 124, 6); }), m = mat({ map: t, roughness: .25 }, .8), g = new THREE.PlaneGeometry(H / 2 + .1, H - .4); for (const s of [0, 1]) { const f = new THREE.Mesh(g, m); f.position.set(x + Math.sin(a + s * Math.PI) * .46, Y + H / 2, z + Math.cos(a + s * Math.PI) * .46); f.rotation.y = a + s * Math.PI; f.receiveShadow = true; root.add(f); } colBox(x, Y + H / 2, z, H / 2 + .5, H, .9, a, { climb: false }); };
  domino(-17.9, 17.9, Q, 5, 3); domino(-24, 24, Q, 4, 6);
  { const C = Math.cos(Q), y = Y + 5.4, x = -20.95, z = 20.95, L = 11.8; P().add(rbox(L, 1, 2.4, .16), '#fffdf6', xf(x, y + .5, z, 0, Q)); for (const s of [-1, 1]) { P().add(G.box, '#262a3a', xf(x + s * C * 1.21, y + .5, z + s * C * 1.21, 0, Q, 0, .08, .8, .03)); for (const [u, v] of [[-4.4, .2], [-3, -.2], [-1.6, .2], [1.6, -.2], [3, .2], [4.4, -.2]]) P().add(G.cyl, '#262a3a', xf(x + u * C + s * C * 1.2, y + .5 + v, z - u * C + s * C * 1.2, N, 0, -Q, .3, .04, .3)); } colBox(x, y + .5, z, L, 1, 2.4, Q, { climb: false }); }      // trzecie domino leży na górze

  // ---------- opakowanie kredek, pachołki, płotki ----------
  para(T => {
    const [x, z, a] = T(-28.9, 1.5, N), C = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * C + v * s, z - u * s + v * C]; P().add(rbox(9, 2.9, 6, .15), '#ffc91f', xf(x, Y + 1.45, z, 0, a)); for (const [e, k] of [[-3.6, '#2f9e4f'], [-2.9, '#2f9e4f'], [3.6, '#2f9e4f']]) P().add(G.box, k, xf(...((p) => [p[0], Y + 1.45, p[1]])(at(e, 0)), 0, a, 0, .4, 2.94, 6.04)); colBox(x, Y + 1.45, z, 9, 2.9, 6, a);
    for (let i = 0; i < 6; i++) { const [u, v] = at(5, -2.4 + i * .96), y = Y + .75 + (i % 2) * 1.2; P().add(G.cyl, RAINBOW[i], xf(u, y, v, 0, a, N, .44, 2.4, .44)); const [e, f] = at(6.5, -2.4 + i * .96); P().add(new THREE.ConeGeometry(.4, .9, 14), RAINBOW[i], xf(e, y, f, 0, a, -N)); } { const [u, v] = at(5.5, 0); colBox(u, Y + 1.2, v, 2.6, 2.4, 5.8, a); }
    for (const [u, v, k] of [[-20.2, -9.5, '#ff8a24'], [-20.4, 5, '#2f7fe0'], [-30.6, -9.6, '#39b54a']]) { const [e, f] = T(u, v); P().add(rbox(1.3, .16, 1.3, .07), k, xf(e, Y + .1, f)); P().add(new THREE.CylinderGeometry(.13, .48, 1.5, 18), k, xf(e, Y + .9, f)); P().add(new THREE.CylinderGeometry(.26, .36, .36, 18), W, xf(e, Y + .95, f)); colCyl(e, Y, f, .5, 1.6); }
    { const [u, v, b] = T(-24.3, -9.6, 0); for (let i = -2; i <= 2; i++) P().add(rbox(.45, 1.9, .2, .08), '#ff8a24', xf(u + Math.cos(b) * i * .95, Y + .95, v - Math.sin(b) * i * .95, 0, b)); for (const y of [.6, 1.4]) P().add(rbox(4.6, .3, .26, .08), '#ff8a24', xf(u, Y + y, v, 0, b)); colBox(u, Y + .95, v, 4.6, 1.9, .5, b); }
  });

  // ---------- karton: pudła, mur i zamek ----------
  const tasma = '#f0dcae', zeby = (x, z, L, y, a, g = .5) => { const n = Math.max(2, Math.round(L / 1.9)), C = Math.cos(a), s = Math.sin(a); for (let i = 0; i < n; i++) { const u = -L / 2 + (i + .5) * L / n; ka.box(L / n * .56, .75, g, K, xf(x + u * C, y + .37, z - u * s, 0, a)); } };
  const pudlo = (x, z, w, h, d, a = 0) => { klocek(ka, x, Y, z, w, h, d, K, a, { climb: true }); const C = Math.cos(a), s = Math.sin(a); P().add(G.box, tasma, xf(x, Y + h + .01, z, 0, a, 0, w + .03, .03, .7)); for (const e of [-1, 1]) P().add(G.box, tasma, xf(x + C * e * (w / 2 + .01), Y + h - .5, z - s * e * (w / 2 + .01), 0, a, 0, .03, 1.05, .7)); P().add(G.box, '#a8763f', xf(x, Y + h + .02, z, 0, a, 0, w, .02, .05)); for (const e of [-1, 1]) { P().add(G.box, '#8a5a2c', xf(x + s * e * (d / 2 + .01) + C * w * .3, Y + .8, z + C * e * (d / 2 + .01) - s * w * .3, 0, a, 0, .7, .7, .02)); P().add(G.box, K, xf(x + s * e * (d / 2 + .02) + C * w * .3, Y + .8, z + C * e * (d / 2 + .02) - s * w * .3, 0, a, 0, .5, .5, .02)); } };
  para(T => { const p = (x, z, w, h, d, a = 0) => { const [u, v, b] = T(x, z, a); pudlo(u, v, w, h, d, b); }; p(-3.2, -22.3, 6.4, 3.3, 7.2); p(7.2, -30.2, 3.4, 1.9, 3.4); });
  const mk = (T, x0, z0, x1, z1, y0, y1, o = {}) => { const [u, v, a] = T((x0 + x1) / 2, (z0 + z1) / 2); klocek(ka, u, Y + y0, v, x1 - x0, y1 - y0, z1 - z0, K, a, { climb: true, ...o }); };
  const H = 4;
  para(T => {
    mk(T, -14, -18.5, 6, -17.5, 0, 3.4); { const [u, v, a] = T(-4, -18); zeby(u, v, 20, Y + 3.4, a, 1); }      // mur między lewą flanką a środkiem
    for (const x of [6, 10.9]) { const [u, v] = T(x, -18); klocek(dr, u, Y, v, 1.2, 4, 1.4, D, 0, { climb: false }); } { const [u, v, a] = T(8.45, -18); klocek(dr, u, Y + 4, v, 6.4, 1, 1.4, '#f3cd9c', a, { climb: false }); }
    // ściany zamku: x 12..24, z -24..-12; drzwi od strony flanki, okienka na środek i na długą drogę
    mk(T, 12, -24, 12.7, -23, 0, H); mk(T, 12, -23, 12.7, -19.4, 3, H); mk(T, 12, -19.4, 12.7, -17.2, 0, H); mk(T, 12, -17.2, 12.7, -14.9, 0, 1.15); mk(T, 12, -17.2, 12.7, -14.9, 2.7, H); mk(T, 12, -14.9, 12.7, -12, 0, H);
    mk(T, 12.7, -24, 16.2, -23.3, 0, H); mk(T, 16.2, -24, 20, -23.3, 0, 1.15); mk(T, 16.2, -24, 20, -23.3, 2.7, H); mk(T, 20, -24, 24, -23.3, 0, H);
    { const [u, v, a] = T(16.5, -23.65); zeby(u, v, 8.4, Y + H + .3, a, .6); } { const [u, v, a] = T(12.35, -19); zeby(u, v, 8.6, Y + H + .3, a - N, .6); }
    for (const [x, z, w, k] of [[12.35, -16, 2.3, N], [18.1, -23.65, 3.8, 0]]) { const [u, v, a] = T(x, z, k); P().add(rbox(w + .3, .16, .95, .05), tasma, xf(u, Y + 1.18, v, 0, a)); }
  });
  klocek(ka, 18, Y + H, -18, 12, .3, 12, '#d8a970', 0, { climb: true }); dr.box(1, H, 1, D, xf(18, Y + H / 2, -18)); colBox(18, Y + H / 2, -18, 1, H, 1, 0, { climb: false });
  // dwie baszty; po drabince z ołówków wchodzi się na bliższą środka
  for (const [o, h] of [[12.8, 6.3], [23.4, 7.2]]) { klocek(ka, o, Y, -o, 3.4, h, 3.4, K, 0, { climb: true }); ka.box(3.9, .35, 3.9, '#dcae76', xf(o, Y + h - .1, -o)); for (const s of [-1, 1]) { zeby(o + s * 1.7, -o, 3.9, Y + h, N, .45); zeby(o, -o + s * 1.7, 3.9, Y + h, 0, .45); for (const [a, b, r] of [[s * 1.71, 0, N], [0, s * 1.71, 0]]) { P().add(G.box, '#6b4524', xf(o + a, Y + h - 1.7, -o + b, 0, r, 0, .8, .9, .04)); P().add(G.cyl, '#6b4524', xf(o + a, Y + h - 1.25, -o + b, N, 0, r, .4, .04, .4)); } } }
  const drab = (x, z, h, a) => drabinka(dr, x, Y, z, h, a);
  para(T => { const [u, v, a] = T(10.95, -12.8, N); drab(u, v, 6.3, a); });

  // ---------- wieże z książek i mosty z linijek ----------
  const ksiazki = (x, z, n0) => { const Hk = FORTECA.wieza, n = 5, h = Hk / n; for (let i = 0; i < n; i++) { const k = ['#2f5fae', '#f0b429', '#2f8f4e', '#c0392b', '#7a3f98', '#1f8a8a'][(i + n0) % 6], a = Math.sin(i * 2.3 + n0) * .05, w = 4 - (i % 2) * .16, C = Math.cos(a), s = Math.sin(a), y = Y + i * h; for (const e of [.05, h - .05]) P().add(rbox(w, .1, w, .04), k, xf(x, y + e, z, 0, a)); P().add(rbox(.14, h, w, .06), k, xf(x - C * (w / 2 - .06), y + h / 2, z + s * (w / 2 - .06), 0, a)); dr.box(w - .3, h - .16, w - .24, '#fffaf0', xf(x + .04 * C, y + h / 2, z, 0, a)); P().add(G.box, '#ffe08a', xf(x - C * (w / 2 + .012), y + h / 2, z + s * (w / 2 + .012), 0, a, 0, .02, h * .4, w * .5)); } colBox(x, Y + Hk / 2, z, 4, Hk, 4, 0, { climb: true }); };
  const linijkaT = tex(1024, 128, (c, w, h) => { c.fillStyle = '#f7d99a'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(190,130,60,.18)'; for (let i = 0; i < 9; i++) c.fillRect(0, i * 15 + 3, w, 3); c.fillStyle = '#4a3020'; for (let i = 0; i <= 120; i++) { const x = 6 + i * 8.43, l = i % 10 ? i % 5 ? 14 : 21 : 32; c.fillRect(x, 0, 2, l); c.fillRect(x, h - l, 2, l); } c.font = '700 26px "Baloo 2",Arial,sans-serif'; c.textAlign = 'center'; for (let i = 1; i < 12; i++) c.fillText(i, 7 + i * 84.3, 73); }), linijkaM = mat({ map: linijkaT, roughness: .45 }, .6);
  const Tp = Y + FORTECA.wieza;
  para((T, t) => {
    [[-11.8, -4.5], [-4.5, -11.8]].forEach(([x, z], i) => { const [u, v] = T(x, z); ksiazki(u, v, t * 2 + i * 3); });
    const [mx, mz] = T(-8.15, -8.15), L = 13.4, m = new THREE.Mesh(new THREE.BoxGeometry(L, .2, 2.1), linijkaM); m.position.set(mx, Tp + .1, mz); m.rotation.y = Q; m.castShadow = m.receiveShadow = true; root.add(m); colBox(mx, Tp + .1, mz, L, .2, 2.1, Q, { climb: false });
    // rampy z deseczek: łagodne wejście bez skakania
    const [ax, az, a0] = T(-11.8, 5.6, -N), [bx, bz] = T(-11.8, -2.6, -N), len = 8.2, ka2 = Math.atan2(FORTECA.wieza, len), Lr = Math.hypot(len, FORTECA.wieza); { const [cx, cz, c0] = T(4, -11.8), [dx, dz] = T(-2.6, -11.8); for (const [p, q, r, s] of [[ax, az, bx, bz], [cx + (t ? 0 : 1.6), cz - (t ? 1.6 : 0), dx, dz]]) { colRamp({ x: p, y: Y - .2, z: q }, { x: r, y: Tp - .2, z: s }, 2.3); const yaw = -Math.atan2(s - q, r - p), g = new THREE.Matrix4().makeRotationY(yaw).setPosition((p + r) / 2, (Y + Tp) / 2 - .1, (q + s) / 2).multiply(new THREE.Matrix4().makeRotationZ(ka2)); dr.box(Lr, .18, 2.3, D, g); for (let i = 1; i < 11; i++) dr.box(.16, .1, 2.3, '#d9a366', g.clone().multiply(xf(-Lr / 2 + i * Lr / 11, .12, 0))); } }
    for (const [x, z, a] of [[-13.92, -4.5, N], [-4.5, -13.92, 0]]) { const [u, v, b] = T(x, z, a); drab(u, v, FORTECA.wieza, b); }
    // rant piórnika na wieży daje osłonę strzelcom
    { const [u, v, b] = T(-13.6, -5.4, N); klocek(dr, u, Tp, v, 1.9, .95, .25, '#f3cd9c', b); const [e, f, c] = T(-5.4, -13.6, 0); klocek(dr, e, Tp, f, 1.9, .95, .25, '#f3cd9c', c); }
    // gumka do ścierania wyrzuca na tyle wysoko, że da się otworzyć spadochron
    { const [u, v] = T(-13.4, -10.8), q = new Merge(), o = new THREE.Group(); q.add(rbox(2.5, .95, 2.5, .3), '#ff8fb8', xf(0, .5, 0)); q.add(rbox(2.54, .5, 2.54, .2), '#4f8fe8', xf(0, .32, 0)); q.add(new THREE.TorusGeometry(.7, .1, 8, 24), W, xf(0, .97, 0, N)); const k = q.mesh(M.plastic); o.add(k); o.position.set(u, Y, v); root.add(o); drums.push(colCyl(u, Y, v, 1.35, .98, { bounce: 21.5, skin: k, jelly: true, sq: 0, block2: true })); }
  });

  // ---------- bazy: worki, słupki z flagą, brama, barykady i skrzynie ----------
  const KOL = [['#3f9b46', '#2f7d38', '#58b85c'], ['#f0802a', '#d0661a', '#ff9d4a']];
  const worki = (x, z, L, a, t, o) => { const C = Math.cos(a), s = Math.sin(a), h = 1.75; dr.box(L, h, 1, KOL[t][0], xf(x, Y + h / 2, z, 0, a)); const n = Math.round(L / 1.05); for (let r = 0; r < 2; r++) for (let i = 0; i < n - r; i++) { const u = (i - (n - r - 1) / 2) * L / n; deco.fuzzy.add(G.sphL, i % 3 ? '#d9c296' : '#cbb283', xf(x + u * C, Y + h + .2 + r * .34, z - u * s, 0, a + Math.sin(i * 3 + r) * .15, 0, L / n * .56, .25, .5)); } colBox(x, Y + 1.25, z, L, 2.5, 1, a, { climb: false, ...o }); };
  const flagi = []; const slup = (x, z, t, h = 3.2) => { dr.box(1.5, h, 1.5, KOL[t][0], xf(x, Y + h / 2, z)); dr.box(1.7, .2, 1.7, KOL[t][2], xf(x, Y + h, z)); colBox(x, Y + h / 2, z, 1.5, h, 1.5, 0, { climb: false }); P().add(limb([x, Y + h, z], [x, Y + h + 2.3, z], .07), KOL[t][1]); flagi.push([x, Y + h + 1.75, z, t]); };
  baza((T, t) => { { const [u, v, a] = T(-18, -24, N); worki(u, v, 4, a, t); } { const [u, v, a] = T(-16.3, -20.3, -Q); worki(u, v, 5.4, a, t); } for (const [x, z] of [[-18, -25.9], [-18.2, -22], [-14.2, -18]]) { const [u, v] = T(x, z); slup(u, v, t, 3.2); } { const [u, v, a] = T(-18, -31.9, 0); slup(u, v, t, 3.2); }
    { const [u, v, a] = T(-18, -28.9, N); dr.box(6.2, .9, 1.3, KOL[t][2], xf(u, Y + 3.85, v, 0, a)); dr.box(2, .5, 1.1, KOL[t][0], xf(u, Y + 4.5, v, 0, a)); colBox(u, Y + 3.85, v, 6.2, .9, 1.3, a, { climb: false }); }
    for (const [x, z, s] of [[-19.6, -23.9, 1.8]]) { const [u, v] = T(x, z); skrz(u, v, s, t); } });
  function skrz(x, z, s, t) { dr.box(s, s, s, KOL[t][0], xf(x, Y + s / 2, z)); for (const e of [-1, 1]) for (const f of [-1, 1]) dr.box(s * .14, s + .06, s * .14, KOL[t][2], xf(x + e * s * .45, Y + s / 2, z + f * s * .45)); for (const [a, b, r] of [[0, 1, 0], [0, -1, 0], [1, 0, N], [-1, 0, N]]) dr.box(s * 1.2, s * .13, .06, KOL[t][2], new THREE.Matrix4().makeRotationY(r).setPosition(x + a * (s / 2 + .02), Y + s / 2, z + b * (s / 2 + .02)).multiply(new THREE.Matrix4().makeRotationZ(Q))); colBox(x, Y + s / 2, z, s, s, s); }
  para((T, t) => { // brama na środek i barykada, która zasłania widok z bazy do bazy
    const [u, v, a] = T(-18, -18, Q); dr.box(6.6, .9, 1.3, KOL[t][2], xf(u, Y + 3.8, v, 0, a)); dr.box(3, .55, 1.1, KOL[t][0], xf(u, Y + 4.5, v, 0, a)); colBox(u, Y + 3.8, v, 6.6, .9, 1.3, a, { climb: false });
    const bar = (x, z, b0, n, h) => { const [e, f, b] = T(x, z, b0), C = Math.cos(b), s = Math.sin(b); for (let i = 0; i < n; i++) { const w = (i - (n - 1) / 2) * 2.5, X = e + w * C, Z = f - w * s; P().add(rbox(2.4, h * .3, 1.1, .1), KOL[t][2], xf(X, Y + h * .15, Z, 0, b)); P().add(rbox(2.4, h * .75, .6, .12), KOL[t][2], xf(X, Y + h * .62, Z, 0, b)); for (const k of [-.7, 0, .7]) P().add(rbox(.26, h * .5, .68, .08), KOL[t][1], xf(X + k * C, Y + h * .6, Z - k * s, 0, b)); } colBox(e, Y + h / 2, f, n * 2.5, h, .8, b, { climb: true }); };
    bar(-22.4, -22.4, Q, 2, 2.3); });
  { const g = new THREE.PlaneGeometry(1.5, .9, 6, 1); g.translate(.75, 0, 0); const L = flagi.map(([x, y, z, t], i) => { const m = new THREE.Mesh(g, mat({ color: KOL[t][2], roughness: .6, side: THREE.DoubleSide }, .5)); m.position.set(x, y, z); m.castShadow = true; root.add(m); return [m, i]; }); map.upd = (dt, t) => { for (const [m, i] of L) m.rotation.y = Math.sin(t * 1.3 + i) * .35 - .5; }; }

  // ---------- rama areny ----------
  const rama = (x, z, L, a, rodzaj, t) => { if (rodzaj === 'lego') return lego(x, z, L, 2, 1.2, a); if (rodzaj === 'worki') return worki(x, z, L, a, t); const n = Math.round(L / 3.2), C = Math.cos(a), s = Math.sin(a); for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const u = (i + .5 - n / 2) * L / n + (r % 2 ? .5 : 0) * (i < n - 1 ? 1 : 0) * .8; dr.box(L / n - .05, .74, 1.1, ['#ecc08a', '#e2b077', '#f3cd9c'][(i + r) % 3], xf(x + u * C, Y + .38 + r * .76, z - u * s, 0, a)); } colBox(x, Y + 1.15, z, L, 2.3, 1.1, a, { climb: false }); };
  para((T, t) => { for (const [x, z, L, a, k] of [[-32.5, -25.3, 14.6, N, 'worki'], [-25.3, -32.5, 14.6, 0, 'worki'], [-32.6, 7, 50, N, 'lego'], [7, -32.6, 50, 0, 'deski']]) { const [u, v, b] = T(x, z, a); rama(u, v, L, b, k, t); } { const [u, v] = T(-32.6, -32.6); slup(u, v, t, 3.6); } });
  slup(32.8, -32.8, 1, 3); lego(-32.6, 32.6, 1.6, 4, 1.6);
  // niewidzialna ściana nad ramą: nikt nie wyskoczy z areny, a boty nie szukają drogi poza nią
  { const o = { climb: false, noRay: true }, e = B + 14.6; for (const s of [-1, 1]) { colBox(s * e, 20, 0, 28, 60, 130, 0, o); colBox(0, 20, s * e, 64.4, 60, 28, 0, o); } }

  // ---------- lampki ----------
  const lampka = (x, y, z) => { P().add(limb([x, y, z], [x, y + 1.5, z], .08), '#59627a'); P().add(G.cone, '#ff8fb8', xf(x, y + 2.25, z, 0, 0, 0, .55, .5, .55)); Swiatla.dodaj({ x, y: y + 1.75, z, skala: .34, r: .75, noc: 26, zas: 34 }); };
  para(T => { for (const [x, y, z] of [[-18, 4.35, -8], [-18, 4.35, 3], [-9, 4.2, -18], [-32.6, 3.1, 14], [14, 3.1, -32.6]]) { const [u, v] = T(x, z); lampka(u, y, v); } });
  Swiatla.wisi(16, Y + 2.7, -15, Y + H, .28, '#ff8fb8', { noc: 12, dzien: 5, zas: 18, ciemno: .7, zasC: 9, blisko: 60, r: .6 }); Swiatla.wisi(21, Y + 2.7, -20, Y + H, .28, '#2f7fe0', { noc: 12, dzien: 5, zas: 18, ciemno: .7, zasC: 9, blisko: 60, r: .6 });

  // ---------- pokój dookoła ----------
  pokojZabaw(dr, [[-47, -20, 4, '#2f7fe0', .4], [-52, -8, 3.6, '#ffcf24', .9], [-20, -48, 3.4, '#f23b34', .3], [-12, -51, 3.2, '#2f7fe0', 1], [45, 34, 3.6, W, .5], [50, 27, 3.4, W, 1.2]],
    [[-42, 8], [-46, 14], [44, -8], [49, -2], [42, 12], [14, -46], [-30, 45], [-6, -43]]);
  dr.siatka(drewnoM); ka.siatka(kartonM); pi.siatka(piasekM).castShadow = false;

  // ---------- ruchome zabawki i premie ----------
  para((T, t) => { const [a, b] = T(-14.8, 1.5); ball(a, Y + .9, b, .9, ['#ff5a5f', '#ffffff', '#3a9bff', '#ffffff', '#ffd23f', '#ffffff']); [[-26, 13.5, .3], [-24.4, 14.2, .9], [2.6, -20.4, .2], [30.3, -17, .5]].forEach(([x, z, r], i) => { const [u, v, c] = T(x, z, r); block(u, Y, v, 1.5, c, i + t * 4); }); });
  const pw = (typ, x, z, y = 0) => para(T => { const [u, v] = T(x, z); powerups.push(makePower(typ, u, y || wys(u, v), v)); });
  pw('bateria', -21, -14); pw('bateria', -29.5, 11); pw('bateria', 3.5, -28.5); pw('bateria', 28.5, -20); pw('gwiazda', -4.5, -11.8, Tp); pw('gwiazda', -7, 3.4); powerups.push(makePower('gwiazda', 15, Y, -21.5));
  map.zrzuty = FORTECA.dropZones.map(([x, z, most]) => ({ x, z, y: most ? Tp + .2 : wys(x, z), r: 1 })); map.kaluze = FORTECA.puddleZones.map(([x, z, r]) => ({ x, z, y: wys(x, z), r }));
  map.spots = { base: FORTECA.flagSpots.map(([x, z]) => [x, z, Y]), oven: FORTECA.cakeIngredientSpots.map(([x, z], i) => [x, z, Y, i ? 2.356 : -Q]) };
  map.strefy = [5.4, 5.4];
  map.perches = []; para(T => { for (const [a, t, y] of [[[-15.6, -4.5], [-11.8, -4.5], Tp], [[-4.5, -15.6], [-4.5, -11.8], Tp], [[9, -12.8], [12.8, -12.8], Y + 6.3], [[-3.2, -27.6], [-3.2, -22.3], Y + 3.3]]) { const p = T(...a), q = T(...t); map.perches.push({ a: [p[0], p[1]], t: [q[0], y, q[1]] }); } });
  map.lubiane = []; para(T => { for (const p of [[-6, 5], [3, -6], [-22, 0], [-22, 12], [-29.5, 12], [-15.4, 8], [8.4, -15], [-9, -28.6], [6, -26.5], [15, -28.4], [16, -21], [-29, -12]]) { const q = T(...p); map.lubiane.push([q[0], q[1]]); } });
  // dane mapy w jednym miejscu, gdyby ktoś chciał ich użyć poza grą
  map.dane = { spawns: { green: FORTECA.base[0], orange: FORTECA.base[1] }, flagSpots: FORTECA.flagSpots, cakeIngredientSpots: FORTECA.cakeIngredientSpots, dropZones: map.zrzuty, puddleZones: map.kaluze, colliders: cols };
}
