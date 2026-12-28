// Druga mapa: sklep ze słodyczami.
// Jezioro z karmelu, czekoladowa fontanna, pojemniki i słoje z landrynkami.

const SKLEP = { id: 'sklep', name: 'Sklep ze słodyczami', opis: 'Jezioro z karmelu', light: .74,
  base: [[[-55, -39], [-49, -36], [-43, -40], [-39, -36], [-51, -33]], [[20, 41.5], [27, 41.5], [34, 41.5], [41, 41.5], [48, 41.5]]],
  spawns: [[-54, -37], [-41, -38], [-54, 38], [-31, 40], [-15, 40], [6, 40], [30, 41.5], [50, 41.5], [55, 15], [56, -8], [40, -39], [10, -31], [-44, 3], [6, 8]],
  perches: [{ a: [-14, -31], t: [-14, 9, -40] }, { a: [46, 24.5], t: [46, 14, 31.5] }, { a: [22, 7.5], t: [22, 20, -4] }, { a: [-45.5, -1], t: [-54, 16, -1] }, { a: [-24, 30], t: [-24, 5, 35] }] };
const LAKE = { x: -22, z: 12, a: 18, b: 12.5, d: 2.8 };
const SWEET = ['#ff4f7b', '#ffb52e', '#7ddc4f', '#35c4ff', '#b07bff', '#ff7ac0', '#fff06a', '#ff8142'];
const CHOCO = '#6b3518', CHOCO2 = '#8a4a24', CARAMEL = '#d98a26', CREAM = '#fff3dc';

function buildShop(map) {
  World.lake = LAKE; map.time = 0; const upd = [], P = () => deco.plastic, F = () => deco.matte;
  G.candy = G.candy || new THREE.SphereGeometry(1, 9, 6);
  const at = (x, z, a, b, yaw) => [x + a * Math.cos(yaw) + b * Math.sin(yaw), z - a * Math.sin(yaw) + b * Math.cos(yaw)];

  // ---------- podłoga z otworem na jezioro, ściany, witryna ----------
  const tile = tex(512, 512, g => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#fff0d8' : '#ffa9c8'; g.fillRect(i * 128, j * 128, 128, 128); g.strokeStyle = 'rgba(200,110,140,.35)'; g.lineWidth = 3; g.strokeRect(i * 128, j * 128, 128, 128); } }, true);
  const fs = new THREE.Shape([[-60, -45], [60, -45], [60, 45], [-60, 45]].map(a => new THREE.Vector2(...a))), hole = new THREE.Path(); hole.absellipse(LAKE.x, -LAKE.z, LAKE.a, LAKE.b, 0, Math.PI * 2); fs.holes.push(hole);
  const fg = new THREE.ShapeGeometry(fs, 48), fu = fg.attributes.uv; for (let i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) / 24, fu.getY(i) / 24);
  const floor = new THREE.Mesh(fg, mat({ map: tile, roughness: .35 }, .5)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);

  const wall = tex(512, 512, g => { g.fillStyle = '#93e6cb'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#c9f7e8'; for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 64, 512); const c = ['#ff7ac0', '#ffb52e', '#35c4ff', '#b07bff']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 96, y = j * 128 + (i % 2) * 64 + 32; g.fillStyle = c[(i + j) % 4]; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x - 30, y - 12); g.lineTo(x - 30, y + 12); g.moveTo(x + 9, y); g.lineTo(x + 30, y - 12); g.lineTo(x + 30, y + 12); g.fill(); } }, true);
  const wm = mat({ map: wall, roughness: .9 }, .85), H = 62;
  sheet(90, H, wm, 0, -60, H / 2, 0, 0, Math.PI / 2, 26); sheet(90, H, wm, 0, 60, H / 2, 0, 0, -Math.PI / 2, 26); sheet(120, H, wm, 0, 0, H / 2, 45, 0, Math.PI, 26);
  sheet(28, H, wm, 0, -46, H / 2, -45, 0, 0, 26); sheet(28, H, wm, 0, 46, H / 2, -45, 0, 0, 26, 92); sheet(64, 9, wm, 0, 0, 4.5, -45, 0, 0, 26, 28); sheet(64, 16, wm, 0, 0, 54, -45, 0, 0, 26, 28, 46);
  sheet(120, 90, mat({ color: '#ffe9f3', roughness: 1 }, .9), 0, 0, H, 0, Math.PI / 2);
  const w = { climb: false, nav: false, wallpaper: true };
  colBox(-61, 31, 0, 2, 64, 94, 0, w); colBox(61, 31, 0, 2, 64, 94, 0, w); colBox(0, 31, 46, 124, 64, 2, 0, w); colBox(-46, 31, -46, 28, 64, 2, 0, w); colBox(46, 31, -46, 28, 64, 2, 0, w); colBox(0, 4, -46, 64, 9.6, 2, 0, w); colBox(0, 54.5, -46, 64, 17, 2, 0, w);
  colBox(0, 63, 0, 124, 2, 110, 0, w); colBox(0, -1, 0, 124, 2, 110, 0, { climb: false, nav: false, floor: true });
  // różowa lamperia i lukier spływający spod sufitu
  for (const [x, z, a, b] of [[-59.6, 0, .8, 90], [59.6, 0, .8, 90], [0, 44.6, 120, .8], [-46, -44.6, 28, .8], [46, -44.6, 28, .8]]) { F().add(G.box, '#ff8fc0', xf(x, 3.5, z, 0, 0, 0, a, 7, b)); F().add(G.box, '#ffffff', xf(x, 7.2, z, 0, 0, 0, a + .3, .7, b + .3)); }
  const drip = (x, z, a) => { const r = srnd(1.5, 2.2), l = srnd(2, 8); P().add(G.cyl, '#ff9ecb', xf(x, 61 - l / 2, z, 0, 0, 0, r, l + 1, r)); P().add(G.sph, '#ff9ecb', xf(x, 60.5 - l, z, 0, 0, 0, r)); };
  for (let i = 0; i < 34; i++) drip(-58 + i * 3.52, 44.6); for (let i = 0; i < 25; i++) { drip(-59.6, -43 + i * 3.6); drip(59.6, -43 + i * 3.6); }

  const street = tex(1024, 640, (g, W, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#6cc7ff'); q.addColorStop(1, '#ffe9c9'); g.fillStyle = q; g.fillRect(0, 0, W, h); g.fillStyle = '#fff'; cloud(g, 200, 90, 34); cloud(g, 700, 70, 42);
    [['#ff9f7a', 0, 210, 360], ['#ffd76a', 210, 170, 300], ['#8fd6a4', 380, 230, 400], ['#b9a3ff', 610, 180, 320], ['#7fc4f0', 790, 234, 380]].forEach(([c, x, b, a], k) => { g.fillStyle = c; g.fillRect(x, h - 110 - a, b, a); g.fillStyle = '#8c4a3c'; g.beginPath(); g.moveTo(x - 10, h - 110 - a); g.lineTo(x + b / 2, h - 170 - a); g.lineTo(x + b + 10, h - 110 - a); g.fill(); g.fillStyle = '#fff8dc'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.fillRect(x + 22 + i * (b - 40) / 3, h - 90 - a + j * 82, 34, 46); g.fillStyle = '#6a4a3a'; g.fillRect(x + b / 2 - 18, h - 180, 36, 70); }); g.fillStyle = '#9aa1b0'; g.fillRect(0, h - 110, W, 110); g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) g.fillRect(i * 124, h - 58, 70, 9); });
  World.sky = new THREE.Mesh(new THREE.PlaneGeometry(170, 106), new THREE.MeshBasicMaterial({ map: street })); World.sky.position.set(0, 34, -95); root.add(World.sky);

  // podest wystawowy przy oknie, rama i chodnik za szybą
  span(-32, 0, -45, 32, 9, -36, '#ff9ecb', { r: .5 }); span(-32.3, 8.4, -45, 32.3, 9.3, -35.6, '#ffffff', { r: .3 }); cols.pop();
  const fr = '#ffffff', fo = { r: .25, m: 'plastic', climb: false }; for (const x of [-32, -10.7, 10.7, 32]) span(x - .7, 9, -45.8, x + .7, 46, -44.4, fr, fo); span(-32.6, 45.6, -45.8, 32.6, 47, -44.4, fr, fo);
  for (const x of [-21.35, 0, 21.35]) glassPane(x, 27.3, -45.1, 19.9, 36.6, .3);
  span(-32, 6, -54.8, 32, 9, -45, '#c9ced9', { r: .1, climb: false }); colBox(0, 40, -55.6, 80, 70, 2, 0, { climb: false, noRay: true }); for (const x of [-33, 33]) colBox(x, 40, -50, 2, 70, 9, 0, { climb: false, noRay: true });
  for (let i = 0; i < 11; i++) F().add(G.box, i % 2 ? '#ffffff' : '#ff5f8f', xf(-30 + i * 6, 48.4, -48.5, .5, 0, 0, 6, .4, 8));

  // ---------- jezioro z karmelu ----------
  const bg = new THREE.RingGeometry(0, 1, 56, 10), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i); bp.setXYZ(i, x * LAKE.a, -LAKE.d * (1 - x * x - y * y), -y * LAKE.b); } bg.computeVertexNormals();
  const bowl = new THREE.Mesh(bg, mat({ color: '#a45c14', roughness: .6, side: THREE.DoubleSide }, .5)); bowl.position.set(LAKE.x, 0, LAKE.z); bowl.receiveShadow = true; root.add(bowl);
  const swirl = tex(512, 512, g => { g.fillStyle = '#d17a1a'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 26; i++) { g.strokeStyle = i % 2 ? 'rgba(244,170,70,.5)' : 'rgba(150,74,10,.35)'; g.lineWidth = srnd(5, 20); const y = srnd(512); for (const o of [-512, 0, 512]) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + o + Math.sin(x / 512 * Math.PI * 4 + i) * 22); g.stroke(); } } }, true);
  const lg = new THREE.RingGeometry(0, 1, 56, 14), lu = lg.attributes.uv, lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) { const x = lp.getX(i) * LAKE.a, z = -lp.getY(i) * LAKE.b; lp.setXYZ(i, x, 0, z); lu.setXY(i, x / 15, z / 15); } lg.computeVertexNormals();
  const lake = new THREE.Mesh(lg, mat({ map: swirl, color: '#dcc78c', roughness: .1, transparent: true, opacity: .9 }, 1.1)); lake.position.set(LAKE.x, -.25, LAKE.z); lake.receiveShadow = true; root.add(lake);
  upd.push((dt, t) => { swirl.offset.set(Math.sin(t * .11) * .2, t * .018); for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), z = lp.getZ(i); lp.setY(i, Math.sin(x * .55 + t * 1.3) * .05 + Math.sin(z * .8 - t * 1.1) * .05); } lp.needsUpdate = true; });
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, x = LAKE.x + Math.cos(a) * (LAKE.a + .5), z = LAKE.z + Math.sin(a) * (LAKE.b + .5), r = srnd(.9, 1.25); F().add(G.cyl, i % 2 ? '#d9a05a' : '#c98a44', xf(x, .16, z, 0, srnd(3), 0, r, .34, r)); for (let k = 0; k < 3; k++) P().add(G.candy, CHOCO, xf(x + srnd(-.6, .6), .34, z + srnd(-.6, .6), 0, 0, 0, .13)); }
  // pianki-wysepki i pływająca tratwa z wafla
  for (const [x, z, r, c] of [[-35, 11, 2.6, '#ffffff'], [-15.5, 7.5, 2.1, '#ffc2dd'], [-14, 16.5, 2.3, '#ffffff']]) { P().add(G.cyl, c, xf(x, -1, z, 0, 0, 0, r, 3, r)); P().add(new THREE.TorusGeometry(r - .3, .3, 8, 26), c, xf(x, .5, z, Math.PI / 2)); P().add(G.cyl, c, xf(x, .65, z, 0, 0, 0, r - .3, .3, r - .3)); colCyl(x, -2.6, z, r, 3.4, { block2: true }); }
  { const g = new Merge(); g.add(rbox(6.4, .7, 4.4, .12), '#e8b062', xf(0, 0, 0)); for (let i = 0; i < 6; i++) g.add(G.box, '#c98a3c', xf(-2.75 + i * 1.1, .37, 0, 0, 0, 0, .16, .08, 4.3)); for (let i = 0; i < 4; i++) g.add(G.box, '#c98a3c', xf(0, .37, -1.65 + i * 1.1, 0, 0, 0, 6.3, .08, .16)); g.add(limb([-2.3, 0, 0], [-2.3, 5, 0], .16), '#ffffff'); g.add(rbox(.12, 2.2, 2.6, .05), '#ff5f8f', xf(-2.3, 3.7, 1.35));
    const m = g.mesh(M.plastic), c = colBox(LAKE.x, 0, 20, 6.4, .8, 4.4, 0, { kin: true, nav: false }); root.add(m); const go = (dt, t) => { c.px = c.x; c.pz = c.z; c.pa = c.yaw; const a = t * .16; c.x = LAKE.x + Math.cos(a) * 3 - 2.5; c.z = LAKE.z + Math.sin(a) * 6.4; setYaw(c, Math.sin(a) * .35); c.y = Math.sin(t * 1.4) * .05; m.position.set(c.x, c.y, c.z); m.rotation.set(Math.sin(t * 1.1) * .02, c.yaw, Math.sin(t * .9) * .02); }; go(0, 0); go(0, 0); upd.push(go); }

  // ---------- czekoladowa fontanna: każde piętro da się zdobyć ----------
  const fx = 22, fz = -4, flow = tex(256, 256, g => { g.fillStyle = CHOCO; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; for (let i = 0; i < 22; i++) { const x0 = i * 12 + srnd(8), a = srnd(3, 7), f = srnd(6.28); g.strokeStyle = ['rgba(150,84,42,.5)', 'rgba(74,32,12,.45)', 'rgba(196,122,70,.35)'][i % 3]; g.lineWidth = srnd(5, 13); g.beginPath(); for (let y = -8; y <= 264; y += 8) g.lineTo(x0 + Math.sin(y / 256 * Math.PI * 2 + f) * a, y); g.stroke(); } }, true), fm = mat({ map: flow, roughness: .12 }, 1);
  const liq = tex(256, 256, g => { g.fillStyle = CHOCO; g.fillRect(0, 0, 256, 256); g.lineWidth = 7; for (let i = 1; i < 8; i++) { g.strokeStyle = i % 2 ? 'rgba(170,100,55,.55)' : 'rgba(80,36,14,.5)'; g.beginPath(); g.arc(128, 128, i * 17, 0, 7); g.stroke(); } }), lm = mat({ map: liq, roughness: .1 }, 1);
  P().add(new THREE.LatheGeometry([[0, 0], [7.2, 0], [7.6, .6], [8.5, 4.4], [8.7, 4.8], [8.3, 4.9], [8, 4.3]].map(a => new THREE.Vector2(...a)), 40), '#ffd23f', xf(fx, 0, fz)); colCyl(fx, 0, fz, 8.5, 4.6, { choco: true });
  const tiers = [[5.6, 4.6, 10], [3.8, 10, 15], [2.2, 15, 20]], discs = [];
  const disc = (r, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 36), lm); m.rotation.x = -Math.PI / 2; m.position.set(fx, y, fz); m.receiveShadow = true; root.add(m); discs.push(m); }; disc(8.2, 4.55);
  for (const [r, y0, y1] of tiers) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r + .25, y1 - y0 - .3, 36, 1, true), fm); c.position.set(fx, (y0 + y1) / 2 - .15, fz); c.castShadow = c.receiveShadow = true; root.add(c); P().add(new THREE.TorusGeometry(r, .35, 10, 40), '#ffd23f', xf(fx, y1 - .25, fz, Math.PI / 2)); disc(r, y1); colCyl(fx, y0, fz, r + .2, y1 - y0, { choco: true }); }
  upd.push((dt, t) => { flow.offset.y = t * .55; discs.forEach((d, i) => { d.rotation.z = t * (.25 + i * .1); }); });

  // owoce
  const berry = (x, y, z, s, solidB = true) => { P().add(new THREE.LatheGeometry([[0, 0], [.35, .08], [.85, .75], [1, 1.35], [.8, 1.85], [.3, 2.05], [0, 2.05]].map(a => new THREE.Vector2(...a)), 18), '#ff2f4e', xf(x, y, z, 0, 0, 0, s)); for (let i = 0; i < 22; i++) { const a = i * 2.4, h = .5 + (i % 6) * .24, r = [.68, .84, .98, .99, .93, .8][i % 6]; P().add(G.candy, '#ffe27a', xf(x + Math.cos(a) * r * s, y + h * s, z + Math.sin(a) * r * s, 0, 0, 0, .05 * s)); } for (let i = 0; i < 6; i++) P().add(G.cone, '#4fbf45', xf(x + Math.cos(i * 1.05) * .42 * s, y + 2.05 * s, z + Math.sin(i * 1.05) * .42 * s, Math.sin(i * 1.05) * 1.35, 0, -Math.cos(i * 1.05) * 1.35, .22 * s, .8 * s, .12 * s)); if (solidB) colSph(x, y + 1.15 * s, z, s); };
  const orange = (x, z, s, yaw) => { const [cx, cz] = [x, z]; F().add(G.cyl, '#ff9a1f', xf(cx, s, cz, Math.PI / 2, 0, 0, s, .9, s).premultiply(new THREE.Matrix4().makeTranslation(cx, 0, cz).multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeTranslation(-cx, 0, -cz)))); for (const q of [-.47, .47]) for (let i = 0; i < 9; i++) { const a = i * .698, [px, pz] = at(cx, cz, Math.cos(a) * s * .52, q, yaw); P().add(G.sphL, '#ffc65a', xf(px, s + Math.sin(a) * s * .52, pz, 0, yaw, a, s * .34, s * .15, .06)); } colBox(cx, s * .8, cz, s * 1.7, s * 1.6, 1, yaw); };
  const banana = (x, z, yaw, s) => { const pts = []; for (let i = 0; i <= 10; i++) { const a = -1.15 + i * .23; pts.push([Math.sin(a) * 4 * s, (1 - Math.cos(a)) * 3.2 * s + .8 * s]); } for (let i = 0; i < 10; i++) { const [ax, az] = at(x, z, pts[i][0], 0, yaw), [bx, bz] = at(x, z, pts[i + 1][0], 0, yaw), r = i => .8 * s * Math.sin(.45 + i * .225); P().add(limb([ax, pts[i][1], az], [bx, pts[i + 1][1], bz], r(i), r(i + 1)), i === 0 || i === 9 ? '#8a5a2a' : '#ffdf3d'); if (i % 2) colSph(ax, pts[i][1], az, .85 * s); } };
  berry(31.5, 0, 4, 2.1); berry(34.6, 0, 1.4, 1.5); berry(11, 0, -12, 1.9); berry(12, 0, 3.5, 1.4); orange(33, -11.5, 3.1, .5); orange(9.5, -2.5, 2.6, 1.3); banana(20, 10.5, .2, 1.05); banana(26, -17, -.4, 1);
  for (let i = 0; i < 11; i++) { const l = [[0, 0], [1.5, 0], [.75, 1.3], [-.75, 1.3], [-1.5, 0], [-.75, -1.3], [.75, -1.3], [0, .1], [1, .9], [-.9, .8], [0, 0]][i], y = i < 7 ? .85 : i < 10 ? 2.2 : 3.4; P().add(G.sph, '#8f4fe0', xf(37 + l[0], y, -4.5 + l[1], 0, 0, 0, .88)); } colSph(37, 1, -4.5, 2.1); colSph(37, 2.5, -4.5, 1.4);
  for (const [a, c] of [[.4, 0], [2.3, 1], [4.4, 2]]) { const x = fx + Math.cos(a) * 7, z = fz + Math.sin(a) * 7, X = fx + Math.cos(a) * 9.6, Z = fz + Math.sin(a) * 9.6; P().add(limb([x, 4.2, z], [X, 9.6, Z], .13), '#e8c48a'); P().add(G.sph, ['#ff2f4e', '#ffdf3d', '#7ddc4f'][c], xf(lerp(x, X, .55), 7.2, lerp(z, Z, .55), 0, 0, 0, 1)); P().add(G.sph, CHOCO, xf(lerp(x, X, .85), 8.8, lerp(z, Z, .85), 0, 0, 0, .85)); }
  berry(fx + 4.6, 9.9, fz + .6, .7, false); berry(fx - 3, 14.9, fz + .6, .55, false);

  // ---------- pojemniki pełne cukierków ----------
  const label = (t, bg, x, y, z, W, h, ry) => sheet(W, h, tex(512, Math.round(512 * h / W), (g, a, b) => { g.fillStyle = bg; g.fillRect(0, 0, a, b); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(14, 14, a - 28, b - 28, 24); g.fill(); g.fillStyle = '#a3195b'; g.font = `${b * .56}px "Lilita One","Titan One","Arial Black",sans-serif`; while (g.measureText(t).width > a - 60) g.font = `${parseFloat(g.font) - 4}px "Lilita One","Titan One","Arial Black",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, a / 2, b * .54); }), { roughness: .5 }, x, y, z, 0, ry);
  const heap = (x, y, z, a, b, cs, r = .62) => { for (let i = -a + r; i <= a - r + .01; i += r * 1.75) for (let j = -b + r; j <= b - r + .01; j += r * 1.75) P().add(G.candy, cs[(srnd(cs.length)) | 0], xf(x + i + srnd(-.15, .15), y + srnd(-.1, .22), z + j + srnd(-.15, .15), srnd(3), srnd(3), 0, r * 1.12, r * .9, r * 1.05)); };
  const bin = (x, z, a, h, b, c, cs, name) => { solid(x, 0, z, a, h, b, c, { m: 'plastic', r: .35 }); for (const [u, v, p, q] of [[0, b / 2 - .2, a, .5], [0, -b / 2 + .2, a, .5], [a / 2 - .2, 0, .5, b], [-a / 2 + .2, 0, .5, b]]) P().add(rbox(p, .9, q, .16), '#ffffff', xf(x + u, h + .1, z + v)); heap(x, h - .1, z, a / 2 - .5, b / 2 - .5, cs); label(name, c, x, h * .52, z + b / 2 + .06, a * .8, h * .46, 0); };
  bin(-29, -24, 9, 5, 7, '#ff5f8f', SWEET, 'Landrynki'); bin(-16, -24, 9, 6.4, 7, '#35b8a0', ['#7ddc4f', '#c9f5a0', '#ffffff'], 'Miętówki'); bin(-3, -24, 9, 4.4, 7, '#ff9a2e', ['#ff8142', '#ffb52e', '#fff06a'], 'Pomarańczki'); bin(50, -9, 7, 5, 9, '#8f6bff', ['#b07bff', '#ff7ac0', '#ffffff'], 'Jagódki'); bin(-40, 36, 8, 5.4, 7, '#35a7e8', ['#35c4ff', '#ffffff', '#b7e9ff'], 'Lodowe');

  // szklane słoje: dwa trafienia i cukierki wysypują się na podłogę
  const pool = [], poolMats = SWEET.map(c => mat({ color: c, roughness: .18 }, .9)); let pi = 0;
  for (let i = 0; i < 40; i++) { const b = ball(0, -50, 0, .5, ['#ffffff']); b.mesh.material = poolMats[i % 8]; b.home = [0, 0, 0]; b.pool = b.off = true; b.mesh.visible = false; b.col.on = false; pool.push(b); }
  map.spill = (x, y, z, n, sp = 5) => { for (let i = 0; i < n; i++) { const b = pool[pi = (pi + 1) % pool.length], a = rnd(6.283); Object.assign(b, { x: x + Math.cos(a) * .8, y: y + rnd(-1, 1), z: z + Math.sin(a) * .8, vx: Math.cos(a) * rnd(1, sp), vy: rnd(2, 7), vz: Math.sin(a) * rnd(1, sp), off: false, still: 0 }); b.col.on = true; b.mesh.visible = true; } };
  const jar = (x, y, z, r, h, cs) => {
    const g = new THREE.Group(), q = new Merge(), gl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28, 1), M.glass); gl.position.y = h / 2; g.add(gl); const n = Math.round(r * r * h * .85);
    for (let i = 0; i < n; i++) { const a = i * 2.4, k = r * .8 * (i % 5 ? 1 : Math.sqrt(srnd())); q.add(G.candy, cs[(srnd(cs.length)) | 0], xf(Math.cos(a) * k, .5 + (h * .78) * i / n, Math.sin(a) * k, srnd(3), srnd(3), 0, .62, .5, .58)); }
    q.add(G.cyl, '#ff5f8f', xf(0, h + .35, 0, 0, 0, 0, r * .94, .9, r * .94)); q.add(G.sph, '#ffffff', xf(0, h + 1.1, 0, 0, 0, 0, r * .28)); g.add(q.mesh(M.plastic)); g.position.set(x, y, z); root.add(g);
    panes.push(colCyl(x, y, z, r, h + .8, { glass: true, hp: 2, mesh: g, nav: y < 1, spill: 9, colors: cs }));
  };
  // schodkowy regał ze słojami pod zachodnią ścianą
  for (const [x1, y0, y1, c] of [[-48, 0, 8, '#ff9ecb'], [-52, 8, 16, '#ffd76a'], [-56, 16, 24, '#9be6d0']]) { span(-60, y0, -28, x1, y1, 28, c, { r: .35 }); F().add(rbox(.5, .8, 56.4, .2), '#ffffff', xf(x1 + .05, y1 - .4, 0)); }
  const tints = [['#ff4f7b', '#ffb0c4'], ['#7ddc4f', '#c9f5a0'], ['#ffb52e', '#fff06a'], ['#35c4ff', '#b7e9ff'], ['#b07bff', '#e3ccff'], SWEET];
  [-23, -14.5, -7, 6, 14, 22].forEach((z, i) => { jar(-50, 8, z, 1.65, 4.6, tints[i]); jar(-54, 16, z + 2, 1.65, 5, tints[(i + 2) % 6]); jar(-58, 24, z, 1.6, 6, tints[(i + 4) % 6]); });
  jar(-43, 0, -30, 3, 8, SWEET); jar(56, 0, 21, 3, 9, tints[0]); jar(6, 0, 30, 2.8, 7.5, tints[3]);

  // ---------- lada z witryną i kasą ----------
  const L1 = '#ff8fc0', L2 = '#ffffff'; span(16, 0, 27, 36, 3, 38, L1, { r: .3 }); span(16, 3, 37, 36, 13, 38, L1, { r: .3 }); span(16, 3, 27, 16.8, 13, 37, L2, { r: .2 }); span(36, 0, 27, 57, 13, 38, L1, { r: .4 }); span(16, 13, 27, 57, 14, 38, L2, { r: .2 }); span(57, 13, 27, 60, 14, 38, L2, { r: .2 });
  for (const x of [21.4, 31]) glassPane(x, 8, 27.2, 9.3, 9.8, .3); P().add(G.box, '#ffd23f', xf(26.2, 8, 27.2, 0, 0, 0, .4, 10, .5));
  for (let i = 0; i < 5; i++) { P().add(G.cyl, SWEET[i], xf(39 + i * 3.8, 7, 27, Math.PI / 2, 0, 0, 1.4, .3, 1.4)); P().add(G.cyl, '#ffffff', xf(39 + i * 3.8, 7, 26.9, Math.PI / 2, 0, 0, .7, .3, .7)); }
  const cake = (x, y, z, s, c) => { for (const [r, h, y0, k] of [[2.4, 1.8, 0, c], [1.7, 1.5, 1.8, '#ffffff'], [1, 1.2, 3.3, c]]) { P().add(G.cyl, k, xf(x, y + (y0 + h / 2) * s, z, 0, 0, 0, r * s, h * s, r * s)); for (let i = 0; i < 10; i++) P().add(G.candy, k === '#ffffff' ? c : '#ffffff', xf(x + Math.cos(i * .628) * r * s, y + (y0 + h) * s, z + Math.sin(i * .628) * r * s, 0, 0, 0, .28 * s)); colCyl(x, y + y0 * s, z, r * s, h * s); } P().add(G.sph, '#ff2f4e', xf(x, y + 4.8 * s, z, 0, 0, 0, .45 * s)); };
  cake(20.5, 3, 33.5, 1, '#ff9ecb'); cake(32.6, 3, 33.5, 1, '#c98a5a');
  jar(20, 14, 34.5, 1.8, 5, tints[1]); jar(25, 14, 34.5, 1.8, 5, tints[0]); jar(30, 14, 34.5, 1.8, 5, tints[4]);
  { const k = { m: 'plastic', kasa: true }; solid(51, 14, 32, 6, 3.4, 5, '#ff5a5f', k); solid(51, 17.4, 33.2, 6, 2.6, 1.6, '#ffd23f', k); for (let i = 0; i < 12; i++) P().add(rbox(.8, .3, .6, .1), '#ffffff', xf(49.2 + (i % 4) * 1.2, 17.5, 30.4 + ((i / 4) | 0) * .8)); const m = new THREE.Mesh(rbox(5.4, 1.3, 4, .15), mat({ color: '#ffd23f', roughness: .3 }, .8)); m.position.set(51, 14.9, 31.6); root.add(m); map.kasa = 0; upd.push(dt => { map.kasa = Math.max(0, map.kasa - dt); m.position.z += ((map.kasa > 0 ? 29.2 : 31.6) - m.position.z) * Math.min(1, dt * 12); }); }

  // ---------- kolorowe przeszkody i zabawa ----------
  const bar = (x, z, yaw, n, rows, c, c2) => { const W = n * 2.6, h = rows * 2.3; solid(x, 0, z, W, h, 1.1, c, { yaw, m: 'plastic', r: .15 }); for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) for (const q of [-.58, .58]) { const [px, pz] = at(x, z, (i - (n - 1) / 2) * 2.6, q, yaw); P().add(rbox(2.15, 1.9, .4, .18), c2, xf(px, j * 2.3 + 1.15, pz, 0, yaw)); } };
  bar(3, -9, .5, 4, 2, CHOCO, CHOCO2); bar(43, 7, 1.45, 4, 2, '#f7e2bd', '#fff3dc'); bar(-47, -20.5 - 12, 1.2, 3, 2, CHOCO, CHOCO2); bar(5, 19, -.7, 4, 2, CHOCO, CHOCO2); bar(37, -24, .2, 4, 2, '#f7e2bd', '#fff3dc');
  const maca = (x, y, z, r, c) => { P().add(G.sph, c, xf(x, y + 1.75, z, 0, 0, 0, r, .75, r)); P().add(G.sph, c, xf(x, y + .65, z, 0, 0, 0, r, .65, r)); P().add(G.cyl, CREAM, xf(x, y + 1.2, z, 0, 0, 0, r * .92, .6, r * .92)); colCyl(x, y, z, r * .96, 2.4); };
  maca(-24, 0, 35, 3.4, '#ff8fb8'); maca(-23.7, 2.4, 35.2, 3.2, '#8fdca0'); maca(54, 0, -20, 3, '#b79bff'); maca(11, 0, -20, 3, '#ffd76a'); maca(11.3, 2.4, -20.2, 2.7, '#ff8fb8');
  // stojący pączek, przez który można przebiec
  { const x = -6, z = 35, R = 5.6, T = 2.1, y = 3.7, yaw = 1.2; P().add(new THREE.TorusGeometry(R, T, 16, 40), '#dba05a', xf(x, y, z, 0, yaw)); P().add(new THREE.TorusGeometry(R, T, 16, 40), '#ff7ac0', xf(x, y, z, 0, yaw, 0, 1.015, 1.015, .93)); for (let i = 0; i < 70; i++) { const a = srnd(6.28), b = srnd(-1.4, 1.4), q = R + Math.cos(b) * T * 1.02, s = (i % 2 ? 1 : -1), [px, pz] = at(x, z, Math.cos(a) * q, s * Math.sin(Math.abs(b)) * T * .95, yaw); if (y + Math.sin(a) * q > .2) P().add(rbox(.6, .18, .18, .08), SWEET[i % 8], xf(px, y + Math.sin(a) * q, pz, srnd(3), srnd(3), srnd(3))); } for (let i = 0; i < 12; i++) { const a = i * .5236, [px, pz] = at(x, z, Math.cos(a) * R, 0, yaw); if (y + Math.sin(a) * R > -1.5) colSph(px, y + Math.sin(a) * R, pz, T); } }
  // żelkowe misie
  const gummy = (x, z, yaw, s, c) => { const B = (a, b, d, r, sx = 1, sy = 1, sz = 1, k = true) => { const [X, Z] = at(x, z, a * s, d * s, yaw); P().add(G.sph, c, xf(X, b * s, Z, 0, yaw, 0, r * s * sx, r * s * sy, r * s * sz)); if (k) colSph(X, b * s, Z, r * s); }; B(0, 2.4, 0, 1.9, 1, 1.2, .9); B(0, 5.4, 0, 1.5); for (const q of [-1, 1]) { B(q * 1.1, 6.6, 0, .55, 1, 1, .8, false); B(q * 1.6, 3.1, .9, .75); B(q * 1, .8, 1.1, .95); } B(0, 5.1, 1.3, .65, 1, .8, .7, false); };
  gummy(-10, -32, .3, 1, '#ff4f7b'); gummy(47, -36, -.5, 1.15, '#7ddc4f'); gummy(-50, 34, 2.2, 1.1, '#ffb52e'); gummy(40, 20, -2.2, .9, '#35c4ff'); gummy(-36, -14, .8, 1, '#b07bff');
  // galaretki-trampoliny
  const jelly = (x, z, r, v, c) => { const g = new THREE.Mesh(new THREE.LatheGeometry([[0, 2.6], [r * .7, 2.55], [r * .82, 2.2], [r, .3], [r * .97, 0]].reverse().map(a => new THREE.Vector2(...a)), 8), mat({ color: c, roughness: .08, transparent: true, opacity: .86, flatShading: true, side: THREE.DoubleSide }, 1.2)); g.position.set(x, 0, z); g.castShadow = true; root.add(g); drums.push(colCyl(x, 0, z, r * .9, 2.6, { bounce: v, skin: g, jelly: true, sq: 0 })); };
  jelly(10, 24, 3, 32, '#ff3f6e'); jelly(35, -32, 3, 27, '#4fd86a'); jelly(-41, -8, 2.7, 27, '#ff9a2e'); jelly(33, 11.5, 2.8, 34, '#9a5bff');
  // lizaki i cukrowe laski
  const lolly = (x, y, z, h, r, c, yaw) => { P().add(G.cyl, '#ffffff', xf(x, y + h / 2, z, 0, 0, 0, .32, h, .32)); const t = tex(256, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.strokeStyle = c; g.lineWidth = 15; g.beginPath(); for (let a = 0; a < 26; a += .1) g.lineTo(128 + Math.cos(a) * a * 4.9, 128 + Math.sin(a) * a * 4.9); g.stroke(); }), m = mat({ map: t, roughness: .15 }, .9), d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .9, 36), [mat({ color: c, roughness: .15 }, .9), m, m]); d.rotation.set(Math.PI / 2, 0, -yaw, 'YXZ'); d.rotation.set(Math.PI / 2, yaw, 0, 'YXZ'); d.position.set(x, y + h + r * .8, z); d.castShadow = true; root.add(d); colCyl(x, y, z, .4, h); colBox(x, y + h + r * .8, z, r * 1.7, r * 1.7, .9, yaw); };
  lolly(-27, 9, -41, 10, 4, '#ff4f7b', .2); lolly(27, 9, -41, 12, 4.4, '#8f6bff', -.2); lolly(5.5, 9, -41.5, 8, 3.2, '#ff9a2e', 0); lolly(-44, 0, 31, 14, 4.2, '#35b8f0', .9); lolly(45, 0, -17, 12, 3.8, '#4fc65a', -.8); lolly(-1, 0, -16.5, 9, 3, '#ff4fa0', .4);
  const cane = (x, z, yaw, h, r) => { const pts = []; for (let i = 0; i <= h / 1.2; i++) pts.push([0, i * 1.2]); for (let i = 1; i <= 9; i++) { const a = Math.PI - i * .33; pts.push([r + Math.cos(a) * r, pts[(h / 1.2) | 0][1] + Math.sin(a) * r]); } for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = at(x, z, pts[i][0], 0, yaw), [bx, bz] = at(x, z, pts[i + 1][0], 0, yaw); P().add(limb([ax, pts[i][1], az], [bx, pts[i + 1][1], bz], .75), i % 2 ? '#ffffff' : '#ff3b52'); } colCyl(x, 0, z, .75, h); };
  cane(-36, -30.5, 0, 14, 3); cane(12.5, 14, 2.4, 13, 3); cane(39, -13, 1, 15, 3.2); cane(-3, 28, .4, 12, 2.8);
  // rampy: tabliczka czekolady na podest i wafel na ladę
  const ramp = (A, B, W, c, c2) => { const rp = colRamp(A, B, W), len = Math.hypot(B.x - A.x, B.z - A.z, B.y - A.y), g = new Merge(); g.add(rbox(len, .4, W, .12), c); for (let i = 0; i < len / 1.6 - 1; i++) for (const q of [-.25, .25]) g.add(rbox(1.3, .16, W * .42, .06), c2, xf(-len / 2 + 1.1 + i * 1.6, .18, q * W)); const m = g.mesh(M.plastic); m.matrixAutoUpdate = false; m.matrix.copy(rp.m); root.add(m); };
  ramp({ x: 17, y: 0, z: -18.5 }, { x: 17, y: 9, z: -35.4 }, 4, CHOCO, CHOCO2); ramp({ x: 58.4, y: 0, z: 1 }, { x: 58.4, y: 14, z: 27 }, 2.6, '#e8b062', '#d2964a');

  // automat z kulkami do żucia: strzel, a wypadną
  { const x = 51, z = -30, o = { gum: true }; P().add(new THREE.LatheGeometry([[0, 0], [5, 0], [5, 1], [3.6, 2], [3.2, 8], [4.2, 9.4], [0, 9.4]].map(a => new THREE.Vector2(...a)), 32), '#ff3b52', xf(x, 0, z)); colCyl(x, 0, z, 4.4, 9.4, o); const gl = new THREE.Mesh(G.sph, M.glass); gl.scale.setScalar(6); gl.position.set(x, 14.6, z); root.add(gl); colSph(x, 14.6, z, 6, o); for (let i = 0; i < 150; i++) { const u = srnd(-1, .25), a = srnd(6.283), r = 5.2 * Math.sqrt(1 - u * u); P().add(G.candy, SWEET[i % 8], xf(x + Math.cos(a) * r, 14.6 + u * 5.2, z + Math.sin(a) * r, 0, 0, 0, .85)); } P().add(G.cyl, '#ff3b52', xf(x, 20.6, z, 0, 0, 0, 2.6, 1.2, 2.6)); P().add(G.sph, '#ffd23f', xf(x, 21.6, z, 0, 0, 0, 1)); P().add(G.cyl, '#ffd23f', xf(x - 2.4, 5.6, z + 2.4, Math.PI / 2, -.785, 0, 1.3, .7, 1.3).multiply(new THREE.Matrix4())); P().add(G.sph, '#3a2a35', xf(x - 2.6, 2.7, z + 2.6, 0, 0, 0, 1.1)); map.gumAt = [x - 4.6, 2.4, z + 4.6]; }

  // cukierki w papierkach rozrzucone po podłodze
  const wrap = (x, z, r, c, yaw) => { P().add(G.sph, c, xf(x, r, z, 0, yaw, 0, r * 1.2, r, r)); for (const q of [-1, 1]) { const [px, pz] = at(x, z, q * r * 1.75, 0, yaw); P().add(G.cone, c, xf(px, r, pz, 0, yaw, q * Math.PI / 2, r * .85, r * 1.3, r * .85)); } for (const q of [-.45, .1, .6]) { const [px, pz] = at(x, z, q * r, 0, yaw), k = r * Math.sqrt(1 - (q / 1.2) ** 2) * 1.01; P().add(G.cyl, '#ffffff', xf(px, r, pz, 0, yaw, Math.PI / 2, k, r * .2, k)); } if (r > .7) colSph(x, r, z, r * 1.05); };
  [[-36, -4, 1.4], [0, 3, 1.2], [14, -27, 1.3], [44, -2, 1.5], [28, 21, 1.4], [-10, 28, 1.1], [-32, 29, 1.3], [48, 14, 1.2], [-22, -13, 1.6], [-54, 41, 1.3], [30, -39, 1.2], [-6, -14, 1]].forEach(([x, z, r], i) => wrap(x, z, r, SWEET[i % 8], i * 1.3));
  for (let i = 0; i < 90; i++) { const x = srnd(-57, 57), z = srnd(-34, 43); if (lakeE(x, z) < 1.15 || floorBlocked(x, z, .5)) continue; if (i % 3) P().add(G.candy, SWEET[i % 8], xf(x, .26, z, 0, 0, 0, .34, .26, .34)); else wrap(x, z, .36, SWEET[i % 8], srnd(6)); }

  // piłki-drażetki i kostki cukru, które się toczą i przewracają
  ball(-1, 2.2, 14, 2.1, ['#ff4f7b', '#ffffff', '#ff4f7b', '#ffffff', '#ff4f7b', '#ffffff']); ball(43, 1.6, -11, 1.5, ['#35c4ff', '#ffffff', '#35c4ff', '#ffffff']); ball(-33, 1.6, -17, 1.5, ['#7ddc4f', '#ffffff', '#7ddc4f', '#ffffff']); ball(-25, 1, 11, 1.3, ['#ffb52e', '#ffffff', '#ffb52e', '#ffffff']);
  const sugar = mat({ color: '#ffffff', roughness: .7 }, .8), pink = mat({ color: '#ffb3d1', roughness: .6 }, .8); let k = 0;
  for (const [x, z, s, rows, yaw] of [[30, -20, 2.2, [3, 2, 1], .2], [-8, 4.5 - 11, 2.2, [3, 2], -.3], [47, 22, 2.2, [2, 1], .4], [-46, 38, 2.2, [2, 2, 1], .1], [13, 34, 2.2, [1, 1, 1], 0]]) rows.forEach((m, r) => { for (let i = 0; i < m; i++) { const a = (i - (m - 1) / 2) * s * 1.04; const b = block(x + a * Math.cos(yaw), r * s, z - a * Math.sin(yaw), s, yaw, 0); b.mesh.material = k++ % 3 ? sugar : pink; } });

  // balony, włącznik światła, neon
  for (const [x, y, z, c] of [[-20, 26, -30, '#ff7ac0'], [36, 30, 14, '#35c4ff'], [2, 24, 22, '#ffb52e'], [-34, 30, 34, '#b07bff'], [46, 34, -20, '#7ddc4f']]) { const g = new THREE.Group(), m = new THREE.Mesh(G.sph, mat({ color: c, roughness: .15 }, 1)); m.scale.set(2.3, 2.8, 2.3); m.castShadow = true; const s = new THREE.Mesh(G.cyl, sugar); s.scale.set(.06, 8, .06); s.position.y = -6.6; g.add(m, s); g.position.set(x, y, z); root.add(g); const b = { g, x, y, z, ph: rnd(6), dead: 0, color: c }; b.col = colSph(x, y, z, 2.6, { balloon: b, nav: false, climb: false }); balloons.push(b); }
  P().add(rbox(6, 8, .6, .28), '#ffffff', xf(8, 26, 44.7)); switchKnob = new THREE.Mesh(rbox(2.6, 4, 1, .3), mat({ color: '#ffd23f', roughness: .3, emissive: '#ffb300', emissiveIntensity: .25 })); switchKnob.position.set(8, 26, 44.2); switchKnob.rotation.x = .2; root.add(switchKnob); colBox(8, 26, 44.5, 6, 8, 1.2, 0, { lightSwitch: true, climb: false });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(40, 11), new THREE.MeshBasicMaterial({ transparent: true, map: tex(1280, 352, g => { g.font = '172px "Lilita One","Titan One","Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [q, c] of [[44, 'rgba(255,60,150,.22)'], [26, 'rgba(255,60,150,.5)'], [14, '#ff2f86']]) { g.lineWidth = q; g.strokeStyle = c; g.strokeText('Słodka Kraina', 640, 180); } g.fillStyle = '#fff5c8'; g.fillText('Słodka Kraina', 640, 180); }) })); neon.position.set(36, 33, 44.5); neon.rotation.y = Math.PI; root.add(neon);
  Swiatla.dodaj({ x: 36, y: 33, z: 38, mesh: neon, skala: 2, srodek: true, kolor: '#ff6fb5', noc: 260, dzien: 40, zas: 80, ciemno: .4, zasC: 45, blisko: 200, kol: () => colBox(36, 33, 44.6, 38, 9, .8, 0, { climb: false, nav: false }), zbita: v => neon.material.color.set(v ? '#4a3d5c' : '#ffffff') });
  for (const [x, z, c] of [[-28, 14, '#8fe3ff'], [6, -8, '#ffd23f'], [-26, -24, '#b07bff']]) Swiatla.wisi(x, 48, z, 62, 1.9, c, { noc: 60, dzien: 26, zas: 90, ciemno: .8, zasC: 74, blisko: 200, r: 4 });

  // boty wolą obejść karmel niż w nim brodzić; na środku stoją tabliczki czekolady, a przy ladzie i oknie dodatkowe osłony
  map.brod = 1.8; map.suche = () => false;
  bar(-3, 1.5, 1.2, 3, 2, CHOCO, CHOCO2); bar(26, -28, 1.4, 3, 2, CHOCO, CHOCO2); bar(-41, -20, .3, 3, 2, '#f7e2bd', '#fff3dc'); bar(24, 18, .2, 3, 2, '#f7e2bd', '#fff3dc'); bar(51, 2, .3, 2, 2, CHOCO, CHOCO2); bar(-12, -12.5, -.2, 3, 2, '#f7e2bd', '#fff3dc');
  map.lubiane = [[-44, 14], [-30, 33], [-46, -34], [2, -28], [27, -34], [46, -26], [53, 8], [36, 16], [2, 38], [-20, -10], [8, 12]];

  // premie
  const pw = (type, x, y, z) => powerups.push(makePower(type, x, y, z));
  pw('bateria', 5, 0, -1); pw('bateria', -46, 0, 22); pw('bateria', 40, 0, -8); pw('bateria', -14, 0, 31); pw('bateria', -35, .8, 11); pw('bateria', 40, 0, 41.5);
  pw('gwiazda', fx, 20, fz); pw('gwiazda', 26.4, 3, 32); pw('gwiazda', -14, .8, 16.5); pw('gwiazda', 0, 9, -40); pw('gwiazda', -54, 16, -1); pw('gwiazda', 0, 9, -50); pw('gwiazda', 41, 14, 32);

  map.upd = (dt, t) => { for (const f of upd) f(dt, t); };
}
