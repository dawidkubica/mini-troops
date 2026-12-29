// Drony ratunkowe: podnoszą znokautowanego żołnierzyka i odwożą go na miejsce startu.

const DRON = { przylot: 1.6, chwyt: .35, predkosc: 30, lot: [1.7, 3.2], odlot: 1.3 };   // sekundy, prędkość w jednostkach na sekundę, najkrótszy i najdłuższy lot

const Dron = {
  UP: V3(0, 1, 0), last: 0,
  // na jednego żołnierzyka przypada jeden dron, widoczny tylko podczas akcji
  build(team) {
    const t = TEAMS[team], g = new THREE.Group(), q = new Merge();
    q.add(rbox(.95, .34, .8, .15), '#fffaf0', xf(0, 0, 0)); q.add(rbox(.99, .12, .84, .06), t.body, xf(0, -.02, 0)); q.add(G.sph, t.light, xf(0, .16, .02, 0, 0, 0, .3, .17, .3));
    for (const s of [-1, 1]) { q.add(G.sphL, '#20242f', xf(s * .17, .03, -.4, 0, 0, 0, .09, .11, .05)); q.add(G.sphL, '#ffffff', xf(s * .17 + .03, .07, -.44, 0, 0, 0, .03)); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { q.add(limb([x * .3, .02, z * .28], [x * .82, .12, z * .72], .065), t.dark); q.add(G.cyl, '#39405a', xf(x * .82, .17, z * .72, 0, 0, 0, .1, .16, .1)); }
    for (const x of [-1, 1]) { q.add(limb([x * .25, -.12, 0], [x * .3, -.5, 0], .035), '#39405a'); q.add(limb([x * .3, -.5, 0], [x * .16, -.66, 0], .05), '#ffd23f'); }
    g.add(q.mesh(M.plastic));
    const rot = []; for (const x of [-1, 1]) for (const z of [-1, 1]) { const r = new THREE.Mesh(this.blade = this.blade || new THREE.BoxGeometry(.92, .02, .1), this.bm = this.bm || new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8 })); r.position.set(x * .82, .27, z * .72); g.add(r); rot.push(r); }
    g.scale.setScalar(1.15); g.visible = false; scene.add(g); return { g, rot, on: false };
  },
  // najbliższe miejsce z wolnym niebem: spod stołu czy z namiotu dron wylatuje bokiem
  exit(p) {
    const o = V3(p.x, p.y + .9, p.z), free = (x, z) => !rayWorld(V3(x, o.y, z), this.UP, 26).col; if (free(p.x, p.z)) return [p.x, p.z];
    for (let r = 1.5; r < 12; r += 1.5) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = V3(Math.cos(a), 0, Math.sin(a)); if (free(p.x + d.x * r, p.z + d.z * r) && !rayWorld(o, d, r).col) return [p.x + d.x * r, p.z + d.z * r]; }
    return [p.x, p.z];
  },
  // punkt zaczepu na plecach leżącego albo niesionego żołnierzyka
  grip(s, out) { const l = s.coc ? 0 : s.lie, c = Math.cos(l), n = Math.sin(l), y = 1.2 * c - .4 * n, z = s.coc ? 0 : 1.2 * n + .4 * c, r = s.m.ry; return out.set(s.p.x + z * Math.sin(r), s.p.y + y + .98, s.p.z + z * Math.cos(r)); },
  start(s) {
    s.ko = { t: 0, faza: 'lezy', from: null, path: null, T: 0 }; s.lie = 0; s.carried = 0; s.back = DRON.przylot + DRON.chwyt + 2.5; s.dron.on = false; s.dron.g.visible = false;
  },
  stop(s) { s.ko = null; s.lie = 0; s.carried = 0; if (s.dron) { s.dron.on = false; s.dron.g.visible = false; } },
  curve(pts) { return new THREE.CatmullRomCurve3(pts.filter((p, i) => !i || p.distanceTo(pts[i - 1]) > .3), false, 'centripetal'); },
  // jeden krok akcji; zwraca true, gdy żołnierzyk stoi już na miejscu startu
  step(s, dt, pickSpot) {
    const k = s.ko, D = s.dron; k.t += dt; s.back = Math.max(0, s.back - dt);
    if (k.faza === 'lezy') {
      s.lie = -Math.PI / 2 * Math.min(1, s.fall) ** 2;
      if (!k.from && k.t > .55) { const [x, z] = this.exit(s.p), y = s.p.y; k.from = this.curve([V3(x + rnd(-14, 14), y + 24, z + rnd(-14, 14)), V3(x, y + 9, z), V3(x, y + 3.2, z), this.grip(s, V3())]); k.a = V3().copy(s.p); D.on = true; D.g.visible = true; D.away = 0; D.g.rotation.y = s.m.ry; }
      if (k.from) { const u = clamp((k.t - .55) / (DRON.przylot - .55), 0, 1); k.from.getPointAt(1 - (1 - u) ** 2, D.g.position); D.g.position.x += (s.p.x - k.a.x) * u; D.g.position.y += (s.p.y - k.a.y) * u; D.g.position.z += (s.p.z - k.a.z) * u; }
      if (k.t >= DRON.przylot + DRON.chwyt) {
        const q = pickSpot(s), A = V3().copy(s.p), B = V3(q.x, q.y, q.z), [ax, az] = this.exit(A), [bx, bz] = this.exit(B), d = V3(bx - ax, 0, bz - az), L = d.length(); let h = Math.max(A.y, B.y) + 7;
        if (L > 1) { d.multiplyScalar(1 / L); for (let i = 0; i < 6 && rayWorld(V3(ax, h, az), d, L).col; i++) h += 4; }
        k.path = this.curve([A, V3(ax, A.y + 2, az), V3(lerp(ax, bx, .12), h, lerp(az, bz, .12)), V3(lerp(ax, bx, .88), h, lerp(az, bz, .88)), V3(bx, B.y + 2, bz), B]); k.T = clamp(k.path.getLength() / DRON.predkosc, ...DRON.lot); k.t = 0; k.faza = 'leci'; k.B = B; s.back = k.T; s.v.set(0, 0, 0); s.ground = null; Snd.grab(s.p);
      }
      return false;
    }
    const u = Math.min(1, k.t / k.T), e = u * u * (3 - 2 * u), x = s.p.x, z = s.p.z; k.path.getPointAt(e, s.p); s.carried = Math.min(1, u * 8, (1 - u) * 6);
    s.lie = u < .75 ? lerp(-Math.PI / 2, -.75, Math.min(1, u * 6)) + Math.sin(k.t * 5) * .07 * s.carried : lerp(-.75, 0, Math.min(1, (u - .75) / .22));
    const vx = (s.p.x - x) / dt, vz = (s.p.z - z) / dt; if (vx * vx + vz * vz > 9) { const r = Math.atan2(-vx, -vz) - s.m.ry; s.m.ry += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 5); }
    this.grip(s, D.g.position); D.g.rotation.y = s.m.ry; D.tilt = clamp(Math.hypot(vx, vz) * .012, 0, .4);
    if (u < 1) return false; s.p.copy(k.B); return true;
  },
  // po odstawieniu dron macha i odlatuje w górę
  leave(s) { s.ko = null; s.lie = 0; s.carried = 0; s.dron.away = DRON.odlot; },
  animate(soldiers, dt, time, ear) {
    for (const s of soldiers) {
      const D = s.dron; if (!D.on) continue; if (D.away > 0) { D.away -= dt; const k = 1 - D.away / DRON.odlot; D.g.position.y += dt * (3 + k * 26); D.g.rotation.y += dt * 3; D.tilt = 0; if (D.away <= 0) { D.on = false; D.g.visible = false; continue; } }
      D.rot.forEach((r, i) => { r.rotation.y = time * (i % 2 ? 47 : -47) + i; }); D.g.rotation.x = -(D.tilt || 0); D.g.rotation.z = Math.sin(time * 6 + s.i) * .05;
      D.hum = (D.hum || 0) - dt; if (D.hum <= 0) { D.hum = .13; if (Math.hypot(D.g.position.x - ear.x, D.g.position.y - ear.y, D.g.position.z - ear.z) < 32) Snd.drone(D.g.position); }
    }
  },
};
