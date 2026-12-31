// Trzecia mapa: wyspa u stóp wulkanu.
// Teren jest pofałdowany: na południu morze, na północy zbocze porośnięte drzewami, a przez środek płyną dwie rzeki lawy.

const WULKAN = { id: 'wulkan', name: 'Wyspa wulkanu', opis: 'Lawa, las i morze', light: .84,
  base: [[[-54, -8], [-49, -3], [-55, 3], [-46, -11], [-50, 8]], [[54, -8], [49, -3], [55, 3], [46, -11], [50, 8]]],
  spawns: [[-53, -38], [-38, -39], [-54, -14], [-52, 6], [-36, 19], [-8, -40], [8, -39], [-12, 18], [10, 18], [38, 19], [54, 6], [54, -16], [40, -40], [54, -38]] };

const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const VOLC = { x: 0, z: -138, r: 92, h: 88, crater: 11 };

function buildVolcano(map) {
  const upd = [], P = () => deco.plastic, F = () => deco.matte, at = (x, z, a, b, yaw) => [x + a * Math.cos(yaw) + b * Math.sin(yaw), z - a * Math.sin(yaw) + b * Math.cos(yaw)];

  // ---------- rzeki lawy ----------
  const river = (pts, hw) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], 0, p[1]))), n = Math.ceil(c.getLength() / 1.6); return { hw, pts: c.getSpacedPoints(n) }; };
  const rivers = [
    river([[-5, -129], [-16, -108], [-30, -84], [-24, -62], [-20, -45], [-25, -28], [-18, -9], [-24, 8], [-20, 27]], 3),
    river([[6, -129], [20, -106], [32, -84], [28, -62], [22, -45], [18, -28], [26, -10], [20, 8], [24, 28]], 3),
    river([[-9, -133], [-44, -110], [-66, -76], [-72, -40], [-68, -8], [-74, 30]], 4), river([[9, -133], [46, -112], [68, -76], [71, -40], [67, -8], [73, 30]], 4),
  ];
  const near = (x, z) => { let best = 1e9, r = null, k = 0; for (const v of rivers) for (let i = 0; i < v.pts.length; i++) { const p = v.pts[i], d = ((p.x - x) ** 2 + (p.z - z) ** 2) / (v.hw * v.hw); if (d < best) { best = d; r = v; k = i; } } return { e: Math.sqrt(best), r, k }; };
  const bridges = []; for (const [i, zs] of [[0, [-37, -16, 8]], [1, [-27, -1, 17]]]) for (const z of zs) { const p = rivers[i].pts.reduce((a, b) => Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a); bridges.push({ x: p.x, z: p.z, y: 0 }); }

  // ---------- kształt wyspy ----------
  const shore = x => 25 + Math.sin(x * .075) * 2.6 + Math.sin(x * .19 + 2) * .9;
  const base = (x, z) => {
    const t = shore(x) - z; if (t < 0) return Math.max(-3.2, t * .19);
    let h = Math.min(t, 8) * .1 + Math.max(0, Math.min(t, 74) - 8) * .2 * smooth(6, 24, t);
    h += (Math.sin(x * .2 + 1) * Math.cos(z * .17) * .5 + Math.sin(x * .09 - z * .12) * .5) * smooth(4, 18, t);
    const d = Math.hypot(x - VOLC.x, z - VOLC.z); if (d < VOLC.r) h += VOLC.h * (1 - d / VOLC.r) ** 1.45 * (1 + Math.sin(Math.atan2(z - VOLC.z, x - VOLC.x) * 9) * .06 * smooth(VOLC.r, 40, d)); if (d < VOLC.crater) h -= (1 - (d / VOLC.crater) ** 2) * 9;
    return h;
  };
  for (const b of bridges) b.y = base(b.x, b.z);
  const height = (x, z) => {
    let h = base(x, z); for (const b of bridges) { const w = 1 - smooth(0, 4, Math.max(Math.abs(x - b.x) - 7, Math.abs(z - b.z) - 3.4)); if (w > 0) h = lerp(h, b.y, w); }
    const q = near(x, z); if (h > -.2) h -= .7 * (1 - smooth(.85, 1.5, q.e)); return h;
  };
  const TX0 = -64, TZ0 = -60, TW = 129, TD = 110, H = new Float32Array(TW * TD); for (let j = 0; j < TD; j++) for (let i = 0; i < TW; i++) H[j * TW + i] = height(TX0 + i, TZ0 + j);
  const ground = (x, z) => { const u = clamp(x - TX0, 0, TW - 1.001), v = clamp(z - TZ0, 0, TD - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * TW + i; return a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + TW] - H[k]) * b : H[k + TW + 1] + (H[k + TW] - H[k + TW + 1]) * (1 - a) + (H[k + 1] - H[k + TW + 1]) * (1 - b); };
  const E = new Float32Array(TW * TD); for (let j = 0; j < TD; j++) for (let i = 0; i < TW; i++) E[j * TW + i] = near(TX0 + i, TZ0 + j).e;
  const floor = colBox(0, -5, 0, 200, 2, 200, 0, { climb: false, nav: false, floor: true, noRay: true });
  World.terrain = { at: ground, col: floor }; World.liquid = ['#2fb8e6', '#8fe3ff', '#ffffff']; World.level = -.04; World.starMin = 0;
  World.lava = (x, z) => { const i = Math.round(x - TX0), j = Math.round(z - TZ0); return i < 0 || j < 0 || i >= TW || j >= TD || E[j * TW + i] > 2.2 || ground(x, z) < -.25 ? 9 : near(x, z).e; };
  World.lavaOut = World.lavaOut || ((x, z) => cur.lavaOut(x, z)); map.lavaOut = (x, z) => { const q = near(x, z), p = q.r.pts[q.k], dx = x - p.x || .1; return [Math.sign(dx), 0]; };
  const g = ground;

  // ---------- siatki terenu ----------
  const colr = (x, z, h, q) => {
    const n = Math.sin(x * 1.7 + z * .9) * Math.sin(z * 1.3 - x * .6) * .5 + .5, d = Math.hypot(x - VOLC.x, z - VOLC.z); _c.set(h < -.4 ? '#d8bb78' : '#ecca82');
    const a = new THREE.Color(); _c.lerp(a.set(n > .5 ? '#6fcf4e' : '#5dc046'), smooth(.7, 1.5, h + n * .3)); _c.lerp(a.set('#3fa24a'), smooth(9, 18, h) * .6);
    _c.lerp(a.set(n > .5 ? '#8a5f63' : '#7b5560'), smooth(30, 44, h + n * 4)); _c.lerp(a.set('#5c4152'), smooth(58, 84, h)); if (d < VOLC.crater + 3) _c.lerp(a.set('#ff6a2a'), .75);
    _c.lerp(a.set('#6a4a4c'), (1 - smooth(1.15, 1.75, q)) * (h > -.5 ? .9 : 0)); return _c;
  };
  const patch = (xs, zs, hf, skip) => { const p = [], c = [], id = []; for (const z of zs) for (const x of xs) { const h = hf(x, z); p.push(x, h, z); const k = colr(x, z, h, near(x, z).e); c.push(k.r, k.g, k.b); } const W = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) { if (skip && skip((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue; const a = j * W + i; id.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); } const G1 = new THREE.BufferGeometry(); G1.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G1.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G1.setIndex(id); G1.computeVertexNormals(); const m = new THREE.Mesh(G1, M.matte); m.receiveShadow = true; root.add(m); };
  const range = (a, b, s) => { const r = []; for (let v = a; v <= b + .001; v += s) r.push(v); return r; };
  patch(range(TX0, TX0 + TW - 1, 1), range(TZ0, TZ0 + TD - 1, 1), (x, z) => H[Math.round(z - TZ0) * TW + Math.round(x - TX0)]);
  patch(range(-172, 172, 4), range(-236, 52, 4), (x, z) => height(x, z) - (Math.abs(x) < 65 && z > -61 ? .5 : 0), (x, z) => x > -62 && x < 62 && z > -58 && z < 47);

  // ---------- lawa ----------
  const lt = tex(256, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#d92c0c'); q.addColorStop(.25, '#ff7a14'); q.addColorStop(.5, '#ffc22e'); q.addColorStop(.75, '#ff7a14'); q.addColorStop(1, '#d92c0c'); c.fillStyle = q; c.fillRect(0, 0, w, h); for (let i = 0; i < 44; i++) { const x = srnd(w), y = srnd(h), r = srnd(8, 30); c.fillStyle = i % 3 ? 'rgba(150,30,10,.55)' : 'rgba(255,240,150,.7)'; for (const o of [-h, 0, h]) { c.beginPath(); c.ellipse(x, y + o, r * .45, r * 1.3, srnd(-.3, .3), 0, 7); c.fill(); } } }, true);
  const lavaM = Graf.swieci(new THREE.MeshBasicMaterial({ map: lt }), 1.75), full = (x, z) => x >= TX0 && x <= TX0 + TW - 1 && z >= TZ0 && z <= TZ0 + TD - 1 ? g(x, z) : height(x, z);
  for (const v of rivers) {
    const p = [], uv = [], id = [], S = 6; let n = 0;
    for (let i = 0; i < v.pts.length; i++) { const a = v.pts[Math.max(0, i - 1)], b = v.pts[Math.min(v.pts.length - 1, i + 1)], c = v.pts[i], L = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L, far = Math.abs(c.x) > 62 || c.z < -56, w = v.hw + (far ? .8 : .35); if (base(c.x, c.z) < -.3) break; for (let k = 0; k <= S; k++) { const o = (k / S * 2 - 1) * w, x = c.x + nx * o, z = c.z + nz * o; p.push(x, Math.max(far ? 0 : -.3, full(x, z)) + (far ? 1.1 : .32 - (k === 0 || k === S ? .4 : 0)), z); uv.push(k / S, i / 11); } n++; }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) + k; id.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2, a, a + 1, a + S + 1, a + 1, a + S + 2, a + S + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(id); root.add(new THREE.Mesh(q, lavaM)); v.end = v.pts[n - 1];
  }
  // głazy na brzegach rzek
  for (const v of rivers.slice(0, 2)) for (let i = 0; i < v.pts.length; i += 2) for (const s of [-1, 1]) { const c = v.pts[i]; if (c.z < -46) continue; const x = c.x + s * (v.hw + srnd(.5, 1.3)), z = c.z + srnd(-.6, .6); if (bridges.some(b => Math.abs(z - b.z) < 5 && Math.abs(x - b.x) < 9)) continue; const r = srnd(.4, .85); F().add(new THREE.DodecahedronGeometry(1), i % 4 ? '#5d4650' : '#75575c', xf(x, g(x, z) + r * .2, z, srnd(3), srnd(3), 0, r)); }
  const pool = new THREE.Mesh(new THREE.CircleGeometry(VOLC.crater * .82, 30), lavaM); pool.rotation.x = -Math.PI / 2; pool.position.set(VOLC.x, base(VOLC.x + VOLC.crater * .7, VOLC.z) + .5, VOLC.z); root.add(pool);

  // ---------- morze ----------
  const wt = tex(512, 512, c => { c.fillStyle = '#25b4dd'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 40; i++) { c.strokeStyle = i % 2 ? 'rgba(150,235,255,.5)' : 'rgba(10,120,185,.35)'; c.lineWidth = srnd(3, 9); const y = srnd(512), x = srnd(512), l = srnd(40, 130); for (const o of [-512, 0, 512]) for (const u of [-512, 0, 512]) { c.beginPath(); c.moveTo(x + o, y + u); c.quadraticCurveTo(x + l / 2 + o, y - 12 + u, x + l + o, y + u); c.stroke(); } } }, true);
  const sg = new THREE.PlaneGeometry(700, 560, 1, 1); { const U = sg.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 700 / 22, U.getY(i) * 560 / 22); }
  const sea = new THREE.Mesh(sg, mat({ map: wt, roughness: .12, transparent: true, opacity: .8 }, 1)); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -.08, 60); sea.receiveShadow = true; root.add(sea);
  // pas piany wzdłuż brzegu
  const fp = [], fi = [], fx = range(-64, 64, 1); for (const x of fx) { const z = shore(x); fp.push(x, .02, z - .9, x, .02, z + 1.2); } for (let i = 0; i < fx.length - 1; i++) { const a = i * 2; fi.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setIndex(fi); const foam = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6, depthWrite: false })); root.add(foam);
  const wod = []; upd.push(naWodzie(wod), (dt, t) => { lt.offset.y = -t * .11; }); wod.push((dt, t) => { foam.visible = !zamarzniete && przybor < .03; wt.offset.set(Math.sin(t * .1) * .1, t * .012); foam.position.z = Math.sin(t * .9) * .6; foam.material.opacity = .45 + Math.sin(t * .9 + 1) * .2; });

  // ---------- niebo ----------
  const st = tex(16, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2f8ff0'); q.addColorStop(.3, '#66bcff'); q.addColorStop(.47, '#ffe3c0'); q.addColorStop(.52, '#ffd0a8'); q.addColorStop(1, '#8fd8ee'); c.fillStyle = q; c.fillRect(0, 0, w, h); });
  World.sky = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 20), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide, depthWrite: false })); World.sky.renderOrder = -2; root.add(World.sky);
  const sp = []; for (let i = 0; i < 420; i++) { const a = srnd(6.283), b = srnd(.12, 1.5); sp.push(Math.cos(a) * Math.cos(b) * 315, Math.sin(b) * 315, Math.sin(a) * Math.cos(b) * 315); } const sq = new THREE.BufferGeometry(); sq.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); World.stars = new THREE.PointsMaterial({ color: '#fff6c8', size: 3.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }); root.add(new THREE.Points(sq, World.stars));
  const clouds = new Merge(); for (let i = 0; i < 15; i++) { const a = i * .42 + srnd(.25), d = srnd(190, 250), x = Math.cos(a) * d, z = Math.sin(a) * d, y = srnd(62, 125), s = srnd(8, 15); for (const [u, v, r] of [[0, 0, 1], [-1.2, -.25, .7], [1.2, -.2, .75], [.4, .45, .75], [-.5, .3, .65]]) clouds.add(G.sphL, '#ffffff', xf(x - Math.sin(a) * u * s, y + v * s, z + Math.cos(a) * u * s, 0, 0, 0, r * s, r * s * .62, r * s)); } const cm = clouds.mesh(M.fuzzy, false); cm.receiveShadow = false; root.add(cm);
  for (const [x, z, s] of [[-150, 190, 24], [120, 230, 32], [210, 120, 26]]) { F().add(G.sph, '#5dc046', xf(x, -2, z, 0, 0, 0, s, s * .4, s * .7)); F().add(G.sph, '#ffe6a3', xf(x, -2, z, 0, 0, 0, s * 1.2, 3, s * .9)); }

  // dym i fontanna iskier nad kraterem
  const puffs = [], pm = mat({ color: '#e9dfe6', roughness: 1, transparent: true, opacity: .85 }, .5); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(G.sphL, pm); root.add(m); puffs.push({ m, o: i / 16, a: srnd(6.28) }); }
  const cy = base(VOLC.x + VOLC.crater, VOLC.z), sparks = new THREE.InstancedMesh(G.sphL, new THREE.MeshBasicMaterial({ color: '#ffb52e' }), 60), sd = []; sparks.frustumCulled = false; root.add(sparks); for (let i = 0; i < 60; i++) sd.push({ o: srnd(), a: srnd(6.28), v: srnd(4, 15), u: srnd(16, 34) });
  const mm = new THREE.Matrix4(); map.boom = 0;
  upd.push((dt, t) => {
    for (const p of puffs) { const k = (t * .035 + p.o) % 1, s = 5 + k * 17; p.m.position.set(VOLC.x + Math.cos(p.a) * 4 + k * 46, cy + k * 78, VOLC.z + Math.sin(p.a) * 4 - k * 10); p.m.scale.setScalar(s * Math.min(1, (1 - k) * 4)); }
    const w = map.boom > 0 ? 1.9 : .75; sd.forEach((q, i) => { const T = 2.6, k = (t / T + q.o) % 1 * T, y = q.u * w * k - 13 * k * k; mm.makeScale(1, 1, 1).multiplyScalar(1); const s = y < -6 ? 0 : (map.boom > 0 ? 1.7 : .9); mm.set(s, 0, 0, VOLC.x + Math.cos(q.a) * q.v * k * w, 0, s, 0, cy + y, 0, 0, s, VOLC.z + Math.sin(q.a) * q.v * k * w, 0, 0, 0, 1); sparks.setMatrixAt(i, mm); }); sparks.instanceMatrix.needsUpdate = true;
  });

  // ---------- drzewa ----------
  const treeG = [new Merge(), new Merge(), new Merge()];
  treeG[0].add(limb([0, -1, 0], [0, 5, 0], .75, .5), '#a86c42'); for (const [x, y, z, r, c] of [[0, 7.2, 0, 3, '#4db848'], [1.7, 6.1, .8, 2.1, '#5fc955'], [-1.6, 6.3, -.7, 2.2, '#43a83f'], [.2, 6, -1.8, 1.9, '#55c04c'], [-.3, 9.2, .2, 1.9, '#6dd65f']]) treeG[0].add(G.sphL, c, xf(x, y, z, 0, 0, 0, r));
  treeG[1].add(limb([0, -1, 0], [0, 3, 0], .6, .5), '#8c5836'); for (let i = 0; i < 4; i++) treeG[1].add(new THREE.ConeGeometry(1, 1, 9), i % 2 ? '#2f9a5a' : '#38ab64', xf(0, 3.4 + i * 2, 0, 0, i, 0, 3.1 - i * .65, 3.4, 3.1 - i * .65));
  { let a = [0, -1, 0]; for (let i = 1; i <= 7; i++) { const b = [Math.sin(i * .2) * .9 * i * .3, i * 1.5 - 1, 0]; treeG[2].add(limb(a, b, .55 - i * .025, .5 - i * .025), i % 2 ? '#c08a55' : '#ad7845'); a = b; } for (let i = 0; i < 8; i++) { const w = i * .785, C = Math.cos(w), S = Math.sin(w); treeG[2].add(limb(a, [a[0] + C * 2.2, a[1] + .6, S * 2.2], .16, .3), '#3fae4a'); treeG[2].add(G.sphL, i % 2 ? '#57c94f' : '#46b548', xf(a[0] + C * 3.1, a[1] + .1, S * 3.1, 0, -w, -.5, 2, .16, .75)); } map.palmTop = a; }
  const geos = treeG.map(t => t.mesh(M.matte).geometry), lists = [[], [], []], farL = [[], [], []];
  const free = (x, z, r) => near(x, z).e > 1 + r / 3 && !bridges.some(b => Math.abs(x - b.x) < 10 + r && Math.abs(z - b.z) < 5 + r) && !floorBlocked(x, z, r);
  const taken = [...WULKAN.spawns, ...WULKAN.base.flat()], clear = (x, z, r) => taken.every(q => Math.hypot(q[0] - x, q[1] - z) > r);

  // ---------- most, dinozaur, obserwatorium i reszta (najpierw to, co ma stałe miejsce) ----------
  for (const b of bridges) {
    const y = b.y + .12; solid(b.x, y - .1, b.z, 12, .4, 6, '#a86c42', { m: 'matte', r: .1, bridge: true, climb: false }); for (let i = 0; i < 9; i++) F().add(rbox(1.15, .22, 6.3, .08), i % 2 ? '#d29a5e' : '#c48a50', xf(b.x - 5.3 + i * 1.32, y + .34, b.z, 0, srnd(-.03, .03)));
    for (const s of [-1, 1]) { for (const u of [-5.4, 0, 5.4]) { P().add(G.cyl, '#8c5836', xf(b.x + u, y + 1, b.z + s * 3, 0, 0, 0, .26, 2.3, .26)); P().add(G.sphL, '#ffd23f', xf(b.x + u, y + 2.2, b.z + s * 3, 0, 0, 0, .34)); } for (const u of [-2.7, 2.7]) { P().add(limb([b.x + u - 2.7, y + 1.9, b.z + s * 3], [b.x + u, y + 1.35, b.z + s * 3], .1), '#ffe6b0'); P().add(limb([b.x + u, y + 1.35, b.z + s * 3], [b.x + u + 2.7, y + 1.9, b.z + s * 3], .1), '#ffe6b0'); } }
  }
  // brachiozaur, na którego można się wspiąć
  { const X = 0, Z = -23, y = g(X, Z), D = '#36b8a6', D2 = '#a6f0d8', yaw = 0, B = (a, h, d, r, c = D, sx = 1, sy = 1, sz = 1, k = true) => { P().add(G.sph, c, xf(X + a, y + h, Z + d, 0, 0, 0, r * sx, r * sy, r * sz)); if (k) colSph(X + a, y + h, Z + d, r); };
    B(0, 6.2, 0, 4); B(-3, 6, 0, 3.4); B(3, 6.6, 0, 3.3); B(0, 5.4, 0, 3.7, D2, 1.2, .9, .85, false); let q = [4.6, 8.2]; for (let i = 0; i < 8; i++) { B(q[0], q[1], 0, 2 - i * .11); q = [q[0] + .62 - i * .03, q[1] + 1.35]; } B(q[0] + .6, q[1] + .2, 0, 1.7, D, 1.35, .85, .9); B(q[0] + 2, q[1] - .1, 0, 1, D2, 1.1, .75, 1, false); for (const s of [-1, 1]) { P().add(G.sphL, '#ffffff', xf(X + q[0] + .9, y + q[1] + .95, Z + s * 1.05, 0, 0, 0, .5)); P().add(G.sphL, '#2b2230', xf(X + q[0] + 1.15, y + q[1] + 1, Z + s * 1.4, 0, 0, 0, .27)); }
    for (let i = 0; i < 8; i++) B(-5.6 - i * 1.25, 5.4 - i * .62, Math.sin(i * .4) * .8, 2.3 - i * .25); for (const a of [-3.2, 3.2]) for (const s of [-2.1, 2.1]) { P().add(limb([X + a, y - .6, Z + s], [X + a, y + 5, Z + s], 1.25, 1.35), D); P().add(G.sph, D2, xf(X + a + .5, y + .1, Z + s, 0, 0, 0, 1.4, .5, 1.3)); colCyl(X + a, y - .6, Z + s, 1.3, 5); }
    for (let i = 0; i < 9; i++) P().add(G.cone, '#ff8fb8', xf(X - 6 + i * 1.35, y + 9.2 + (i > 6 ? (i - 6) * 1.2 : -Math.abs(i - 4) * .32), Z, 0, 0, 0, .55, 1.7, .3)); map.dino = [q[0], y + q[1]]; }
  // obserwatorium z szybami
  { const X = 42, Z = -24, y = Math.max(g(X - 6, Z - 5), g(X + 6, Z - 5)) + .3, w = '#fff3dc', T = (a, b, c, d, e, f, k, o) => span(X + a, y + b, Z + c, X + d, y + e, Z + f, k, { r: .15, ...o });
    T(-7, -5, -6, 7, 0, 6, '#b08a78', { r: .3 }); T(-6.4, 0, -5.4, -5.6, 1.4, 5.4, w); T(5.6, 0, -5.4, 6.4, 1.4, 5.4, w); T(-5.6, 0, -5.4, 5.6, 1.4, -4.6, w); T(-5.6, 0, 4.6, -1.8, 1.4, 5.4, w); T(1.8, 0, 4.6, 5.6, 1.4, 5.4, w); for (const a of [-6, 6]) for (const c of [-5, 5]) T(a - .45, 1.4, c - .45, a + .45, 6, c + .45, '#ff7a4d'); for (const a of [-2.1, 2.1]) T(a - .3, 1.4, 4.7, a + .3, 6, 5.3, '#ff7a4d');
    T(-7, 6, -6, 7, 6.8, 6, '#ff7a4d', { r: .3 }); T(-3, 0, -3.6, 3, 1.2, -1.6, '#7fc4f0', { m: 'plastic' }); for (let i = 0; i < 5; i++) P().add(G.sphL, RAINBOW[i], xf(X - 2 + i, y + 1.3, Z - 2.2, 0, 0, 0, .25));
    for (const a of [-6, 6]) glassPane(X + a, y + 3.7, Z, .2, 4.5, 9); glassPane(X, y + 3.7, Z - 5, 11, 4.5, .2); for (const a of [-3.95, 3.95]) glassPane(X + a, y + 3.7, Z + 5, 3, 4.5, .2);
    P().add(G.cyl, '#ffffff', xf(X, y + 8, Z, 0, 0, 0, .5, 2.4, .5)); colCyl(X, y + 6.8, Z, .6, 2.4); P().add(limb([X + 1, y + 8.6, Z + 1], [X - 2.4, y + 11, Z - 3.4], 1, .8), '#5b8cff'); P().add(limb([X - 2.2, y + 10.86, Z - 3.15], [X - 2.7, y + 11.2, Z - 3.8], .95), '#ffd23f'); colSph(X - .6, y + 9.7, Z - 1, 1);
    const rz = Z + 6, top = y, A = { x: X, y: g(X, rz + 13) - .15, z: rz + 13 }; const rp = colRamp(A, { x: X, y: top - .12, z: rz - .2 }, 4), L = Math.hypot(13.2, top - A.y), q = new Merge(); q.add(rbox(L, .4, 4, .1), '#a86c42'); for (let i = 0; i < L - 1; i++) q.add(rbox(.8, .14, 3.9, .05), i % 2 ? '#d29a5e' : '#c48a50', xf(-L / 2 + .7 + i, .2, 0)); const m = q.mesh(M.matte); m.matrixAutoUpdate = false; m.matrix.copy(rp.m); root.add(m); map.obs = [X, y, Z]; }

  // totemy, gong (dzień i noc), skalna wieża, mur z ruin
  const totem = (x, z, yaw, cs) => { const y = g(x, z) - .4; cs.forEach((c, i) => { const h = y + i * 3; F().add(rbox(3, 2.95, 3, .5), c, xf(x, h + 1.5, z, 0, yaw)); for (const s of [-.7, .7]) { let [a, b] = at(x, z, s, 1.45, yaw); P().add(G.sph, '#ffffff', xf(a, h + 1.95, b, 0, 0, 0, .48)); [a, b] = at(x, z, s, 1.85, yaw); P().add(G.sphL, '#2b2230', xf(a, h + 1.95, b, 0, 0, 0, .22)); } const [a, b] = at(x, z, 0, 1.5, yaw); P().add(rbox(1.7, .6, .3, .1), '#7a2f2f', xf(a, h + .85, b, 0, yaw)); for (const s of [-.5, .1, .6]) { const [u, v] = at(x, z, s, 1.6, yaw); P().add(G.box, '#ffffff', xf(u, h + 1, v, 0, yaw, 0, .28, .28, .2)); } for (const s of [-1, 1]) { const [u, v] = at(x, z, s * 1.8, 0, yaw); F().add(rbox(1, 1.1, .5, .2), i % 2 ? '#ffd23f' : '#36c9a8', xf(u, h + 1.7, v, 0, yaw)); } }); colBox(x, y + cs.length * 1.5, z, 3, cs.length * 3, 3, yaw); };
  totem(-35, -14, .6, ['#c98a4b', '#ff7a4d', '#e0a45e']); totem(33, 5, -.5, ['#e0a45e', '#36a8c9']); totem(-8, 6, .2, ['#ff7a4d', '#c98a4b']);
  { const x = 5, z = 3, y = g(x, z); for (const s of [-2.6, 2.6]) { P().add(limb([x + s, y - .5, z], [x + s, y + 6.4, z], .38), '#c0392b'); colCyl(x + s, y - .5, z, .4, 6.9); } P().add(limb([x - 3.4, y + 6.4, z], [x + 3.4, y + 6.4, z], .42), '#c0392b'); const m = new THREE.Mesh(G.cyl, mat({ color: '#ffd23f', roughness: .2, emissive: '#a86b00', emissiveIntensity: .3 }, 1)); m.scale.set(2, .35, 2); m.rotation.x = Math.PI / 2; m.position.set(x, y + 3.6, z); m.castShadow = true; root.add(m); switchKnob = new THREE.Object3D(); P().add(G.cyl, '#ff9f1c', xf(x, y + 3.6, z, Math.PI / 2, 0, 0, .7, .5, .7)); colBox(x, y + 3.6, z, 3.8, 3.8, .7, 0, { lightSwitch: true, climb: false }); }
  const rock = (x, z, r, h, c = '#8d7f86') => { const y = g(x, z); F().add(new THREE.CylinderGeometry(r * .86, r, h + 1, 9), c, xf(x, y + h / 2 - .5, z, 0, srnd(3))); F().add(new THREE.CylinderGeometry(r * .8, r * .9, .5, 9), '#6fcf4e', xf(x, y + h, z, 0, srnd(3))); colCyl(x, y - 1, z, r * .9, h + 1.2); return y + h + .2; };
  const top1 = rock(-39, -29, 4.5, 6), top2 = rock(-3, -8, 3, 3.4); rock(-36, -29 + 5.5, 2.4, 2.8); rock(10, -10, 2.2, 2.4); rock(-50, 14, 2.6, 2.6); rock(47, 14, 2.6, 2.6); rock(-9, -33, 2.4, 2.6); rock(9.5, -31, 2, 2.2);
  const ruin = (x, z, yaw, n) => { for (let i = 0; i < n; i++) { const [a, b] = at(x, z, (i - (n - 1) / 2) * 2.7, 0, yaw), h = [3, 2.2, 3.6, 1.6][i % 4]; solid(a, g(a, b) - .6, b, 2.6, h + .6, 1.5, i % 2 ? '#cdbfa8' : '#bfae94', { yaw, r: .3 }); } };
  ruin(-43, 1, 1.4, 4); ruin(43, 1, -1.4, 4); ruin(1, 13, .1, 4); ruin(-37, 11, -.3, 3); ruin(35, -11, .3, 3); ruin(49, -31, .6, 3); ruin(-50, -25, -.6, 3);

  // zarośnięta świątynia: ściany dzielą środek wyspy na trzy szlaki, w każdej jest wyłom
  const sciana = (x, z, yaw, n) => { for (let i = 0; i < n; i++) { const [a, b] = at(x, z, (i - (n - 1) / 2) * 2.5, 0, yaw), h = [3.4, 4.2, 3.2, 3.8][(i + n) % 4]; solid(a, g(a, b) - .8, b, 2.52, h + .8, 1.7, ['#cdbfa8', '#bfae94', '#d8ccb6'][i % 3], { yaw, r: .28 }); F().add(G.sphL, '#5dc046', xf(a, g(a, b) + h, b, 0, yaw, 0, 1.3, .35, .95)); } };
  sciana(-12, -27, 1.35, 3); sciana(10.5, -19.5 - 6, -.9, 3); sciana(-11, -4.5, .5, 3); sciana(11, -5, 1.2, 3); sciana(-10, 13.5, 1.1, 3); sciana(8.5, 14.6, -.5, 2); sciana(-1.5, -37, .15, 3);
  sciana(-32, -22, .9, 3); sciana(31.5, -20, -1.1, 2); sciana(-41, -11.5, 1.5, 2); sciana(33, 11.5, 1.2, 2); sciana(47, 3.5 - 14, .2, 2); sciana(-50, -13.5, .2, 2);
  // skały przy brzegu i w płytkiej wodzie: morze nie jest już strzelnicą na całą szerokość mapy
  for (const [x, z, r, h] of [[-17, 26, 2.4, 4], [13, 27, 2.2, 3.6], [-32, 29.5, 2.8, 4.6], [35, 30, 2.4, 4], [-51, 31, 2.6, 4.2], [51, 29, 2.4, 3.8], [-9, 35, 2.4, 4], [18, 38, 2.6, 4.4], [-24, 39, 2.4, 4], [-43, 39.5, 2.2, 3.6]]) { const y = Math.max(-1.4, g(x, z)); F().add(new THREE.CylinderGeometry(r * .7, r * 1.05, h + 1.6, 8), pick(['#8d7f86', '#9a8b90', '#7f7279']), xf(x, y + h / 2, z, 0, srnd(3))); F().add(new THREE.CylinderGeometry(r * .5, r * .74, .6, 8), '#6fcf4e', xf(x, y + h + .8, z, 0, srnd(3))); colCyl(x, y - .8, z, r * .9, h + 1.7); }

  // plaża: molo, zamek z piasku, skrzynia, łódź
  { const y = .55; span(-3, y - .4, 20, 3, y, 39, '#b57a48', { r: .1 }); for (let i = 0; i < 15; i++) F().add(rbox(6.4, .2, 1.1, .06), i % 2 ? '#d9a468' : '#c99052', xf(0, y + .05, 20.6 + i * 1.28)); for (const x of [-3, 3]) for (const z of [24, 31, 38.4]) { F().add(G.cyl, '#8c5836', xf(x, -.6, z, 0, 0, 0, .5, 4.6, .5)); P().add(G.cyl, '#ffffff', xf(x, 1.5, z, 0, 0, 0, .53, .4, .53)); colCyl(x, -3, z, .5, 4.7); } }
  { const X = -42, Z = 20, y = g(X, Z) - .3, S = '#f2c879', tw = (a, b, r, h) => { F().add(G.cyl, S, xf(X + a, y + h / 2, Z + b, 0, 0, 0, r, h, r)); F().add(G.cone, '#ffdc94', xf(X + a, y + h + r * .7, Z + b, 0, 0, 0, r * 1.1, r * 1.5, r * 1.1)); colCyl(X + a, y, Z + b, r, h + .3); }; tw(-3.4, -2.4, 1.3, 4.4); tw(3.4, -2.4, 1.3, 4.4); tw(-3.4, 2.4, 1.3, 3.6); tw(3.4, 2.4, 1.3, 3.6); tw(0, 0, 1.8, 6.4); for (const [a, b, w, d] of [[0, -2.4, 6, 1], [-2.6, 2.4, 1.6, 1], [2.6, 2.4, 1.6, 1], [-3.4, 0, 1, 4], [3.4, 0, 1, 4]]) solid(X + a, y, Z + b, w, 2.6, d, S, { r: .15 }); P().add(limb([X, y + 8, Z], [X, y + 11, Z], .1), '#ffffff'); P().add(rbox(1.8, 1.1, .1, .04), '#ff5a5f', xf(X + .95, y + 10.4, Z)); }
  { const x = 41, z = 21.5, y = g(x, z) - .2; solid(x, y, z, 4, 1.8, 2.8, '#a8632f', { yaw: -.4, m: 'plastic', r: .2 }); solid(x + .2, y + 1.8, z - .4, 4, .8, 2, '#c47a3c', { yaw: -.4, m: 'plastic', r: .3 }); for (const s of [-1.3, 0, 1.3]) { const [a, b] = at(x, z, s, 0, -.4); P().add(rbox(.3, 1.9, 2.95, .08), '#ffd23f', xf(a, y + .95, b, 0, -.4)); } for (let i = 0; i < 14; i++) P().add(G.cyl, '#ffd23f', xf(x + srnd(-3, 3), g(x, z + 2) + .15, z + srnd(1.6, 3.4), srnd(-.4, .4), 0, srnd(-.4, .4), .32, .09, .32)); }
  { const q = new Merge(), hull = new THREE.LatheGeometry([[0, 0], [2.2, .1], [2.9, .8], [3, 1.6], [2.7, 1.6], [2.5, .9], [0, .85]].map(a => new THREE.Vector2(...a)), 24); q.add(hull, '#ff5a5f', xf(0, -1, 0, 0, 0, 0, 1.7, 1, .9)); q.add(limb([0, -.2, 0], [0, 9, 0], .2, .14), '#c98a4b'); const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(3.4, 2.2, 0, 7); s.lineTo(0, 0); q.add(new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }), '#ffffff', xf(.25, 1.7, 0)); q.add(rbox(1.6, .9, .1, .04), '#ffd23f', xf(-.8, 8.4, 0));
    const m = q.mesh(M.plastic), c = colBox(28, -.3, 36, 9, .5, 4.6, 0, { kin: true, nav: false }); root.add(m); const go = (dt, t) => { c.px = c.x; c.pz = c.z; c.pa = c.yaw; const a = t * .14; c.x = 31 + Math.cos(a) * 17; c.z = 37 + Math.sin(a) * 2.6; c.y = -.3 + Math.sin(t * 1.3) * .08 + przybor; setYaw(c, Math.sin(a) * .2); m.position.set(c.x, c.y + .35, c.z); m.rotation.set(Math.sin(t) * .04, c.yaw, Math.sin(t * .8) * .03); }; go(0, 0); go(0, 0); c.lodz = true; wod.push(go); }
  for (let i = 0; i < 13; i++) { const x = -57 + i * 9.5, m = new THREE.Mesh(G.sph, mat({ color: i % 2 ? '#ffffff' : '#ff5a5f', roughness: .3 }, .8)); m.scale.set(.9, .75, .9); m.position.set(x, 0, 44.2); root.add(m); wod.push((dt, t) => { m.position.y = Math.sin(t * 1.5 + i) * .14; }); }

  // grzyby-trampoliny i gejzery
  const shroom = (x, z, r, v, c) => { const y = g(x, z), q = new Merge(); q.add(G.cyl, '#fff3dc', xf(0, .8, 0, 0, 0, 0, r * .42, 2.2, r * .42)); q.add(new THREE.SphereGeometry(1, 24, 10, 0, 6.2832, 0, 1.6), c, xf(0, 1.6, 0, 0, 0, 0, r, 1.15, r)); for (let i = 0; i < 7; i++) { const a = i * .9, k = i ? .62 : 0; q.add(G.sphL, '#ffffff', xf(Math.cos(a) * r * k, 1.6 + 1.12 * Math.sqrt(1 - k * k), Math.sin(a) * r * k, 0, 0, 0, .36, .16, .36)); } const m = q.mesh(M.plastic); m.position.set(x, y - .2, z); root.add(m); drums.push(colCyl(x, y - .4, z, r * .88, 2.9, { bounce: v, skin: m, jelly: true, sq: 0 })); };
  shroom(-34, -36, 2.6, 25, '#ff4f5e'); shroom(35, -31, 2.6, 27, '#b07bff'); shroom(-9.5, -13.6, 2.6, 27, '#ff8c2e'); shroom(12, 9, 2.4, 24, '#ff4f5e'); shroom(-46, -34, 2.4, 25, '#35a7e8');
  const geysers = []; for (const [x, z] of [[-41, -5], [10.5, -19], [51, -21]]) { const y = g(x, z), m = new THREE.Mesh(new THREE.TorusGeometry(1.5, .4, 8, 18), mat({ color: '#d8c8c0', roughness: .9 })); m.rotation.x = Math.PI / 2; m.position.set(x, y + .12, z); root.add(m); const w = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), mat({ color: '#8ff0ff', roughness: .1 }, 1)); w.rotation.x = -Math.PI / 2; w.position.set(x, y + .3, z); root.add(w); const c = colCyl(x, y - .4, z, 1.4, .75, { bounce: 34, skin: new THREE.Object3D(), jelly: true, sq: 0, block2: true }); drums.push(c); geysers.push({ x, y, z, c, o: srnd(9) }); }
  upd.push((dt, t) => { for (const q of geysers) if (q.c.sq > .6 || (t + q.o) % 9 < .9) { if (Math.random() < dt * 40) burst(V3(q.x, q.y + .6, q.z), ['#ffffff', '#c8f6ff'], 2, 9, .3, .9, .5); } for (const r of rivers.slice(0, 2)) if (Math.random() < dt * 5) burst(V3(r.end.x + rnd(-2, 2), .3, r.end.z + 1), ['#ffffff', '#e6eef2'], 1, 3.4, .5, 1.3, .6); });

  // brzegi mapy: skały i niewidzialne ściany
  const wl = { climb: false, noRay: true }; colBox(-61, 20, 0, 2, 80, 100, 0, wl); colBox(61, 20, 0, 2, 80, 100, 0, wl); colBox(0, 20, -46, 124, 80, 2, 0, wl); colBox(0, 20, 46, 124, 80, 2, 0, wl); colBox(0, 80, 0, 130, 2, 110, 0, { ...wl, nav: false });
  for (let i = 0; i < 44; i++) { const e = i < 24, x = e ? -58 + i * 5.05 : (i % 2 ? 60.5 : -60.5), z = e ? -46.5 : -42 + ((i - 24) >> 1) * 6.6; if (near(x, z).e < 1.6) continue; const r = srnd(1.6, 2.6), y = g(x, z); F().add(new THREE.DodecahedronGeometry(1), i % 3 ? '#8d7f86' : '#77686f', xf(x, y + r * .35, z, srnd(3), srnd(3), 0, r, r * srnd(.8, 1.3), r)); colSph(x, y + r * .3, z, r); }

  // drzewa w polu gry: pień i korona do wspinaczki; palmy gubią kokosy
  const addTree = (k, x, z, s) => { const y = g(x, z), yaw = srnd(6.28); lists[k].push(xf(x, y, z, 0, k === 2 ? yaw : yaw, 0, s)); if (k === 2) { const [a, b] = at(x, z, map.palmTop[0] * s, 0, yaw); colCyl(x, y - 1, z, .55 * s, 6 * s); colCyl((x + a) / 2 , y + 5 * s, (z + b) / 2, .6 * s, 3.4 * s); const c = colSph(a, y + 9 * s, b, 1.1 * s, { nut: true, climb: false }); for (let i = 0; i < 3; i++) P().add(G.sphL, '#7a4a2a', xf(a + Math.cos(i * 2.1) * .7, y + 8.9 * s, b + Math.sin(i * 2.1) * .7, 0, 0, 0, .55)); } else { colCyl(x, y - 1, z, .7 * s, 5.4 * s); if (k === 0) colSph(x, y + 7 * s, z, 3.1 * s); else colCyl(x, y + 3.2 * s, z, 1.7 * s, 6 * s); } };
  let made = 0; for (let i = 0; i < 700 && made < 46; i++) { const x = srnd(-57, 57), z = srnd(-43, 10); if (Math.abs(x - 1) < 12 || !free(x, z, 2.6) || !clear(x, z, 4.5) || g(x, z) < 1.4) continue; addTree(srnd() < .6 ? 0 : 1, x, z, srnd(.8, 1.2)); made++; }
  for (const [x, z] of [[-55, 20], [-31, 19.5], [-28, 14], [-13, 14], [12, 15], [31, 17], [46, 20], [56, 17], [-8, 21], [8, 21.5]]) if (free(x, z, 1.2)) addTree(2, x, z, srnd(.85, 1.1));
  // las na zboczu wulkanu
  let n = 0; for (let i = 0; i < 6000 && n < 620; i++) { const x = srnd(-165, 165), z = srnd(-205, 14); if ((Math.abs(x) < 63 && z > -49) || (Math.abs(x) < 24 && z > -100)) continue; if (near(x, z).e < 1.9) continue; const h = height(x, z); if (h < 1.3 || h > 34 - srnd(9)) continue; farL[srnd() < .5 ? 0 : 1].push(xf(x, h - .5, z, 0, srnd(6.28), 0, srnd(1, 1.75))); n++; }
  for (const [L, sh] of [[lists, true], [farL, false]]) L.forEach((l, k) => { if (!l.length) return; const m = new THREE.InstancedMesh(geos[k], M.matte, l.length); l.forEach((q, i) => { m.setMatrixAt(i, q); m.setColorAt(i, _c.setHSL(.27, .25, srnd(.78, 1))); }); m.castShadow = sh; m.receiveShadow = sh; m.frustumCulled = false; root.add(m); });

  // trawa, kwiaty, muszle
  const inst = (geo, m, list) => { const q = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([mx, c], i) => { q.setMatrixAt(i, mx); q.setColorAt(i, _c.set(c)); }); q.receiveShadow = true; q.frustumCulled = false; root.add(q); };
  const gr = [], fl = []; for (let i = 0; i < 1500; i++) { const x = srnd(-60, 60), z = srnd(-46, 18), y = g(x, z); if (y < 1.3 || near(x, z).e < 1.7) continue; if (i % 5) gr.push([xf(x, y + .3, z, srnd(-.25, .25), srnd(3), srnd(-.25, .25), .14, srnd(.7, 1.3), .14), pick(['#4fb540', '#7fdc5c', '#3fa24a'])]); else fl.push([xf(x, y + .55, z, 0, 0, 0, .24, .17, .24), RAINBOW[i % 8]]); }
  inst(new THREE.ConeGeometry(1, 1, 5), mat({ roughness: .9 }), gr); inst(G.sphL, mat({ roughness: .5 }), fl);
  for (let i = 0; i < 34; i++) { const x = srnd(-58, 58), z = shore(x) - srnd(.5, 6); if (near(x, z).e < 1.5) continue; P().add(G.sphL, pick(['#ffb3d1', '#ffffff', '#ff9f7a']), xf(x, g(x, z) + .08, z, 0, srnd(3), 0, .34, .15, .26)); }
  for (const [x, z] of [[-16, 21.5], [36, 19], [-48, 23]]) { const y = g(x, z) + .4; P().add(G.sph, '#ff5a4d', xf(x, y, z, 0, 0, 0, .75, .42, .55)); for (const s of [-1, 1]) { P().add(G.sphL, '#ff5a4d', xf(x + s * .95, y + .15, z + .45, 0, 0, 0, .32)); P().add(G.sphL, '#ffffff', xf(x + s * .2, y + .5, z + .3, 0, 0, 0, .15)); for (let i = 0; i < 3; i++) P().add(limb([x + s * .6, y, z - .3 + i * .25], [x + s * 1.15, y - .38, z - .45 + i * .35], .06), '#d9402f'); } }

  // skrzynki, piłki, kokosy
  const crate = mat({ roughness: .8, map: tex(128, 128, c => { c.fillStyle = '#d9a05a'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#a8703a'; c.lineWidth = 12; c.strokeRect(6, 6, 116, 116); c.beginPath(); c.moveTo(12, 116); c.lineTo(116, 12); c.stroke(); c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, i * 32); c.lineTo(128, i * 32); c.stroke(); } }) });
  for (const [x, z, s, rows, yaw] of [[-47, -17, 2.3, [2, 1], .3], [46, -8, 2.3, [2, 1], -.4], [6, -3, 2.2, [2, 1], .2], [-6, 15.5, 2.2, [2, 1, 1], 0], [36, 12, 2.3, [2, 1], .5], [-32, -2, 2.3, [2, 1], -.2], [0, 33, 1.8, [2, 1], 0]]) { const y = z > 30 ? .6 : g(x, z) - .1; rows.forEach((m, r) => { for (let i = 0; i < m; i++) { const a = (i - (m - 1) / 2) * s * 1.04; block(x + a * Math.cos(yaw), y + r * s, z - a * Math.sin(yaw), s, yaw, 0).mesh.material = crate; } }); }
  ball(17, g(13, 19) + 3, 20, 1.9, ['#ff5a5f', '#ffffff', '#3a9bff', '#ffffff', '#ffd23f', '#ffffff']); ball(-35, 1, 31, 1.7, ['#5fd068', '#ffffff', '#5fd068', '#ffffff']); ball(-13, 1, 32, 1.3, ['#ffd23f', '#ff8c2e', '#ffd23f', '#ff8c2e']);
  const nuts = [], nm = mat({ color: '#7a4a2a', roughness: .7 }); let ni = 0; for (let i = 0; i < 16; i++) { const b = ball(0, -50, 0, .6, ['#7a4a2a']); b.mesh.material = nm; b.home = [0, 0, 0]; b.pool = b.off = true; b.mesh.visible = false; b.col.on = false; nuts.push(b); }
  map.spill = (x, y, z, k) => { for (let i = 0; i < k; i++) { const b = nuts[ni = (ni + 1) % 16]; Object.assign(b, { x: x + rnd(-.8, .8), y: y - 1, z: z + rnd(-.8, .8), vx: rnd(-3, 3), vy: 0, vz: rnd(-3, 3), off: false, still: 0 }); b.col.on = true; b.mesh.visible = true; } };

  // ---------- erupcja: czerwony krąg ostrzega, potem spada lawowa bomba ----------
  const bombs = [], rg = new THREE.RingGeometry(.86, 1, 40), dg = new THREE.CircleGeometry(.86, 32); for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1), new THREE.MeshBasicMaterial({ color: '#ff8a1f' })), r = new THREE.Group(), rm = new THREE.MeshBasicMaterial({ color: '#ff2a2a', transparent: true, opacity: .85, depthWrite: false, depthTest: false, side: THREE.DoubleSide }), a = new THREE.Mesh(rg, rm), b = new THREE.Mesh(dg, rm.clone()); b.material.opacity = .25; r.add(a, b); r.rotation.x = -Math.PI / 2; m.visible = r.visible = false; root.add(m, r); bombs.push({ m, r, b, t: -1, p: V3() }); }
  let next = 26; map.erupt = () => { map.boom = 6; next = rnd(34, 48); Snd.rumble(); World.shake(.6); World.say('Wulkan wybucha! Uciekaj z czerwonych kręgów'); bombs.forEach((q, i) => { let x, z; do { x = rnd(-54, 54); z = rnd(-40, 22); } while (World.lava(x, z) < 1.4); q.p.set(x, g(x, z), z); q.t = 2.6 + i * .42; q.v = 0; const e = 2; const sx = (g(x + e, z) - g(x - e, z)) / (2 * e), sz = (g(x, z + e) - g(x, z - e)) / (2 * e); q.r.position.set(x, q.p.y + .25, z); q.r.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(-sx, 1, -sz).normalize()); }); };
  map.bombs = bombs;
  upd.push((dt, t) => {
    if (Tryb.cechy.wybuchy && (next -= dt) <= 0) map.erupt(); if (map.boom > 0) { map.boom -= dt; World.shake(.12); }
    for (const q of bombs) { if (q.t < 0) continue; q.t -= dt; const warn = q.t < 2.4; q.r.visible = warn; q.r.scale.setScalar(3.6); q.b.material.opacity = .15 + (2.4 - Math.max(0, q.t)) * .16; q.m.visible = q.t < 1.3; if (q.m.visible) { const k = Math.max(0, q.t); q.m.position.set(q.p.x + (VOLC.x - q.p.x) * k * .18, q.p.y + k * 46, q.p.z + (VOLC.z - q.p.z) * k * .18); q.m.rotation.set(t * 7, t * 5, 0); if (Math.random() < dt * 40) burst(q.m.position, ['#ffb52e', '#5a4350'], 1, 1, .4, .5, .3); } if (q.t <= 0) { q.t = -1; q.m.visible = q.r.visible = false; World.blast(V3(q.p.x, q.p.y + .4, q.p.z)); } }
  });
  map.onReset = () => { next = rnd(18, 26); map.boom = 0; for (const q of bombs) { q.t = -1; q.m.visible = q.r.visible = false; } };

  let blask = 1; upd.push((dt, t) => { blask = 1 + Math.sin(t * 5) * .13; }); Swiatla.dodaj({ x: 0, y: 14, z: -34, kolor: '#ff6a1f', noc: 230, zas: 90, blisko: 200, stale: true, moc: () => blask });      // łuna z krateru
  { const [x, y, z] = map.obs; Swiatla.wisi(x, y + 4.8, z, y + 6, .34, '#ffd23f', { noc: 12, dzien: 4, zas: 16, ciemno: .9, zasC: 13, blisko: 45 }); }

  // premie i punkty widokowe
  const pw = (type, x, z, y) => powerups.push(makePower(type, x, y ?? Math.max(0, g(x, z)), z)), O = map.obs;
  pw('bateria', -5, 1); pw('bateria', -44, 12); pw('bateria', 43, 9); pw('bateria', -34, -36); pw('bateria', 6, -37); pw('bateria', 0, 29, .65); pw('bateria', 29, 21.5);
  pw('gwiazda', O[0] + 3.4, O[2] + 1.5, O[1]); pw('gwiazda', O[0] + 4, O[2] - 3, O[1] + 6.8); pw('gwiazda', -39, -29, top1); pw('gwiazda', 0, 37, .65); pw('gwiazda', -3, -8, top2); pw('gwiazda', -1, -23, g(-1, -23) + 10.1);
  map.perches = [{ a: [-45.5, -29], t: [-39, top1, -29] }, { a: [-3, -3.4], t: [-3, top2, -8] }, { a: [50.5, -25], t: [44, O[1] + 6.8, -25] }, { a: [-1, -15], t: [-1, g(-1, -23) + 10, -22] }, { a: [47, 18], t: [47, g(47, 14) + 2.8, 14] }];
  map.upd = (dt, t) => { for (const f of upd) f(dt, t); };
}
