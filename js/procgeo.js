// Geometria z przepisu: to samo ziarno zawsze daje ten sam kształt. Bez żadnych plików z modelami.
// Każda siatka ma normalne, UV, styczne i kulę opisaną, więc pasuje do faktur PBR i do odrzucania poza kadrem.
// Pamięć: wierzchołek zajmuje tu 48 bajtów (pozycja 12, normalna 12, UV 8, styczna 16). Głaz z bliska to ok. 31 kB, z daleka 2 kB.
// Dlatego jeden zestaw kształtów powstaje raz i jest używany wielokrotnie, a nie tworzony dla każdego obiektu osobno.
const Geo = {
  // powtarzalne liczby losowe (mulberry32)
  los(ziarno) { let a = ziarno >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
  // miękki szum 3D zależny od ziarna
  szum(ziarno) {
    const r = this.los(ziarno), T = new Float32Array(512).map(() => r()), h = (x, y, z) => T[(x * 73 + y * 179 + z * 283) & 511], w = t => t * t * (3 - 2 * t);
    return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = w(x - i), b = w(y - j), c = w(z - k), L = (p, q, t) => p + (q - p) * t; return L(L(L(h(i, j, k), h(i + 1, j, k), a), L(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), L(L(h(i, j, k + 1), h(i + 1, j, k + 1), a), L(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c); };
  },
  // styczne z UV; działa też bez indeksu
  styczne(g) {
    const P = g.attributes.position, N = g.attributes.normal, W = g.attributes.uv, I = g.index, n = P.count, A = new Float32Array(n * 3), B = new Float32Array(n * 3), O = new Float32Array(n * 4), m = I ? I.count : n;
    for (let i = 0; i < m; i += 3) {
      const [a, b, c] = I ? [I.getX(i), I.getX(i + 1), I.getX(i + 2)] : [i, i + 1, i + 2], x1 = P.getX(b) - P.getX(a), y1 = P.getY(b) - P.getY(a), z1 = P.getZ(b) - P.getZ(a), x2 = P.getX(c) - P.getX(a), y2 = P.getY(c) - P.getY(a), z2 = P.getZ(c) - P.getZ(a), s1 = W.getX(b) - W.getX(a), t1 = W.getY(b) - W.getY(a), s2 = W.getX(c) - W.getX(a), t2 = W.getY(c) - W.getY(a), d = s1 * t2 - s2 * t1; if (Math.abs(d) < 1e-9) continue; const r = 1 / d;
      for (const k of [a, b, c]) { A[k * 3] += (t2 * x1 - t1 * x2) * r; A[k * 3 + 1] += (t2 * y1 - t1 * y2) * r; A[k * 3 + 2] += (t2 * z1 - t1 * z2) * r; B[k * 3] += (s1 * x2 - s2 * x1) * r; B[k * 3 + 1] += (s1 * y2 - s2 * y1) * r; B[k * 3 + 2] += (s1 * z2 - s2 * z1) * r; }
    }
    const t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { u.fromBufferAttribute(N, i); t.fromArray(A, i * 3); t.addScaledVector(u, -u.dot(t)); if (t.lengthSq() < 1e-9) t.set(1, 0, 0).addScaledVector(u, -u.x); t.normalize(); O[i * 4] = t.x; O[i * 4 + 1] = t.y; O[i * 4 + 2] = t.z; O[i * 4 + 3] = v.copy(u).cross(t).dot(t.fromArray(B, i * 3)) < 0 ? -1 : 1; }
    g.setAttribute('tangent', new THREE.BufferAttribute(O, 4)); return g;
  },
  gotowe(g) { this.styczne(g); g.computeBoundingSphere(); g.computeBoundingBox(); return g; },
  // głaz: kula pognieciona szumem. poziom 0 (z bliska) ... 2 (z daleka)
  _g: {},
  glaz(ziarno, poziom = 0) { const k = ziarno + '_' + poziom; return this._g[k] || (this._g[k] = this.nowyGlaz(ziarno, poziom)); },
  nowyGlaz(ziarno, poziom) {
    const g = new THREE.SphereGeometry(1, [30, 16, 8][poziom], [20, 11, 6][poziom]), P = g.attributes.position, f = this.szum(ziarno), r = this.los(ziarno), sx = .85 + r() * .4, sy = .65 + r() * .3, sz = .85 + r() * .35, v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); const k = .72 + f(v.x * 1.4 + 9, v.y * 1.4 + 9, v.z * 1.4 + 9) * .5 + f(v.x * 3.4 + 20, v.y * 3.4 + 20, v.z * 3.4 + 20) * .16, y = v.y * k * sy; P.setXYZ(i, v.x * k * sx, y < -.35 ? -.35 + (y + .35) * .3 : y, v.z * k * sz); }
    g.computeVertexNormals(); this.szew(g, [30, 16, 8][poziom] + 1); const W = g.attributes.uv; for (let i = 0; i < W.count; i++) W.setXY(i, W.getX(i) * 3, W.getY(i) * 1.5); return this.gotowe(g);
  },
  // kula ma podwójne wierzchołki na szwie: ich normalne muszą być równe, inaczej widać kreskę
  szew(g, w) { const N = g.attributes.normal, h = N.count / w; for (let j = 0; j < h; j++) { const a = j * w, b = a + w - 1, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } },
  // kawałek pagórkowatego terenu: rozmiar w metrach, n podziałów, wys - wysokość pagórków
  teren(ziarno, rozmiar, n, wys) {
    const g = new THREE.PlaneGeometry(rozmiar, rozmiar, n, n).rotateX(-Math.PI / 2), P = g.attributes.position, f = this.szum(ziarno); for (let i = 0; i < P.count; i++) { const x = P.getX(i) / 9 + 50, z = P.getZ(i) / 9 + 50; P.setY(i, (f(x, 1, z) * .7 + f(x * 2.7, 4, z * 2.7) * .3) * wys); } g.computeVertexNormals(); return this.gotowe(g);
  },
  // skleja nieruchome części w jedną siatkę; części z tym samym numerem materiału trafiają do wspólnej grupy
  // czesci: [{ g: geometria, m: macierz, mat: numer materiału }]
  scal(czesci) {
    const L = czesci.slice().sort((a, b) => a.mat - b.mat), n = L.reduce((s, c) => s + c.g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), W = new Float32Array(n * 2), I = [], g = new THREE.BufferGeometry(), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, akt = null;
    for (const c of L) { const p = c.g.attributes.position, q = c.g.attributes.normal, u = c.g.attributes.uv, i0 = I.length; nm.getNormalMatrix(c.m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(c.m).toArray(P, (o + i) * 3); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize().toArray(N, (o + i) * 3); W[(o + i) * 2] = u.getX(i); W[(o + i) * 2 + 1] = u.getY(i); } if (c.g.index) for (let i = 0; i < c.g.index.count; i++) I.push(o + c.g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(o + i); o += p.count; if (akt && akt.mat === c.mat) akt.count += I.length - i0; else { akt = { start: i0, count: I.length - i0, mat: c.mat }; g.groups.push({ start: akt.start, count: akt.count, materialIndex: c.mat }); } g.groups[g.groups.length - 1].count = akt.count; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(W, 2)); g.setIndex(I); return this.gotowe(g);
  },
  // zapora z głazów na łonie natury: trzy wersje szczegółów i jeden prosty kształt do zderzeń
  _z: {},
  zaporaZGlazow(L, ziarno) {
    L = Math.max(4, Math.round(L / 2) * 2); const k = L + '_' + ziarno % 4; if (!this._z[k]) { this._z[k] = [0, 1, 2].map(p => { const r = this.los(ziarno % 4 + 7), c = [], n = Math.max(3, Math.round(L / 1.5)); for (let i = 0; i < n; i++) { const s = 1.15 + r() * .5; c.push({ g: this.glaz(ziarno % 4 * 10 + i, p), m: new THREE.Matrix4().compose(new THREE.Vector3(-L / 2 + (i + .5) * L / n, .45 + r() * .25, (r() - .5) * .35), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.28, 0)), new THREE.Vector3(s, s * 1.55, s * .95)), mat: i % 3 === 1 ? 1 : 0 }); } return this.scal(c); }); }
    const M = [Pbr.material('kamien', { color: '#a59bb4' }), Pbr.material('kamien', { color: '#8d95ad' })], o = new THREE.LOD(); this._z[k].forEach((g, i) => { const m = new THREE.Mesh(g, M); m.castShadow = i < 2; m.receiveShadow = true; m.userData.stala = true; o.addLevel(m, [0, 22, 48][i]); }); return o;
  },
};
