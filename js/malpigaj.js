// Piąta mapa: małpi gaj zawieszony w powietrzu.
// Platformy wiszą na balonach, łączą je mosty, słupy, drabinki, zjazdy linowe i liny do bujania, a pod wszystkim jest trampolina.
// map.graph to sieć połączeń, po której chodzą boty.

const MALPI = { id: 'malpi', name: 'Małpi gaj', opis: 'Parkour nad trampoliną', light: .84,
  base: [[[-54, -4, 14], [-49, -4.5, 14], [-55, 1, 14], [-48, 4, 14], [-53, 5, 14]], [[54, 4, 14], [49, 4.5, 14], [55, -1, 14], [48, -4, 14], [53, -5, 14]]],
  spawns: [[-54, 0, 14], [54, 0, 14], [-52, -34, 18], [52, 34, 18], [-52, 34, 10], [52, -34, 10], [-22, -30, 12], [22, 30, 12], [-22, 30, 16], [22, -30, 16], [-3, -38, 20], [3, 38, 20], [-27, 2.5, 15], [27, -2.5, 15], [-13, 17, 17], [13, -17, 17]] };

function buildMonkey(map) {
  const upd = [], P = () => deco.plastic, F = () => deco.matte, air = new Merge(), W = '#fffaf0';
  const nodes = [], edges = [], id = {}; map.graph = { nodes, edges }; map.perches = []; map.zips = []; map.swings = [];
  const link = (a, b, pts, o = {}) => edges[id[a]].push({ to: id[b], pts, low: Math.min(...pts.map(p => p.y)), cost: Math.hypot(nodes[id[a]].x - nodes[id[b]].x, nodes[id[a]].z - nodes[id[b]].z) + 4, ...o });
  const pt = (x, z, y, o) => ({ x, z, y, ...o });

  // ---------- trampolina i niebo ----------
  const nt = tex(1024, 768, (c, w, h) => { c.fillStyle = '#3b4fa8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2; for (let i = 0; i <= 64; i++) { c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16, h); c.stroke(); } for (let i = 0; i <= 48; i++) { c.beginPath(); c.moveTo(0, i * 16); c.lineTo(w, i * 16); c.stroke(); } c.lineWidth = 12; for (const [r, k] of [[330, '#ff6fb5'], [250, '#ffd23f'], [170, '#5fd068'], [90, '#35a7e8']]) { c.strokeStyle = k; c.beginPath(); c.ellipse(w / 2, h / 2, r * 1.35, r, 0, 0, 7); c.stroke(); } c.fillStyle = '#ffd23f'; star(c, w / 2, h / 2, 60); for (const [x, y] of [[90, 90], [934, 90], [90, 678], [934, 678]]) { c.fillStyle = '#ff8fb8'; star(c, x, y, 46); } });
  sheet(118, 88, nt, { roughness: .7 }, 0, 0, 0, -Math.PI / 2);
  for (const s of [-1, 1]) { for (let i = 0; i < 20; i++) P().add(rbox(6.1, 1, 3, .4), RAINBOW[i % 8], xf(-57.9 + i * 6.1, 0, s * 45.4)); for (let i = 0; i < 15; i++) P().add(rbox(3, 1, 6.1, .4), RAINBOW[(i + 3) % 8], xf(s * 60.4, 0, -42.7 + i * 6.1)); }
  colBox(0, -1, 0, 130, 2, 100, 0, { net: true, floor: true, climb: false, nav: false }); World.liquid = ['#ffffff', '#ffd23f', '#ff8fb8']; World.level = .12; World.starMin = 0;
  const st = tex(16, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2b86ee'); q.addColorStop(.35, '#6cc3ff'); q.addColorStop(.55, '#d8f3ff'); q.addColorStop(1, '#8fd3ff'); c.fillStyle = q; c.fillRect(0, 0, w, h); });
  World.sky = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 20), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide, depthWrite: false })); World.sky.renderOrder = -2; root.add(World.sky);
  const sp = []; for (let i = 0; i < 460; i++) { const a = srnd(6.283), b = srnd(-.5, 1.5); sp.push(Math.cos(a) * Math.cos(b) * 315, Math.sin(b) * 315, Math.sin(a) * Math.cos(b) * 315); } const sq = new THREE.BufferGeometry(); sq.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); World.stars = new THREE.PointsMaterial({ color: '#fff6c8', size: 3.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }); root.add(new THREE.Points(sq, World.stars));
  const clouds = new Merge(), cloudAt = (x, y, z, s) => { for (const [u, v, w, r] of [[0, 0, 0, 1], [-1.2, -.2, .2, .72], [1.2, -.15, -.2, .75], [.4, .4, .3, .7], [-.5, .3, -.3, .66], [.2, -.1, 1, .6]]) clouds.add(G.sphL, '#ffffff', xf(x + u * s, y + v * s, z + w * s, 0, 0, 0, r * s, r * s * .62, r * s)); };
  for (let i = 0; i < 26; i++) { const a = i * .2417 + srnd(.15), d = srnd(95, 210); cloudAt(Math.cos(a) * d, srnd(-30, 78), Math.sin(a) * d, srnd(8, 17)); } for (let i = 0; i < 22; i++) { const a = i * .2856; cloudAt(Math.cos(a) * 72, srnd(-18, -13), Math.sin(a) * 60, srnd(10, 15)); }
  const cm = clouds.mesh(M.fuzzy, false); cm.receiveShadow = false; root.add(cm);

  // ---------- klocki do budowania ----------
  const balloon = (x, y, z, r, c, hang) => {
    for (let i = 0; i < 8; i++) air.add(new THREE.SphereGeometry(r, 4, 14, i * Math.PI / 4, Math.PI / 4), i % 2 ? W : c, xf(x, y, z, 0, 0, 0, 1, 1.12, 1)); air.add(new THREE.CylinderGeometry(r * .34, r * .16, r * .4, 14), c, xf(x, y - r * 1.2, z));
    for (const [a, b, h] of hang) air.add(limb([a, h, b], [x + (a - x) * .1, y - r * 1.15, z + (b - z) * .1], .07), '#e8d2a0'); colSph(x, y, z, r * 1.04, { bounce: 17, climb: false, nav: false });
  };
  const node = (n, x, z, y, hx, hz, r) => { id[n] = nodes.length; nodes.push({ x, y, z, hx, hz, r }); edges.push([]); };
  const plat = (n, x, z, y, w, d, c, o = {}) => {
    node(n, x, z, y, w / 2, d / 2); colBox(x, y - .3, z, w, .6, d, 0, { oneway: true, climb: false }); const k = Math.round(w / 1.25), q = w / k; for (let i = 0; i < k; i++) F().add(rbox(q - .06, .3, d - .1, .07), i % 2 ? '#e0ad72' : '#d29a5e', xf(x - w / 2 + q * (i + .5), y - .15, z));
    for (const s of [-1, 1]) { P().add(rbox(w + .3, .5, .5, .16), c, xf(x, y - .4, z + s * (d / 2 - .1))); P().add(rbox(.5, .5, d + .3, .16), c, xf(x + s * (w / 2 - .1), y - .4, z)); }
    if (!o.low) { const hang = []; for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = x + a * (w / 2 - .25), v = z + b * (d / 2 - .25); P().add(G.cyl, W, xf(u, y + .6, v, 0, 0, 0, .2, 1.4, .2)); P().add(G.sphL, c, xf(u, y + 1.4, v, 0, 0, 0, .3)); colCyl(u, y, v, .22, 1.4, { climb: false }); hang.push([u, v, y + 1.4]); } balloon(x, y + (o.up || 17), z, o.br || 4.6, c, hang); }
  };
  // most: wiszące deski, kolizja z krótkich pochylni
  const bridge = (a, b, p, q, w, c, sag = 1) => {
    const [x0, z0, y0] = p, [x1, z1, y1] = q, L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, yaw = Math.atan2(-uz, ux), Y = k => lerp(y0, y1, k) - sag * 4 * k * (1 - k), S = Math.max(4, Math.round(L / 2.6));
    const A = k => V3(lerp(x0, x1, k), Y(k), lerp(z0, z1, k)); for (let i = 0; i < S; i++) { const u = A(i / S), v = A((i + 1) / S); u.y -= .2; v.y -= .2; colRamp(u, v, w); }
    const n = Math.round(L / .85); for (let i = 0; i < n; i++) { const k = (i + .5) / n, m = A(k), tilt = Math.atan2(Y(Math.min(1, k + .02)) - Y(Math.max(0, k - .02)), L * .04); F().add(rbox(.68, .18, w, .06), i % 2 ? '#d9a468' : '#c48a50', new THREE.Matrix4().makeTranslation(m.x, m.y - .09, m.z).multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeRotationZ(tilt))); }
    for (const s of [-1, 1]) { const o = V3(-uz * s * w / 2, 0, ux * s * w / 2); for (let i = 0; i < 8; i++) { const u = A(i / 8).add(o), v = A((i + 1) / 8).add(o); if (w > 1.5) { P().add(limb([u.x, u.y + 1.15, u.z], [v.x, v.y + 1.15, v.z], .07), c); P().add(limb([u.x, u.y - .1, u.z], [u.x, u.y + 1.15, u.z], .045), '#e8d2a0'); } P().add(limb([u.x, u.y - .12, u.z], [v.x, v.y - .12, v.z], .06), '#e8d2a0'); } }
    const s0 = pt(x0 - ux * .8, z0 - uz * .8, y0), s1 = pt(x1 + ux * .8, z1 + uz * .8, y1); link(a, b, [s0, s1]); link(b, a, [s1, s0]);
  };
  // słupy: skacze się z jednego na drugi; wiszą na dwóch linach
  const poles = (a, b, p, list, q) => {
    const all = [p, ...list, q]; list.forEach(([x, z, y], i) => { const c = RAINBOW[(i * 3 + nodes.length) % 8], H = 4.4; for (let k = 0; k < 4; k++) P().add(G.cyl, k % 2 ? W : c, xf(x, y - .25 - H * (k + .5) / 4, z, 0, 0, 0, 1.12, H / 4, 1.12)); P().add(G.cyl, c, xf(x, y - .14, z, 0, 0, 0, 1.3, .28, 1.3)); P().add(G.cyl, '#ffe27a', xf(x, y + .005, z, 0, 0, 0, .8, .02, .8)); P().add(G.sph, c, xf(x, y - H - .2, z, 0, 0, 0, 1.12, .5, 1.12)); colCyl(x, y - H, z, 1.28, H, { pole: true }); });
    for (let i = 0; i < all.length - 1; i++) for (const s of [-.9, .9]) { const [x0, z0, y0] = all[i], [x1, z1, y1] = all[i + 1], L = Math.hypot(x1 - x0, z1 - z0), ox = -(z1 - z0) / L * s, oz = (x1 - x0) / L * s; P().add(limb([x0 + ox, y0 - 1.6, z0 + oz], [x1 + ox, y1 - 1.6, z1 + oz], .07), '#e8d2a0'); }
    const f = all.map(([x, z, y], i) => pt(x, z, y, { j: i > 0 ? 1 : 0, r: i && i < all.length - 1 ? .95 : 1.1 })); link(a, b, f); link(b, a, all.slice().reverse().map(([x, z, y], i) => pt(x, z, y, { j: i > 0 ? 1 : 0, r: i && i < all.length - 1 ? .95 : 1.1 })));
  };
  // drabinka albo siatka: wchodzi się samym naciśnięciem W; ox, oz to kierunek od drabinki do dolnej półki
  const ladder = (lo, hi, x, z, y0, y1, w, ox, oz, c) => {
    const ax = ox ? 0 : 1, H = y1 - y0; colBox(x, (y0 + y1) / 2, z, ox ? .4 : w, H, ox ? w : .4, 0, { ladder: true }); const n = Math.round(H / .62), m = w > 2.5 ? 6 : 1;
    for (let i = 0; i <= m; i++) { const o = -w / 2 + w * i / m; P().add(limb([x + ax * o, y0, z + (1 - ax) * o], [x + ax * o, y1 + (i % m ? 0 : .9), z + (1 - ax) * o], m > 1 ? .08 : .13), i % m ? '#e8d2a0' : c); } for (let i = 0; i < n; i++) { const y = y0 + .4 + i * .62; P().add(limb([x - ax * w / 2, y, z - (1 - ax) * w / 2], [x + ax * w / 2, y, z + (1 - ax) * w / 2], .08), m > 1 ? '#e8d2a0' : W); }
    const foot = pt(x + ox * 1.6, z + oz * 1.6, y0), top = pt(x - ox * 1.6, z - oz * 1.6, y1); link(lo, hi, [foot, top], { climb: true }); link(hi, lo, [top, pt(x + ox * 2.4, z + oz * 2.4, y0, { r: 1.6 })]);
  };
  const zip = (a, b, [x0, z0, y0], [x1, z1, y1], c) => {
    const A = V3(x0, y0 + 2.35, z0), B = V3(x1, y1 + 2.35, z1), d = B.clone().sub(A), L = d.length(); d.multiplyScalar(1 / L); map.zips.push({ a: A, b: B, d, L }); P().add(limb([A.x, A.y, A.z], [B.x, B.y, B.z], .07), c);
    for (const [q, s] of [[A, -1], [B, 1]]) { const y = q === A ? y0 : y1, x = q.x + d.x * s * 1, z = q.z + d.z * s * 1; for (const o of [-1.5, 1.5]) { P().add(G.cyl, c, xf(x - d.z * o, y + 1.35, z + d.x * o, 0, 0, 0, .17, 2.7, .17)); colCyl(x - d.z * o, y, z + d.x * o, .2, 2.7, { climb: false }); } P().add(limb([x - d.z * 1.5, y + 2.7, z + d.x * 1.5], [x + d.z * 1.5, y + 2.7, z - d.x * 1.5], .17), c); P().add(limb([q.x, q.y, q.z], [x, y + 2.7, z], .07), c); }
    link(a, b, [pt(x0, z0, y0, { r: .6 }), pt(x1, z1, y1, { r: 3 })], { zip: true, cost: L * .5 });
  };
  const swing = (a, b, x, y, z, ux, uz, p, q, c) => {
    const L = 11, g = new THREE.Group(), m = new Merge(); m.add(limb([0, 0, 0], [0, -L - .4, 0], .1), '#e8c48a'); for (let i = 0; i < 6; i++) m.add(G.sphL, i % 2 ? c : W, xf(0, -L + 2.4 - i * .55, 0, 0, 0, 0, .2)); m.add(G.sph, c, xf(0, -L - .5, 0, 0, 0, 0, .42)); g.add(m.mesh(M.plastic)); g.position.set(x, y, z); root.add(g);
    const o = { x, y, z, L, A: .85, ux, uz, th: 0, om: 0, ex: x, ey: y - L, ez: z, ph: srnd(6) }, ax = V3(-uz, 0, ux).multiplyScalar(-1); map.swings.push(o); balloon(x, y + 6, z, 2.6, c, [[x, z, y]]);
    upd.push((dt, t) => { const w = 1.45, k = t * w + o.ph; o.th = o.A * Math.sin(k); o.om = o.A * w * Math.cos(k); const s = Math.sin(o.th) * L; o.ex = x + ux * s; o.ez = z + uz * s; o.ey = y - Math.cos(o.th) * L; g.quaternion.setFromAxisAngle(ax, -o.th); });
    const S = pt(...p), E = pt(...q); link(a, b, [S, null, { ...E, r: 2.4 }].map(v => v || pt(x, z, y - L - 1.6)), { sw: o, side: 1 }); link(b, a, [E, pt(x, z, y - L - 1.6), { ...S, r: 2.4 }], { sw: o, side: -1 });
  };
  const crate = (x, y, z, s, c, yaw = 0) => { solid(x, y, z, s, s, s, c, { yaw, r: .12 }); for (const q of [.12, .88]) F().add(rbox(s + .1, .22, s + .1, .05), '#a8703a', xf(x, y + s * q, z, 0, yaw)); };
  const palm = (x, y, z, s = 1) => { P().add(G.cyl, '#e0704a', xf(x, y + .5, z, 0, 0, 0, .95, 1, .95)); colCyl(x, y, z, .95, 1); for (let i = 0; i < 5; i++) F().add(limb([x + i * .1, y + .8 + i * .9 * s, z], [x + (i + 1) * .1, y + .8 + (i + 1) * .9 * s, z], .3 - i * .02), i % 2 ? '#c08a55' : '#ad7845'); colCyl(x + .2, y + 1, z, .32, 4.4 * s); const tx = x + .5, ty = y + .8 + 4.5 * s; for (let i = 0; i < 7; i++) { const w = i * .9; F().add(G.sphL, i % 2 ? '#57c94f' : '#3fae4a', xf(tx + Math.cos(w) * 1.5, ty + .1, z + Math.sin(w) * 1.5, 0, -w, -.4, 1.6, .16, .55)); } };
  const monkey = (x, y, z, yaw, s, c = '#a8693a') => { const K = '#ffdcb0', at = (a, b) => [x + (a * Math.cos(yaw) + b * Math.sin(yaw)) * s, z + (-a * Math.sin(yaw) + b * Math.cos(yaw)) * s], S = (a, h, b, r, k, m = F(), sy = 1) => { const [u, v] = at(a, b); m.add(G.sph, k, xf(u, y + h * s, v, 0, yaw, 0, r * s, r * s * sy, r * s)); };
    S(0, 1.1, 0, 1.1, c); S(0, 1, .45, .8, K); S(0, 2.75, .1, .95, c); S(0, 2.55, .55, .62, K); for (const q of [-1, 1]) { S(q * 1, 2.85, 0, .4, c); S(q * 1.05, 2.85, .16, .25, K); S(q * .3, 3, .86, .16, '#2b2230', P()); S(q * .8, .3, .9, .42, K); const [a, b] = at(q * .9, .2), [d, e] = at(q * 1.5, .9); F().add(limb([a, y + 1.6 * s, b], [d, y + .8 * s, e], .26 * s), c); } const [n, o] = at(0, 1.13); P().add(G.sphL, '#7a4a2a', xf(n, y + 2.6 * s, o, 0, 0, 0, .12 * s)); colCyl(x, y, z, 1.05 * s, 2 * s); colSph(x, y + 2.75 * s, z, .95 * s); };

  // ---------- środek: okrągła platforma z wieżą ----------
  node('C', 0, 0, 18, 5.6, 5.6, 8); colCyl(0, 17.4, 0, 8, .6, { oneway: true, climb: false }); F().add(G.cyl, '#e0ad72', xf(0, 17.7, 0, 0, 0, 0, 8, .6, 8)); for (let i = 0; i < 3; i++) F().add(new THREE.RingGeometry(1.6 + i * 2.2, 2.7 + i * 2.2, 40), '#d29a5e', xf(0, 18.012, 0, -Math.PI / 2)); P().add(new THREE.TorusGeometry(8, .32, 8, 44), '#ff5a5f', xf(0, 17.7, 0, Math.PI / 2));
  { const hang = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, x = Math.cos(a) * 7.5, z = Math.sin(a) * 7.5; P().add(G.cyl, W, xf(x, 18.7, z, 0, 0, 0, .2, 1.4, .2)); colCyl(x, 18, z, .22, 1.4, { climb: false }); hang.push([x, z, 19.4]); } balloon(0, 42, 0, 7, '#ff5a5f', hang); }
  node('W', 0, 0, 23, 2.6, 2.6); colBox(0, 22.8, 0, 6, .4, 6, 0, { oneway: true, climb: false }); for (let i = 0; i < 5; i++) F().add(rbox(1.14, .4, 6, .08), i % 2 ? '#e0ad72' : '#d29a5e', xf(-2.4 + i * 1.2, 22.8, 0)); for (const a of [-2.6, 2.6]) for (const b of [-2.6, 2.6]) { P().add(G.cyl, '#3a9bff', xf(a, 22.6, b, 0, 0, 0, .24, 9.2, .24)); colCyl(a, 18, b, .25, 9.2, { climb: false }); } P().add(new THREE.ConeGeometry(4.6, 2.6, 4), '#ffd23f', xf(0, 28.4, 0, 0, Math.PI / 4)); colCyl(0, 27.1, 0, 3, 1.4, { climb: false });
  ladder('C', 'W', 0, 3.2, 18, 23, 1.8, 0, 1, '#ff9f1c');
  // gruby pień w środku wieży: przez środek nie widać już od bazy do bazy
  const slup = (x, y, z, r, h, c) => { for (let i = 0; i < 4; i++) P().add(G.cyl, i % 2 ? W : c, xf(x, y + h * (i + .5) / 4, z, 0, 0, 0, r, h / 4, r)); colCyl(x, y, z, r, h, { climb: false }); map.slupy.push({ x, y, z, r }); if (h < 4) { P().add(G.sph, '#ff6fb5', xf(x, y + h, z, 0, 0, 0, r * .95, r * .5, r * .95)); colSph(x, y + h - r * .45, z, r, { bounce: 15, climb: false, nav: false }); } }; map.slupy = [];      // na czubku niskiego słupa jest sprężysta kopułka
  slup(0, 18, 0, 1.7, 4.6, '#ff9f1c'); Object.assign(nodes[id.C], { lx: 4.2, lz: -4.2 });

  // ---------- dwie połówki mapy, obrócone o 180 stopni ----------
  for (const s of [1, -1]) {
    const n = v => v + (s > 0 ? '1' : '2'), T = (x, z, y) => [x * s, z * s, y];
    plat(n('A'), -50 * s, 0, 14, 14, 14, s > 0 ? '#4fbf4a' : '#ff8c2e', { br: 5.6, up: 20 }); plat(n('M'), -25 * s, 0, 15, 10, 10, '#35a7e8'); plat(n('N'), -50 * s, -32 * s, 18, 10, 10, '#8f6bff'); plat(n('S'), -50 * s, 32 * s, 10, 10, 10, '#ff6fb5', { up: 18 }); plat(n('P'), -24 * s, -28 * s, 12, 10, 10, '#ffd23f'); plat(n('Q'), -24 * s, 28 * s, 16, 10, 10, '#2ec4b6'); plat(n('T'), 0, -36 * s, 20, 12, 9, '#ff5a5f');
    plat(n('E'), -12.5 * s, 16.5 * s, 17, 8, 8, '#8fd64a', { br: 3.6, up: 16 }); plat(n('L'), -9 * s, -34 * s, 13, 6, 5, '#ffd23f', { low: true }); plat(n('K'), -32.5 * s, 28 * s, 10, 6, 5, '#2ec4b6', { low: true });
  }
  for (const s of [1, -1]) {
    const n = v => v + (s > 0 ? '1' : '2'), T = (x, z, y) => [x * s, z * s, y];
    for (const [x, z, y, X, Y] of [[-11.6, -34, 13, -6, 20], [-35.1, 28, 10, -29, 16]]) for (const o of [-2.2, 2.2]) P().add(limb([x * s, y, (z + o) * s], [X * s, Y + 1, (z + o) * s], .07), '#e8d2a0');
    bridge(n('A'), n('M'), T(-43, 0, 14), T(-30, 0, 15), 2.8, '#ff5a5f', 1.1); bridge(n('A'), n('S'), T(-50, 7, 14), T(-50, 27, 10), 2.6, '#35a7e8', .9); bridge(n('P'), n('M'), T(-24.5, -23, 12), T(-24.5, -5, 15), 2.6, '#8f6bff', 1); bridge(n('P'), n('L'), T(-19, -30, 12), T(-12, -33.4, 13), 2.4, '#ff9f1c', .4); bridge(n('S'), n('K'), T(-45, 30, 10), T(-35.5, 28.6, 10), 1.3, '#ffd23f', .5);
    poles(n('M'), 'C', T(-20.8, 0, 15), [T(-16.5, .6, 16), T(-12.2, -.5, 17)], T(-7, 0, 18)); poles(n('A'), n('N'), T(-50, -6.2, 14), [T(-50.5, -10.4, 14.8), T(-49.6, -14.6, 15.6), T(-50.6, -18.8, 16.4), T(-50, -23, 17.2)], T(-50, -28, 18)); poles(n('T'), s > 0 ? 'Q2' : 'Q1', T(5.2, -35, 20), [T(9.4, -34.4, 19.2), T(13.4, -33, 18.2), T(17, -31, 17.2)], T(20.4, -29, 16));
    ladder(n('L'), n('T'), -6.25 * s, -34.5 * s, 13, 20, 4, -s, 0, '#ff5a5f'); ladder(n('K'), n('Q'), -29.25 * s, 28 * s, 10, 16, 2, -s, 0, '#ff9f1c');
    zip(n('N'), n('P'), T(-46.6, -31.4, 18), T(-26, -28.4, 12), '#ff5a5f'); zip(n('T'), 'C', T(0, -33, 20), T(0, -5.6, 18), '#ffd23f'); zip('W', n('A'), T(-1.7, 0, 23), T(-47, 0, 14), '#8f6bff');
    // pierścień: ze środka na boki, bez wracania tą samą drogą
    bridge(n('E'), 'C', T(-9.4, 12.5, 17), T(-4.6, 6.6, 18), 2.4, '#5fd068', .3); bridge(n('Q'), n('E'), T(-19, 24.4, 16), T(-16.5, 19.6, 17), 2.4, '#ff9f1c', .3); poles(n('E'), s > 0 ? 'T2' : 'T1', T(-10, 20, 17), [T(-8.6, 24.2, 18), T(-6.4, 28, 19)], T(-4.4, 32.4, 20));
    slup(-25 * s, 15, 0, 1.15, 3, '#35a7e8'); Object.assign(nodes[id[n('M')]], { lx: -27.4 * s, lz: 2.6 * s });      // tu lądują boty, bo środek zajmuje słup
    slup(-47 * s, 14, 0, 1.15, 3, s > 0 ? '#4fbf4a' : '#ff8c2e');
    swing(n('Q'), n('M'), -24.5 * s, 25.5, 14 * s, 0, -s, T(-24.5, 23.5, 16), T(-24.5, 4.5, 15), '#ff6fb5');
    // osłony, małpki i palmy stoją z dala od przejść
    const y = { A: 14, M: 15, N: 18, S: 10, P: 12, Q: 16, T: 20 };
    crate(-45.4 * s, y.A, 4.6 * s, 2.2, '#d9a05a'); crate(-45 * s, y.A, -4 * s, 2, '#ffb35c'); crate(-47.4 * s, y.A, 5 * s, 1.5, '#8fdcf5', .3); palm(-55.4 * s, y.A, 5.4 * s); palm(-55.4 * s, y.A, -5.6 * s); crate(-22 * s, y.M, 3.2 * s, 1.9, '#d9a05a'); crate(-27.8 * s, y.M, -3.2 * s, 1.8, '#ff9cc4', .2); monkey(-53 * s, y.N, -30 * s, s > 0 ? 1.2 : 4.3, .8); crate(-46.8 * s, y.N, -35 * s, 2, '#d9a05a'); palm(-53.4 * s, y.S, 28.8 * s); crate(-47 * s, y.S, 34.8 * s, 2.2, '#a4e05c'); crate(-27.2 * s, y.P, -31.2 * s, 2, '#d9a05a'); palm(-20.8 * s, y.P, -24.8 * s, .9); monkey(-20.8 * s, y.Q, 31 * s, s > 0 ? 3.7 : .6, .8, '#8a5a3a'); crate(-27 * s, y.Q, 31.4 * s, 1.9, '#8fdcf5'); crate(-3.4 * s, y.T, -38.6 * s, 1.9, '#d9a05a'); palm(4 * s, y.T, -39 * s, .9); crate(4.6 * s, 18, 4.2 * s, 1.8, '#d9a05a', .7);
    // chorągiewki
    for (const [p, q] of [[T(-43.4, 6.8, 15.6), T(-29.8, 5, 16.6)], [T(-29, -23.2, 13.6), T(-30, -4.8, 16.6)], [T(-6, -32, 21.6), T(-19, -23.2, 13.6)]]) { const N = 9; let a = null; for (let i = 0; i <= N; i++) { const k = i / N, b = [lerp(p[0], q[0], k), lerp(p[2], q[2], k) - 5 * k * (1 - k), lerp(p[1], q[1], k)]; if (a) { air.add(limb(a, b, .04), W); air.add(new THREE.ConeGeometry(.42, .9, 3), RAINBOW[i % 8], xf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .45, (a[2] + b[2]) / 2, Math.PI, 0, 0)); } a = b; } }
  }
  const am = air.mesh(M.plastic, false); root.add(am);
  // słońce i księżyc: strzał zmienia dzień w noc
  { const x = -4.6, z = -4.4; solid(x, 18, z, 1.6, 2.2, 1.6, '#8f6bff', { m: 'plastic', lightSwitch: true, yaw: .8 }); P().add(G.sph, '#ffd23f', xf(x, 20.7, z, 0, 0, 0, .55)); switchKnob = new THREE.Mesh(rbox(.3, .9, .3, .08), mat({ color: '#ffd23f', roughness: .3 })); switchKnob.position.set(x + .75, 19.2, z + .75); root.add(switchKnob); }
  const wl = { climb: false, noRay: true, nav: false }; colBox(-62, 40, 0, 2, 120, 110, 0, wl); colBox(62, 40, 0, 2, 120, 110, 0, wl); colBox(0, 40, -47, 126, 120, 2, 0, wl); colBox(0, 40, 47, 126, 120, 2, 0, wl);
  // lampy: jedna pod dachem wieży, po jednej na słupku przy bazach
  Swiatla.wisi(0, 26.1, 0, 27.4, .5, '#ff5a5f', { noc: 170, zas: 70, blisko: 200, r: 1 });
  for (const s of [-1, 1]) { const x = -54.4 * s; P().add(limb([x, 14, 0], [x, 19.6, 0], .2, .14), '#3f6fb8'); P().add(new THREE.ConeGeometry(1, .6, 16), '#3f6fb8', xf(x, 20.75, 0)); Swiatla.dodaj({ x, y: 20.1, z: 0, skala: .55, r: 1, noc: 170, zas: 70, blisko: 200 }); }
  ball(-10, 1.8, 14, 1.8, ['#ff5a5f', '#ffffff', '#3a9bff', '#ffffff', '#ffd23f', '#ffffff']); ball(12, 1.6, -15, 1.6, ['#5fd068', '#ffffff', '#5fd068', '#ffffff']);
  const pw = (type, x, z, y) => powerups.push(makePower(type, x, y, z)); for (const s of [1, -1]) { pw('bateria', -25 * s, 0, 15); pw('bateria', -48 * s, 30 * s, 10); pw('bateria', -23 * s, 26 * s, 16); pw('gwiazda', 1 * s, -35 * s, 20); pw('gwiazda', -52 * s, -35 * s, 18); pw('bateria', -22 * s, -27 * s, 12); } pw('gwiazda', 0, 0, 23);
  map.upd = (dt, t) => { for (const f of upd) f(dt, t); };
}
