// Kolizje, promienie lasera i siatka dróg dla botów.
// Kształty: box (obrót tylko wokół osi Y), sph (kula), cyl (stojący walec), ramp (pochyła deska).

let cols = [];
// jezioro: elipsa z misą głębokości d; < 1 oznacza wnętrze
const lakeE = (x, z) => { const L = World.lake; return L ? ((x - L.x) / L.a) ** 2 + ((z - L.z) / L.b) ** 2 : 9; };
// wysokość podłoża i głębokość płynu (karmel albo morze) w danym miejscu
let przybor = 0, pogK = null;      // o ile woda stoi wyżej niż zwykle (ulewa) i ile razy wolniej idzie się przez każdą kratkę (zaspy, głęboka woda)
let zamarzniete = false;      // śnieżyca: woda na mapach z terenem zmienia się w lód
const naLodzie = (x, z) => zamarzniete && !!World.terrain && World.terrain.at(x, z) < (World.level ?? 0) - .02;
// rzeczy pływające po wodzie: ich czas staje, gdy woda zamarza, i rusza dalej z tego samego miejsca
const naWodzie = lista => { let stoi = 0; return (dt, t) => { if (zamarzniete) stoi += dt; for (const f of lista) f(zamarzniete ? 0 : dt, t - stoi); }; };
const groundY = (x, z) => { if (World.terrain) return zamarzniete ? Math.max(World.terrain.at(x, z), World.level ?? 0) : World.terrain.at(x, z); const e = lakeE(x, z); return e < 1 ? -World.lake.d * (1 - e) : 0; };
const depthAt = (x, z) => zamarzniete ? 0 : World.terrain || World.lake ? Math.max(0, -groundY(x, z)) : 0;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const STEP = .65;

function addCol(c) { c.on = true; if (c.climb === undefined) c.climb = true; cols.push(c); return c; }
function setYaw(c, yaw) { c.yaw = yaw; c.c = Math.cos(yaw); c.s = Math.sin(yaw); }
function colBox(x, y, z, w, h, d, yaw = 0, o = {}) {
  const c = { t: 'box', x, y, z, hx: w / 2, hy: h / 2, hz: d / 2, br: Math.hypot(w, d) / 2, ...o };
  setYaw(c, yaw); return addCol(c);
}
const colSph = (x, y, z, r, o = {}) => addCol({ t: 'sph', x, y, z, r, br: r, hy: r, ...o });
const colCyl = (x, y0, z, r, h, o = {}) => addCol({ t: 'cyl', x, y: y0 + h / 2, z, r, hy: h / 2, br: r, ...o });
function colRamp(a, b, w, o = {}) {
  const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
  const m = new THREE.Matrix4(), len3 = Math.hypot(len, b.y - a.y);
  const ux = new THREE.Vector3(dx, b.y - a.y, dz).normalize(), uz = new THREE.Vector3(-dz / len, 0, dx / len), uy = new THREE.Vector3().crossVectors(uz, ux);
  m.makeBasis(ux, uy, uz).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return addCol({ t: 'ramp', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, hy: Math.abs(b.y - a.y) / 2 + .3, br: len / 2 + w,
    a, b, ux: dx / len, uz: dz / len, len, w: w / 2, m, inv: m.clone().invert(), half: [len3 / 2, .2, w / 2], climb: false, ...o });
}

// ---------- postać kontra świat ----------
// s: { p (stopy), v, r, h, ground, wall, wn:{x,z} }
function collide(s, onTouch) {
  const p = s.p, v = s.v, r = s.r;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (!c.on || c.ghost) continue;
    if (c.floor && World.terrain) { const y = groundY(p.x, p.z); if (p.y <= y + (s.wasGround && !s.swim && v.y <= .01 ? .22 : 0) && (v.y <= .01 || p.y < y)) { p.y = y; if (v.y < 0) v.y = 0; s.ground = c; } continue; }
    const dx = p.x - c.x, dz = p.z - c.z, reach = c.br + r;
    if (dx > reach || dx < -reach || dz > reach || dz < -reach) continue;
    const top = c.y + c.hy, bot = c.y - c.hy;
    if (p.y > top + .45 || p.y + s.h < bot) if (!(c.oneway && s.oy >= top - .05 && p.y < top)) continue;
    if (c.oneway && (v.y > .01 || (p.y < top - STEP && !(s.oy >= top - .05)))) continue;   // platformy przepuszczają od dołu
    if (c.floor && World.lake) { const e = lakeE(p.x, p.z); if (e < 1) { const y = -World.lake.d * (1 - e); if (v.y <= .01 && p.y <= y + (s.wasGround && !s.swim ? .15 : 0)) { p.y = y; v.y = 0; s.ground = c; } continue; } }

    if (c.t === 'ramp') {
      const rx = p.x - c.a.x, rz = p.z - c.a.z, u = rx * c.ux + rz * c.uz, w = Math.abs(-rx * c.uz + rz * c.ux);
      if (u < 0 || u > c.len || w > c.w + r * .5) continue;
      const y = lerp(c.a.y, c.b.y, u / c.len) + .2;
      if (v.y <= .01 && p.y < y + (s.wasGround ? .4 : 0) && p.y > y - 1.2) { p.y = y; v.y = 0; s.ground = c; }
      continue;
    }
    if (c.t === 'sph') {
      const cy = clamp(c.y, p.y + r, p.y + s.h - r), dy = cy - c.y, d = Math.hypot(dx, dy, dz) || .001, pen = c.r + r - d;
      if (pen <= 0) continue;
      const nx = dx / d, ny = dy / d, nz = dz / d;
      if (onTouch && onTouch(s, c, nx, nz)) continue;
      if (ny > .55 && v.y <= .01) { p.y += pen / ny; v.y = 0; s.ground = c; }
      else {                                           // bok kuli: wypchnij tylko w poziomie, żeby dało się wspinać
        const h = Math.hypot(dx, dz) || .001, need = Math.sqrt(Math.max(0, (c.r + r) ** 2 - dy * dy)) - h;
        p.x += dx / h * need; p.z += dz / h * need; s.wall = c; s.wn.x = dx / h; s.wn.z = dz / h;
      }
      continue;
    }
    if (p.y >= top || p.y + s.h <= bot) continue;
    let nx, nz, pen, under = false;                    // wypchnięcie w poziomie
    if (c.t === 'cyl') {
      const d = Math.hypot(dx, dz) || .001; pen = c.r + r - d; if (pen <= 0) continue;
      nx = dx / d; nz = dz / d; under = d < c.r;
    } else {
      const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
      const qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz);
      let ex = lx - qx, ez = lz - qz; const d2 = ex * ex + ez * ez;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); ex /= d; ez /= d; pen = r - d; }
      else {
        under = true; const px = c.hx - Math.abs(lx), pz = c.hz - Math.abs(lz);
        if (px < pz) { ex = lx < 0 ? -1 : 1; ez = 0; pen = px + r; } else { ex = 0; ez = lz < 0 ? -1 : 1; pen = pz + r; }
      }
      nx = ex * c.c + ez * c.s; nz = -ex * c.s + ez * c.c;
    }
    if (onTouch && onTouch(s, c, nx, nz)) continue;
    if ((p.y >= top - STEP || c.oneway || c.net) && v.y <= .01) { p.y = top; v.y = 0; s.ground = c; }
    else if (under && p.y + s.h - bot < .5 && v.y > 0) { p.y = bot - s.h; v.y = 0; }
    else { p.x += nx * pen; p.z += nz * pen; s.wall = c; s.wn.x = nx; s.wn.z = nz; }
  }
}

// ---------- kule i klocki kontra świat ----------
function sphereWorld(o, r, self, bounce) {
  let ground = false;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (!c.on || c === self || c.ghost || c.balloon || c.t === 'ramp') continue;
    if (c.floor && World.terrain) {
      const y = groundY(o.x, o.z), w = y < -.3 ? r * .35 - .1 : y + r; if (o.y < w) { o.y = w; if (o.vy < 0) o.vy *= -bounce * .5; ground = true; if (y < -.3) { o.vx *= .985; o.vz *= .985; } else if (o.m) { o.vx -= (groundY(o.x + .5, o.z) - groundY(o.x - .5, o.z)) * .3; o.vz -= (groundY(o.x, o.z + .5) - groundY(o.x, o.z - .5)) * .3; } }
      continue;
    }
    const dx = o.x - c.x, dy = o.y - c.y, dz = o.z - c.z, reach = c.br + r;
    if (Math.abs(dx) > reach || Math.abs(dz) > reach || Math.abs(dy) > c.hy + r) continue;
    if (c.floor && World.lake && lakeE(o.x, o.z) < .97) { const y = r * .35 - .25; if (o.y < y) { o.y = y; if (o.vy < 0) o.vy *= -.2; o.vx *= .985; o.vz *= .985; ground = true; } continue; }   // unosi się na karmelu
    let ex, ey, ez, R = r;
    if (c.t === 'sph') { ex = dx; ey = dy; ez = dz; R = r + c.r; }
    else {
      ey = dy - clamp(dy, -c.hy, c.hy);
      if (c.t === 'cyl') { const d = Math.hypot(dx, dz) || .001, k = Math.max(0, d - c.r) / d; ex = dx * k; ez = dz * k; }
      else {
        const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c, qx = lx - clamp(lx, -c.hx, c.hx), qz = lz - clamp(lz, -c.hz, c.hz);
        ex = qx * c.c + qz * c.s; ez = -qx * c.s + qz * c.c;
      }
    }
    const d = Math.hypot(ex, ey, ez);
    if (d >= R) continue;
    if (d < 1e-4) { o.y = c.y + c.hy + r; if (o.vy < 0) o.vy = 0; ground = true; continue; }
    ex /= d; ey /= d; ez /= d;
    o.x += ex * (R - d); o.y += ey * (R - d); o.z += ez * (R - d);
    const vn = o.vx * ex + o.vy * ey + o.vz * ez;
    if (vn < 0) { const k = (1 + (vn < -2 ? bounce : 0)) * vn; o.vx -= k * ex; o.vy -= k * ey; o.vz -= k * ez; }
    if (ey > .6) ground = true;
  }
  return ground;
}

// ---------- promień ----------
const _n = { x: 0, y: 0, z: 0 };
function slab(ox, oy, oz, dx, dy, dz, hx, hy, hz, max) {
  let t0 = 0, t1 = max, ax = -1, sg = 1;
  const O = [ox, oy, oz], D = [dx, dy, dz], H = [hx, hy, hz];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(D[i]) < 1e-9) { if (O[i] < -H[i] || O[i] > H[i]) return -1; continue; }
    let a = (-H[i] - O[i]) / D[i], b = (H[i] - O[i]) / D[i], s = -1;
    if (a > b) { const q = a; a = b; b = q; s = 1; }
    if (a > t0) { t0 = a; ax = i; sg = s; }
    if (b < t1) t1 = b;
    if (t0 > t1) return -1;
  }
  if (ax < 0) return -1;                               // start w środku: ignoruj
  _n.x = ax === 0 ? sg : 0; _n.y = ax === 1 ? sg : 0; _n.z = ax === 2 ? sg : 0;
  return t0;
}
function raySphere(ox, oy, oz, d, x, y, z, r, max) {
  const lx = x - ox, ly = y - oy, lz = z - oz, b = lx * d.x + ly * d.y + lz * d.z;
  if (b < 0) return -1;
  const q = r * r - (lx * lx + ly * ly + lz * lz - b * b);
  if (q < 0) return -1;
  const t = b - Math.sqrt(q);
  return t > 0 && t < max ? t : -1;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function rayCol(c, o, d, max) {
  // szybkie odrzucenie: kula opisana
  const lx = c.x - o.x, ly = c.y - o.y, lz = c.z - o.z, b = lx * d.x + ly * d.y + lz * d.z, R2 = c.br * c.br + c.hy * c.hy;
  if (lx * lx + ly * ly + lz * lz - b * b > R2 || b < -Math.sqrt(R2)) return -1;
  if (c.t === 'sph') return raySphere(o.x, o.y, o.z, d, c.x, c.y, c.z, c.r, max);
  if (c.t === 'box') return slab(-lx * c.c + lz * c.s, -ly, -lx * c.s - lz * c.c, d.x * c.c - d.z * c.s, d.y, d.x * c.s + d.z * c.c, c.hx, c.hy, c.hz, max);
  if (c.t === 'ramp') { _a.copy(o).applyMatrix4(c.inv); _b.copy(d).transformDirection(c.inv); return slab(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, c.half[0], c.half[1], c.half[2], max); }
  // walec
  let best = -1; const A = d.x * d.x + d.z * d.z;
  if (A > 1e-9) {
    const B = -(lx * d.x + lz * d.z), C = lx * lx + lz * lz - c.r * c.r, q = B * B - A * C;
    if (q >= 0) { const t = (-B - Math.sqrt(q)) / A; if (t > 0 && t < max && Math.abs(o.y + d.y * t - c.y) <= c.hy) best = t; }
  }
  if (Math.abs(d.y) > 1e-6) {
    const t = (c.y + (d.y < 0 ? c.hy : -c.hy) - o.y) / d.y, x = o.x + d.x * t - c.x, z = o.z + d.z * t - c.z;
    if (t > 0 && t < max && x * x + z * z <= c.r * c.r && (best < 0 || t < best)) best = t;
  }
  return best;
}
// marsz po pofałdowanym terenie; powierzchnia morza też zatrzymuje laser
function rayTerrain(o, d, max) {
  let t = 0, prev = 0, was = false;
  for (let k = 0; k < 400 && t < max; k++) {
    const y = o.y + d.y * t; if (y > 24 && d.y >= 0) return -1;
    const gap = y - Math.max(-.08, groundY(o.x + d.x * t, o.z + d.z * t));
    if (gap <= 0) { if (was) { let a = prev, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (o.y + d.y * m > Math.max(-.08, groundY(o.x + d.x * m, o.z + d.z * m))) a = m; else b = m; } return a; } }
    else was = true;
    prev = t; t += Math.max(.35, gap * .6);
  }
  return -1;
}
function rayWorld(o, d, max, seeGlass) {
  let t = max, col = null;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (!c.on || c.noRay || (seeGlass && (c.glass || c.balloon || c.zar))) continue;
    const q = rayCol(c, o, d, t);
    if (q >= 0 && q < t) { t = q; col = c; }
  }
  if (World.terrain) { const q = rayTerrain(o, d, t); if (q >= 0) { t = q; col = World.terrain.col; } }
  return { t, col };
}
const _d = new THREE.Vector3();
function canSee(a, b) {
  if (Sprzet.hides(a, b)) return false;
  _d.subVectors(b, a); const L = _d.length(); _d.multiplyScalar(1 / L);
  return !rayWorld(a, _d, L, true).col;
}

// ---------- siatka dróg (podłoga) ----------
const NX = 60, NZ = 45, CELL = 2, grid = new Uint8Array(NX * NZ), wet = new Float32Array(NX * NZ);   // wet: ile razy wolniej idzie się przez głęboką wodę
const cellX = i => -59 + i * CELL, cellZ = j => -44 + j * CELL;
const toI = x => clamp(Math.round((x + 59) / CELL), 0, NX - 1), toJ = z => clamp(Math.round((z + 44) / CELL), 0, NZ - 1);
function floorBlocked(x, z, r) {
  const g = cur && cur.navY ? poziomNav(x, z) : World.terrain ? groundY(x, z) : 0;
  if (World.terrain) for (const c of cols) if (c.bridge && Math.abs((x - c.x) * c.c - (z - c.z) * c.s) < c.hx + .6 && Math.abs((x - c.x) * c.s + (z - c.z) * c.c) < c.hz - .9) return false;
  if (World.lava && World.lava(x, z) < 1) return true;
  for (const c of cols) {
    if (!c.on || c.nav === false || c.ghost) continue;
    const dx = x - c.x, dz = z - c.z, reach = c.br + r;
    if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
    if (c.t === 'ramp') {
      const rx = x - c.a.x, rz = z - c.a.z, u = rx * c.ux + rz * c.uz, w = Math.abs(-rx * c.uz + rz * c.ux);
      if (u > 0 && u < c.len && w < c.w + r) { const y = lerp(c.a.y, c.b.y, u / c.len); if (y - g > .3 && y - g < 2.4) return true; }
      continue;
    }
    if ((c.y + c.hy - g < STEP && !c.block2) || c.y - c.hy - g > 1.9) continue;
    if (c.t === 'box') {
      const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
      if (Math.hypot(lx - clamp(lx, -c.hx, c.hx), lz - clamp(lz, -c.hz, c.hz)) < r) return true;
    } else if (Math.hypot(dx, dz) < (c.t === 'sph' ? Math.sqrt(Math.max(0, c.r * c.r - (Math.max(0, c.y - g - 1.8)) ** 2)) : c.r) + r) return true;
  }
  return false;
}
// Mapa piętrowa (cur.navY) mówi, na jakiej wysokości się chodzi: po dnie, podeście albo moście. Zwykły krok to najwyżej stopień.
// Druga maska to kroki trudne: zeskok w dół albo wspinaczka z wody na brzeg. Bot wybiera je tylko wtedy, gdy obejście jest dużo dłuższe.
const krok = new Uint8Array(NX * NZ), krokT = new Uint8Array(NX * NZ), KIER = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
const poziomNav = (x, z) => Math.max(-1, cur.navY(x, z));
function przejscie(ax, az, bx, bz) {      // 1: zwykły krok, 2: trudny, 0: nie da się
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / .3)); let h = poziomNav(ax, az), w = 1; for (let i = 1; i <= n; i++) { const y = poziomNav(lerp(ax, bx, i / n), lerp(az, bz, i / n)); if (y - h > .63) { if (h > -.5 || w > 1) return 0; w = 2; } else if (h - y > .8) w = 2; h = y; } return w;
}
const maKrok = (T, k, q) => { const a = q % NX - k % NX, b = ((q / NX) | 0) - ((k / NX) | 0); return !!(T[k] & 1 << KIER.findIndex(d => d[0] === a && d[1] === b)); };
const wolnyKrok = (k, q) => !cur || !cur.navY || maKrok(krok, k, q);
function buildGrid() { slepe.fill(0); buildKratki(); if (cur && cur.navY) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let m = 0, t = 0; if (!grid[j * NX + i]) KIER.forEach(([a, b], n) => { if (i + a >= 0 && i + a < NX && j + b >= 0 && j + b < NZ && !grid[(j + b) * NX + i + a]) { const w = przejscie(cellX(i), cellZ(j), cellX(i + a), cellZ(j + b)); if (w === 1) m |= 1 << n; else if (w && n < 4) t |= 1 << n; } }); krok[j * NX + i] = m; krokT[j * NX + i] = t; } zakamarki(); }
// wolne kratki, z których żadna droga nie prowadzi do bazy (kieszenie między meblami): boty nie zaczynają w nich drogi ani do nich nie idą
const slepe = new Uint8Array(NX * NZ);
function zakamarki() {
  if (!cur || cur.graph || !cur.base) return; let s = freeCell(cur.base[0][0][0], cur.base[0][0][1]); if (s < 0) return; let F = null, wolne = 0; for (const v of grid) if (!v) wolne++; const sloik = cur.sloikCols && cur.sloikCols[0].on;
  // gdy słoik z motylami zostawił przy bazie tylko małą kieszeń, za główny obszar uznajemy ten po drugiej stronie albo na środku mapy
  for (const p of sloik ? [null, cur.base[1][0], [0, 0], [-20, 0], [20, 0]] : [null]) {
    if (p) s = freeCell(p[0], p[1]); if (s < 0) continue; const Q = [s]; F = new Uint8Array(NX * NZ); F[s] = 1;
    for (let n = 0; n < Q.length; n++) for (const e of [1, -1, NX, -NX]) { const q = Q[n], k = q + e; if (k < 0 || k >= NX * NZ || Math.abs(k % NX - q % NX) > 1 || F[k] || grid[k] || !(wolnyKrok(k, q) || maKrok(krokT, k, q))) continue; F[k] = 1; Q.push(k); }
    if (Q.length > wolne * .5) break;
  }
  if (F) for (let k = 0; k < NX * NZ; k++) slepe[k] = !grid[k] && !F[k] ? 1 : 0;
}
function buildKratki() { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = cellX(i), z = cellZ(j); grid[j * NX + i] = floorBlocked(x, z, .75) || (cur && cur.poza && cur.poza(x, z)) ? 1 : 0; wet[j * NX + i] = cur && cur.brod && depthAt(x, z) > .5 && !cur.suche(x, z) ? cur.brod : 1; } }
function freeCell(x, z) {
  const i0 = toI(x), j0 = toJ(z); let best = -1, bd = 1e9, slepa = -1, sd = 1e9;
  for (let R = 0; R < 8 && best < 0; R++)
    for (let j = Math.max(0, j0 - R); j <= Math.min(NZ - 1, j0 + R); j++) for (let i = Math.max(0, i0 - R); i <= Math.min(NX - 1, i0 + R); i++) {
      if (grid[j * NX + i]) continue;
      const d = (cellX(i) - x) ** 2 + (cellZ(j) - z) ** 2; if (slepe[j * NX + i]) { if (d < sd) { sd = d; slepa = j * NX + i; } continue; } if (d < bd) { bd = d; best = j * NX + i; }
    }
  return best < 0 ? slepa : best;
}
function lineFree(ax, az, bx, bz, kara) {      // kara od 50 w górę oznacza strefę przeciwnika: tam skrótów nie ma
  const dry = wet[toJ(az) * NX + toI(ax)] === 1 && wet[toJ(bz) * NX + toI(bx)] === 1;
  if (cur.navY && przejscie(ax, az, bx, bz) !== 1) return false; const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / .8);
  for (let k = 1; k < n; k++) { const q = toJ(lerp(az, bz, k / n)) * NX + toI(lerp(ax, bx, k / n)); if (grid[q] || (pogK && pogK[q] > 1.25 * Math.max(pogK[toJ(az) * NX + toI(ax)], pogK[toJ(bz) * NX + toI(bx)])) || (dry && wet[q] > 1) || (kara && kara[q] >= 50)) return false; }
  return true;
}
const gS = new Float32Array(NX * NZ), from = new Int32Array(NX * NZ);
// kara: mnożnik kosztu każdej kratki (patrz Slady w mozg.js); dzięki niemu każdy bot ma własne ulubione drogi
function findPath(ax, az, bx, bz, kara) {
  const s = freeCell(ax, az), e = freeCell(bx, bz);
  if (s < 0 || e < 0) return [];
  gS.fill(1e9); from.fill(-1); gS[s] = 0;
  const heap = [[0, s]], ei = e % NX, ej = (e / NX) | 0;
  const push = n => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= n[0]) break; heap[i] = heap[p]; i = p; } heap[i] = n; };
  const pop = () => {
    const top = heap[0], n = heap.pop(); if (!heap.length) return top;
    let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= n[0]) break; heap[i] = heap[c]; i = c; }
    heap[i] = n; return top;
  };
  let best = s, bh = 1e9;
  while (heap.length) {
    const [f, k] = pop(), i = k % NX, j = (k / NX) | 0, h = Math.hypot(i - ei, j - ej);
    if (f > gS[k] + h + 1e-3) continue;
    if (h < bh) { bh = h; best = k; }
    if (k === e) break;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue;
      const q = b * NX + a; if (grid[q]) continue;
      if (di && dj && (grid[j * NX + a] || grid[b * NX + i])) continue; const trud = cur.navY && !wolnyKrok(k, q); if (trud && !maKrok(krokT, k, q)) continue;
      const g = gS[k] + (di && dj ? 1.414 : 1) * wet[q] * (pogK ? pogK[q] : 1) * (kara ? kara[q] : 1) + (trud ? 5 : 0);
      if (g < gS[q] - 1e-4) { gS[q] = g; from[q] = k; push([g + Math.hypot(a - ei, b - ej), q]); }
    }
  }
  const raw = []; for (let k = best; k >= 0; k = from[k]) raw.push({ x: cellX(k % NX), z: cellZ((k / NX) | 0) });
  raw.reverse();
  const out = [raw[0]]; let i = 0;
  while (i < raw.length - 1) { let k = Math.min(raw.length - 1, i + (kara ? 6 : 14)); while (k > i + 1 && !lineFree(raw[i].x, raw[i].z, raw[k].x, raw[k].z, kara)) k--; out.push(raw[k]); i = k; }
  return out;
}
