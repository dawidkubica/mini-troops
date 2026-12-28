// Czwarta mapa: osiedle domków.
// Ulica biegnie wzdłuż osi X, rzeka przecina ją w środku. Po obu stronach stoją domki, do których można wejść.

const OSIEDLE = { id: 'osiedle', name: 'Osiedle domków', opis: 'Podwórka, rzeka i ulica', light: .84,
  base: [[[-57, -2], [-54, 2], [-57, 5], [-53, -5], [-57, -6]], [[57, 2], [54, -2], [57, -5], [53, 5], [57, 6]]],
  spawns: [[-57, 0], [57, 0], [-57, -41], [-31, -42], [-14, -40], [16, -41], [35, -40], [57, -41], [-57, 41], [-35, 42], [-15, 41], [15, 41], [31, 42], [57, 41]] };
const RZEKA = { w: 7.2, d: 2.8, x: z => Math.sin(z * .1) * 3 };

function buildEstate(map) {
  const upd = [], P = () => deco.plastic, F = () => deco.matte, W = '#fffaf0';
  const at = (x, z, a, b, yaw) => [x + a * Math.cos(yaw) + b * Math.sin(yaw), z - a * Math.sin(yaw) + b * Math.cos(yaw)];
  const slabBox = (x0, z0, x1, z1, top, c) => F().add(G.box, c, xf((x0 + x1) / 2, top - .06, (z0 + z1) / 2, 0, 0, 0, x1 - x0, .12, z1 - z0));

  // ---------- teren i rzeka ----------
  const ground = (x, z) => { const d = Math.abs(x - RZEKA.x(z)); return d >= RZEKA.w ? 0 : -RZEKA.d * smooth(RZEKA.w, 3, d); };
  const floor = colBox(0, -5, 0, 200, 2, 200, 0, { climb: false, nav: false, floor: true, noRay: true });
  World.terrain = { at: ground, col: floor }; World.liquid = ['#2fb8e6', '#8fe3ff', '#ffffff']; World.level = -.04; World.starMin = 0;
  const hill = (x, z) => ground(x, z) + smooth(68, 130, Math.max(Math.abs(x), Math.abs(z) * 1.15)) * (13 + Math.sin(x * .05) * 6 + Math.cos(z * .06 + 1) * 5) * smooth(9, 34, Math.abs(x - RZEKA.x(z))) * smooth(9, 30, Math.abs(z));
  const range = (a, b, s) => { const r = []; for (let v = a; v <= b + .001; v += s) r.push(v); return r; };
  const patch = (xs, zs, skip) => {
    const p = [], c = [], id = [], n = xs.length, k = new THREE.Color();
    for (const z of zs) for (const x of xs) { const h = hill(x, z), q = Math.sin(x * 1.3 + z * .7) * Math.sin(z * 1.1 - x * .5) * .5 + .5; p.push(x, h, z); _c.set((Math.floor(x / 4) & 1) ? '#74cf52' : '#68c54a').lerp(k.set('#55b443'), q * .5); if (h < -.02) _c.lerp(k.set('#e2c684'), smooth(0, -.5, h)); c.push(_c.r, _c.g, _c.b); }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { if (skip && skip((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue; const a = j * n + i; id.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); const m = new THREE.Mesh(g, M.matte); m.receiveShadow = true; root.add(m);
  };
  patch(range(-66, 66, 1), range(-50, 50, 1)); patch(range(-166, 166, 4), range(-170, 170, 4), (x, z) => Math.abs(x) < 66 && Math.abs(z) < 50);
  const wt = tex(256, 512, (c, w, h) => { c.fillStyle = '#2bb6e0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { c.strokeStyle = i % 2 ? 'rgba(170,240,255,.55)' : 'rgba(10,120,185,.35)'; c.lineWidth = srnd(3, 8); const x = srnd(w), y = srnd(h), l = srnd(40, 110); for (const u of [-h, 0, h]) for (const o of [-w, 0, w]) { c.beginPath(); c.moveTo(x + o, y + u); c.quadraticCurveTo(x + 10 + o, y + l / 2 + u, x + o, y + l + u); c.stroke(); } } }, true); wt.repeat.set(2, 24);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(26, 340), mat({ map: wt, roughness: .12, transparent: true, opacity: .78 }, 1)); water.rotation.x = -Math.PI / 2; water.position.y = -.08; water.receiveShadow = true; root.add(water);
  upd.push((dt, t) => { wt.offset.y = t * .05; });

  // ---------- niebo i okolica ----------
  const st = tex(16, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2f8ff0'); q.addColorStop(.32, '#74c4ff'); q.addColorStop(.49, '#dff4ff'); q.addColorStop(1, '#bfe9d0'); c.fillStyle = q; c.fillRect(0, 0, w, h); });
  World.sky = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 20), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide, depthWrite: false })); World.sky.renderOrder = -2; root.add(World.sky);
  const sp = []; for (let i = 0; i < 420; i++) { const a = srnd(6.283), b = srnd(.12, 1.5); sp.push(Math.cos(a) * Math.cos(b) * 315, Math.sin(b) * 315, Math.sin(a) * Math.cos(b) * 315); } const sq = new THREE.BufferGeometry(); sq.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); World.stars = new THREE.PointsMaterial({ color: '#fff6c8', size: 3.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }); root.add(new THREE.Points(sq, World.stars));
  const clouds = new Merge(); for (let i = 0; i < 16; i++) { const a = i * .393 + srnd(.25), d = srnd(180, 250), x = Math.cos(a) * d, z = Math.sin(a) * d, y = srnd(60, 120), s = srnd(8, 15); for (const [u, v, r] of [[0, 0, 1], [-1.2, -.25, .7], [1.2, -.2, .75], [.4, .45, .75], [-.5, .3, .65]]) clouds.add(G.sphL, '#ffffff', xf(x - Math.sin(a) * u * s, y + v * s, z + Math.cos(a) * u * s, 0, 0, 0, r * s, r * s * .62, r * s)); } const cm = clouds.mesh(M.fuzzy, false); cm.receiveShadow = false; root.add(cm);
  const prism = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.lineTo(-d / 2, 0); const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g; };   // dwuspadowy dach, kalenica wzdłuż X
  const far = new Merge(), farTree = (x, z, s) => { const y = hill(x, z) - .3; if (srnd() < .3) { for (let i = 0; i < 3; i++) far.add(new THREE.ConeGeometry(1, 1, 7), i % 2 ? '#2f9a5a' : '#38ab64', xf(x, y + (2.4 + i * 2.1) * s, z, 0, 0, 0, (3 - i * .7) * s, 3.4 * s, (3 - i * .7) * s)); } else { far.add(new THREE.CylinderGeometry(.4, .6, 4, 6), '#a86c42', xf(x, y + 2 * s, z, 0, 0, 0, s)); const c = pick2(['#4db848', '#5fc955', '#43a83f']); far.add(G.sphL, c, xf(x, y + 6 * s, z, 0, 0, 0, 3 * s)); far.add(G.sphL, c, xf(x + 1.7 * s, y + 5 * s, z + s, 0, 0, 0, 2 * s)); } };
  const pick2 = a => a[srnd(a.length) | 0];
  for (let i = 0, n = 0; i < 900 && n < 150; i++) { const x = srnd(-150, 150), z = srnd(-150, 150); if ((Math.abs(x) < 67 && Math.abs(z) < 53) || Math.abs(x - RZEKA.x(z)) < 13 || Math.abs(z) < 14) continue; farTree(x, z, srnd(1, 1.7)); n++; }
  for (const s of [-1, 1]) for (const [x, c, r] of [[-52, '#ffd9a0', '#e0564f'], [-27, '#bfe6ff', '#4d6fd0'], [27, '#ffc9dc', '#7a55c0'], [52, '#d8f5c0', '#e0803a']]) { const z = s * 66, y = hill(x, z); far.add(G.box, c, xf(x, y + 3.4, z, 0, 0, 0, 14, 7, 11)); far.add(prism(16, 5, 13), r, xf(x, y + 6.9, z)); for (const a of [-4, 0, 4]) far.add(G.box, '#6fb7dc', xf(x + a, y + 4, z - s * 5.55, 0, 0, 0, 2.2, 2.4, .1)); }
  for (const s of [-1, 1]) for (const [x, z, c, r] of [[84, -20, '#fff0b8', '#2f9f8f'], [84, 20, '#ffd0b8', '#c4504a'], [108, -20, '#d8ecff', '#5b6fd8'], [108, 21, '#e8d8ff', '#e0803a']]) { const X = x * s, y = hill(X, z); far.add(G.box, c, xf(X, y + 3, z, 0, 0, 0, 13, 7, 11)); far.add(prism(15, 5, 13), r, xf(X, y + 6.4, z)); }
  root.add(far.mesh(M.matte, false));

  // ---------- ulica ----------
  const road = '#6c7288', walk = '#e9dcc6';
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -170 : 9.4, x1 = s < 0 ? -9.4 : 170; slabBox(x0, -5, x1, 5, .05, road);
    for (const q of [-1, 1]) { const z = q * 6.6; slabBox(x0, z - 1.4, x1, z + 1.4, .09, walk); slabBox(x0, q * 5.1 - .16, x1, q * 5.1 + .16, .13, '#fffaf0'); for (let i = 0; i < 26; i++) { const x = s * (11 + i * 2); slabBox(x - .04, z - 1.4, x + .04, z + 1.4, .1, '#d3c3a8'); } }
    for (let i = 0; i < 26; i++) if (i !== 1) slabBox(s * (14 + i * 5) - 1.2, -.14, s * (14 + i * 5) + 1.2, .14, .07, '#fff7d6');
    for (let i = 0; i < 6; i++) slabBox(s * 18.6 - 1.6, -4.2 + i * 1.55, s * 18.6 + 1.6, -3.4 + i * 1.55, .08, '#ffffff');
  }
  // most drogowy z kamiennymi murkami i dwie kładki w ogródkach
  const bridge = (x, z, w, d, top, deck, wall) => {
    solid(x, top - .5, z, w, .5, d, deck, { r: .05, bridge: true, climb: false });
    for (const s of [-1, 1]) colBox(x, top - 1.2, z + s * (d / 2 - .2), w, 4.8 , .5, 0, {}); if (wall) wall();
  };
  bridge(0, 0, 20, 16.4, .1, walk, () => {
    F().add(G.box, road, xf(0, .06, 0, 0, 0, 0, 20, .14, 10)); for (const x of [-7, -2.3, 2.3, 7]) slabBox(x - 1.1, -.14, x + 1.1, .14, .16, '#fff7d6'); for (const q of [-1, 1]) slabBox(-10, q * 5.1 - .16, 10, q * 5.1 + .16, .17, '#fffaf0');
    for (const s of [-1, 1]) { const z = s * 8; for (let i = 0; i < 9; i++) F().add(rbox(2.24, 1.2, .8, .18), i % 2 ? '#d8a27e' : '#e4b48e', xf(-9 + i * 2.25, .5, z)); F().add(rbox(20.6, .3, 1.1, .12), '#fff0da', xf(0, 1.2, z)); for (const x of [-10, 10]) { F().add(rbox(1.3, 2.4, 1.3, .2), '#c98f6c', xf(x, 1, z)); P().add(G.sph, '#ffd23f', xf(x, 2.6, z, 0, 0, 0, .55)); } for (const x of [-4, 4]) F().add(G.cyl, '#c98f6c', xf(x, -1.6, z, 0, 0, 0, .9, 3, .9)); }
  });
  for (const z of [-33, 34]) { const x = Math.round(RZEKA.x(z)); bridge(x, z, 18, 4.6, .16, '#a86c42', () => { for (let i = 0; i < 14; i++) F().add(rbox(1.2, .16, 4.7, .05), i % 2 ? '#d29a5e' : '#c48a50', xf(x - 8.3 + i * 1.28, .16, z)); for (const s of [-1, 1]) { for (const a of [-8.6, -4.3, 0, 4.3, 8.6]) { P().add(G.cyl, '#d9483f', xf(x + a, .4, z + s * 2.1, 0, 0, 0, .2, 2.2, .2)); P().add(G.sphL, '#ffd23f', xf(x + a, 1.55, z + s * 2.1, 0, 0, 0, .28)); } P().add(limb([x - 8.6, 1.2, z + s * 2.1], [x + 8.6, 1.2, z + s * 2.1], .12), '#ff6a5a'); P().add(limb([x - 8.6, .65, z + s * 2.1], [x + 8.6, .65, z + s * 2.1], .1), '#ff6a5a'); } }); }

  // ---------- drzewa, płoty, żywopłoty ----------
  const apple = (x, z, s = 1, kind = 0) => {
    const T = [['#4db848', '#5fc955', '#43a83f'], ['#ffb3d1', '#ff9cc4', '#ffc8de'], ['#8fd64a', '#7cc63e', '#a4e05c']][kind]; F().add(limb([x, -.3, z], [x, 4.6 * s, z], .6 * s, .42 * s), '#a86c42');
    for (const [a, h, b, r, c] of [[0, 6.6, 0, 2.7, 0], [1.6, 5.7, .8, 1.9, 1], [-1.5, 5.9, -.7, 2, 2], [.2, 5.6, -1.7, 1.7, 1], [-.3, 8.3, .2, 1.7, 1]]) F().add(G.sphL, T[c], xf(x + a * s, h * s, z + b * s, 0, 0, 0, r * s));
    if (kind !== 1) for (let i = 0; i < 9; i++) { const a = i * 2.4, h = -.5 + (i % 4) * .33, q = Math.sqrt(1 - h * h) * 2.75 * s; P().add(G.sphL, kind ? '#ffd23f' : '#ff4a4a', xf(x + Math.cos(a) * q, (6.6 + h * 2.6) * s, z + Math.sin(a) * q, 0, 0, 0, .34)); }
    colCyl(x, -.3, z, .55 * s, 4.7 * s); colSph(x, 6.6 * s, z, 2.8 * s, kind === 1 ? {} : { nut: true });
  };
  const fence = (x0, z0, x1, z1, c = '#ffffff') => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .75), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), w = ax ? L : .16, d = ax ? .16 : L, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const y of [.45, 1.05]) F().add(G.box, c, xf(cx, y, cz, 0, 0, 0, w, .16, d)); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); F().add(G.box, c, xf(x, .7, z, 0, 0, 0, ax ? .36 : .2, 1.4, ax ? .2 : .36)); F().add(new THREE.ConeGeometry(.26, .3, 4), c, xf(x, 1.53, z, 0, Math.PI / 4)); } colBox(cx, .75, cz, w, 1.5, d); };
  const hedge = (x0, z0, x1, z1, h = 1.7) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2.4), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0); for (let i = 0; i < n; i++) { const k = (i + .5) / n, x = lerp(x0, x1, k), z = lerp(z0, z1, k); F().add(rbox(ax ? L / n + .3 : 1.5, h * srnd(.95, 1.08), ax ? 1.5 : L / n + .3, .5), i % 2 ? '#3fa24a' : '#48b052', xf(x, h / 2, z)); if (i % 3 === 0) P().add(G.sphL, pick2(['#ff8fb8', '#ffd23f', '#ffffff']), xf(x + (ax ? .3 : .75), h * .7, z + (ax ? .75 : .3), 0, 0, 0, .22)); } colBox((x0 + x1) / 2, h / 2, (z0 + z1) / 2, ax ? L : 1.4, h, ax ? 1.4 : L); };

  // ---------- domki ----------
  // a: wzdłuż X, b: w stronę ulicy; dir mówi, w którą stronę patrzy front
  const house = (X, Z, dir, o) => {
    const zz = b => Z + b * dir, B = (a0, y0, b0, a1, y1, b1, c, k) => span(X + a0, y0, Math.min(zz(b0), zz(b1)), X + a1, y1, Math.max(zz(b0), zz(b1)), c, { r: .06, ...k }), H = 5;
    const deckP = (a, y, b, c, g, ...r) => P().add(g, c, xf(X + a, y, zz(b), ...r));
    // ściana z otworami; along 'a' (front i tył) albo 'b' (boki)
    const wall = (along, fix, from, to, holes) => {
      const put = (u0, y0, u1, y1) => { if (u1 - u0 < .02 || y1 - y0 < .02) return; along === 'a' ? B(u0, y0, fix - .22, u1, y1, fix + .22, o.wall) : B(fix - .22, y0, u0, fix + .22, y1, u1, o.wall); };
      let u = from; for (const [c, w, y0, y1, glass] of holes) {
        put(u, 0, c - w / 2, H); put(c - w / 2, 0, c + w / 2, y0); put(c - w / 2, y1, c + w / 2, H); u = c + w / 2; const m = (y0 + y1) / 2, h = y1 - y0;
        const bar = (du, y, lw, lh) => along === 'a' ? F().add(G.box, W, xf(X + c + du, y, zz(fix), 0, 0, 0, lw, lh, .62)) : F().add(G.box, W, xf(X + fix, y, zz(c + du), 0, 0, 0, .62, lh, lw));
        bar(-w / 2 - .1, m, .22, h + .2); bar(w / 2 + .1, m, .22, h + .2); bar(0, y1 + .1, w + .42, .22); if (glass) { bar(0, y0 - .1, w + .7, .22); along === 'a' ? glassPane(X + c, m, zz(fix), w, h, .14) : glassPane(X + fix, m, zz(c), .14, h, w); }
      } put(u, 0, to, H);
    };
    const back = o.flat ? -4.6 : 4;
    wall('a', 5.78, -7, 7, [[-4.6, 2.6, 1.4, 3.6, 1], [0, 4, 0, 3.7], [4.6, 2.6, 1.4, 3.6, 1]]);
    wall('a', -5.78, -7, 7, o.flat ? [[back, 4, 0, 3.7], [4.4, 2.6, 1.6, 3.6, 1]] : [[-3.6, 3.4, 1.6, 3.6, 1], [back, 4, 0, 3.7]]);
    for (const s of [-1, 1]) wall('b', s * 6.78, -5.56, 5.56, [[.4, 4.4, 1.4, 3.7, 1]]);
    slabBox(X - 6.6, Z - 5.6, X + 6.6, Z + 5.6, .06, o.floor); F().add(G.cyl, o.rug, xf(X, .06, zz(-.4), 0, 0, 0, 2.6, .06, 2)); F().add(G.cyl, W, xf(X, .065, zz(-.4), 0, 0, 0, 1.9, .06, 1.4));
    // otwarte skrzydło drzwi, ganek i latarenka
    for (const s of [-1, 1]) { F().add(rbox(1.15, 3.6, .14, .05), o.door, xf(X + s * 2.75, 1.85, zz(6.12))); P().add(G.sphL, '#ffd23f', xf(X + s * 3.12, 1.8, zz(6.24), 0, 0, 0, .13)); }
    slabBox(X - 2.6, Math.min(zz(6), zz(8)), X + 2.6, Math.max(zz(6), zz(8)), .12, '#d9a07a'); for (const s of [-2.4, 2.4]) { P().add(G.cyl, W, xf(X + s, 2.05, zz(7.8), 0, 0, 0, .2, 4.1, .2)); colCyl(X + s, 0, zz(7.8), .22, 4.1); } B(-3, 4.1, 5.9, 3, 4.4, 8.2, o.roof, { r: .12, m: 'plastic' });
    for (const s of [-4.6, 4.6]) { F().add(rbox(3, .5, .6, .1), '#c98a4b', xf(X + s, 1, zz(6.3))); for (let i = 0; i < 6; i++) P().add(G.sphL, RAINBOW[(i * 3 + (s > 0 ? 1 : 0)) % 8], xf(X + s - 1.2 + i * .48, 1.4, zz(6.3), 0, 0, 0, .24)); }
    if (o.flat) {      // piętro z tarasem, schody w środku prowadzą przez otwór w suficie
      const C = o.roof; B(-7, H, -3.3, 7, H + .3, 6, W); B(-7, H, -6, -3, H + .3, -3.3, W); B(2.4, H, -6, 7, H + .3, -3.3, W); B(-3, H, -6, 2.4, H + .3, -5.6, W);
      for (const s of [-1, 1]) { B(-7, H + .3, s * 5.78 - .22, 7, H + 1.3, s * 5.78 + .22, C); B(s * 6.78 - .22, H + .3, -5.56, s * 6.78 + .22, H + 1.3, 5.56, C); }
      const A = { x: X + 5.6, y: -.2, z: zz(-4.4) }, E = { x: X - 3, y: H + .1, z: zz(-4.4) }, r = colRamp(A, E, 2.1), L = Math.hypot(8.6, H + .3), q = new Merge(); q.add(rbox(L, .3, 2.1, .06), '#c48a50'); for (let i = 0; i < L / .7 - 1; i++) q.add(rbox(.5, .16, 2.1, .05), i % 2 ? '#e0ad72' : '#d29a5e', xf(-L / 2 + .5 + i * .7, .17, 0)); const m = q.mesh(M.matte); m.matrixAutoUpdate = false; m.matrix.copy(r.m); root.add(m);
      // parasol, leżak i doniczki na tarasie
      const y = H + .3; P().add(G.cyl, W, xf(X + 3.6, y + 1.7, zz(2.6), 0, 0, 0, .12, 3.4, .12)); P().add(new THREE.ConeGeometry(2.5, 1.1, 8), '#ff5a5f', xf(X + 3.6, y + 3.6, zz(2.6))); P().add(new THREE.ConeGeometry(1.5, .72, 8), W, xf(X + 3.6, y + 3.92, zz(2.6))); colCyl(X + 3.6, y, zz(2.6), .2, 3.4); B(-5.6, y, 1.4, -2.6, y + .7, 3, '#35a7e8', { m: 'plastic', r: .2 }); for (const [a, b] of [[-6, -2], [6, -2], [6, 5]]) { P().add(G.cyl, '#e0704a', xf(X + a, y + .4, zz(b), 0, 0, 0, .5, .8, .5)); F().add(G.sphL, '#4db848', xf(X + a, y + 1.3, zz(b), 0, 0, 0, .8)); colCyl(X + a, y, zz(b), .55, 1.6); }
      map.perches.push({ a: [X - 6.4, zz(7.4)], t: [X - 5, y, zz(3.6)] });
    } else {           // spadzisty dach, po którym można chodzić
      B(-7, H, -6, 7, H + .3, 6, W); const top = H + 4; F().add(prism(13.9, 3.7, 12.2), o.wall, xf(X, H + .2, Z)); colBox(X, H + 1, Z, 13.8, 1.5, 6, 0, { climb: false }); colBox(X, H + 2, Z, 13.8, 1.8, 2.4, 0, { climb: false });
      for (const s of [-1, 1]) { const r = colRamp({ x: X, y: H + .15, z: Z + s * 6.1 }, { x: X, y: top - .1, z: Z }, 15), q = new Merge(), L = 8; q.add(rbox(L, .34, 15.4, .1), o.roof, xf(-.5, 0, 0)); for (let i = 0; i < 6; i++) q.add(rbox(.24, .16, 15.4, .06), o.roof2, xf(-L / 2 + .4 + i * 1.3, .2, 0)); const m = q.mesh(M.matte); m.matrixAutoUpdate = false; m.matrix.copy(r.m); root.add(m); }
      P().add(rbox(15.6, .4, .6, .15), o.roof2, xf(X, top + .2, Z)); solid(X + 4.4, H + 1, zz(-2.6), 1.6, 4.4, 1.6, '#d8705a', { r: .1 }); F().add(rbox(2, .4, 2, .1), W, xf(X + 4.4, H + 5.4, zz(-2.6)));
      for (const s of [-1, 1]) F().add(G.cyl, '#8fdcf5', xf(X + s * 6.98, H + 1.8, Z, 0, 0, Math.PI / 2, .9, .12, .9)); if (o.smoke) { const pf = []; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(G.sphL, smokeM); root.add(m); pf.push(m); } upd.push((dt, t) => pf.forEach((m, i) => { const k = (t * .16 + i / 5) % 1; m.position.set(X + 4.4 + k * 2.4, H + 5.8 + k * 5.5, zz(-2.6) - k); m.scale.setScalar((.3 + k * .9) * Math.min(1, (1 - k) * 4)); })); }
      map.perches.push({ a: [X - 6.4, zz(7.4)], t: [X - 4.5, top, Z] });
    }
    // meble
    const sofa = o.sofa; B(-6.4, 0, -2.6, -4.8, .9, 1.8, sofa, { m: 'plastic', r: .25 }); B(-6.5, .7, -2.7, -5.9, 1.9, 1.9, sofa, { m: 'plastic', r: .25 }); for (const b of [-1.7, .9]) deckP(-5.5, 1.1, b, W, rbox(.9, .4, 1.3, .18), 0, 0, .2);
    B(4.7, .9, .6, 6.3, 1.1, 3.4, '#e0ad72', { m: 'plastic', r: .08 }); for (const [a, b] of [[4.9, .9], [6.1, .9], [4.9, 3.1], [6.1, 3.1]]) P().add(G.cyl, '#b57a48', xf(X + a, .45, zz(b), 0, 0, 0, .1, .9, .1)); P().add(G.cyl, '#8f6bff', xf(X + 5.5, 1.3, zz(2), 0, 0, 0, .25, .5, .25)); for (let i = 0; i < 3; i++) P().add(G.sphL, RAINBOW[i], xf(X + 5.3 + i * .2, 1.75, zz(1.85 + (i % 2) * .3), 0, 0, 0, .2));
    if (!o.flat) { B(-6.4, 0, -5.5, .4, 1.4, -4.3, W, { m: 'plastic', r: .1 }); B(-6.5, 1.4, -5.5, .5, 1.55, -4.2, '#ff9f7a', { m: 'plastic', r: .05 }); for (const a of [-5.4, -3.6, -1.6]) P().add(G.cyl, ['#ff5a5f', '#ffd23f', '#3a9bff'][Math.round(-a) % 3], xf(X + a, 1.8, zz(-4.9), 0, 0, 0, .35, .5, .35)); }
    else { B(-6.5, 0, 3.4, -5, 2.6, 5.4, '#c98a4b', { r: .1 }); for (let i = 0; i < 7; i++) P().add(rbox(.12, .7, .22, .03), RAINBOW[i], xf(X - 4.95, 1.4, zz(3.75 + i * .23))); }
    P().add(G.cyl, '#ffd23f', xf(X, 4.75, Z, 0, 0, 0, .06, .5, .06)); P().add(new THREE.ConeGeometry(.8, .6, 16, 1, true), o.door, xf(X, 4.35, Z)); const bulb = new THREE.Mesh(G.sphL, glow); bulb.position.set(X, 4.15, Z); bulb.scale.setScalar(.32); root.add(bulb);
    // ścieżka do furtki i skrzynka na listy
    slabBox(X - 1.4, Math.min(zz(8), zz(14)), X + 1.4, Math.max(zz(8), zz(14)), .07, '#f0dcb8'); P().add(G.cyl, '#8c5836', xf(X + 2.6, .7, zz(13), 0, 0, 0, .13, 1.4, .13)); P().add(rbox(.8, .7, 1.1, .2), o.roof, xf(X + 2.6, 1.6, zz(13))); colCyl(X + 2.6, 0, zz(13), .4, 1.9);
    const f0 = zz(13.4); fence(X - 8.6, f0, X - 2.6, f0, o.fence); fence(X + 3.4, f0, X + 6.6, f0, o.fence);
  };
  const glow = new THREE.MeshBasicMaterial({ color: '#fff3b0' }), smokeM = mat({ color: '#ffffff', roughness: 1, transparent: true, opacity: .8 }, .5); map.perches = [];
  house(-47, -22, 1, { wall: '#ffd27a', roof: '#e0564f', roof2: '#c4443f', door: '#3a9bff', floor: '#e8b980', rug: '#ff8fb8', sofa: '#ff6fb5', fence: '#ffffff', smoke: true });
  house(-21, -22, 1, { flat: true, wall: '#9fdcf5', roof: '#ff9f1c', door: '#ff5a5f', floor: '#f0cf9a', rug: '#5fd068', sofa: '#ffd23f', fence: '#fff0c8' });
  house(21, -22, 1, { wall: '#ffb3cc', roof: '#7a55c0', roof2: '#6644aa', door: '#ffd23f', floor: '#e8b980', rug: '#8f6bff', sofa: '#2ec4b6', fence: '#ffffff' });
  house(-21, 22, -1, { wall: '#c9ec9a', roof: '#3f74d0', roof2: '#3560b4', door: '#ff9f1c', floor: '#f0cf9a', rug: '#3a9bff', sofa: '#ff5a5f', fence: '#ffffff', smoke: true });
  house(21, 22, -1, { flat: true, wall: '#fff0b0', roof: '#2ec4b6', door: '#8f6bff', floor: '#e8b980', rug: '#ff9f1c', sofa: '#3a9bff', fence: '#ffe0ec' });
  house(47, 22, -1, { wall: '#d3c0ff', roof: '#e0803a', roof2: '#c46a2a', door: '#5fd068', floor: '#f0cf9a', rug: '#ffd23f', sofa: '#8f6bff', fence: '#ffffff' });

  // ---------- samochody ----------
  const carMesh = (g, c, van) => {
    g.add(rbox(6, 1.2, 2.8, .4), c, xf(0, 1.1, 0)); if (van) { g.add(rbox(4.1, 2.5, 2.7, .3), '#fff6e4', xf(-.9, 2.8, 0)); g.add(rbox(1.7, 1.4, 2.5, .3), '#8fdcf5', xf(1.7, 2.2, 0)); g.add(rbox(1.9, .25, 2.6, .1), c, xf(1.6, 2.95, 0)); } else { g.add(rbox(3.2, 1.2, 2.5, .4), '#8fdcf5', xf(-.35, 2.1, 0)); g.add(rbox(2.8, .3, 2.5, .14), c, xf(-.35, 2.72, 0)); for (const a of [-1.75, -.3, 1.1]) g.add(rbox(.22, 1.1, 2.56, .06), c, xf(a, 2.2, 0)); }
    for (const a of [-1.9, 1.9]) for (const b of [-1.3, 1.3]) { g.add(G.cyl, '#3a3f55', xf(a, .62, b, Math.PI / 2, 0, 0, .62, .42, .62)); g.add(G.cyl, '#ffffff', xf(a, .62, b * 1.13, Math.PI / 2, 0, 0, .32, .2, .32)); }
    for (const b of [-.9, .9]) { g.add(G.sphL, '#fff6b0', xf(2.98, 1.25, b, 0, 0, 0, .16, .3, .34)); g.add(G.sphL, '#ff4a4a', xf(-2.98, 1.25, b, 0, 0, 0, .14, .24, .34)); } g.add(rbox(.2, .3, 2.4, .08), '#e8ecf5', xf(3, .75, 0)); g.add(rbox(.2, .3, 2.4, .08), '#e8ecf5', xf(-3, .75, 0));
  };
  const cars = [], car = (x, z, yaw, c) => { const g = new Merge(); carMesh(g, c); const m = g.mesh(M.plastic); m.position.set(x, .05, z); m.rotation.y = yaw; root.add(m); const k = { t: 0, m, x, z }, [a, b] = at(x, z, -.35, 0, yaw); k.l = new THREE.Mesh(G.sphL, new THREE.MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: .75 })); const [u, v] = at(x, z, 3.1, 0, yaw); k.l.position.set(u, 1.3, v); k.l.scale.set(.9, .6, .9); k.l.visible = false; root.add(k.l); colBox(x, .95, z, 6, 1.6, 2.8, yaw, { car: k }); colBox(a, 2.3, b, 3, 1.15, 2.4, yaw, { car: k }); cars.push(k); };
  const N = Math.PI / 2; for (const [x, s] of [[-36, -1], [-31.5, -1], [31.5, -1], [-31.5, 1], [31.5, 1], [36.5, 1]]) { slabBox(x - 2.1, s < 0 ? -20 : 8, x + 2.1, s < 0 ? -8 : 20, .06, '#cfc4b8'); }
  car(-36, -14, -N, '#ff5a5f'); car(31.5, -14.5, N, '#35a7e8'); car(-31.5, 14, N, '#ffd23f'); car(36.5, 14.5, -N, '#5fd068'); car(31.5, 13, N, '#ff8fb8');
  upd.push((dt, t) => { for (const k of cars) if (k.t > 0) { k.t -= dt; k.l.visible = k.t > 0 && Math.sin(t * 18) > 0; k.m.rotation.z = k.t > 0 ? Math.sin(t * 30) * .012 : 0; } });
  // duże auta stoją w poprzek raz z jednej, raz z drugiej strony, więc ulicą jedzie się slalomem
  for (const [x, s, c] of [[15.4, -1, '#ff5a5f'], [-15.4, 1, '#3a9bff'], [43.4, 1, '#5fd068'], [-43.4, -1, '#ff9f1c']]) { const q = new Merge(); carMesh(q, c, true); q.add(rbox(2.6, 1.2, .1, .04), c, xf(-1, 3, 1.38)); q.add(rbox(2.6, 1.2, .1, .04), c, xf(-1, 3, -1.38)); const m = q.mesh(M.plastic), z = s * 5.3; m.position.set(x, .06, z); m.rotation.y = s * N; root.add(m); colBox(x, 2.1, z, 2.8, 4.2, 6); }
  for (const [x, z] of [[28, .9], [-28, -.9], [54, -3], [-54, 3]]) { for (let i = 0; i < 2; i++) { P().add(rbox(1.9, 1.5, .7, .15), i % 2 ? '#ffffff' : '#ff5a5f', xf(x - .95 + i * 1.9, .8, z)); P().add(rbox(1.94, .3, .74, .08), '#ffd23f', xf(x - .95 + i * 1.9, 1.2, z)); } colBox(x, .8, z, 3.8, 1.6, .8); }
  // furgonetka z lodami krąży po ulicy; można jechać na dachu, a trafiona zatrzymuje się i trąbi
  { const R = 2.6, S = 88, q = Math.PI * R, LEN = 2 * (S + q), W2 = x => 2.2 * Math.sin(x * Math.PI / 33), W3 = x => .209 * Math.cos(x * Math.PI / 33), path = d => { d = ((d % LEN) + LEN) % LEN; if (d < S) return { x: -44 + d, z: R + W2(d - 44), a: Math.atan(W3(d - 44)) }; d -= S; if (d < q) { const w = d / R; return { x: 44 + Math.sin(w) * R, z: Math.cos(w) * R + W2(44), a: -w }; } d -= q; if (d < S) return { x: 44 - d, z: -R + W2(44 - d), a: Math.PI + Math.atan(W3(44 - d)) }; d -= S; const w = d / R; return { x: -44 - Math.sin(w) * R, z: -Math.cos(w) * R + W2(-44), a: Math.PI - w }; };
    const g = new Merge(); carMesh(g, '#ff8fb8', true); g.add(rbox(2.4, 1.1, .12, .05), '#8f6bff', xf(-1, 3, 1.38)); g.add(rbox(2.4, 1.1, .12, .05), '#8f6bff', xf(-1, 3, -1.38)); for (const b of [-1, 1]) for (let i = 0; i < 4; i++) g.add(rbox(.62, .3, .9, .1), i % 2 ? '#ffffff' : '#ff5a5f', xf(-1.95 + i * .64, 3.75, b * 1.6)); g.add(G.cone, '#e8a860', xf(-2.4, 4.7, 0, Math.PI, 0, 0, .5, 1.3, .5)); for (const [y, c, r] of [[5.4, '#fff0c8', .6], [6, '#ff9cc4', .5], [6.5, '#ff4a4a', .2]]) g.add(G.sph, c, xf(-2.4, y, 0, 0, 0, 0, r));
    const mesh = g.mesh(M.plastic); root.add(mesh); const c = colBox(0, 2.1, 0, 6, 4, 2.8, 0, { kin: true, nav: false, train: true }); train = { d: 0, v: 5, on: true, at: path, cars: [{ off: 0, mesh, c }] }; moveTrain(0); }

  // ---------- plac zabaw (północny wschód) ----------
  { const X = 47, Z = -25; slabBox(37, -39, 58, -13, .05, '#f2d28c');
    // wieża ze zjeżdżalnią
    for (const a of [-1.9, 1.9]) for (const b of [-1.9, 1.9]) { P().add(G.cyl, '#3a9bff', xf(X + a, 3.4, Z + b, 0, 0, 0, .24, 6.8, .24)); colCyl(X + a, 0, Z + b, .25, 6.8); } solid(X, 3.7, Z, 4.4, .4, 4.4, '#ffd23f', { m: 'plastic' }); P().add(new THREE.ConeGeometry(3.7, 2.2, 4), '#ff5a5f', xf(X, 7.9, Z, 0, Math.PI / 4)); colBox(X, 7.2, Z, 4.6, .8, 4.6);
    const ramp = (A, E, w, c, rail) => { const r = colRamp(A, E, w), L = Math.hypot(E.x - A.x, E.y - A.y, E.z - A.z), q = new Merge(); q.add(rbox(L + .2, .24, w, .08), c); for (const s of [-1, 1]) q.add(rbox(L + .2, .5, .2, .08), rail, xf(0, .3, s * w / 2)); if (rail === '#5fd068') for (let i = 0; i < L - .5; i++) q.add(rbox(.3, .16, w, .05), '#ffffff', xf(-L / 2 + .6 + i, .18, 0)); const m = q.mesh(M.plastic); m.matrixAutoUpdate = false; m.matrix.copy(r.m); root.add(m); };
    ramp({ x: X, y: -.15, z: Z + 9.4 }, { x: X, y: 3.95, z: Z + 2.1 }, 2, '#ff8fb8', '#ff5a9a'); ramp({ x: X - 8.6, y: -.15, z: Z }, { x: X - 2.1, y: 3.95, z: Z }, 2.2, '#8fe07a', '#5fd068');
    // karuzela
    const g = new Merge(); g.add(G.cyl, '#ff9f1c', xf(0, .3, 0, 0, 0, 0, 2.8, .4, 2.8)); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.add(new THREE.CylinderGeometry(2.7, 2.7, .06, 6, 1, false, a, Math.PI / 6), RAINBOW[i], xf(0, .52, 0)); g.add(limb([0, 1.5, 0], [Math.cos(a) * 2.5, 1.2, Math.sin(a) * 2.5], .1), '#ffffff'); g.add(limb([Math.cos(a) * 2.5, .4, Math.sin(a) * 2.5], [Math.cos(a) * 2.5, 1.2, Math.sin(a) * 2.5], .1), '#ffffff'); } g.add(G.cyl, '#3a9bff', xf(0, 1, 0, 0, 0, 0, .3, 1.2, .3)); const m = g.mesh(M.plastic); m.position.set(53, 0, -34); root.add(m); const c = colCyl(53, .05, -34, 2.8, .5, { kin: true, yaw: 0, nav: false, climb: false }); colCyl(53, .5, -34, .3, 1.2); upd.push(dt => { c.px = c.x; c.pz = c.z; c.pa = c.yaw; setYaw(c, (c.yaw + dt * .9) % 6.2832); m.rotation.y = c.yaw; });
    // huśtawka i piaskownica
    for (const x of [38.6, 45]) for (const s of [-1, 1]) { P().add(limb([x, 0, -35 + s * 1.6], [x, 5, -35], .18), '#ff5a5f'); } P().add(limb([38.4, 5, -35], [45.2, 5, -35], .2), '#ff5a5f'); for (const x of [38.6, 45]) colBox(x, 1.6, -35, .5, 3.2, 2.4); for (const [x, c, o] of [[40.6, '#35a7e8', 0], [43, '#ffd23f', 2]]) { const q = new Merge(); for (const s of [-.5, .5]) q.add(limb([s, 0, 0], [s, -3.9, 0], .05), '#8a90a5'); q.add(rbox(1.3, .18, .8, .06), c, xf(0, -3.9, 0)); const w = q.mesh(M.plastic); w.position.set(x, 5, -35); root.add(w); upd.push((dt, t) => { w.rotation.x = Math.sin(t * 1.9 + o) * .45; }); }
    for (const [x, z, w, d] of [[54.5, -20.2, 7, .5], [54.5, -14.2, 7, .5], [51.2, -17.2, .5, 6], [57.8, -17.2, .5, 6]]) solid(x, 0, z, w, .5, d, '#c98a4b', { r: .1 }); slabBox(51.4, -20, 57.6, -14.4, .2, '#ffe6a3'); for (const [a, b, r, h] of [[53.4, -18.2, 1, 1.5], [55.6, -16, .8, 1.1]]) { F().add(G.cone, '#f2cf86', xf(a, h / 2, b, 0, 0, 0, r, h, r)); colSph(a, .1, b, r * .7); } P().add(new THREE.CylinderGeometry(.5, .38, .8, 14), '#ff5a5f', xf(56.6, .6, -18.8)); }

  // ---------- sad z domkiem na drzewie (południowy zachód) ----------
  { const X = -47, Z = 25, y = 6; F().add(limb([X, -.5, Z], [X, y + 5, Z], 1.7, 1.1), '#a86c42'); colCyl(X, -.5, Z, 1.5, 11); for (const [a, b, h, r, c] of [[0, 0, 13, 4.4, '#4db848'], [3.6, 1, 11.6, 3.2, '#5fc955'], [-3.4, -1.4, 11.8, 3.3, '#43a83f'], [.4, -3.4, 11.4, 2.9, '#5fc955'], [-.6, 3.6, 11.8, 2.9, '#55c04c']]) { F().add(G.sph, c, xf(X + a, h, Z + b, 0, 0, 0, r)); colSph(X + a, h, Z + b, r * .95); }
    solid(X, y - .4, Z, 9, .4, 9, '#c48a50'); for (let i = 0; i < 9; i++) F().add(rbox(.94, .1, 9, .03), i % 2 ? '#d9a468' : '#d29a5e', xf(X - 4 + i, y + .02, Z)); for (const [a, b, w, d] of [[-4.3, 0, .3, 9], [4.3, 0, .3, 9], [0, -4.3, 9, .3], [-3, 4.3, 3, .3], [3, 4.3, 3, .3]]) solid(X + a, y, Z + b, w, 1.1, d, '#e0ad72', { r: .06 });
    const r = colRamp({ x: X, y: -.2, z: Z + 15.4 }, { x: X, y: y - .2, z: Z + 4.4 }, 2.4), L = Math.hypot(11, y), q = new Merge(); q.add(rbox(L, .3, 2.4, .06), '#a86c42'); for (let i = 0; i < L - 1; i++) q.add(rbox(.7, .16, 2.3, .05), i % 2 ? '#d29a5e' : '#e0ad72', xf(-L / 2 + .7 + i, .16, 0)); const m = q.mesh(M.matte); m.matrixAutoUpdate = false; m.matrix.copy(r.m); root.add(m);
    P().add(limb([X + 4.2, y, Z + 4.2], [X + 4.2, y + 4, Z + 4.2], .1), '#ffffff'); P().add(rbox(2, 1.2, .1, .04), '#ff5a5f', xf(X + 5.2, y + 3.4, Z + 4.2)); map.perches.push({ a: [X, Z + 17], t: [X, y, Z + 2.6] }, { a: [47, -13], t: [47, 4.1, -24.5] }); }
  for (const [x, z, s, k] of [[-56, 16, .9, 0], [-39, 17, .85, 2], [-56, 31, .95, 2], [-38.5, 31, .9, 0], [-55, -32, 1, 0], [-41, -36, .95, 1], [-28, -33, .95, 0], [-16, -34.5, .85, 1], [15.5, -32, .85, 0], [27, -36, 1, 2], [40, -10.6, .7, 1], [-28, 35, 1, 1], [-14.5, 32, .85, 0], [15, 31.5, .85, 1], [27.5, 36, 1, 0], [41, 36, .95, 2], [55, 33, .95, 0], [11.5, -14.5, .75, 1], [-12.4, 13.6, .75, 1], [-57, -11, .75, 1], [56.5, 11.5, .75, 1]]) apple(x, z, s, k);

  // ---------- płoty między podwórkami ----------
  for (const s of [-1, 1]) for (const x of [-34, 34]) { fence(x, s * 22, x, s * 30); fence(x, s * 36, x, s * 44); }
  hedge(12.4, -44, 12.4, -39); hedge(-12.6, 39, -12.6, 44); hedge(-60, -45.2, -10, -45.2, 2.4); hedge(9, -45.2, 60, -45.2, 2.4); hedge(-60, 45.2, -10, 45.2, 2.4); hedge(8, 45.2, 60, 45.2, 2.4); for (const s of [-1, 1]) for (const q of [-1, 1]) hedge(s * 60, q * 45, s * 60, q * 9, 2.4);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -6.4 + i * 3.2; P().add(rbox(.5, .9, 3, .1), i % 2 ? '#ffffff' : '#ff5a5f', xf(s * 60, 1.1, z)); P().add(rbox(.7, 1, .4, .1), '#ffd23f', xf(s * 60, .5, z)); }
  const wl = { climb: false, noRay: true }; colBox(-61, 20, 0, 2, 80, 110, 0, wl); colBox(61, 20, 0, 2, 80, 110, 0, wl); colBox(0, 20, -46, 124, 80, 2, 0, wl); colBox(0, 20, 46, 124, 80, 2, 0, wl);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const z = s * 44.6, m = new THREE.Mesh(G.sph, mat({ color: i % 2 ? '#ffffff' : '#ff5a5f', roughness: .3 }, .8)); m.scale.set(.7, .6, .7); m.position.set(RZEKA.x(z) - 6 + i * 2, 0, z); root.add(m); upd.push((dt, t) => { m.position.y = Math.sin(t * 1.5 + i) * .1; }); }

  // ---------- ogródki ----------
  const grow = (x, z, c) => { solid(x, 0, z, 5.4, .4, 3.6, '#8c5836', { r: .1 }); slabBox(x - 2.4, z - 1.5, x + 2.4, z + 1.5, .44, '#6f4630'); for (let i = 0; i < 12; i++) { const a = x - 1.9 + (i % 4) * 1.26, b = z - 1 + ((i / 4) | 0); F().add(G.sphL, '#57c94f', xf(a, .7, b, 0, 0, 0, .34)); P().add(c === 'm' ? G.cone : G.sphL, ['#ff8c2e', '#ff4a4a', '#8f6bff'][(i / 4) | 0], xf(a, .95, b, 0, 0, 0, .2, .3, .2)); } }; grow(-51, -38, 'm'); grow(-24, 40, 'd'); grow(48, 40, 'm'); grow(23, -40.5, 'd');
  // trampolina, basenik, buda z pieskiem, pranie, grill
  const tramp = (x, z, c) => { const skin = new THREE.Mesh(G.cyl, mat({ color: '#3d4a78', roughness: .6 })); const g = new THREE.Group(); skin.scale.set(2.7, .12, 2.7); g.add(skin); g.position.set(x, 1.05, z); root.add(g); const t = new THREE.Mesh(new THREE.TorusGeometry(2.8, .26, 10, 28), mat({ color: c, roughness: .3 }, .8)); t.rotation.x = N; t.position.set(x, 1.05, z); t.castShadow = true; root.add(t); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; P().add(G.cyl, '#e8ecf5', xf(x + Math.cos(a) * 2.7, .5, z + Math.sin(a) * 2.7, 0, 0, 0, .13, 1, .13)); } drums.push(colCyl(x, 0, z, 2.8, 1.15, { bounce: 23, skin: g, jelly: true, sq: 0 })); }; tramp(-48, -41 + 3 - 1.5 + 8, '#ff5a5f'); tramp(49, 35 - 1.5, '#5fd068');
  { const x = -24, z = -39; const t = new THREE.Mesh(new THREE.TorusGeometry(2.6, .5, 12, 30), mat({ color: '#ff8fb8', roughness: .25 }, .8)); t.rotation.x = N; t.position.set(x, .45, z); t.castShadow = true; root.add(t); const w = new THREE.Mesh(G.cyl, mat({ color: '#5fd4f5', roughness: .1 }, 1)); w.scale.set(2.5, .1, 2.5); w.position.set(x, .5, z); root.add(w); const c = colCyl(x, 0, z, 2.9, .85, { bounce: 13, skin: new THREE.Object3D(), jelly: true, sq: 0, block2: true }); drums.push(c); P().add(G.sph, '#ffd23f', xf(x + .8, .9, z, 0, 0, 0, .5)); P().add(G.sph, '#ffd23f', xf(x + 1.15, 1.45, z, 0, 0, 0, .32)); P().add(G.cone, '#ff8c2e', xf(x + 1.5, 1.42, z, 0, 0, -N, .13, .3, .13)); upd.push(() => { if (c.sq > .7) burst(V3(x, .8, z), World.liquid, 3, 5, .22, .8, .5); }); }
  { const x = 18, z = 40; solid(x, 0, z, 3.4, 2.4, 3.2, '#ff9f1c', { r: .1 }); F().add(prism(4, 1.5, 4), '#d9483f', xf(x, 2.4, z)); colBox(x, 2.9, z, 3.6, 1, 1.6); P().add(G.cyl, '#5a3a28', xf(x, 1, z - 1.6, N, 0, 0, .8, .12, .8)); const S = (a, h, b, r, c, m = P()) => m.add(G.sph, c, xf(x + 4.4 + a, h, z - 1 + b, 0, 0, 0, r)); const D = '#d9985a', K = '#fff0dc'; S(0, 1.1, 0, 1.1, D); S(0, 1, -.55, .8, K); S(0, 2.7, -.3, .9, D); S(0, 2.45, -1, .5, K); S(0, 2.65, -1.45, .18, '#2b2230'); for (const s of [-1, 1]) { P().add(G.sph, '#a8693a', xf(x + 4.4 + s * .9, 2.6, z - 1.2, 0, 0, s * .25, .26, .75, .4)); S(s * .33, 2.95, -1.05, .13, '#2b2230'); S(s * .55, .3, -1, .36, K); } colCyl(x + 4.4, 0, z - 1.1, 1.05, 3.4); }
  { const z = -31.8; for (const x of [17.5, 26]) { P().add(G.cyl, W, xf(x, 1.9, z - 5, 0, 0, 0, .14, 3.8, .14)); colCyl(x, 0, z - 5, .2, 3.8); } P().add(limb([17.5, 3.6, z - 5], [26, 3.6, z - 5], .04), '#8a90a5'); [['#ff5a5f', 1.2], ['#ffffff', 1.7], ['#3a9bff', 1.1], ['#ffd23f', 1.4]].forEach(([c, w], i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.7, .08), mat({ color: c, roughness: .9 })); m.geometry.translate(0, -.85, 0); m.position.set(18.9 + i * 1.95, 3.6, z - 5); m.castShadow = true; root.add(m); upd.push((dt, t) => { m.rotation.x = Math.sin(t * 1.6 + i * .7) * .22; }); }); }
  { const x = 53, z = 39; P().add(G.sph, '#d9483f', xf(x, 1.5, z, 0, 0, 0, 1, .8, 1)); for (let i = 0; i < 3; i++) P().add(limb([x + Math.cos(i * 2.1) * .5, 1.2, z + Math.sin(i * 2.1) * .5], [x + Math.cos(i * 2.1) * .9, 0, z + Math.sin(i * 2.1) * .9], .09), '#5a5f75'); colCyl(x, 0, z, .95, 2.2); }
  for (const [x, z, c] of [[-26, -13.6 + 3.4, '#ff5a5f'], [26.6, 12, '#3a9bff'], [-16.6, 11.6, '#8f6bff'], [41, 11.6, '#ff9f1c']]) { P().add(new THREE.ConeGeometry(.55, 1.2, 14), c, xf(x, 1.9, z)); P().add(G.sph, '#ffd9b8', xf(x, 1.3, z, 0, 0, 0, .42)); P().add(G.sph, '#ffffff', xf(x, 1, z, 0, 0, 0, .45, .5, .45)); P().add(G.cyl, '#3a9bff', xf(x, .45, z, 0, 0, 0, .48, .9, .48)); colCyl(x, 0, z, .5, 2.2); }
  // zraszacz
  { const x = -8.8 - 6, z = -11; P().add(G.cyl, '#ffd23f', xf(x, .3, z, 0, 0, 0, .2, .6, .2)); upd.push((dt, t) => { if (Math.random() < dt * 26) { const a = t * 2.4; burst(V3(x + Math.cos(a) * rnd(.6, 2.6), rnd(.8, 1.7), z + Math.sin(a) * rnd(.6, 2.6)), ['#c8f6ff', '#ffffff'], 1, 1.4, .16, .6, .3); } }); }
  // gra w klasy: pola na chodniku grają dźwięki
  for (let i = 0; i < 8; i++) { const x = 24 + i * 1.75, z = -6.6; P().add(rbox(1.6, .14, 1.6, .05), RAINBOW[i], xf(x, .1, z)); colBox(x, .08, z, 1.6, .18, 1.6, 0, { note: i, nav: false, climb: false }); }
  // kaczuszki na rzece i łódka
  const ducks = [-20, 14, 26].map((z, i) => { const g = new Merge(); g.add(G.sph, '#ffd23f', xf(0, .3, 0, 0, 0, 0, .8, .55, 1)); g.add(G.sph, '#ffd23f', xf(0, 1.05, .5, 0, 0, 0, .5)); g.add(G.cone, '#ff8c2e', xf(0, 1, 1.05, N, 0, 0, .2, .45, .2)); for (const s of [-1, 1]) g.add(G.sphL, '#2b2230', xf(s * .3, 1.2, .85, 0, 0, 0, .09)); const m = g.mesh(M.plastic); root.add(m); return { m, z, i, c: colSph(0, .5, z, .8, { duck: true, nav: false, climb: false }) }; });
  upd.push((dt, t) => { for (const d of ducks) { const a = t * .25 + d.i * 2, z = d.z + Math.sin(a) * 4, x = RZEKA.x(z) + Math.cos(a * 1.7) * 2; d.m.position.set(x, Math.sin(t * 2 + d.i) * .07, z); d.m.rotation.y = a + 1.5; d.c.x = x; d.c.z = z; } });
  { const z = -16, x = RZEKA.x(z) + 3.6; const g = new THREE.LatheGeometry([[0, 0], [1.4, .1], [1.8, .8], [1.65, .8], [1.3, .35], [0, .3]].map(a => new THREE.Vector2(...a)), 22); P().add(g, '#d9483f', xf(x, -.45, z, 0, .3, 0, .9, 1, 1.7)); solid(x, .05, z, 2.6, .14, .6, '#e0ad72', { r: .04, m: 'plastic', nav: false }); colBox(x, -.2, z, 2.6, .5, 4.6, .3, { nav: false }); }
  // latarnie i skrzynka z wajchą dnia i nocy
  for (const [x, s] of [[-40, 1], [-13, -1], [13, 1], [40, -1]]) { const z = s * 7.6; P().add(limb([x, 0, z], [x, 6.4, z], .2, .14), '#3f6fb8'); P().add(limb([x, 6.4, z], [x, 7, z - s * 1.8], .13), '#3f6fb8'); P().add(G.cyl, '#3f6fb8', xf(x, .3, z, 0, 0, 0, .4, .6, .4)); P().add(new THREE.ConeGeometry(.9, .6, 16), '#3f6fb8', xf(x, 7.1, z - s * 1.8)); const b = new THREE.Mesh(G.sphL, glow); b.position.set(x, 6.75, z - s * 1.8); b.scale.setScalar(.45); root.add(b); colCyl(x, 0, z, .28, 6.6); }
  { const x = -14.6, z = 8.6; solid(x, 0, z, 1.8, 2.6, 1.1, '#5fd068', { m: 'plastic', lightSwitch: true }); P().add(rbox(1.3, 1.5, .1, .04), '#ffffff', xf(x, 1.5, z - .56)); P().add(G.cyl, '#ffd23f', xf(x - .3, 1.8, z - .62, N, 0, 0, .26, .06, .26)); P().add(G.sphL, '#3d4a9a', xf(x + .3, 1.8, z - .62, 0, 0, 0, .24, .24, .06)); switchKnob = new THREE.Mesh(rbox(.2, .8, .2, .06), mat({ color: '#ff5a5f', roughness: .3 })); switchKnob.position.set(x, 1.3, z - .75); root.add(switchKnob); }
  const lights = [[-26, 8, -2], [26, 8, 2], [0, 9, 26]].map(([x, y, z]) => { const l = new THREE.PointLight('#ffd98a', 0, 60, 1.1); l.position.set(x, y, z); root.add(l); return l; }); lampLight = lights[0]; upd.push(() => { for (const l of lights) l.intensity = night * 150; });

  // kwiatki i trawa
  const inst = (geo, m, list) => { const q = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([mx, c], i) => { q.setMatrixAt(i, mx); q.setColorAt(i, _c.set(c)); }); q.receiveShadow = true; q.frustumCulled = false; root.add(q); };
  const gr = [], fl = [], inHouse = (x, z) => [[-47, -22], [-21, -22], [21, -22], [-21, 22], [21, 22], [47, 22]].some(h => Math.abs(x - h[0]) < 8 && Math.abs(z - h[1]) < 9) || (x > 36 && z < -12) || (Math.abs(Math.abs(x) - 34) < 5 && Math.abs(z) < 20.5); for (let i = 0; i < 1500; i++) { const x = srnd(-59, 59), z = srnd(-44, 44); if (Math.abs(z) < 8.6 || Math.abs(x - RZEKA.x(z)) < 7.8 || inHouse(x, z)) continue; if (i % 4) gr.push([xf(x, .25, z, srnd(-.25, .25), srnd(3), srnd(-.25, .25), .12, srnd(.5, .95), .12), pick2(['#4fb540', '#8be068', '#46a63c'])]); else fl.push([xf(x, .4, z, 0, 0, 0, .22, .16, .22), RAINBOW[i % 8]]); }
  inst(new THREE.ConeGeometry(1, 1, 5), mat({ roughness: .9 }), gr); inst(G.sphL, mat({ roughness: .5 }), fl);
  for (let i = 0; i < 46; i++) { const z = srnd(-44, 44), s = i % 2 ? 1 : -1, x = RZEKA.x(z) + s * srnd(6.2, 7.6); if (Math.abs(z) < 10 || Math.abs(z + 33) < 4 || Math.abs(z - 34) < 4) continue; if (i % 3) F().add(new THREE.DodecahedronGeometry(1), i % 4 ? '#a9a3ad' : '#c2bcc4', xf(x, 0, z, srnd(3), srnd(3), 0, srnd(.3, .7))); else for (let k = 0; k < 3; k++) { P().add(limb([x + k * .3, -.4, z], [x + k * .36, 1.7 + k * .3, z + .1], .05), '#4fa845'); P().add(G.cyl, '#8c5836', xf(x + k * .36, 1.8 + k * .3, z + .1, 0, 0, 0, .13, .6, .13)); } }

  // balony, skrzynki, piłki, spadające jabłka
  const crate = mat({ roughness: .8, map: tex(128, 128, c => { c.fillStyle = '#d9a05a'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#a8703a'; c.lineWidth = 12; c.strokeRect(6, 6, 116, 116); c.beginPath(); c.moveTo(12, 116); c.lineTo(116, 12); c.stroke(); }) });
  for (const [x, z, s, rows, yaw] of [[-41, 9.6, 2.1, [2, 1], 0], [41, -9.8, 2.1, [2, 1], 0], [-12.5, -24, 2.1, [1, 1], .2], [12.4, 24, 2.1, [1, 1], -.2], [-42, 40, 2.2, [2, 1], .4], [34.4, -33, 2.1, [1], 0]]) rows.forEach((n, r) => { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * s * 1.04; block(x + a * Math.cos(yaw), r * s, z - a * Math.sin(yaw), s, yaw, 0).mesh.material = crate; } });
  ball(-31, 1.2, -38, 1.2, ['#ffffff', '#3d4a78', '#ffffff', '#3d4a78', '#ffffff', '#3d4a78']); ball(37, 1.7, -30.5, 1.7, ['#ff5a5f', '#ffffff', '#3a9bff', '#ffffff', '#ffd23f', '#ffffff']); ball(-52, 1.3, 36, 1.3, ['#ff8c2e', '#ffb35c']); ball(35.5, 1.2, 39.5, 1.2, ['#5fd068', '#ffffff', '#5fd068', '#ffffff']);
  const nuts = [], nm = mat({ color: '#ff4a4a', roughness: .3 }, .8); let ni = 0; for (let i = 0; i < 18; i++) { const b = ball(0, -50, 0, .45, ['#ff4a4a']); b.mesh.material = nm; b.home = [0, 0, 0]; b.pool = b.off = true; b.mesh.visible = false; b.col.on = false; nuts.push(b); }
  map.spill = (x, y, z, k) => { for (let i = 0; i < k + 1; i++) { const b = nuts[ni = (ni + 1) % 18], a = rnd(6.28); Object.assign(b, { x: x + Math.cos(a) * 1.8, y: y - 3, z: z + Math.sin(a) * 1.8, vx: rnd(-2, 2), vy: 0, vz: rnd(-2, 2), off: false, still: 0 }); b.col.on = true; b.mesh.visible = true; } };

  // premie
  const pw = (type, x, z, y = 0) => powerups.push(makePower(type, x, y, z));
  pw('bateria', 0, 0, .1); pw('bateria', -47, -23); pw('bateria', 21, -20); pw('bateria', -21, 20); pw('bateria', 47, 23); pw('bateria', -50, 34); pw('bateria', 47, -30.5);
  pw('gwiazda', -20, -20, 5.3); pw('gwiazda', 20, 20, 5.3); pw('gwiazda', -44, 27, 6); pw('gwiazda', 47, -25, 4.1); pw('gwiazda', 3, 34, .2); pw('gwiazda', -47, -22, 9.4);
  map.upd = (dt, t) => { for (const f of upd) f(dt, t); };
}
