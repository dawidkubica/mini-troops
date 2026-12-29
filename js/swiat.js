// Pokój dziecięcy: geometria, kolory, zabawki i wszystko, co reaguje na lasery.

const scene = new THREE.Scene();
let root = new THREE.Group();      // wszystko, co należy do bieżącej mapy
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7; const srnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const pick = a => a[(Math.random() * a.length) | 0];
const RAINBOW = ['#ff5a5f', '#ff9f1c', '#ffd23f', '#5fd068', '#2ec4b6', '#3a9bff', '#8f6bff', '#ff6fb5'];

// ---------- materiały ----------
const mats = [];
const mat = (o, env = .5) => { const m = new THREE.MeshStandardMaterial({ roughness: .5, envMapIntensity: env, ...o }); m.userData.env = env; mats.push(m); return Graf.stroje(m, o); };
const M = {
  plastic: mat({ vertexColors: true, roughness: .28 }, .8),
  matte: mat({ vertexColors: true, roughness: .85 }, .5),
  fuzzy: mat({ vertexColors: true, roughness: 1 }, .45),
  glass: mat({ color: '#bfeaff', transparent: true, opacity: .26, roughness: .04, depthWrite: false, side: THREE.DoubleSide }, 1.6),
};

for (const k of ['plastic', 'matte', 'fuzzy']) Graf.stroj(M[k], k);

// ---------- sklejanie wielu kształtów w jedną siatkę ----------
const _c = new THREE.Color(), _m3 = new THREE.Matrix3(), _v = new THREE.Vector3();
class Merge {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  add(geo, color, m) {
    const P = geo.attributes.position, N = geo.attributes.normal, base = this.p.length / 3;
    _c.set(color); m = m || new THREE.Matrix4(); _m3.getNormalMatrix(m);
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_m3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r, _c.g, _c.b);
    }
    if (geo.index) for (let k = 0; k < geo.index.count; k++) this.i.push(base + geo.index.getX(k));
    else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    return this;
  }
  mesh(material, cast = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, material); m.castShadow = cast; m.receiveShadow = true; return m;
  }
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
const xf = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), V3(sx, sy, sz));

// pudełko z miękką krawędzią
function rbox(w, h, d, r = .15) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal;
  const b = [w / 2 - r, h / 2 - r, d / 2 - r], k = v => Math.sign(v) * Math.abs(v) ** 4;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    _v.set(k(x), k(y), k(z)).normalize(); N.setXYZ(i, _v.x, _v.y, _v.z);
    P.setXYZ(i, Math.sign(x) * b[0] + _v.x * r, Math.sign(y) * b[1] + _v.y * r, Math.sign(z) * b[2] + _v.z * r);
  }
  return g;
}
const G = {
  sph: new THREE.SphereGeometry(1, 24, 16), sphL: new THREE.SphereGeometry(1, 12, 8),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24), cone: new THREE.ConeGeometry(1, 1, 20), box: new THREE.BoxGeometry(1, 1, 1),
};
// walec/kapsuła między dwoma punktami
function limb(a, b, r0, r1 = r0) {
  const A = V3(...a), B = V3(...b), d = V3().subVectors(B, A), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()));
  const c = A.add(B).multiplyScalar(.5); g.translate(c.x, c.y, c.z); return g;
}

let deco = { plastic: new Merge(), matte: new Merge(), fuzzy: new Merge() };
// bryła widoczna + kolizja; y0 to spód
function solid(cx, y0, cz, w, h, d, color, o = {}) {
  const { yaw = 0, m = 'matte', r = .2, geo, ...rest } = o;
  deco[m].add(geo || rbox(w, h, d, r), color, xf(cx, y0 + h / 2, cz, 0, yaw));
  return colBox(cx, y0 + h / 2, cz, w, h, d, yaw, rest);
}
const span = (x0, y0, z0, x1, y1, z1, color, o) => solid((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, color, o);

// ---------- tekstury malowane na canvasie ----------
function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function star(g, x, y, r, n = 5) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * .48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
function cloud(g, x, y, s) { g.beginPath(); for (const [a, b, r] of [[0, 0, 1], [-1.1, .3, .7], [1.1, .3, .75], [.45, -.45, .75]]) { g.moveTo(x + a * s + r * s, y + b * s); g.arc(x + a * s, y + b * s, r * s, 0, 7); } g.fill(); }

function sheet(w, h, map, mats, x, y, z, rx = 0, ry = 0, uv = 0, ox = 0, oy = 0) {
  const g = new THREE.PlaneGeometry(w, h);
  if (uv) { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, (U.getX(i) * w + ox) / uv, (U.getY(i) * h + oy) / uv); }
  const m = new THREE.Mesh(g, map.isMaterial ? map : mat({ map, ...mats }, .35)); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; root.add(m); return m;
}

function buildShell() {
  const floor = tex(1024, 1024, (g, w) => {
    const tones = ['#f0c48b', '#ecbb7e', '#f4cd99', '#e8b374'];
    for (let r = 0; r < 8; r++) for (let k = -1; k < 3; k++) {
      const x = k * 512 + (r % 2) * 256, y = r * 128; g.fillStyle = tones[(r * 3 + k + 4) % 4]; g.fillRect(x, y, 512, 128);
      g.strokeStyle = 'rgba(170,110,50,.18)'; g.lineWidth = 2;
      for (let q = 0; q < 5; q++) { g.beginPath(); const yy = y + 14 + q * 24; g.moveTo(x + 8, yy); g.bezierCurveTo(x + 170, yy + srnd(-12, 12), x + 330, yy + srnd(-12, 12), x + 504, yy); g.stroke(); }
      g.strokeStyle = 'rgba(140,85,35,.5)'; g.lineWidth = 3; g.strokeRect(x, y, 512, 128);
    }
  }, true);
  sheet(120, 90, floor, { roughness: .5 }, 0, 0, 0, -Math.PI / 2, 0, 40);

  const wall = tex(512, 512, (g, w) => {
    g.fillStyle = '#8edcf2'; g.fillRect(0, 0, w, w); g.fillStyle = '#9fe5f7'; for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 64, w);
    g.fillStyle = '#ffffff'; cloud(g, 130, 120, 38); cloud(g, 380, 370, 46);
    g.fillStyle = '#ffe27a'; star(g, 380, 110, 24); star(g, 110, 370, 20); g.fillStyle = '#ffb3d1'; star(g, 260, 250, 16); star(g, 30, 480, 14);
  }, true);
  const wm = mat({ map: wall, roughness: .9 }, .9), H = 62;
  sheet(90, H, wm, 0, -60, H / 2, 0, 0, Math.PI / 2, 26);
  sheet(90, H, wm, 0, 60, H / 2, 0, 0, -Math.PI / 2, 26);
  sheet(120, H, wm, 0, 0, H / 2, 45, 0, Math.PI, 26);
  // ściana z oknem: cztery kawałki wokół otworu x -18..18, y 24..50
  sheet(42, H, wm, 0, -39, H / 2, -45, 0, 0, 26); sheet(42, H, wm, 0, 39, H / 2, -45, 0, 0, 26, 78);
  sheet(36, 24, wm, 0, 0, 12, -45, 0, 0, 26, 42); sheet(36, 12, wm, 0, 0, 56, -45, 0, 0, 26, 42, 50);
  sheet(120, 90, mat({ color: '#fffaf0', roughness: 1 }, .9), 0, 0, H, 0, Math.PI / 2);
  const w = { climb: false, nav: false, wallpaper: true };
  colBox(-61, 31, 0, 2, 64, 94, 0, w); colBox(61, 31, 0, 2, 64, 94, 0, w); colBox(0, 31, 46, 124, 64, 2, 0, w);
  colBox(-39, 31, -46, 42, 64, 2, 0, w); colBox(39, 31, -46, 42, 64, 2, 0, w); colBox(0, 11.6, -46, 36, 23.2, 2, 0, w); colBox(0, 56, -46, 36, 12, 2, 0, w);
  colBox(0, 63, 0, 124, 2, 110, 0, w); colBox(0, -1, 0, 124, 2, 110, 0, { climb: false, nav: false, floor: true });
  // listwy
  for (const [x, z, a, b] of [[-59.7, 0, .6, 90], [59.7, 0, .6, 90], [0, 44.7, 120, .6], [0, -44.7, 120, .6]]) deco.matte.add(G.box, '#ffffff', xf(x, 1.5, z, 0, 0, 0, a, 3, b));

  // widok za oknem
  const sky = tex(1024, 768, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#4db8ff'); q.addColorStop(.7, '#c6efff'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff3a8'; g.beginPath(); g.arc(790, 150, 90, 0, 7); g.fill(); g.fillStyle = '#ffdf4d'; g.beginPath(); g.arc(790, 150, 66, 0, 7); g.fill();
    g.fillStyle = '#fff'; cloud(g, 230, 180, 52); cloud(g, 560, 260, 40); cloud(g, 900, 330, 34);
    for (const [c, y, a, f] of [['#9bdc7a', 560, 60, 150], ['#6fc65a', 640, 45, 110]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / f + a) * a); g.lineTo(w, h); g.fill(); }
    g.fillStyle = '#ff8a5c'; g.fillRect(180, 520, 110, 90); g.fillStyle = '#d9483b'; g.beginPath(); g.moveTo(160, 525); g.lineTo(235, 455); g.lineTo(310, 525); g.fill(); g.fillStyle = '#fff6c8'; g.fillRect(200, 545, 28, 28); g.fillRect(245, 545, 28, 28);
  });
  World.sky = new THREE.Mesh(new THREE.PlaneGeometry(150, 100), new THREE.MeshBasicMaterial({ map: sky })); World.sky.position.set(0, 36, -100); root.add(World.sky);

  // gwiazdki na suficie, świecą nocą
  const st = tex(128, 128, g => { g.fillStyle = '#e9ff8f'; star(g, 64, 66, 58); });
  World.stars = new THREE.MeshBasicMaterial({ map: st, transparent: true, opacity: .25, depthWrite: false });
  for (let i = 0; i < 46; i++) { const s = srnd(1.6, 4), m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), World.stars); m.position.set(srnd(-56, 56), 61.9, srnd(-42, 42)); m.rotation.set(Math.PI / 2, 0, srnd(6)); root.add(m); }

  // plakaty
  const poster = (x, y, z, w, h, ry, draw) => { sheet(w, h, tex(512, Math.round(512 * h / w), draw), { roughness: .6 }, x, y, z, 0, ry); const s = Math.sin(ry), c = Math.cos(ry); deco.matte.add(G.box, '#ffffff', xf(x - s * .12, y, z - c * .12, 0, ry, 0, w + 1.2, h + 1.2, .2)); };
  poster(-36, 40, -44.7, 16, 20, 0, (g, w, h) => {
    g.fillStyle = '#3b2a86'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe27a'; for (let i = 0; i < 26; i++) star(g, srnd(w), srnd(h), srnd(4, 13));
    g.fillStyle = '#ff9f1c'; g.beginPath(); g.arc(120, 480, 74, 0, 7); g.fill(); g.strokeStyle = '#ffd9a0'; g.lineWidth = 14; g.beginPath(); g.ellipse(120, 480, 125, 28, -.3, 0, 7); g.stroke();
    g.save(); g.translate(300, 290); g.rotate(.45); g.fillStyle = '#ff5a5f'; g.beginPath(); g.moveTo(-95, 130); g.lineTo(-50, 30); g.lineTo(50, 30); g.lineTo(95, 130); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -190); g.quadraticCurveTo(95, -40, 52, 120); g.lineTo(-52, 120); g.quadraticCurveTo(-95, -40, 0, -190); g.fill(); g.fillStyle = '#3a9bff'; g.beginPath(); g.arc(0, -30, 32, 0, 7); g.fill();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-36, 124); g.lineTo(0, 235); g.lineTo(36, 124); g.fill(); g.restore();
  });
  poster(59.7, 45, -20, 24, 17, -Math.PI / 2, (g, w, h) => {
    g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); g.fillStyle = '#5fd068'; g.fillRect(0, h * .78, w, h); g.fillStyle = '#2ec4b6';
    g.beginPath(); g.ellipse(235, 235, 125, 72, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(140, 215); g.quadraticCurveTo(30, 240, 20, 150); g.quadraticCurveTo(90, 210, 170, 180); g.fill();
    g.fillRect(170, 270, 38, 70); g.fillRect(270, 270, 38, 70); g.beginPath(); g.moveTo(300, 240); g.quadraticCurveTo(350, 150, 345, 100); g.lineTo(400, 100); g.quadraticCurveTo(410, 220, 330, 275); g.fill(); g.beginPath(); g.ellipse(395, 92, 58, 32, 0, 0, 7); g.fill();
    g.fillStyle = '#ff6fb5'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(140 + i * 40, 178 - Math.sin(i / 4 * 3.1) * 14); g.lineTo(160 + i * 40, 128 - Math.sin(i / 4 * 3.1) * 14); g.lineTo(180 + i * 40, 178 - Math.sin(i / 4 * 3.1) * 14); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(405, 84, 11, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(407, 84, 6, 0, 7); g.fill();
  });
  poster(-59.7, 38, 18, 22, 16, Math.PI / 2, (g, w, h) => {
    g.fillStyle = '#ff8fc0'; g.fillRect(0, 0, w, h); ['#ff5a5f', '#ff9f1c', '#ffd23f', '#5fd068', '#3a9bff', '#8f6bff'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 27; g.beginPath(); g.arc(w / 2, h * .85, 220 - i * 26, Math.PI, 0); g.stroke(); });
    g.fillStyle = '#fff'; cloud(g, 60, h * .84, 40); cloud(g, w - 60, h * .84, 40);
  });

  // mata z ulicami
  const matT = tex(1536, 1088, (g, w, h) => {
    g.fillStyle = '#69c95c'; g.fillRect(0, 0, w, h); g.fillStyle = '#7ed66f'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(srnd(w), srnd(h), srnd(8, 30), 0, 7); g.fill(); }
    g.fillStyle = '#48b8f0'; g.beginPath(); g.ellipse(1190, 800, 150, 100, .2, 0, 7); g.fill(); g.strokeStyle = '#f7e2a0'; g.lineWidth = 16; g.stroke();
    const road = () => { g.beginPath(); g.roundRect(120, 120, w - 240, h - 240, 130); g.moveTo(w / 2, 120); g.lineTo(w / 2, h - 120); g.moveTo(120, h / 2); g.bezierCurveTo(400, h / 2 - 170, 500, h / 2 + 170, w / 2, h / 2); g.bezierCurveTo(1000, h / 2 - 160, 1200, h / 2 + 100, w - 120, h / 2); };
    g.strokeStyle = '#fff'; g.lineWidth = 104; road(); g.stroke(); g.strokeStyle = '#59627a'; g.lineWidth = 90; road(); g.stroke(); g.strokeStyle = '#ffe27a'; g.lineWidth = 7; g.setLineDash([34, 26]); road(); g.stroke(); g.setLineDash([]);
    for (const [x, y, c] of [[330, 285, '#ff5a5f'], [560, 300, '#3a9bff'], [960, 280, '#ffd23f'], [1230, 300, '#ff6fb5'], [330, 800, '#8f6bff'], [570, 820, '#ff9f1c']]) {
      g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x - 48, y - 38, 112, 102); g.fillStyle = '#fff6df'; g.fillRect(x - 56, y - 46, 112, 100); g.fillStyle = c; g.beginPath(); g.moveTo(x - 72, y - 40); g.lineTo(x, y - 96); g.lineTo(x + 72, y - 40); g.fill(); g.fillStyle = '#7a4a2a'; g.fillRect(x - 14, y + 6, 28, 48);
    }
    g.strokeStyle = '#ff6fb5'; g.lineWidth = 26; g.strokeRect(13, 13, w - 26, h - 26);
  });
  sheet(37, 26, matT, { roughness: 1 }, 0, .05, 3, -Math.PI / 2);
}

// ---------- meble ----------
function buildFurniture() {
  // łóżko
  const wood = '#ff7f6b', w2 = '#ffa38f';
  span(-60, 5.5, -12, -30, 9, 42, wood, { r: .6 }); span(-59.5, 9, -11.5, -30.5, 13, 41.5, '#fffdf5', { r: 1.4, m: 'fuzzy' });
  span(-60.0, 0, -14, -29.5, 16.5, -12, w2, { r: .8 }); span(-60, 0, 42, -29.5, 27, 44.2, w2, { r: .8 });
  span(-60, 12.6, -11.6, -30.1, 13.6, 24, '#5b8cff', { r: .5, m: 'fuzzy' });
  for (let i = 0; i < 6; i++) deco.fuzzy.add(G.box, i % 2 ? '#ffd23f' : '#ff6fb5', xf(-45, 13.35, -8 + i * 5.6, 0, 0, 0, 29.9, .55, 2.4));
  deco.fuzzy.add(rbox(.5, 6, 35, .2), '#5b8cff', xf(-29.9, 10.7, 6.2));
  span(-54, 13, 30, -36, 17, 40, '#ffffff', { r: 1.9, m: 'fuzzy' }); solid(-37, 13.6, 16, 7, 1.2, 9, '#ff9f1c', { yaw: .3, m: 'plastic' }); solid(-37, 14.8, 16, 6, 1.2, 8, '#5fd068', { yaw: -.1, m: 'plastic' });

  // biurko i szuflady
  const dk = '#ffd166', dt = '#fff1c9';
  span(36, 26, -40, 60, 27.5, 0, dt, { r: .4 });
  for (const z of [-1.1]) for (const x of [37.1, 58.9]) span(x - 1.1, 0, z - 1.1, x + 1.1, 26, z + 1.1, dk, { r: .3 });
  span(36, 0, -40, 60, 26, -26, dk, { r: .4 });
  for (let i = 0; i < 3; i++) { deco.matte.add(rbox(.5, 7, 12.4, .25), ['#ff8fc0', '#7fd8f0', '#9be08a'][i], xf(35.9, 4.6 + i * 8.2, -33)); deco.plastic.add(G.sph, '#ffffff', xf(35.3, 4.6 + i * 8.2, -33, 0, 0, 0, .8)); }
  // na biurku
  solid(44, 27.5, -8, 9, 1.2, 7, '#3a9bff', { yaw: .2, m: 'plastic' }); solid(44.3, 28.7, -8, 8, 1.2, 6, '#ff5a5f', { yaw: -.15, m: 'plastic' }); solid(44, 29.9, -8, 7, 1.2, 5.4, '#5fd068', { yaw: .35, m: 'plastic' });
  solid(47, 27.5, -20, 9, .3, 12, '#ffffff', { yaw: .15 });
  const globe = V3(54, 34, -34); deco.plastic.add(G.cyl, '#8f6bff', xf(54, 28, -34, 0, 0, 0, 2.6, 1, 2.6)); deco.plastic.add(G.cyl, '#8f6bff', xf(54, 29.5, -34, 0, 0, 0, .5, 3, .5)); deco.plastic.add(G.sph, '#3a9bff', xf(54, 34, -34, 0, 0, 0, 4.2));
  for (let i = 0; i < 9; i++) { const a = srnd(6.28), b = srnd(-.9, .9), q = Math.cos(b) * 3.35; deco.plastic.add(G.sphL, '#7ed66f', xf(54 + Math.cos(a) * q, 34 + Math.sin(b) * 3.35, -34 + Math.sin(a) * q, 0, 0, 0, srnd(.9, 1.5))); }
  colCyl(54, 27.5, -34, 2.6, 1); colSph(54, 34, -34, 4.2);
  colCyl(56, 27.5, -6, 2.4, 5.5); deco.plastic.add(new THREE.CylinderGeometry(2.4, 2.4, 5.5, 24, 1, true), '#ff6fb5', xf(56, 30.25, -6)); deco.plastic.add(G.cyl, '#c94a88', xf(56, 31, -6, 0, 0, 0, 2.35, .2, 2.35));
  RAINBOW.slice(0, 6).forEach((c, i) => { const a = i * 1.05; deco.plastic.add(limb([56 + Math.cos(a) * .7, 28, -6 + Math.sin(a) * .7], [56 + Math.cos(a) * 1.9, 37 + i % 3, -6 + Math.sin(a) * 1.9], .4), c); deco.plastic.add(G.cone, '#ffe3bd', xf(56 + Math.cos(a) * 2.02, 37.7 + i % 3, -6 + Math.sin(a) * 2.02, 0, 0, 0, .4, 1.2, .4)); });

  // krzesło, wsunięte pod blat
  const ck = '#36c9a8'; span(28, 15, -22, 41, 16.5, -8, ck, { r: .5 }); span(28, 16.5, -22, 29.6, 33, -8, ck, { r: .7 });
  for (const x of [29, 40]) for (const z of [-21, -9]) span(x - 1, 0, z - 1, x + 1, 15, z + 1, '#ffffff', { r: .3 });
  span(30.4, 16.5, -21, 40, 17.4, -9, '#ff8fc0', { r: .45, m: 'fuzzy' });

  // regał z witrynami i drabinką
  const sh = '#ffffff';
  span(48, 0, 8, 60, 50, 9, '#b79bff', { r: .2 }); span(48, 0, 43, 60, 50, 44, '#b79bff', { r: .2 }); span(48.4, 1, 25.6, 60, 49, 26.4, sh, { r: .1 });
  for (const y of [0, 12, 24, 36, 49]) span(48, y, 8, 60, y + 1, 44, y === 49 ? '#b79bff' : sh, { r: .15 });
  for (const [z0, z1, y] of [[34, 42, 1], [11, 20, 13], [28, 36, 25], [10, 17, 25], [28, 41, 37], [12, 22, 37]]) {
    let z = z0; while (z < z1 - .8) { const t = srnd(.9, 1.7), h = srnd(7, 10); deco.plastic.add(rbox(6.4, h, t - .08, .15), RAINBOW[(srnd(8)) | 0], xf(55.6, y + h / 2, z + t / 2)); deco.plastic.add(G.box, '#fff6df', xf(52.38, y + h * .72, z + t / 2, 0, 0, 0, .1, h * .12, t * .6)); z += t; }
    colBox(55.6, y + 4.4, (z0 + z) / 2, 6.4, 8.8, z - z0);
  }
  for (const z of [24.6, 27.4]) deco.plastic.add(G.box, '#ff9f1c', xf(47.4, 25, z, 0, 0, 0, .8, 50, .5));
  for (let y = 1.5; y < 50; y += 1.9) deco.plastic.add(G.box, '#ffd23f', xf(47.4, y, 26, 0, 0, 0, .55, .45, 2.8));
  colBox(47.5, 25, 26, 1, 50, 3.3);

  // kaloryfer pod oknem, parapet, rama
  span(-15, .2, -45, 15, 21, -41, '#ffffff', { r: .5 }); for (let x = -13.5; x < 14; x += 3) deco.matte.add(rbox(1.9, 18.6, .8, .35), '#f1f7ff', xf(x, 11.5, -40.9));
  span(-20, 21, -45, 20, 24, -40.7, '#ffffff', { r: .4 });
  const fr = '#ff9f1c', fo = { r: .25, m: 'plastic', climb: false };
  span(-18.6, 24, -45.8, -17, 50, -44.4, fr, fo); span(17, 24, -45.8, 18.6, 50, -44.4, fr, fo); span(-.7, 24, -45.8, .7, 50, -44.4, fr, fo); span(-18.6, 49, -45.8, 18.6, 50.6, -44.4, fr, fo); span(-17, 36.4, -45.7, 17, 37.6, -44.5, fr, fo);
  // skrzynka z kwiatami za oknem
  span(-20, 21, -54, 20, 23.6, -45, '#8a5a3c', { r: .2, climb: false }); span(-20, 23.6, -54.6, 20, 25.4, -53.8, '#ff5a5f', { r: .3, m: 'plastic', climb: false });
  colBox(0, 40, -55.6, 60, 60, 2, 0, { climb: false, ghostRay: 1, noRay: true }); for (const x of [-21, 21]) colBox(x, 40, -50, 2, 60, 8, 0, { climb: false, noRay: true });
  for (let i = 0; i < 12; i++) { const x = -18 + i * 3.2, h = srnd(1.6, 3.2), z = srnd(-53, -51.6); deco.plastic.add(limb([x, 23.5, z], [x, 23.5 + h, z], .1), '#4faf4a'); for (let k = 0; k < 6; k++) deco.plastic.add(G.sphL, RAINBOW[i % 8], xf(x + Math.cos(k * 1.05) * .5, 23.5 + h + Math.sin(k * 1.05) * .5, z, 0, 0, 0, .33)); deco.plastic.add(G.sphL, '#fff2a8', xf(x, 23.5 + h, z + .15, 0, 0, 0, .33)); }
  // zasłony
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) deco.fuzzy.add(G.cyl, i % 2 ? '#ff8fc0' : '#ff6fb5', xf(s * (21.4 + i * 1.7), 29, -42.6, 0, 0, 0, 1.15, 54, 1.15)); colBox(s * 24.8, 29, -42.6, 9, 54, 2.2); }
  deco.plastic.add(G.cyl, '#ffd23f', xf(0, 56.4, -42.6, 0, 0, Math.PI / 2, .6, 66, .6)); for (const s of [-1, 1]) deco.plastic.add(G.sph, '#ffd23f', xf(s * 33, 56.4, -42.6, 0, 0, 0, 1.5));
}

// ---------- pluszaki i zabawki nieruchome ----------
function plush(x, y, z, yaw, s, col, belly, ears) {
  const f = deco.fuzzy, sn = Math.sin(yaw), cs = Math.cos(yaw);
  const P = (a, b, c, r, color, sx = 1, sy = 1, sz = 1, solidBall = true) => {
    const X = x + (a * cs + c * sn) * s, Y = y + b * s, Z = z + (-a * sn + c * cs) * s;
    f.add(G.sph, color, xf(X, Y, Z, 0, yaw, 0, r * s * sx, r * s * sy, r * s * sz)); if (solidBall) colSph(X, Y, Z, r * s, { plush: true });
  };
  P(0, 6.6, 0, 6.8, col); P(0, 6.2, 2.3, 5.2, belly, 1, 1, 1, false);
  P(0, 16.4, .4, 5.2, col, 1.06, .96, 1); P(0, 15, 4.4, 2.3, belly, 1.1, .85, 1);
  deco.plastic.add(G.sph, '#3a2a35', xf(x + 6.55 * sn * s, y + 15.8 * s, z + 6.55 * cs * s, 0, yaw, 0, .85 * s, .6 * s, .5 * s));
  for (const q of [-1, 1]) {
    deco.plastic.add(G.sph, '#2b2230', xf(x + (q * 2 * cs + 5.1 * sn) * s, y + 17.6 * s, z + (-q * 2 * sn + 5.1 * cs) * s, 0, 0, 0, .62 * s));
    deco.plastic.add(G.sphL, '#ffffff', xf(x + (q * 1.85 * cs + 5.6 * sn) * s, y + 17.9 * s, z + (-q * 1.85 * sn + 5.6 * cs) * s, 0, 0, 0, .2 * s));
    if (ears === 'mis') { P(q * 4, 20.4, 0, 1.9, col); P(q * 4, 20.4, 1, 1.3, belly, 1, 1, 1, false); }
    else { P(q * 2.1, 22.5, 0, 1.5, col, 1, 2.6, .8); P(q * 2.1, 22.5, .7, 1, belly, .8, 2.9, .8, false); }
    P(q * 6.6, 9.6, 2.2, 2.4, col, 1, 1.25, 1.1); P(q * 7.2, 6.8, 4, 1.9, col);
    P(q * 4.6, 2.7, 5.6, 2.9, col); P(q * 5, 3, 8.6, 2.6, col); P(q * 5.1, 3.2, 10.4, 1.7, belly, 1, 1, .6, false);
  }
}
function brick(cx, y, cz, nx, nz, color, yaw = 0) {   // klocek z wypustkami, 1 pole = 1.6
  const u = 1.6, h = 1.9, g = deco.plastic; solid(cx, y, cz, nx * u - .06, h, nz * u - .06, color, { yaw, m: 'plastic', r: .1 });
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = (i - (nx - 1) / 2) * u, b = (j - (nz - 1) / 2) * u, c = Math.cos(yaw), s = Math.sin(yaw); g.add(G.cyl, color, xf(cx + a * c + b * s, y + h + .16, cz - a * s + b * c, 0, 0, 0, .48, .32, .48)); }
}
function buildToys() {
  plush(-46, 0, -35, .75, 1.05, '#c98a4b', '#f6d9a8', 'mis');
  plush(-52, 13.4, 19, 1.35, .62, '#d9b8ff', '#fff0fb', 'krolik');

  // murki z klocków na macie
  const wall = (x, z, yaw, rows, n, k) => { for (let r = 0; r < rows; r++) { const m = r % 2 ? n - 1 : n; for (let i = 0; i < m; i++) { const a = (i - (m - 1) / 2) * 4.8; brick(x + a * Math.cos(yaw), r * 1.9, z - a * Math.sin(yaw), 3, 2, RAINBOW[(k + i + r * 3) % 8], yaw); } } };
  wall(-8, -5, 0, 2, 2, 0); wall(9, 11, 0, 2, 2, 3); wall(-11, 11, Math.PI / 2, 2, 2, 5); wall(13, -4, Math.PI / 2, 2, 2, 1);
  wall(-36, -20.5, .15, 2, 2, 2); wall(41, 12, Math.PI / 2, 2, 2, 6); wall(38, 34, .1, 1, 2, 4);

  // piramidka z kółek
  [3.2, 2.7, 2.2, 1.7].forEach((r, i) => { const t = new THREE.TorusGeometry(r - .7, .8, 12, 28); deco.plastic.add(t, RAINBOW[i], xf(-15.5, .85 + i * 1.45, 1.5, Math.PI / 2)); deco.plastic.add(G.cyl, RAINBOW[i], xf(-15.5, .8 + i * 1.45, 1.5, 0, 0, 0, r - .6, 1.2, r - .6)); colCyl(-15.5, i * 1.45, 1.5, r, 1.5); });
  deco.plastic.add(G.sph, '#8f6bff', xf(-15.5, 6.6, 1.5, 0, 0, 0, 1)); colSph(-15.5, 6.6, 1.5, 1);

  // gumowa kaczka
  const dk = (a, b, c, r, col, sx = 1, sy = 1, sz = 1) => deco.plastic.add(G.sph, col, xf(a, b, c, 0, 0, 0, r * sx, r * sy, r * sz));
  dk(13, 2.1, 5.5, 2.4, '#ffd23f', 1.25, .9, 1); dk(14.6, 5, 5.5, 1.6, '#ffd23f'); dk(16.2, 4.8, 5.5, .8, '#ff8c2e', 1, .45, 1); dk(10.4, 3, 5.5, .9, '#ffd23f', 1.2, .8, .8); for (const q of [-1, 1]) dk(15.7, 5.5, 5.5 + q * .75, .24, '#2b2230');
  colSph(12.4, 1.9, 5.5, 2.3); colSph(14, 1.9, 5.5, 2.2); colSph(14.6, 5, 5.5, 1.6);

  // ciężarówka
  const tx = -13, tz = -28, ty = .35, T = (a, b, c, w, h, d, color) => { const C = Math.cos(ty), S = Math.sin(ty); return solid(tx + a * C + c * S, b, tz - a * S + c * C, w, h, d, color, { yaw: ty, m: 'plastic', r: .35 }); };
  T(0, 1.4, 0, 14, 1, 6, '#59627a'); T(5, 2.4, 0, 4, 4.6, 5.8, '#ff5a5f'); T(-2.2, 2.4, 2.8, 9.4, 2.6, .5, '#ffd23f'); T(-2.2, 2.4, -2.8, 9.4, 2.6, .5, '#ffd23f'); T(-6.7, 2.4, 0, .5, 2.6, 5.8, '#ffd23f'); T(2.6, 2.4, 0, .5, 3.6, 5.8, '#ffd23f');
  for (const a of [-4.4, 4.4]) for (const c of [-3, 3]) { const C = Math.cos(ty), S = Math.sin(ty), X = tx + a * C + c * S, Z = tz - a * S + c * C; deco.plastic.add(G.cyl, '#3a3f55', xf(X, 1.5, Z, Math.PI / 2, 0, -ty, 1.5, 1.3, 1.5)); deco.plastic.add(G.sph, '#ffffff', xf(X, 1.5, Z, 0, ty, 0, .7, .7, .85)); colBox(X, 1.5, Z, 2.8, 3, 1.3, ty); }
  { const C = Math.cos(ty), S = Math.sin(ty); for (const q of [-1.7, 1.7]) deco.plastic.add(G.sph, '#fff6b0', xf(tx + 7 * C + q * S, 3.4, tz - 7 * S + q * C, 0, 0, 0, .55)); deco.plastic.add(G.box, '#bfeaff', xf(tx + 7.02 * C, 5.5, tz - 7.02 * S, 0, ty, 0, .1, 1.7, 4.4)); }

  // rakieta
  deco.plastic.add(new THREE.LatheGeometry([[0, 0], [1.8, 0], [2.9, 3], [3.1, 7], [2.6, 12], [1.2, 16.5], [0, 18.5]].map(a => new THREE.Vector2(...a)), 28), '#ffffff', xf(24, 2.5, -39)); deco.plastic.add(G.cone, '#ff5a5f', xf(24, 19, -39, 0, 0, 0, 1.75, 5, 1.75));
  deco.plastic.add(G.sph, '#3a9bff', xf(24, 11, -36.5, 0, 0, 0, 1.2, 1.2, .7)); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; deco.plastic.add(rbox(.6, 6, 3, .28), '#ff5a5f', xf(24 + Math.sin(a) * 3.4, 3, -39 + Math.cos(a) * 3.4, 0, a, 0)); colBox(24 + Math.sin(a) * 3.4, 3, -39 + Math.cos(a) * 3.4, .6, 6, 3, a); }
  colCyl(24, 1.5, -39, 2.9, 14); colCyl(24, 15.5, -39, 1.3, 5);

  // skrzynia na zabawki
  const cb = { m: 'matte', r: .3 }; span(-20, 0, 33, 2, .8, 44, '#2ea88f', cb); span(-20, 0, 33, 2, 8, 34, '#36c9a8', cb); span(-20, 0, 34, -19, 8, 44, '#36c9a8', cb); span(1, 0, 34, 2, 8, 44, '#36c9a8', cb); span(-20, 8, 43.4, 2, 18, 44.4, '#ffd23f', cb);
  for (const x of [-15, -9, -3]) deco.matte.add(G.sph, '#ffd23f', xf(x, 4.2, 33, 0, 0, 0, 1.4, 1.4, .4));
  deco.plastic.add(G.sph, '#ff5a5f', xf(-15, 4, 39, 0, 0, 0, 3.4)); colSph(-15, 4, 39, 3.4); solid(-7, .8, 40, 5, 4, 5, '#3a9bff', { yaw: .4, m: 'plastic' }); solid(-2.4, .8, 37, 3.4, 3, 3.4, '#ff9f1c', { yaw: .9, m: 'plastic' });

  // kartonowy domek z drzwiami i oknami
  const cr = '#dca66a', ko = { r: .1 }, W = (a, b, c, d, e, f) => span(a, b, c, d, e, f, cr, ko);
  W(14, 0, 26, 20, 12, 26.7); W(26, 0, 26, 32, 12, 26.7); W(20, 6, 26, 26, 12, 26.7);
  W(14, 0, 40.3, 32, 3, 41); W(14, 6, 40.3, 32, 12, 41); W(14, 3, 40.3, 18, 6, 41); W(28, 3, 40.3, 32, 6, 41);
  W(14, 0, 26.7, 14.7, 2.4, 40.3); W(14, 5.4, 26.7, 14.7, 12, 40.3); W(14, 2.4, 26.7, 14.7, 5.4, 30.5); W(14, 2.4, 36.5, 14.7, 5.4, 40.3);
  W(31.3, 0, 26.7, 32, 12, 31); W(31.3, 0, 36, 32, 12, 40.3); W(31.3, 6, 31, 32, 12, 36);
  span(14, 12, 26, 32, 12.7, 41, '#c98f52', ko); deco.matte.add(rbox(7, .3, 16.3, .1), '#f1dfb8', xf(23, 12.6, 33.5));
  for (const [x, c] of [[17, '#ff5a5f'], [29, '#3a9bff']]) { deco.plastic.add(G.sph, c, xf(x, 9, 25.95, 0, 0, 0, 1.3, 1.3, .12)); }

  // kredki na podłodze
  for (const [x, z, a, c, L] of [[44, 24, .3, '#ff5a5f', 11], [-40, -26, 1.2, '#3a9bff', 9], [6, 25.5, -.12, '#8f6bff', 10], [-26, 27, 1.4, '#5fd068', 9], [18, -30, .7, '#ff9f1c', 10]]) {
    const C = Math.cos(a), S = Math.sin(a); deco.plastic.add(G.cyl, c, xf(x, .8, z, 0, a, Math.PI / 2, .8, L, .8)); deco.plastic.add(G.cone, '#ffe3bd', xf(x + (L / 2 + .8) * C, .8, z - (L / 2 + .8) * S, 0, a, -Math.PI / 2, .8, 1.6, .8)); deco.plastic.add(G.cyl, '#ffffff', xf(x - L * .3 * C, .8, z + L * .3 * S, 0, a, Math.PI / 2, .82, .5, .82)); colBox(x, .75, z, L, 1.5, 1.5, a);
  }

  // linijka-rampa na łóżko i książki pod nią
  const A = { x: -27.6, y: 0, z: 38 }, B = { x: -27.6, y: 13.6, z: 9 }, rp = colRamp(A, B, 3.6), L = Math.hypot(29, 13.6);
  const rg = new Merge(); rg.add(rbox(L, .4, 3.6, .12), '#ffe27a'); for (let i = 0; i < 31; i++) rg.add(G.box, '#7a4a2a', xf(-L / 2 + .8 + i, .21, i % 5 ? 1.35 : 1.1, 0, 0, 0, .09, .03, i % 5 ? .8 : 1.4));
  const rm = rg.mesh(M.plastic); rm.matrixAutoUpdate = false; rm.matrix.copy(rp.m); root.add(rm); solid(-27.6, 0, 10.5, 3.4, 11.6, 3, '#8f6bff', { m: 'plastic' });
  // drugi mostek: linijka z siedziska krzesła na stertę książek
  solid(30, 0, 2.5, 7, 1.6, 6, '#ff5a5f', { yaw: .1, m: 'plastic' }); solid(30, 1.6, 2.5, 6.6, 1.6, 5.6, '#3a9bff', { yaw: -.12, m: 'plastic' }); solid(30, 3.2, 2.5, 6.2, 1.6, 5.2, '#ffd23f', { yaw: .05, m: 'plastic' });
}

// ---------- rzeczy, które reagują ----------
let balls = [], blocks = [], dominoes = [], balloons = [], powerups = [], panes = [], drums = [];
let train, jack, lampOn = true, night = 0, nightOn = false, gridDirty = 0, switchKnob;

function glassPane(x, y, z, w, h, d) {
  const g = new THREE.Group(), long = Math.max(w, d);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.glass); g.add(m);
  const streak = World.smuga = World.smuga || new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide });
  for (const [o, t] of [[-.12, .09], [.06, .035]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(long * t, h * .72), streak); if (d > w) { s.rotation.y = Math.PI / 2; s.position.set(0, 0, o * long); s.rotation.x = 0; } else s.position.x = o * long; s.rotation.z = -.35; g.add(s); }
  g.position.set(x, y, z); root.add(g);
  const c = colBox(x, y, z, w, h, d, 0, { glass: true, hp: 2, climb: false, mesh: g }); panes.push(c); return c;
}
function ball(x, y, z, r, colors, o = {}) {
  let mesh; if (colors.length === 1) { mesh = new THREE.Mesh(G.sph, mat({ color: colors[0], roughness: .2 }, .8)); }
  else { const t = tex(512, 256, (g, w, h) => { const n = colors.length; for (let i = 0; i < n; i++) { g.fillStyle = colors[i]; g.fillRect(i * w / n, 0, w / n + 1, h); } g.fillStyle = '#fff'; g.fillRect(0, 0, w, 20); g.fillRect(0, h - 20, w, 20); }); mesh = new THREE.Mesh(G.sph, mat({ map: t, roughness: .25 }, .8)); }
  mesh.scale.setScalar(r); mesh.castShadow = true; root.add(mesh);
  const b = { x, y, z, vx: 0, vy: 0, vz: 0, r, mesh, m: r ** 1.5, home: [x, y, z], ...o }; b.col = colSph(x, y, z, r, { ball: b, nav: false, climb: false }); balls.push(b); return b;
}
const LET = 'ABCDEFGHIKLMOPRSTUWZ';
const letterMats = [];
function letterMat(i) {
  if (letterMats[i]) return letterMats[i];
  const c = RAINBOW[i % 8], L = LET[(i * 7) % LET.length];
  return letterMats[i] = mat({ roughness: .55, map: tex(256, 256, g => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff4d6'; g.beginPath(); g.roundRect(26, 26, 204, 204, 26); g.fill(); g.fillStyle = c; g.font = '170px "Lilita One", "Titan One", "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L, 128, 140); }) }, .5);
}
const blockGeo = (() => {      // UV liczone z położenia, żeby litery się nie rozciągały
  const g = rbox(1, 1, 1, .045), P = g.attributes.position, U = g.attributes.uv, per = P.count / 6;
  for (let i = 0; i < P.count; i++) { const f = (i / per) | 0, x = P.getX(i), y = P.getY(i), z = P.getZ(i), [u, v] = [[-z, y], [z, y], [x, -z], [x, z], [x, y], [-x, y]][f]; U.setXY(i, u + .5, v + .5); }
  return g;
})();
function block(x, y, z, size, yaw, i) {
  const mesh = new THREE.Mesh(blockGeo, letterMat(i % 12)); mesh.scale.setScalar(size); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(x, y + size / 2, z); mesh.rotation.y = yaw; root.add(mesh);
  const b = { x, y: y + size / 2, z, vx: 0, vy: 0, vz: 0, size, mesh, rest: true, w: V3(0, 0, 0), t: 0, home: [x, y + size / 2, z, yaw] };
  b.col = colBox(x, b.y, z, size, size, size, yaw, { block: b }); blocks.push(b); return b;
}
function wakeBlock(b, vx, vy, vz) {
  if (b.rest) { b.rest = false; b.t = 0; for (const o of blocks) if (o !== b && o.rest && Math.abs(o.y - b.y - (o.size + b.size) / 2) < .15 && Math.hypot(o.x - b.x, o.z - b.z) < b.size) wakeBlock(o, vx * .35 + rnd(-1, 1), 1, vz * .35 + rnd(-1, 1)); }
  b.vx += vx; b.vy += vy; b.vz += vz; b.w.set(rnd(-6, 6), rnd(-4, 4), rnd(-6, 6)); b.col.ghost = true;
}

function makePower(type, x, y, z) {
  const mg = new Merge(); if (type === 'bateria') { mg.add(G.cyl, '#41d95d', xf(0, 0, 0, 0, 0, 0, .42, 1.05, .42)); mg.add(G.cyl, '#ffffff', xf(0, .1, 0, 0, 0, 0, .44, .3, .44)); mg.add(G.cyl, '#ffd23f', xf(0, .62, 0, 0, 0, 0, .18, .22, .18)); } else { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .36 : .78; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } mg.add(new THREE.ExtrudeGeometry(s, { depth: .2, bevelSize: .08, bevelThickness: .08, bevelSegments: 2 }), '#ffd23f', xf(0, 0, -.1)); }
    const m = mg.mesh(mat({ vertexColors: true, roughness: .2, emissive: type === 'bateria' ? '#1c7a2c' : '#a86b00', emissiveIntensity: .7 }, .9)); m.position.set(x, y + 1, z); root.add(m);
  return { type, x, y, z, m, off: 0 };
}
function buildInteractive() {
  // szyby: okno (4) i dwie witryny w regale
  for (const x of [-8.85, 8.85]) { glassPane(x, 30.2, -45.1, 16.3, 12.4, .3); glassPane(x, 43.3, -45.1, 16.3, 11.4, .3); }
  glassPane(48.3, 6.5, 17.3, .3, 11, 16.6); glassPane(48.3, 18.5, 34.7, .3, 11, 16.6);

  ball(7, 4, 3, 3.6, ['#ff5a5f', '#ffffff', '#3a9bff', '#ffffff', '#ffd23f', '#ffffff']); ball(4, 2.6, -21, 2.4, ['#5fd068']); ball(-24, 2, 24, 1.8, ['#ff6fb5', '#ffd23f']); ball(38, 1.5, 20, 1.5, ['#8f6bff']); ball(-40, 15.5, 2, 1.8, ['#ff9f1c', '#ffffff']);

  // wieże z klocków
  let n = 0; const tower = (x, z, s, rows, yaw) => rows.forEach((k, r) => { for (let i = 0; i < k; i++) { const a = (i - (k - 1) / 2) * s * 1.04; block(x + a * Math.cos(yaw), r * s, z - a * Math.sin(yaw), s, yaw + srnd(-.05, .05), n++); } });
  tower(0, 10, 2.6, [3, 2, 1], .3); tower(-2, -9, 2.6, [3, 2, 1], -.2); tower(8, 29, 2.8, [2, 1], .5); tower(-34, -27, 2.6, [2, 2, 1], .2); tower(42, 5, 2.6, [2, 1], 1.4); tower(51, -14, 2, [3, 2, 1], 1.5); tower(-56, 0, 2.4, [1, 1, 1], .2);
  for (const b of blocks) { if (b.x > 48) { b.y += 27.5; } if (b.x < -52) b.y += 13.6; b.mesh.position.y = b.col.y = b.y; b.home[1] = b.y; }

  // domino
  for (let i = 0; i < 17; i++) { const t = i / 16, x = lerp(6, 24, t), z = -24.5 + Math.sin(t * 5) * 2.4, yaw = -Math.atan2(Math.cos(t * 5) * 12, 18); const p = new THREE.Group(), m = new THREE.Mesh(rbox(.45, 3, 1.6, .1), mat({ color: RAINBOW[i % 8], roughness: .25 }, .8)); m.position.set(.22, 1.5, 0); m.castShadow = true; p.add(m); p.position.set(x + .22, 0, z); p.rotation.y = yaw; root.add(p); const d = { p, a: 0, t: -1, back: 0, i }; d.col = colBox(x, 1.5, z, .45, 3, 1.6, yaw, { domino: d, nav: false, climb: false }); dominoes.push(d); }

  // cymbałki
  RAINBOW.forEach((c, i) => solid(1 + i * 1.75, 0, -33, 1.6, .5, 7 - i * .5, c, { m: 'plastic', r: .15, note: i, nav: false }));

  // bębenki-trampoliny
  const drum = (x, z, r, v, c) => { deco.plastic.add(G.cyl, c, xf(x, 1.3, z, 0, 0, 0, r, 2.6, r)); for (const y of [.2, 2.5]) deco.plastic.add(new THREE.TorusGeometry(r, .28, 8, 32), '#ffd23f', xf(x, y, z, Math.PI / 2)); const skin = new THREE.Mesh(G.cyl, mat({ color: '#fff4d6', roughness: .6 })); skin.scale.set(r * .96, .2, r * .96); skin.position.set(x, 2.65, z); skin.receiveShadow = true; root.add(skin); colCyl(x, 0, z, r, 2.75, { bounce: v, skin, sq: 0 }); drums.push(cols[cols.length - 1]); };
  drum(-25.5, -20, 3, 30, '#ff5a5f'); drum(27, -29, 3, 33, '#3a9bff'); drum(8, 39, 2.6, 27, '#8f6bff');

  // pudełko z pajacem
  const jx = -7, jz = 27; solid(jx, 0, jz, 4, 4, 4, '#8f6bff', { m: 'plastic', r: .3 }); const jc = cols[cols.length - 1];
  for (const [a, b, ry] of [[0, 2.02, 0], [2.02, 0, Math.PI / 2], [0, -2.02, 0], [-2.02, 0, Math.PI / 2]]) deco.plastic.add(G.sph, '#ffd23f', xf(jx + a, 2, jz + b, 0, ry, 0, 1.1, 1.1, .1));
  const lid = new THREE.Group(), lm = new THREE.Mesh(rbox(4.2, .4, 4.2, .15), mat({ color: '#ff6fb5', roughness: .3 }, .8)); lm.position.set(0, 0, 2.1); lid.add(lm); lid.position.set(jx, 4.2, jz - 2.1); root.add(lid);
  const cl = new Merge(); cl.add(G.sph, '#ffe0c2', xf(0, 2, 0, 0, 0, 0, 1.4)); cl.add(G.cone, '#3a9bff', xf(0, 4.1, 0, 0, 0, 0, 1.2, 2.4, 1.2)); cl.add(G.sph, '#ff5a5f', xf(0, 1.9, 1.4, 0, 0, 0, .45)); cl.add(G.sph, '#ffd23f', xf(0, 5.4, 0, 0, 0, 0, .4)); for (const q of [-1, 1]) { cl.add(G.sph, '#ff9f1c', xf(q * 1.4, 2.3, 0, 0, 0, 0, .75)); cl.add(G.sphL, '#2b2230', xf(q * .5, 2.4, 1.25, 0, 0, 0, .18)); } for (let i = 0; i < 4; i++) cl.add(new THREE.TorusGeometry(.7, .13, 6, 18), '#59627a', xf(0, -.2 - i * .5 + .9, 0, Math.PI / 2 + .12));
  const clown = cl.mesh(M.plastic); clown.position.set(jx, 1, jz); clown.scale.y = .3; clown.visible = false; root.add(clown);
  jack = { x: jx, z: jz, lid, clown, t: 0, k: 0 }; jc.jack = true;

  // balony
  for (const [x, y, z, c] of [[-30, 30, -30, 0], [-6, 22, 36, 2], [44, 40, -20, 5], [24, 24, 33, 7], [-52, 32, 34, 3], [20, 30, 6, 6], [-12, 34, -8, 1]]) {
    const g = new THREE.Group(), m = new THREE.Mesh(G.sph, mat({ color: RAINBOW[c], roughness: .15 }, 1)); m.scale.set(2.3, 2.8, 2.3); m.castShadow = true; const k = new THREE.Mesh(G.cone, m.material); k.scale.set(.5, .6, .5); k.position.y = -2.9; const s = new THREE.Mesh(G.cyl, mats[0]); s.material = mat({ color: '#ffffff' }); s.scale.set(.06, 8, .06); s.position.y = -7; g.add(m, k, s); g.position.set(x, y, z); root.add(g);
    const b = { g, x, y, z, ph: rnd(6), dead: 0, color: RAINBOW[c] }; b.col = colSph(x, y, z, 2.6, { balloon: b, nav: false, climb: false }); balloons.push(b);
  }

  // lampka na biurku
  deco.plastic.add(G.cyl, '#ff5a5f', xf(41, 28, -36, 0, 0, 0, 2.4, 1, 2.4)); deco.plastic.add(limb([41, 28, -36], [40, 38, -37], .35), '#ff5a5f'); deco.plastic.add(limb([40, 38, -37], [41, 42, -31], .35), '#ff5a5f');
  const shade = new THREE.ConeGeometry(3.2, 4.4, 24, 1, true); deco.plastic.add(shade, '#ff5a5f', xf(41.2, 41, -29.5, -.5)); 
  colCyl(41, 27.5, -36, 2.4, 1, { lamp: true });      // podstawka włącza i wyłącza, klosz się tłucze
  Swiatla.dodaj({ x: 41.2, y: 39.6, z: -28.8, nizej: 2, skala: 1.3, srodek: true, noc: 200, dzien: 45, zas: 60, ciemno: .35, zasC: 34, blisko: 200, wlacz: () => lampOn, kol: () => colSph(41.2, 41, -29.5, 3, { climb: false }) });
  // lampy pod sufitem
  for (const [x, z, c] of [[-26, 2, '#35c4ff'], [24, 8, '#ff6fb5']]) Swiatla.wisi(x, 47, z, 62, 2, c, { noc: 70, dzien: 30, zas: 95, ciemno: .9, zasC: 78, blisko: 200, r: 4.2 });

  // włącznik światła na ścianie
  deco.plastic.add(rbox(6, 8, .6, .28), '#ffffff', xf(8, 26, 44.7)); switchKnob = new THREE.Mesh(rbox(2.6, 4, 1, .3), mat({ color: '#ffd23f', roughness: .3, emissive: '#ffb300', emissiveIntensity: .25 })); switchKnob.position.set(8, 26, 44.2); switchKnob.rotation.x = .2; root.add(switchKnob);
  colBox(8, 26, 44.5, 6, 8, 1.2, 0, { lightSwitch: true, climb: false });

  // kolejka
  const TX = 0, TZ = 3, HX = 22.5, HZ = 17, CR = 8, sx = 2 * (HX - CR), sz = 2 * (HZ - CR), q = CR * Math.PI / 2, LEN = 2 * (sx + sz) + 4 * q;
  const at = d => {
    d = ((d % LEN) + LEN) % LEN; const seg = [[sx, 0], [q, 1], [sz, 0], [q, 1], [sx, 0], [q, 1], [sz, 0], [q, 1]]; let x = TX - HX + CR, z = TZ - HZ, a = 0;
    for (const [l, turn] of seg) { const u = Math.min(d, l); if (!turn) { x += Math.cos(a) * u; z += Math.sin(a) * u; } else { const cx = x - Math.sin(a) * CR, cz = z + Math.cos(a) * CR, b = a + u / CR; x = cx + Math.sin(b) * CR; z = cz - Math.cos(b) * CR; a = b; } d -= u; if (d <= 0) break; }
    return { x, z, a };
  };
  for (let d = 0; d < LEN; d += 1.7) { const p = at(d); deco.matte.add(G.box, '#c98f52', xf(p.x, .12, p.z, 0, -p.a, 0, .8, .2, 3.6)); }
  for (let d = 0; d < LEN; d += .85) { const p = at(d + .42); for (const o of [-1.1, 1.1]) deco.plastic.add(G.box, '#9aa4bd', xf(p.x - Math.sin(p.a) * o, .33, p.z + Math.cos(p.a) * o, 0, -p.a, 0, .95, .24, .22)); }
  const cars = [];
  const car = (off, L, H, build) => { const mg = new Merge(); build(mg); for (const a of [-L * .3, L * .3]) for (const o of [-1.15, 1.15]) { mg.add(G.cyl, '#3a3f55', xf(a, .95, o, Math.PI / 2, 0, 0, .62, .35, .62)); mg.add(G.cyl, '#ffd23f', xf(a, .95, o * 1.12, Math.PI / 2, 0, 0, .3, .3, .3)); } const mesh = mg.mesh(M.plastic); root.add(mesh); const c = colBox(0, .4 + H / 2, 0, L, H, 2.8, 0, { kin: true, nav: false, train: true, climb: true }); cars.push({ off, mesh, c }); };
  car(0, 5.6, 2.6, g => { g.add(rbox(5.6, .8, 2.7, .2), '#ff5a5f', xf(0, 1.5, 0)); g.add(G.cyl, '#3a9bff', xf(1, 2.6, 0, 0, 0, Math.PI / 2, 1.1, 3.4, 1.1)); g.add(rbox(2, 3, 2.6, .25), '#ffd23f', xf(-1.7, 3, 0)); g.add(rbox(2.5, .4, 3, .18), '#ff5a5f', xf(-1.7, 4.6, 0)); g.add(new THREE.CylinderGeometry(.6, .35, 1.4, 16), '#ff5a5f', xf(1.8, 4.2, 0)); g.add(G.sph, '#fff6b0', xf(2.8, 2.6, 0, 0, 0, 0, .5)); });
  for (const [o, c] of [[-6.4, '#5fd068'], [-12.6, '#ff6fb5']]) car(o, 5.4, 1.5, g => { g.add(rbox(5.4, .9, 2.8, .2), c, xf(0, 1.45, 0)); for (const q of [-1, 1]) g.add(rbox(5.4, .35, .25, .1), '#ffffff', xf(0, 2, q * 1.3)); });
  train = { d: 0, v: 5.5, on: true, cars, at }; moveTrain(0);

  // premie
  const pw = (type, x, y, z) => powerups.push(makePower(type, x, y, z));
  pw('bateria', 0, 0, 3); pw('bateria', 23, 0, 36); pw('bateria', -45, 0, 12); pw('bateria', 46, 0, -14); pw('bateria', -13, 2.4, -28);
  pw('gwiazda', 54, 1, 20); pw('gwiazda', 54, 13, 38); pw('gwiazda', 0, 24, -42.6); pw('gwiazda', 34, 17.4, -15); pw('gwiazda', -45, 17, 35); pw('gwiazda', 0, 23.6, -49.5); pw('gwiazda', 23, 12.7, 33);
}

function moveTrain(dt) {
  if (!train) return;
  if (train.on) train.d += train.v * dt;
  for (const k of train.cars) { const p = train.at(train.d + k.off), c = k.c; c.px = c.x; c.pz = c.z; c.pa = c.yaw; c.x = p.x; c.z = p.z; setYaw(c, -p.a); k.mesh.position.set(p.x, 0, p.z); k.mesh.rotation.y = -p.a; }
}
function carry(s) {      // jazda na wagoniku
  const c = s.ground; let da = c.yaw - c.pa; if (da > 3) da -= Math.PI * 2; if (da < -3) da += Math.PI * 2;
  const x = s.p.x - c.px, z = s.p.z - c.pz, C = Math.cos(da), S = Math.sin(da);
  s.p.x = c.x + x * C + z * S; s.p.z = c.z - x * S + z * C; s.yaw += da;
}

// miejsca, na które boty potrafią się wspiąć: dojście po podłodze i szczyt
const PERCHES = [
  { a: [-45, -16.5], t: [-45, 14, -8] }, { a: [4, -38.5], t: [4, 24, -43] }, { a: [33.6, -33], t: [41, 27.5, -32] },
  { a: [12, 28.4], t: [21, 12.7, 28.4] }, { a: [-9, 31], t: [-9, 8, 33.6] }, { a: [30, 7.5], t: [30, 4.8, 2.5] }, { a: [-12, -22], t: [-13, 5, -28] },
];

// ---------- światło ----------
let sun, hemi;
function buildLight() {
  hemi = new THREE.HemisphereLight('#e8f6ff', '#ffd9b0', 2.15); scene.add(hemi);
  sun = new THREE.DirectionalLight('#fff0cf', 1.85); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
  const c = sun.shadow.camera; c.left = c.bottom = -36; c.right = c.top = 36; c.near = 10; c.far = 170; scene.add(sun, sun.target);
}
const SUN = new THREE.Vector3(.38, .82, -.42).normalize(), sR = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(), sU = new THREE.Vector3().crossVectors(SUN, sR);
function aimSun(f) {
  const t = 2 * sun.shadow.camera.right / sun.shadow.mapSize.x, a = Math.round(f.dot(sR) / t) * t, b = Math.round(f.dot(sU) / t) * t, c = f.dot(SUN);
  sun.target.position.set(0, 0, 0).addScaledVector(sR, a).addScaledVector(sU, b).addScaledVector(SUN, c);
  sun.position.copy(sun.target.position).addScaledVector(SUN, 80);
}
function buildEnv(renderer) {      // małe kolorowe studio, żeby plastik ładnie błyszczał
  const s = new THREE.Scene(), add = (c, i, x, y, z, w, h, d) => { const m = new THREE.Mesh(G.box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); };
  s.background = new THREE.Color('#8fb9cc'); add('#ffffff', 5, 3, 9, -5, 7, .2, 5); add('#fff2d8', 3, -8, 5, 3, .2, 5, 6); add('#d8a878', .8, 0, -5, 0, 20, .2, 20); add('#ffffff', 2, 6, 3, 8, 5, 4, .2);
  Niebo.start(renderer, s); scene.environment = (Niebo.env.studio = Niebo.P.fromScene(s, .03)).texture;
}
const _c2 = new THREE.Color();
function applyNight(k) {
  const jasno = 1 - Akcje.ciemno;
  const L = cur.light || 1; hemi.intensity = lerp(2.15 * L * Graf.niebo, .62, k); sun.intensity = lerp(1.85 * L * Graf.slonce, .42 * Graf.slonce, k); hemi.intensity *= lerp(.06, 1, jasno); if (World.smuga) World.smuga.opacity = .32 * lerp(.1, 1, jasno); sun.intensity *= jasno * (1 - Akcje.chmury * .6); hemi.color.set('#e8f6ff').lerp(_c.set('#6f7dff'), k); sun.color.copy(Niebo.barwa).lerp(_c.set('#8fa4ff'), k);
  for (const m of mats) m.envMapIntensity = m.userData.env * lerp(Graf.otoczenie, .3, k) * jasno;
  if (World.stars) World.stars.opacity = lerp(World.starMin ?? .25, 1, k); World.sky.material.color.setScalar(lerp(1, .2, k) * jasno); if (Akcje.chmury) World.sky.material.color.multiply(_c.setRGB(1, 1, 1).lerp(_c2.set('#8c9bb0'), Akcje.chmury)); if (scene.background) scene.background.set('#8edcf2').multiplyScalar(jasno);
}
const World = {};

// ---------- mapy ----------
// Każda mapa ma własną grupę 3D, kolizje, zabawki, punkty widokowe i miejsca powrotu.
const MAPY = [], KEYS = ['sky', 'stars', 'lake', 'terrain', 'lava', 'liquid', 'level', 'starMin'];
let cur = null;
function buildMap(info, build) {
  root = new THREE.Group(); deco = { plastic: new Merge(), matte: new Merge(), fuzzy: new Merge() }; cols = [];
  balls = []; blocks = []; dominoes = []; balloons = []; powerups = []; panes = []; drums = []; train = jack = switchKnob = null; for (const k of KEYS) World[k] = null;
  cur = { ...info, root }; build(cur); Graf.trawa(cur); Niebo.przygotuj(cur); root.traverse(m => { if (m.isMesh && m.material.transparent && m.material.map && m.material.roughness <= .12) { Graf.tafla(m); if (World.level != null && !cur.graph) (cur.lustra = cur.lustra || []).push(m); } });
  for (const k in deco) if (deco[k].i.length) root.add(deco[k].mesh(M[k]));
  Object.assign(cur, { cols, balls, blocks, dominoes, balloons, powerups, panes, drums, train, jack, switchKnob, world: Object.fromEntries(KEYS.map(k => [k, World[k]])) });
  root.visible = false; scene.add(root); MAPY.push(cur);
}
function useMap(i) {
  if (cur) cur.root.visible = false;
  cur = MAPY[i]; root = cur.root; root.visible = true; ({ cols, balls, blocks, dominoes, balloons, powerups, panes, drums, train, jack, switchKnob } = cur); Object.assign(World, cur.world);
  nightOn = false; night = 0; gridDirty = 0; resetWorld(); applyNight(0);
}
function buildWorld() {
  buildLight(); Swiatla.start();
  buildMap({ id: 'pokoj', name: 'Pokój dziecięcy', opis: 'Zabawki i wielki miś', perches: PERCHES,
    base: [[[-54, -19], [-49, -22.5], [-40, -17.5], [-30, -25.5], [-31, -31]], [[44, 34], [38, 29], [45, 20], [36, 22], [40, 40]]],
    spawns: [[-52, -18], [-31, -24], [-45, 12], [-50, 34], [-24, 41], [-3, -38], [9, 31], [23, 36], [40, 36], [44, 16], [50, -12], [33, -36], [12, -29], [56, 4]] },
    () => { buildShell(); buildFurniture(); buildToys(); buildInteractive(); });
  buildMap(SKLEP, buildShop);
  buildMap(WULKAN, buildVolcano);
  buildMap(OSIEDLE, buildEstate);
  buildMap(MALPI, buildMonkey);
  buildMap(JEZIORO, buildLake);
  buildMap(BASN, buildFairy);
  buildMap(FORTECA, buildToyboxDust);
  buildMap(DYWAN, buildDywan);
  buildMap(WANNA, buildBathtub);
  buildMap(OGROD, buildOgrod);
  buildMap(LOZKO, buildLozko);
}

// ---------- krok świata ----------
function stepWorld(dt, time) {
  moveTrain(dt);
  for (const b of balls) {
    if (b.off) continue;
    const sp = Math.hypot(b.vx, b.vy, b.vz); if (sp < .05 && b.still > 1) continue;
    b.vy -= Akcje.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    const g = sphereWorld(b, b.r, b.col, .6); if (g) { const f = Math.exp(-.9 * dt); b.vx *= f; b.vz *= f; }
    b.still = g && Math.hypot(b.vx, b.vz) < .15 ? (b.still || 0) + dt : 0;
    if (b.y < -5) { b.x = 0; b.y = 20; b.z = 3; b.vx = b.vy = b.vz = 0; }
    _v.set(b.vz, 0, -b.vx); const w = _v.length(); if (w > .01) b.mesh.quaternion.premultiply(_q.setFromAxisAngle(_v.multiplyScalar(1 / w), w / b.r * dt));
    b.mesh.position.set(b.x, b.y, b.z); b.col.x = b.x; b.col.y = b.y; b.col.z = b.z;
  }
  for (const b of blocks) {
    if (b.rest) continue; b.t += dt;
    b.vy -= Akcje.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    const g = sphereWorld(b, b.size / 2, b.col, .3); if (g) { const f = Math.exp(-5 * dt); b.vx *= f; b.vz *= f; b.w.multiplyScalar(Math.exp(-7 * dt)); if (b.hit < b.t - .3 || !b.hit) { b.hit = b.t; if (Math.abs(b.vy) > 1) Snd.wood(b); } }
    const w = b.w.length(); if (w > .01) b.mesh.quaternion.premultiply(_q.setFromAxisAngle(_v.copy(b.w).multiplyScalar(1 / w), w * dt));
    if (g && Math.hypot(b.vx, b.vz) < .5) { _e.setFromQuaternion(b.mesh.quaternion, 'YXZ'); const yaw = _e.y; _q.setFromEuler(_e.set(0, yaw, 0, 'XYZ')); _e.order = 'XYZ'; b.mesh.quaternion.slerp(_q, 1 - Math.exp(-14 * dt)); if (b.t > .6 && b.mesh.quaternion.angleTo(_q) < .03) { b.rest = true; b.vx = b.vy = b.vz = 0; b.hit = 0; b.mesh.quaternion.copy(_q); setYaw(b.col, yaw); b.col.ghost = false; gridDirty = .5; } _e.order = 'XYZ'; }
    if (b.y < -5) { b.x = 0; b.y = 15; b.z = 3; b.vx = b.vy = b.vz = 0; }
    b.mesh.position.set(b.x, b.y, b.z); b.col.x = b.x; b.col.y = b.y; b.col.z = b.z;
  }
  for (const d of dominoes) {
    if (d.t >= 0) { d.t += dt; d.a = Math.min(1, d.t / .28); d.p.rotation.z = -d.a * d.a * (d.i === 16 ? 1.55 : 1.25); if (d.t > .1 && !d.next) { d.next = true; const n = dominoes[d.i + 1]; if (n) tipDomino(n); } if (d.t > 18 + d.i * .08) { d.t = -1; d.next = false; d.back = 1; } }
    else if (d.back > 0) { d.back -= dt * 3; d.p.rotation.z = -Math.max(0, d.back) * 1.25; if (d.back <= 0) { d.p.rotation.z = 0; d.col.on = true; } }
  }
  for (const b of balloons) {
    if (b.dead > 0) { b.dead -= dt; if (b.dead <= 0) { b.g.visible = true; b.col.on = true; b.grow = 0; } continue; }
    if (b.grow !== undefined && b.grow < 1) { b.grow += dt * 2; b.g.scale.setScalar(Math.min(1, b.grow)); }
    const y = b.y + Math.sin(time * .8 + b.ph) * .8; b.g.position.set(b.x + Math.sin(time * .5 + b.ph) * .5, y, b.z); b.g.rotation.z = Math.sin(time * .7 + b.ph) * .08; b.col.y = y;
  }
  for (const d of drums) if (d.sq > 0) { d.sq = Math.max(0, d.sq - dt * 3); if (d.jelly) { const q = 1 - Math.sin(d.sq * 14) * .28 * d.sq; d.skin.scale.set(2 - q, q, 2 - q); } else d.skin.position.y = 2.65 - Math.sin(d.sq * 14) * .35 * d.sq; }
  if (jack) { if (jack.t > 0) jack.t -= dt; const goal = jack.t > 1 ? 1 : 0; jack.k += (goal - jack.k) * Math.min(1, dt * 9); jack.clown.visible = jack.k > .03; jack.clown.scale.y = .25 + jack.k * (.9 + Math.sin(time * 16) * .1 * Math.max(0, jack.t - 1) / 3); jack.clown.position.y = 1 + jack.k * 2.6; jack.clown.rotation.z = Math.sin(time * 9) * .14 * jack.k; jack.lid.rotation.x = -jack.k * 2; }
  for (const p of powerups) { if (p.off > 0) { p.off -= dt; if (p.off <= 0) p.m.visible = true; } p.m.rotation.y = time * 2; p.m.position.y = p.y + 1.1 + Math.sin(time * 3 + p.x) * .15; }
  const n = nightOn ? 1 : 0; if (night !== n) { night = clamp(night + Math.sign(n - night) * dt * 2.5, 0, 1); applyNight(night); }
  if (cur.upd) cur.upd(dt, time);
  Swiatla.krok(dt);
  if (gridDirty > 0) { gridDirty -= dt; if (gridDirty <= 0) buildGrid(); }
}
function tipDomino(d) { if (d.t >= 0 || d.back > 0) return; d.t = 0; d.col.on = false; Snd.plastic(d.p.position); }

function resetWorld() {
  for (const p of panes) { p.on = true; p.hp = p.hp0 || 2; p.mesh.visible = true; }
  for (const b of blocks) { const [x, y, z, yaw] = b.home; Object.assign(b, { x, y, z, vx: 0, vy: 0, vz: 0, rest: true }); b.mesh.position.set(x, y, z); b.mesh.rotation.set(0, yaw, 0); Object.assign(b.col, { x, y, z, ghost: false }); setYaw(b.col, yaw); }
  for (const b of balls) { const [x, y, z] = b.home; Object.assign(b, { x, y, z, vx: 0, vy: 0, vz: 0, still: 0 }); if (b.pool) { b.off = true; b.col.on = false; b.mesh.visible = false; } }
  for (const p of powerups) { const d = p.type === 'dron'; p.off = d ? 1e9 : 0; p.m.visible = !d; }
  nightOn = false; lampOn = true; Swiatla.reset(); if (train) train.on = true; if (cur.onReset) cur.onReset(); buildGrid();
}
