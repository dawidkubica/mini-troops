// Siódma mapa: baśniowe miasteczko z korytarzami.
// Układ jak na klasycznej mapie z pustynnym miastem: na zachodzie jeden start, na wschodzie drugi,
// na północy tunele i plac zamkowy, na południu długa uliczka z podwójnymi wrotami. Środek nie jest prosty: dwa bloki domów trzeba obejść,
// więc z jednego startu nigdy nie widać drugiego. Obok środka biegnie kładka z płotem.

const BASN = { id: 'basn', name: 'Baśniowe miasto', opis: 'Bramy, tunele i kładka', light: .86,
  base: [[[-54, 1], [-51, 5], [-57, 5], [-50, -5], [-56, -5]], [[54, 0], [50, -5], [57, -5], [49, 5], [56, 5]]],
  spawns: [[-55, 5], [55, -6], [-51, -35], [-50, 30], [-56, -20], [-17, -33], [20, -40], [42, -34], [36, 40], [55, 36], [-6, 33], [-28, 9], [30, 0], [56, -9]] };

// [x od, x do, z od, z do, wysokość | [oś, wysokość na początku, na końcu], dach]
const BASN_POLA = [
  [-60, -44, -29, 13, 4], [-60, -42, -41, -29, 4],                                             // start zachodni
  [-42, -30, -35, -29, 4, 1], [-30, -12, -41, -27, 4, 1], [-12, 8, -41, -35, 4, 1], [8, 14, -41, -35, ['x', 4, 2]],      // górny tunel
  [-20, -12, -27, -15, ['z', 4, 0], 1],                                                        // dolny tunel
  [14, 46, -45, -21, 2],                                                                       // plac zamkowy
  [-44, -34, -5, 5, ['x', 4, 0]], [-34, -24, -7, 13, 0], [-34, -6, -15, -7, 0],                // zejście i obejście pierwszego bloku od północy
  [-16, 12, -7, 5, 0], [6, 22, -15, -7, 0], [16, 40, -7, 5, 0],                                // rynek, przejście z bramą i ulica za drugim blokiem
  [-24, -16, 5, 13, 0], [-16, -4, 5, 13, ['x', 0, 4]], [-4, 24, 5, 13, 4], [16, 24, 13, 23, 4],      // kładka
  [18, 50, 23, 45, 4], [50, 60, 29, 45, 4],                                                    // ogród różany
  [-60, -42, 13, 23, ['z', 4, 2]], [-60, -38, 23, 41, 2], [-38, -24, 31, 39, 2, 1], [-24, -4, 31, 39, 2], [-10, 8, 23, 31, 2], [-24, -14, 39, 45, ['z', 2, 0]], [8, 18, 23, 31, ['x', 2, 4]],      // długa uliczka
  [40, 60, -13, 13, 0], [52, 60, 13, 29, ['z', 0, 4]],                                         // start wschodni
  [24, 32, -21, -7, ['z', 2, 0]], [40, 46, -21, -13, ['z', 2, 0]],                             // wejścia na plac
];

function buildFairy(map) {
  const upd = [], P = () => deco.plastic, F = () => deco.matte, W = '#fffaf0', N = Math.PI / 2, pickS = a => a[srnd(a.length) | 0];
  const X = 120, Z = 90, reg = new Int8Array(X * Z).fill(-1);
  BASN_POLA.forEach(([a, b, c, d], n) => { for (let z = c; z < d; z++) for (let x = a; x < b; x++) reg[(z + 45) * X + x + 60] = n; });
  const wolne = reg.slice(), ma = (x, z) => x >= -60 && x < 60 && z >= -45 && z < 45 && wolne[Math.floor(z + 45) * X + Math.floor(x + 60)] >= 0;
  for (let k = 0; k < 5; k++) { const s = reg.slice(); for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) if (s[z * X + x] < 0) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + i, b = z + j; if (a >= 0 && b >= 0 && a < X && b < Z && s[b * X + a] >= 0) { reg[z * X + x] = s[b * X + a]; break; } } }
  const g = (x, z) => { const n = reg[clamp(Math.floor(z + 45), 0, Z - 1) * X + clamp(Math.floor(x + 60), 0, X - 1)]; if (n < 0) return 0; const q = BASN_POLA[n], h = q[4]; if (!h.length) return h; return h[0] === 'x' ? lerp(h[1], h[2], clamp((x - q[0]) / (q[1] - q[0]), 0, 1)) : lerp(h[1], h[2], clamp((z - q[2]) / (q[3] - q[2]), 0, 1)); };
  const floor = colBox(0, -5, 0, 200, 2, 200, 0, { climb: false, nav: false, floor: true, noRay: true }); World.terrain = { at: g, col: floor }; World.starMin = 0;

  // ---------- podłoga: bruk i kępy trawy przy murach ----------
  { const p = [], c = [], id = [], k = new THREE.Color(), dachem = (x, z) => { const n = wolne[Math.floor(z + 45) * X + Math.floor(x + 60)]; return n >= 0 && BASN_POLA[n][5]; };
    for (let z = -45; z < 45; z++) for (let x = -60; x < 60; x++) { if (!ma(x, z)) continue; const b = p.length / 3, e = .01, brzeg = !ma(x + 2, z) || !ma(x - 2, z) || !ma(x, z + 2) || !ma(x, z - 2), q = Math.sin(x * .37 + z * .21) + Math.sin(z * .43 - x * .17) + (brzeg ? .9 : 0), tr = !dachem(x, z) && q > .95 && !(Math.abs(x) < 40 && z > -13 && z < 3);
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) p.push(x + i, g(x + (i ? 1 - e : e), z + (j ? 1 - e : e)), z + j);
      if (tr) k.set(pickS(['#7ad35a', '#6bc94e', '#84da64'])); else k.set(dachem(x, z) ? pickS(['#c9b3d6', '#bfa8ce', '#d2bedd']) : pickS(['#f0dcc0', '#e8d0ae', '#f5e4cb', '#ecd2b8'])); for (let i = 0; i < 4; i++) c.push(k.r, k.g, k.b); id.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    const G1 = new THREE.BufferGeometry(); G1.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G1.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G1.setIndex(id); G1.computeVertexNormals(); const m = new THREE.Mesh(G1, M.matte); m.receiveShadow = true; root.add(m); }

  // ---------- domy między uliczkami ----------
  const SC = ['#ffd9b0', '#f9c9de', '#cfe0ff', '#d8f0cf', '#ffeaa8', '#e2d2ff'], DACH = ['#e0564f', '#7a55c0', '#3f7fd0', '#2f9f8f', '#e0803a', '#d8568f'], mur = { climb: false };
  const prism = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.lineTo(-d / 2, 0); const q = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); q.translate(0, 0, -w / 2); q.rotateY(N); return q; };
  const wieza = (x, z, r, y0, y1, c, d) => { F().add(G.cyl, c, xf(x, (y0 + y1) / 2, z, 0, 0, 0, r, y1 - y0, r)); P().add(G.cyl, W, xf(x, y1, z, 0, 0, 0, r * 1.12, .5, r * 1.12)); P().add(G.cone, d, xf(x, y1 + r * 1.5 + .2, z, 0, 0, 0, r * 1.35, r * 3, r * 1.35)); P().add(G.sphL, '#ffd23f', xf(x, y1 + r * 3.1 + .2, z, 0, 0, 0, r * .16)); for (let i = 0; i < 4; i++) { const a = i * N + .4; P().add(rbox(.6, 1.2, .1, .05), '#5b6fa8', xf(x + Math.sin(a) * r, y1 - 1.6, z + Math.cos(a) * r, 0, a)); } };
  const domy = [], zaj = new Uint8Array(60 * 45), pelne = (i, j) => i >= 0 && j >= 0 && i < 60 && j < 45 && !zaj[j * 60 + i] && !ma(-60 + i * 2, -45 + j * 2);
  for (let j = 0; j < 45; j++) for (let i = 0; i < 60; i++) { if (!pelne(i, j)) continue; let w = 1, h = 1; while (w < 9 && pelne(i + w, j)) w++; const rzad = q => { for (let k = 0; k < w; k++) if (!pelne(i + k, q)) return false; return true; }; while (h < 9 && rzad(j + h)) h++; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) zaj[(j + b) * 60 + i + a] = 1; domy.push([-60 + i * 2, -45 + j * 2, -60 + (i + w) * 2, -45 + (j + h) * 2]); }
  domy.forEach(([a, b, c, d], n) => { const w = c - a, h = d - b, x = (a + c) / 2, z = (b + d) / 2, H = 10 + (n * 5 % 4) * .7, col = SC[n * 5 % 6], da = DACH[n * 7 % 6]; span(a, -1, b, c, H, d, col, { geo: new THREE.BoxGeometry(w, H + 1, h), ...mur });
    if (Math.min(w, h) >= 6) { if (n % 3 === 1 && Math.max(w, h) < 15) { wieza(x, z, Math.min(w, h) * .32, H - .5, H + 6, SC[(n + 2) % 6], da); } else F().add(w >= h ? prism(w - .6, 3.8, h - .4) : prism(h - .6, 3.8, w - .4), da, xf(x, H, z, 0, w >= h ? 0 : N)); if (n % 2) { F().add(G.box, '#c98a6a', xf(x + w * .25, H + 3, z + h * .2, 0, 0, 0, 1.1, 4, 1.1)); P().add(rbox(1.4, .3, 1.4, .1), W, xf(x + w * .25, H + 5, z + h * .2)); } }
    else F().add(G.box, W, xf(x, H + .12, z, 0, 0, 0, w, .24, h)); });
  // mur dookoła
  for (const [a, b, c, d] of [[-62, -47, -60, 47], [60, -47, 62, 47], [-60, -47, 60, -45], [-60, 45, 60, 47]]) { span(a, -1, b, c, 11.5, d, '#e9d8f5', { geo: new THREE.BoxGeometry(c - a, 12.5, d - b), ...mur }); const dl = Math.max(c - a, d - b); for (let i = 1; i < dl; i += 3) F().add(G.box, W, xf(c - a > 3 ? a + i : (a + c) / 2, 12.1, c - a > 3 ? (b + d) / 2 : b + i, 0, 0, 0, 1.5, 1.2, 1.5)); }
  for (const [x, z] of [[-61, -46], [61, -46], [-61, 46], [61, 46]]) wieza(x, z, 4, -1, 16, '#f6e6ff', '#7a55c0');
  for (const x of [-20, 18]) for (const s of [-1, 1]) wieza(x, s * 48.5, 3, -1, 15, '#fff0dc', s < 0 ? '#d8568f' : '#3f7fd0');

  // ---------- ściany: cokół, okna, pnącza ----------
  let nr = 0; const lico = (x, z, dx, dz) => {      // odcinek 2 m; (dx, dz) wskazuje na uliczkę
    const y = Math.min(g(x + dx * .3 + dz * .9, z + dz * .3 + dx * .9), g(x + dx * .3 - dz * .9, z + dz * .3 - dx * .9)), a = Math.atan2(dx, dz), t = wolne[Math.floor(z + dz * .5 + 45) * X + Math.floor(x + dx * .5 + 60)], dach = t >= 0 && BASN_POLA[t][5], k = nr++;
    F().add(G.box, dach ? '#8f7aa8' : '#b9a7c9', xf(x + dx * .06, y + .35, z + dz * .06, 0, a, 0, 2, 1.1, .24)); if (dach) return;
    if (k % 3 === 0) { const c = DACH[k % 6]; P().add(rbox(1.1, 1.7, .14, .06), '#7fb7e6', xf(x + dx * .05, y + 5, z + dz * .05, 0, a)); P().add(rbox(1.4, .2, .5, .06), W, xf(x + dx * .2, y + 4.05, z + dz * .2, 0, a)); P().add(G.box, W, xf(x + dx * .14, y + 5, z + dz * .14, 0, a, 0, .1, 1.7, .06)); for (const s of [-1, 1]) P().add(rbox(.5, 1.8, .1, .04), c, xf(x + dx * .1 + dz * s * .85, y + 5, z + dz * .1 - dx * s * .85, 0, a)); for (let i = 0; i < 4; i++) P().add(G.sphL, RAINBOW[(k + i) % 8], xf(x + dx * .3 + dz * (i - 1.5) * .3, y + 4.3, z + dz * .3 - dx * (i - 1.5) * .3, 0, 0, 0, .17)); }
    else if (k % 7 === 1) for (let i = 0; i < 9; i++) { const u = Math.sin(i * 2.1) * .5; P().add(G.sphL, i % 4 ? '#5fbf4e' : '#ff8fc2', xf(x + dx * .1 + dz * u, y + .5 + i * .55, z + dz * .1 - dx * u, 0, 0, 0, i % 4 ? .34 : .2)); }
  };
  for (let z = -44; z < 45; z += 2) for (let x = -59; x < 60; x += 2) { if (!ma(x, z)) continue; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!ma(x + i * 2, z + j * 2)) lico(x + i, z + j, -i, -j); }

  // ---------- stropy tuneli ----------
  for (const [a, b, c, d, h, dach] of BASN_POLA) { if (!dach) continue; const os = h.length ? h[0] : '', n = os === 'z' ? (d - c) / 2 : 1; for (let i = 0; i < n; i++) { const z0 = os ? c + i * 2 : c, z1 = os ? z0 + 2 : d, y = Math.max(g((a + b) / 2, z0 + .02), g((a + b) / 2, z1 - .02)) + 4.7; span(a, y, z0, b, 10.4, z1, '#d9c4e8', { geo: new THREE.BoxGeometry(b - a, 10.4 - y, z1 - z0), ...mur }); if (os) F().add(G.box, '#a9743f', xf((a + b) / 2, y - .15, z0 + 1, 0, 0, 0, b - a, .3, .4)); }
    if (!os) for (let x = a + 1; x < b; x += 4) F().add(G.box, '#a9743f', xf(x, g(x, (c + d) / 2) + 4.55, (c + d) / 2, 0, 0, 0, .45, .3, d - c)); F().add(prism(b - a, 2.6, d - c), '#8f5fc0', xf((a + b) / 2, 10.4, (c + d) / 2)); }

  // ---------- bramy ----------
  // otwór szerokości w między słupami; os: wzdłuż której osi się przechodzi; skrzydla: uchylone wrota
  const napis = (x, y, z, w, h, txt, bg, ry) => { const t = tex(512, Math.round(512 * h / w), (c, a, b) => { c.fillStyle = bg; c.fillRect(0, 0, a, b); c.strokeStyle = '#fff'; c.lineWidth = 12; c.strokeRect(10, 10, a - 20, b - 20); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = b * .6; do { c.font = `400 ${s}px "Lilita One","Titan One","Arial Black",sans-serif`; s *= .92; } while (c.measureText(txt).width > a - 60); c.fillText(txt, a / 2, b / 2 + 4); }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat({ map: t, roughness: .6 }, .6)); m.position.set(x, y, z); m.rotation.y = ry; root.add(m); };
  const brama = (os, p, q0, q1, o0, o1, txt, col, wrota = 1) => {
    const pt = (u, v) => os === 'x' ? [u, v] : [v, u], y = Math.max(g(...pt(p, (o0 + o1) / 2)), g(...pt(p + 2, (o0 + o1) / 2))), bl = (u0, u1, v0, v1, y0, y1, c, o) => { const [a, b] = pt(u0, v0), [e, f] = pt(u1, v1); span(a, y0, b, e, y1, f, c, { geo: new THREE.BoxGeometry(e - a, y1 - y0, f - b), ...o }); };
    if (o0 > q0) bl(p, p + 2, q0, o0, y - 3, y + 7.4, '#f3e2cf', mur); if (o1 < q1) bl(p, p + 2, o1, q1, y - 3, y + 7.4, '#f3e2cf', mur); bl(p, p + 2, o0, o1, y + 4.4, y + 7.4, '#f3e2cf', mur);
    for (let v = q0 + .6; v < q1; v += 1.6) { const [a, b] = pt(p + 1, v); F().add(G.box, W, xf(a, y + 7.8, b, 0, 0, 0, .9, .9, .9)); }
    const r = (o1 - o0) / 2, luk = new THREE.TorusGeometry(r, .28, 8, 20, Math.PI); for (const u of [p - .05, p + 2.05]) { const [a, b] = pt(u, (o0 + o1) / 2); P().add(luk, col, xf(a, y + 4.4 - r * .55, b, 0, os === 'x' ? N : 0, 0, 1, .55, 1)); }
    if (txt) for (const s of [-1, 1]) { const [a, b] = pt(p + 1 + s * 1.04, (o0 + o1) / 2); napis(a, y + 5.7, b, Math.min(6, q1 - q0 - .4), 1.4, txt, col, os === 'x' ? s * N : s > 0 ? 0 : Math.PI); }
    if (wrota) for (const s of [-1, 1]) {      // skrzydła otwarte na oścież: płasko przy murze, żeby nikt się za nimi nie klinował
      const sl = s < 0 ? o0 - q0 : q1 - o1, L = Math.min(r * .95, (sl || 9) - .1), [a, b] = sl ? pt(p - .13, s < 0 ? o0 - L / 2 : o1 + L / 2) : pt(p - L / 2, s < 0 ? o0 + .13 : o1 - .13), yaw = (os === 'x') === !sl ? 0 : N, y1 = g(a, b) + 2.1;
      P().add(G.box, '#b9783f', xf(a, y1, b, 0, yaw, 0, L, 4.3, .2)); for (const h of [-1.3, 1]) P().add(G.box, '#59627a', xf(a, y1 + h, b, 0, yaw, 0, L, .28, .28));
    }
  };
  brama('x', 13, -15, -7, -13, -9, 'BRAMA ŚRODKOWA', '#d8568f'); brama('x', -38, 31, 39, 33, 39, 'DŁUGA', '#3f7fd0'); brama('x', -26, 31, 39, 31, 37, '', '#3f7fd0'); brama('z', -21, 24, 32, 26, 30, 'ZAMEK', '#7a55c0'); brama('z', -19, 40, 46, 40, 44, '', '#e0803a', 0);
  brama('x', -44, -5, 5, -5, 5, 'ŚRODEK', '#2f9f8f', 0); brama('x', -44, -35, -29, -35, -29, 'TUNELE', '#7a55c0', 0); brama('z', 21, 16, 24, 16, 24, 'OGRÓD', '#d8568f', 0); brama('x', 6, -41, -35, -41, -35, '', '#2f9f8f', 0); brama('z', 15, 52, 60, 52, 60, 'OGRÓD', '#d8568f', 0);

  // ---------- kładka z płotkiem ----------
  const plotek = (x0, z0, x1, z1, y0, y1, h, c) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .5), a = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), y = lerp(y0, y1, t); P().add(rbox(.26, h, .14, .05), c, xf(x, y + h / 2, z, 0, a)); P().add(G.sphL, c, xf(x, y + h, z, 0, 0, 0, .15)); } for (const k of [.3, .75]) P().add(limb([x0, y0 + h * k, z0], [x1, y1 + h * k, z1], .07), c); };
  for (let x = -16; x < 24; x += 2) { const y0 = g(x + .02, 8), y1 = g(x + 1.98, 8); span(x, -1, 5, x + 2, Math.max(y0, y1) + .12, 6, x / 2 & 1 ? '#d6c2e6' : '#e2d2ee', { geo: new THREE.BoxGeometry(2, Math.max(y0, y1) + 1.12, 1), climb: true }); colBox(x + 1, Math.max(y0, y1) + .5, 5.5, 2, 1, .5); plotek(x, 5.5, x + 2, 5.5, y0 + .1, y1 + .1, 1, W); }

  // ---------- osłony: skrzynie, dynie, płoty, beczki ----------
  const drewno = mat({ roughness: .8, map: tex(128, 128, c => { c.fillStyle = '#d9a05a'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#a8703a'; c.lineWidth = 12; c.strokeRect(6, 6, 116, 116); c.beginPath(); c.moveTo(12, 116); c.lineTo(116, 12); c.stroke(); }) });
  const skrzynia = (x, z, s, y = g(x, z), yaw = 0) => { const m = new THREE.Mesh(blockGeo, drewno); m.scale.setScalar(s); m.position.set(x, y + s / 2, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; root.add(m); colBox(x, y + s / 2, z, s, s, s, yaw); };
  for (const [x, z, s, dy, yaw] of [[-3, 3.6, 2.4, 0, 0], [-.6, 3.9, 1.6, 0, .2], [-10, -5.4, 2.2, 0, .1], [-31, -13.4, 2.2, 0, 0], [20.4, 3.4, 2.2, 0, 0], [24, -34, 2.6, 0, 0], [26.6, -34, 2.6, 0, 0], [25.3, -34, 2.2, 2.6, .3], [36, -27, 2.6, 0, .2], [15.3, -26, 2.4, 0, 0], [15.3, -23.5, 2.4, 0, 0], [31, 35, 2.6, 0, 0], [31, 32.4, 2.6, 0, 0], [31, 33.7, 2.2, 2.6, .4], [40, 27, 2.6, 0, .3], [22, 42, 2.4, 0, 0], [-32.6, 11.4, 2.2, 0, .1], [33, 3.2, 2.4, 0, 0], [46, -9, 2.4, 0, .2], [46, 9, 2.4, 0, -.2], [-47, -9, 2.2, 0, 0], [-46, 32, 2.4, 0, .2], [-16, 32.4, 2.4, 0, 0], [5.6, 29.6, 2.2, 0, .1], [-14, -28.4, 2.2, 0, 0], [-27, -38, 2.2, 0, .2]]) skrzynia(x, z, s, g(x, z) + dy, yaw);
  span(-24.5, 3.5, -37, -20.5, 8.9, -31, '#ffd9b0', { geo: new THREE.BoxGeometry(4, 5.4, 6), ...mur }); F().add(G.box, '#8f7aa8', xf(-22.5, 4.4, -34, 0, 0, 0, 4.3, 1, 6.3));      // filar w tunelu zasłania długą prostą
  const beczka = (x, z, c) => { const y = g(x, z); P().add(new THREE.LatheGeometry([[0, 0], [.7, 0], [.9, .9], [.7, 1.8], [0, 1.8]].map(a => new THREE.Vector2(...a)), 16), c, xf(x, y, z)); for (const h of [.35, 1.45]) P().add(G.cyl, '#59627a', xf(x, y + h, z, 0, 0, 0, .84, .14, .84)); colCyl(x, y, z, .85, 1.8); };
  for (const [x, z, c] of [[-41, 25, '#b9783f'], [-58, 39, '#c9524a'], [44.6, -43.4, '#3f7fd0'], [15.4, -43.6, '#b9783f'], [58.6, 11.6, '#2f9f8f'], [-7.2, -13.8, '#b9783f'], [48.6, 43.4, '#7a55c0'], [22.6, 14.4, '#b9783f'], [30.8, -10, '#c9524a']]) beczka(x, z, c);
  const plot = (x0, z0, x1, z1, c = W) => { const y = g((x0 + x1) / 2, (z0 + z1) / 2); plotek(x0, z0, x1, z1, y, y, 1.7, c); colBox((x0 + x1) / 2, y + .85, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) + .2, 1.7, .3, -Math.atan2(z1 - z0, x1 - x0)); };
  plot(-56, -13, -50, -13); plot(-55, 25, -49, 25, '#ffb3d1'); plot(36, 38, 42, 38, '#ffb3d1'); plot(28, -40, 28, -44); plot(39, -33, 39, -38, '#bfe0ff'); plot(-11, 35, -11, 38.8, '#ffe08a'); plot(50, -3, 50, 3, '#bfe0ff'); plot(54, 33, 54, 38);
  const dynia = (x, z, r) => { const y = g(x, z); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P().add(G.sph, i % 2 ? '#ff9a3c' : '#ff8a24', xf(x + Math.cos(a) * r * .42, y + r * .78, z + Math.sin(a) * r * .42, 0, 0, 0, r * .6, r * .8, r * .6)); } P().add(limb([x, y + r * 1.4, z], [x + .3 * r, y + r * 1.95, z], .2 * r, .12 * r), '#5fa845'); colCyl(x, y, z, r * .98, r * 1.45); };
  dynia(-39.7, 39.3, 1.6); dynia(44, 40.5, 1.8); dynia(58, 31.5, 1.4); dynia(-58, -39, 1.5); dynia(4, -5, 1.3);
  // karoca z dyni na długiej uliczce
  { const x = -2, z = 25, y = g(x, z), r = 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P().add(G.sph, i % 2 ? '#ffb04a' : '#ff9a3c', xf(x + Math.cos(a) * r * .45, y + 2.7, z + Math.sin(a) * r * .4, 0, 0, 0, r * .62, r * .85, r * .58)); } P().add(rbox(1.3, 1.5, 3.5, .2), '#fff3c4', xf(x, y + 2.7, z)); for (const a of [-1.7, 1.7]) for (const b of [-1.5, 1.5]) { P().add(new THREE.TorusGeometry(.8, .13, 8, 20), '#ffd23f', xf(x + a, y + .9, z + b)); for (let i = 0; i < 4; i++) P().add(limb([x + a + Math.cos(i * .785) * .75, y + .9 + Math.sin(i * .785) * .75, z + b], [x + a - Math.cos(i * .785) * .75, y + .9 - Math.sin(i * .785) * .75, z + b], .05), '#ffd23f'); } P().add(G.sph, '#ffd23f', xf(x, y + 4.6, z, 0, 0, 0, .3)); colBox(x, y + 2.2, z, 4.6, 4.4, 3.2); }
  // podest na placu zamkowym i tron
  span(31, 2, -45, 45, 2.55, -39, '#c79be8', { m: 'plastic', r: .15 }); P().add(rbox(2.4, 1.2, 1.8, .2), '#ffd23f', xf(38, 3.1, -43.4)); P().add(rbox(2.4, 3.6, .5, .2), '#ffd23f', xf(38, 4.2, -44.4)); P().add(rbox(1.7, .3, 1.4, .1), '#d8568f', xf(38, 3.8, -43.3)); for (const s of [-1, 0, 1]) P().add(G.sph, s ? '#5fd0f0' : '#ff5a8f', xf(38 + s * .9, 6.1, -44.4, 0, 0, 0, .28)); colBox(38, 3.8, -43.8, 2.4, 2.6, 2);
  // studnia i fontanna na startach
  { const x = -47.5, z = 9.5, y = g(x, z); P().add(new THREE.CylinderGeometry(1.5, 1.6, 1.4, 20), '#c9bfd6', xf(x, y + .7, z)); P().add(G.cyl, '#2fa9e0', xf(x, y + 1.36, z, 0, 0, 0, 1.2, .1, 1.2)); for (const s of [-1, 1]) F().add(limb([x + s * 1.3, y + 1, z], [x + s * 1.3, y + 3.6, z], .13), '#a9743f'); F().add(prism(3.8, 1.3, 2.8), '#e0564f', xf(x, y + 3.5, z)); colCyl(x, y, z, 1.6, 1.4); }
  // zaczarowany groch: pnącze, po którym można wejść nad ogród
  { const x = 48, z = 25, y = g(x, z); let a = [x, y, z]; for (let i = 1; i <= 18; i++) { const b = [x + Math.sin(i * .8) * .45, y + i * .62, z + Math.cos(i * .8) * .45]; P().add(limb(a, b, .42 - i * .012), '#4fa845'); if (i % 2) P().add(G.sphL, '#6cc95a', xf(b[0] + Math.cos(i * 2) * .9, b[1], b[2] + Math.sin(i * 2) * .9, .3, -i * 2, .2, .8, .12, .45)); a = b; } colCyl(x, y, z, .7, 11.2); P().add(G.cyl, '#5fbf4e', xf(x, y + 11.3, z, 0, 0, 0, 2.3, .3, 2.3)); colCyl(x, y + 11.1, z, 2.3, .35, { oneway: true, nav: false }); }
  // grzyby-trampoliny
  const grzyb = (x, z, r, c) => { const y = g(x, z), m = new THREE.Group(), q = new Merge(); q.add(G.cyl, '#fff3dc', xf(0, .7, 0, 0, 0, 0, r * .42, 1.4, r * .42)); q.add(new THREE.SphereGeometry(1, 24, 10, 0, 6.2832, 0, 1.6), c, xf(0, 1.1, 0, 0, 0, 0, r, .95, r)); for (let i = 0; i < 7; i++) { const a = i * .9, k = i ? .62 : 0; q.add(G.sphL, W, xf(Math.cos(a) * r * k, 1.1 + .93 * Math.sqrt(1 - k * k), Math.sin(a) * r * k, 0, 0, 0, .3, .13, .3)); } const o = q.mesh(M.plastic); m.add(o); m.position.set(x, y, z); root.add(m); colCyl(x, y, z, r * .9, 1.95, { bounce: 15, skin: m, jelly: true, sq: 0, block2: true }); };
  grzyb(-19, 42.6, 1.5, '#ff5a5f'); grzyb(-57.5, -26, 1.5, '#8f6bff'); grzyb(20.5, 25, 1.4, '#ff6fb5'); grzyb(43.4, -31, 1.5, '#ff9f1c'); grzyb(-19.6, 10.6, 1.4, '#3a9bff');
  // chorągiewki nad uliczkami
  const sznur = (a, b) => { const A = V3(...a), B = V3(...b), n = Math.round(A.distanceTo(B) / 1.1); let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = A.clone().lerp(B, t); q.y -= Math.sin(t * Math.PI) * 1.2; const e = [q.x, q.y, q.z]; P().add(limb(p, e, .035), W); if (i < n) P().add(new THREE.ConeGeometry(.34, .8, 3), RAINBOW[i % 8], xf(q.x, q.y - .42, q.z, Math.PI, Math.atan2(b[0] - a[0], b[2] - a[2]), 0, 1, 1, .2)); p = e; } };
  for (const [a, b] of [[[-34, 8.5, -2], [-24, 8.5, 3]], [[-22, 8.5, -15], [-19, 8.5, -7]], [[-4, 9, -7], [0, 9.3, 13]], [[26, 8.5, -7], [30, 8.5, 5]], [[-18, 9, 31], [-14, 9, 39]], [[1, 9, 31], [5, 9, 23]], [[-60, 10, -8], [-44, 10, -12]], [[40, 8.5, -13], [60, 8.5, -6]], [[14, 9.5, -28], [30, 9.5, -45]], [[20, 10, 23], [34, 10.4, 45]]]) sznur(a, b);

  // ---------- latarnie ----------
  const latarnia = (x, z, dx, dz) => { const y = g(x + dx, z + dz) + 4.3; P().add(limb([x, y + .5, z], [x + dx * .9, y + .75, z + dz * .9], .08), '#59627a'); P().add(G.cone, '#59627a', xf(x + dx * .9, y + .55, z + dz * .9, 0, 0, 0, .5, .45, .5)); Swiatla.dodaj({ x: x + dx * .9, y, z: z + dz * .9, skala: .34, r: .75, noc: 24, zas: 34 }); };
  for (const [x, z, a, b] of [[-60, -20, 1, 0], [-44, 9, -1, 0], [-60, 18, 1, 0], [-38, 28, -1, 0], [-28, -15, 0, 1], [-24, 1, -1, 0], [0, -7, 0, 1], [9, -15, 0, 1], [30, 5, 0, -1], [8, 13, 0, -1], [18, 45, 0, -1], [50, 24, -1, 0], [34, 45, 0, -1], [60, 0, -1, 0], [60, 24, -1, 0], [14, -31, 1, 0], [46, -40, -1, 0], [-16, 31, 0, 1], [4, 31, 0, -1]]) latarnia(x, z, a, b);
  for (const [x, z, c] of [[-36, -33, '#8f6bff'], [-27, -31, '#d8568f'], [-16, -34, '#3f7fd0'], [-7, -38, '#2f9f8f'], [3, -38, '#e0803a'], [-16, -20, '#8f6bff'], [-31, 35, '#3f7fd0']]) { const y = g(x, z); Swiatla.wisi(x, y + 3.5, z, y + 4.7 + (z === -20 ? .4 : 0), .24, c, { noc: 9, dzien: 5, zas: 20, ciemno: .75, zasC: 9, blisko: 60, r: .6 }); }
  // wajcha dnia i nocy
  { const x = 37, z = -6.4, y = 0; solid(x, y, z, 1.8, 2.6, 1, '#8f6bff', { m: 'plastic', lightSwitch: true }); P().add(rbox(1.3, 1.5, .1, .04), W, xf(x, 1.5, z + .52)); P().add(G.cyl, '#ffd23f', xf(x - .3, 1.8, z + .58, N, 0, 0, .26, .06, .26)); P().add(G.sphL, '#3d4a9a', xf(x + .3, 1.8, z + .58, 0, 0, 0, .24, .24, .06)); switchKnob = new THREE.Mesh(rbox(.2, .8, .2, .06), mat({ color: '#ff5a5f', roughness: .3 })); switchKnob.position.set(x, 1.3, z + .7); root.add(switchKnob); }

  // ---------- niebo i okolica ----------
  const st = tex(16, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5a7df0'); q.addColorStop(.28, '#9db4ff'); q.addColorStop(.42, '#ffc9ea'); q.addColorStop(.5, '#fff0d6'); q.addColorStop(1, '#c9ecc0'); c.fillStyle = q; c.fillRect(0, 0, w, h); });
  World.sky = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 20), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide, depthWrite: false })); World.sky.renderOrder = -2; root.add(World.sky);
  const sp = []; for (let i = 0; i < 480; i++) { const a = srnd(6.283), b = srnd(.12, 1.5); sp.push(Math.cos(a) * Math.cos(b) * 315, Math.sin(b) * 315, Math.sin(a) * Math.cos(b) * 315); } const sq = new THREE.BufferGeometry(); sq.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); World.stars = new THREE.PointsMaterial({ color: '#fff6c8', size: 3.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }); root.add(new THREE.Points(sq, World.stars));
  const chm = new Merge(); for (let i = 0; i < 16; i++) { const a = i * .393 + srnd(.25), d = srnd(180, 250), x = Math.cos(a) * d, z = Math.sin(a) * d, y = srnd(55, 115), s = srnd(8, 15); for (const [u, v, r] of [[0, 0, 1], [-1.2, -.25, .7], [1.2, -.2, .75], [.4, .45, .75], [-.5, .3, .65]]) chm.add(G.sphL, i % 3 ? '#ffffff' : '#ffe0f2', xf(x - Math.sin(a) * u * s, y + v * s, z + Math.cos(a) * u * s, 0, 0, 0, r * s, r * s * .62, r * s)); } const cm = chm.mesh(M.fuzzy, false); cm.receiveShadow = false; root.add(cm);
  const far = new Merge(); far.add(new THREE.CylinderGeometry(320, 320, 1, 48), '#8ed672', xf(0, -1.7, 0));
  for (let i = 0; i < 26; i++) { const a = i * .2417, d = srnd(125, 200); far.add(G.sphL, pickS(['#84d06a', '#96dc78', '#73c65e', '#a4d98f']), xf(Math.cos(a) * d, -6, Math.sin(a) * d, 0, 0, 0, srnd(28, 46), srnd(14, 30), srnd(28, 46))); }
  for (let i = 0, n = 0; i < 700 && n < 110; i++) { const x = srnd(-130, 130), z = srnd(-120, 120), s = srnd(1.1, 1.9); if (Math.abs(x) < 70 && Math.abs(z) < 56 || Math.abs(x) < 42 && z < -56) continue; n++; far.add(new THREE.CylinderGeometry(.4, .6, 5, 6), '#a86c42', xf(x, 1, z, 0, 0, 0, s)); const c = pickS(['#ff9fd0', '#ffc2e2', '#7fd06a', '#ffd67a', '#b69cff']); far.add(G.sphL, c, xf(x, 6 * s, z, 0, 0, 0, 3 * s)); far.add(G.sphL, c, xf(x + 1.8 * s, 4.8 * s, z + s, 0, 0, 0, 2.1 * s)); }
  // zamek za murem
  const zw = (x, z, r, h, c, d) => { far.add(G.cyl, c, xf(x, h / 2, z, 0, 0, 0, r, h, r)); far.add(G.cyl, W, xf(x, h, z, 0, 0, 0, r * 1.15, 1.4, r * 1.15)); far.add(G.cone, d, xf(x, h + r * 1.7, z, 0, 0, 0, r * 1.35, r * 3.2, r * 1.35)); for (const y of [.45, .75]) far.add(G.box, '#ffe27a', xf(x, h * y, z + r, 0, 0, 0, r * .4, r * .75, .3)); };
  far.add(G.box, '#fbe6ff', xf(0, 10, -92, 0, 0, 0, 52, 24, 22)); far.add(G.box, '#ffeef8', xf(0, 20, -96, 0, 0, 0, 30, 34, 18)); for (const [x, z, r, h, d] of [[-27, -82, 5, 32, '#d8568f'], [27, -82, 5, 32, '#d8568f'], [-14, -88, 4, 46, '#7a55c0'], [14, -88, 4, 46, '#7a55c0'], [0, -98, 6, 60, '#3f7fd0'], [-36, -96, 4, 26, '#3f7fd0'], [36, -96, 4, 26, '#3f7fd0']]) zw(x, z, r, h, '#fff4fc', d); for (let i = -24; i <= 24; i += 4) far.add(G.box, W, xf(i, 23, -81.4, 0, 0, 0, 2, 2, 1.4));
  root.add(far.mesh(M.matte, false));
  // tęcza
  RAINBOW.slice(0, 7).forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(112 - i * 3, 1.6, 8, 60, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .42, depthWrite: false })); m.position.set(30, -8, -175); root.add(m); });

  // ---------- piłki, skrzynki do przewracania, premie ----------
  const pas = ['#ff5a5f', '#ffffff', '#3a9bff', '#ffffff', '#ffd23f', '#ffffff']; for (const [x, z, r] of [[-28, 6, 1], [30, 38, 1.1], [44, 3, 1], [-50, -24, 1.1], [30, -30, 1], [-10, 36, .9]]) ball(x, g(x, z) + r, z, r, pas);
  for (const [x, z] of [[-38, -31.4], [8, 9.4], [57, 41], [-52, 36]]) { block(x, g(x, z), z, 1.6, .2, x & 7).mesh.material = drewno; }
  const pw = (type, x, z, y = g(x, z)) => powerups.push(makePower(type, x, y, z));
  pw('bateria', -51, -38); pw('bateria', -57, 33); pw('bateria', -2, -1); pw('bateria', 28, -14); pw('bateria', 56, 21); pw('bateria', 20, 18); pw('bateria', 5, 26); pw('bateria', -21, -37);
  pw('gwiazda', -17, 43.2); pw('gwiazda', 34, -42, 2.55); pw('gwiazda', 11, 8.6); pw('gwiazda', -16, -18); pw('gwiazda', 48, 25, g(48, 25) + 11.4);
  map.spots = { base: [[-54, 0, 4], [54, 0, 0]], oven: [[20, -30, 2, -.3], [-7, 35, 2, 3.11]] };
  map.perches = [{ a: [21, -34], t: [24, 4.6, -34] }, { a: [35, -24], t: [36, 4.6, -27] }, { a: [-3, 0], t: [-3, 2.4, 3.6] }, { a: [33, 30], t: [31, 6.6, 32.4] }, { a: [-17, 36], t: [-16, 4.4, 32.4] }, { a: [45, -6], t: [46, 2.4, -9] }, { a: [-45, 36], t: [-46, 4.4, 32] }];
  map.lubiane = [[-28, 0], [0, -3], [20, -1], [-22, -11], [10, -11], [-29, 9], [9, 9], [20, 18], [-27, -33], [-2, -38], [20, -31], [32, -30], [43, -40], [28, -12], [43, -17], [-31, 35], [-12, 33], [2, 29], [12, 27], [27, 30], [40, 34], [55, 24], [-50, 30], [-51, -34], [-19, 41]];
  map.upd = (dt, t) => { for (const f of upd) f(dt, t); };
}
