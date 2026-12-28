// Sieci zamiast laserów: wyrzutnie, lot sieci, oplątywanie i kokony złapanych żołnierzyków.
// Złapany żołnierzyk zostaje na mapie owinięty siecią, uśmiechnięty i z kokardą, a do gry rusza nowy.

const CORD = '#fffaf0', netTint = t => t ? '#ffb35c' : '#7be36b', netGlow = t => t ? '#ffb066' : '#7be36b';

// ---------- wyrzutnie: kolorowe trąbki i bębenki, wylot w stronę -Z ----------
function netGun(id, t) {
  const g = new Merge(), w = SIECI.find(w => w.id === id), C = w.color, D = '#39405a', L = '#fffaf0', B = (w, h, d, c, x, y, z) => g.add(rbox(w, h, d, .035), c, xf(x, y, z));
  const T = (r, l, c, y, z) => g.add(G.cyl, c, xf(0, y, z, Math.PI / 2, 0, 0, r, l, r)), horn = (r, l, z) => { g.add(new THREE.CylinderGeometry(r * .45, r, l, 18, 1, true), C, xf(0, .06, z - l / 2, Math.PI / 2, 0, 0)); g.add(new THREE.CylinderGeometry(r, r * .45, l, 18, 1, true).scale(-1, 1, 1).rotateX(Math.PI), L, xf(0, .06, z - l / 2, Math.PI / 2, 0, 0, .94, 1, .94)); g.add(new THREE.TorusGeometry(r, .03, 8, 20), L, xf(0, .06, z - l)); };
  const yarn = (x, y, z, r, c) => { g.add(G.sphL, c, xf(x, y, z, 0, 0, 0, r)); for (const a of [0, 1.05, 2.1]) g.add(new THREE.TorusGeometry(r, r * .16, 5, 14), L, xf(x, y, z, a, a * .7, 0)); };
  B(.1, .22, .11, D, 0, -.1, .08); let tip;
  if (id === 'lasso') { B(.12, .14, .34, C, 0, .05, -.05); horn(.13, .2, -.2); g.add(new THREE.TorusGeometry(.13, .028, 6, 18), '#e8c48a', xf(.09, .02, -.02, 0, Math.PI / 2, 0)); tip = -.42; }
  else if (id === 'klebki') { B(.13, .15, .42, C, 0, .05, -.08); T(.065, .26, L, .06, -.4); T(.08, .05, C, .06, -.53); yarn(0, .27, -.1, .15, '#ff8fc2'); B(.08, .1, .2, D, 0, .02, .24); tip = -.58; }
  else if (id === 'odbijanka') { B(.14, .18, .56, C, 0, .04, -.1); horn(.15, .24, -.38); for (const [i, c] of ['#ff5a5f', '#ffd23f', '#5fd068'].entries()) g.add(G.sphL, c, xf(0, .2, -.26 + i * .15, 0, 0, 0, .075)); B(.1, .16, .26, D, 0, 0, .3); tip = -.64; }
  else if (id === 'strzala') { B(.12, .15, .7, C, 0, .03, -.1); B(.1, .18, .3, D, 0, -.02, .36); T(.05, .8, L, .06, -.84); g.add(G.cone, '#ffd23f', xf(0, .06, -1.3, -Math.PI / 2, 0, 0, .1, .2, .1)); T(.075, .4, D, .22, -.1); T(.09, .07, C, .22, -.32); tip = -1.4; }
  else if (id === 'sieciomiot') { B(.2, .24, .6, C, 0, .04, -.08); horn(.2, .34, -.4); yarn(0, .32, -.12, .2, '#ff5a5f'); yarn(0, -.2, -.2, .15, '#35a7e8'); for (const q of [-.13, .13]) T(.05, .5, L, .05, -.4).add(G.cyl, L, xf(q, .05, -.4, Math.PI / 2, 0, 0, .04, .5, .04)); B(.14, .2, .32, D, 0, 0, .36); tip = -.8; }
  else { B(.18, .2, .46, C, 0, .04, -.02); horn(.3, .4, -.24); g.add(G.cyl, D, xf(0, -.12, -.1, 0, 0, Math.PI / 2, .14, .2, .14)); g.add(G.cyl, '#ffd23f', xf(0, -.12, -.1, 0, 0, Math.PI / 2, .07, .22, .07)); B(.12, .16, .26, D, 0, 0, .32); tip = -.66; }
  return { mesh: g.mesh(M.plastic), tip };
}

const Siec = {
  fly: [], coc: [], geo: null, hook: null, MAX: 12,

  build(hook) {
    this.hook = hook; const ringT = (r, w = .035) => new THREE.TorusGeometry(r, w, 4, 20);
    // kształty sieci: płaskie patrzą wzdłuż +Z
    const web = (tint, rings, spokes, dome, wt) => { const m = new Merge(), z = r => -r * r * dome; for (const r of rings) m.add(ringT(r), CORD, xf(0, 0, z(r))); for (let i = 0; i < spokes; i++) { const a = i / spokes * 6.283, x = Math.cos(a), y = Math.sin(a); m.add(limb([0, 0, 0], [x * .55, y * .55, z(.55)], .03), CORD); m.add(limb([x * .55, y * .55, z(.55)], [x, y, z(1)], .03), CORD); if (wt) m.add(G.sphL, tint, xf(x, y, z(1), 0, 0, 0, .09)); } return m; };
    const make = { lasso: k => { const m = web(k, [.5], 6, .2, false); m.add(new THREE.TorusGeometry(1, .075, 8, 24), k, xf(0, 0, -.2)); m.add(limb([0, -1, -.2], [0, -1.2, -1.6], .05), k); return m; },
      klebki: k => { const m = new Merge(); m.add(G.sphL, k, xf(0, 0, 0, 0, 0, 0, .8)); for (const a of [0, 1.05, 2.1]) m.add(new THREE.TorusGeometry(.82, .13, 5, 16), CORD, xf(0, 0, 0, a, a * .7, 0)); return m; },
      odbijanka: k => { const m = new Merge(); for (let i = 0; i < 4; i++) m.add(new THREE.TorusGeometry(1, .07, 5, 22), i % 2 ? CORD : k, xf(0, 0, 0, 0, i * Math.PI / 4, 0)); for (const y of [-.6, 0, .6]) m.add(new THREE.TorusGeometry(Math.sqrt(1 - y * y), .06, 5, 22), CORD, xf(0, y, 0, Math.PI / 2)); m.add(G.sphL, '#ffd23f', xf(0, 0, 0, 0, 0, 0, .4)); return m; },
      strzala: k => { const m = new Merge(); m.add(G.cone, '#ffd23f', xf(0, 0, .9, Math.PI / 2, 0, 0, .35, .7, .35)); m.add(limb([0, 0, .7], [0, 0, -1.6], .14), k); for (let i = 0; i < 6; i++) { const a = i * 1.047; m.add(limb([Math.cos(a) * .2, Math.sin(a) * .2, .4], [Math.cos(a) * .75, Math.sin(a) * .75, -1.8], .06), CORD); } m.add(ringT(.72, .06), CORD, xf(0, 0, -1.7)); return m; },
      sieciomiot: k => web(k, [.4, .75, 1], 8, .25, true),
      wielka: k => web(k, [.25, .5, .75, 1], 10, .3, true) };
    this.mat = mat({ vertexColors: true, roughness: .6, emissive: '#ffffff', emissiveIntensity: .12, side: THREE.DoubleSide }); this.geo = {};
    for (const id in make) this.geo[id] = [0, 1].map(t => make[id](netTint(t)).mesh(this.mat).geometry);
    for (let i = 0; i < 110; i++) { const m = new THREE.Mesh(this.geo.lasso[0], this.mat); m.visible = false; m.frustumCulled = false; scene.add(m); this.fly.push({ m, on: false, p: V3(), v: V3(), off: V3(), hit: [] }); }
    // kokony: cały żołnierzyk w jednej siatce trójkątów, rysowany instancjami
    this.inst = [0, 1].map(t => { const q = new THREE.InstancedMesh(this.cocoon(t), M.plastic, this.MAX); q.count = 0; q.castShadow = q.receiveShadow = true; q.frustumCulled = false; scene.add(q); return q; });
  },
  // obrys postaci z rękami przy ciele: promień sieci na wysokości y
  outline: y => .27 + .17 * Math.sin(clamp((y + .1) / 1.6, 0, 1) * Math.PI) + (y > .8 && y < 1.3 ? .05 : 0),
  strands(m, tint, turns = 3) {
    for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const pts = []; for (let k = 0; k <= 26; k++) { const y = .06 + k / 26 * 1.34, r = this.outline(y), a = i * 1.2566 + d * k / 26 * turns; pts.push(V3(Math.cos(a) * r, y, Math.sin(a) * r * .74)); } m.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, .024, 5), i === 0 ? tint : CORD); }
    for (const y of [.1, .55, 1, 1.38]) m.add(new THREE.TorusGeometry(this.outline(y) + .01, .035, 6, 26), tint, xf(0, y, 0, Math.PI / 2, 0, 0, 1, .74, 1)); return m;
  },
  cocoon(t) {
    const c = TEAMS[t].body, d = TEAMS[t].dark, l = TEAMS[t].light, m = new Merge(), bow = t ? '#ffd23f' : '#ff6fb5';
    for (const s of [-1, 1]) { m.add(limb([s * .13, .1, 0], [s * .15, .86, 0], .13, .16), c); m.add(rbox(.24, .2, .38, .08), d, xf(s * .14, .1, -.05)); m.add(limb([s * .34, 1.36, 0], [s * .33, .86, -.04], .12, .09), c); m.add(G.sphL, l, xf(s * .32, .82, -.05, 0, 0, 0, .1)); }
    m.add(rbox(.56, .24, .36, .1), d, xf(0, .88, 0)); m.add(rbox(.6, .58, .42, .15), c, xf(0, 1.2, 0)); m.add(G.cyl, c, xf(0, 1.54, 0, 0, 0, 0, .1, .14, .1));
    // głowa z uśmiechem i rumieńcami
    m.add(G.sph, c, xf(0, 1.72, 0, 0, 0, 0, .215, .23, .215)); m.add(G.sphL, l, xf(0, 1.71, -.215, 0, 0, 0, .045)); for (const s of [-1, 1]) { m.add(G.sphL, '#20242f', xf(s * .085, 1.77, -.19, 0, 0, 0, .034, .045, .03)); m.add(G.sphL, '#ffffff', xf(s * .085 + .012, 1.785, -.217, 0, 0, 0, .012)); m.add(G.sphL, '#ff9cb0', xf(s * .14, 1.68, -.16, 0, 0, 0, .035, .025, .025)); }
    m.add(new THREE.TorusGeometry(.075, .014, 5, 14, 2.4), '#20242f', xf(0, 1.68, -.2, .15, 0, Math.PI + .37)); m.add(new THREE.SphereGeometry(.3, 24, 12, 0, 6.2832, 0, 1.65), d, xf(0, 1.8, .03, .2, 0, 0, 1, .98, 1.06));
    this.strands(m, netTint(t)); for (const s of [-1, 1]) m.add(G.sph, bow, xf(s * .16, 1.12, -.38, 0, 0, s * .4, .16, .1, .06)); m.add(G.sphL, '#ffffff', xf(0, 1.12, -.4, 0, 0, 0, .06)); for (const s of [-1, 1]) m.add(limb([0, 1.1, -.38], [s * .13, .88, -.4], .035, .045), bow);
    return m.mesh(M.plastic).geometry;
  },
  // sznurki na oplątywanym żołnierzyku; im bardziej oplątany, tym więcej ich widać
  wraps(g, t) { const m = this.strands(new Merge(), netTint(t), 2.4).mesh(M.plastic); m.visible = false; m.scale.set(1.12, 1, 1.12); g.add(m); m.userData.n = m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; return m; },

  // ---------- naprowadzanie ----------
  pomoc: 'auto',
  sila() { const N = NAPROWADZANIE, p = N[this.pomoc === 'auto' ? this.hook.dotyk() ? 'mocne' : 'srednie' : this.pomoc], m = N.poziom[this.hook.poziom()] || 1; return p ? { kat: p.kat * m * Akcje.moc, skret: p.skret * m * Akcje.moc } : Akcje.moc > 1 ? { kat: .25, skret: .1 } : p; },
  // najbliższy celownikowi widoczny przeciwnik; o: skąd, d: kierunek
  cel(o, d, w, team, kat, max = w.max) {
    max = Math.min(max, Akcje.widok);
    let best = null, bk = kat * (w.scope ? .35 : 1); for (const e of this.hook.soldiers) {
      if (!e.alive || e.team === team || e.safe > 0) continue; const x = e.p.x - o.x, y = e.p.y + .9 - o.y, z = e.p.z - o.z, D = Math.hypot(x, y, z); if (D > max || D < .3) continue;
      const k = Math.max(0, Math.acos(clamp((x * d.x + y * d.y + z * d.z) / D, -1, 1)) - Math.atan(.45 / D)); if (k < bk && canSee(o, V3(e.p.x, e.p.y + 1, e.p.z))) { bk = k; best = e; }
    }
    return best && { e: best, k: bk };
  },
  // sieć skręca tam, gdzie przeciwnik będzie, gdy do niego doleci; skręt jest ograniczony, więc da się uciec w bok
  skrec(q, dt) {
    const w = q.w, sp = q.v.length() || 1, d = _v.copy(q.v).multiplyScalar(1 / sp); q.szuk -= dt;
    if (q.cel && (!q.cel.alive || q.cel.safe > 0 || q.hit.includes(q.cel) || (q.cel.p.x - q.p.x) * d.x + (q.cel.p.y + .9 - q.p.y) * d.y + (q.cel.p.z - q.p.z) * d.z < 0 || Sprzet.hides(q.p, q.cel.p))) q.cel = null;
    if (!q.cel && q.szuk <= 0) { q.szuk = .08; const c = this.cel(q.p, d.clone(), w, q.team, q.pom.kat, Math.min(16, w.max * 1.1 - q.d)); if (c && !q.hit.includes(c.e)) q.cel = c.e; }
    const e = q.cel; if (!e) return; const D = Math.hypot(e.p.x - q.p.x, e.p.y + .9 - q.p.y, e.p.z - q.p.z), t = D / w.speed;
    _a.set(e.p.x + e.v.x * t * .9 - q.p.x, e.p.y + (e.crouch || e.roll > 0 ? .5 : .95) + .5 * w.grav * t * t - q.p.y, e.p.z + e.v.z * t * .9 - q.p.z).normalize(); const a = Math.acos(clamp(_a.dot(_v.copy(q.v).multiplyScalar(1 / sp)), -1, 1)); if (a < .001) return;
    const k = Math.min(1, q.pom.skret * (w.scope ? .3 : 1) * sp * dt / a); q.v.multiplyScalar(1 / sp).lerp(_a, k).normalize().multiplyScalar(sp);
  },

  // ---------- rzut ----------
  toss(s, w, o, aim, mz, sp) {
    const D = clamp(o.distanceTo(aim), 1.5, w.max), d = V3().subVectors(aim, o).normalize(), a = rnd(6.283), r = Math.sqrt(Math.random()) * sp, q = this.fly.find(q => !q.on) || this.fly[0];
    const u = V3(-d.z, 0, d.x).normalize(), v = V3().crossVectors(u, d); d.addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r).normalize();
    Object.assign(q, { on: true, s, w, t: 0, d: 0, n: w.bounce || 0, life: 0, trap: 0, end: 0, team: s.team, spin: rnd(6), cel: null, szuk: 0, pom: this.hook.gracz(s) ? this.sila() : Akcje.moc > 1 ? { kat: .2, skret: .06 } : null }); q.hit.length = 0; if (q.pom) { const c = this.cel(o, V3().subVectors(aim, o).normalize(), w, s.team, q.pom.kat); q.cel = c && c.e; } q.p.copy(o); q.off.subVectors(mz, o); q.v.copy(d).multiplyScalar(w.speed); q.v.y += .5 * w.grav * D / w.speed;
    q.m.geometry = this.geo[w.id][s.team]; q.m.visible = true; q.m.scale.setScalar(.15);
  },
  normal(c, p) {      // w którą stronę odbija powierzchnia
    if (!c || (c.floor && World.terrain)) return V3(groundY(p.x - .4, p.z) - groundY(p.x + .4, p.z), .8, groundY(p.x, p.z - .4) - groundY(p.x, p.z + .4)).normalize();
    const x = p.x - c.x, y = p.y - c.y, z = p.z - c.z; if (c.t === 'sph') return V3(x, y, z).normalize(); if (c.t === 'ramp') return V3(0, 1, 0).transformDirection(c.m);
    if (Math.abs(y) > c.hy - .02) return V3(0, Math.sign(y), 0); if (c.t === 'cyl') return V3(x, 0, z).normalize();
    const lx = x * c.c - z * c.s, lz = x * c.s + z * c.c; return c.hx - Math.abs(lx) < c.hz - Math.abs(lz) ? V3(Math.sign(lx) * c.c, 0, -Math.sign(lx) * c.s) : V3(Math.sign(lz) * c.s, 0, Math.sign(lz) * c.c);
  },
  touch(q, a, b, r) {      // pierwszy przeciwnik na odcinku a-b
    const ab = _a.subVectors(b, a), L = ab.lengthSq() || 1e-6; let best = null, bt = 2;
    for (const e of this.hook.soldiers) { if (!e.alive || e.team === q.team || q.hit.includes(e) || e.p.y < -1.6) continue; const h = e.crouch || e.roll > 0 ? .5 : .85, k = clamp(((e.p.x - a.x) * ab.x + (e.p.y + h - a.y) * ab.y + (e.p.z - a.z) * ab.z) / L, 0, 1), x = a.x + ab.x * k - e.p.x, y = Math.max(0, Math.abs(a.y + ab.y * k - e.p.y - h) - h * .8), z = a.z + ab.z * k - e.p.z; if (x * x + y * y + z * z < (r + .42) ** 2 && k < bt) { bt = k; best = e; } }
    return best && { e: best, k: bt };
  },
  step(dt, time) {
    const H = this.hook, prev = _b;
    for (const q of this.fly) {
      if (!q.on) continue; const w = q.w, m = q.m; q.t += dt;
      if (q.end > 0) { q.end -= dt; m.scale.multiplyScalar(1 - dt * 5); if (q.end <= 0) { q.on = false; m.visible = false; } continue; }
      if (q.trap > 0) {      // duża sieć leży na podłodze i czeka
        q.trap -= dt; m.position.y = q.p.y + .1 + Math.sin(time * 5) * .03; for (const e of H.soldiers) if (e.alive && e.team !== q.team && Math.hypot(e.p.x - q.p.x, e.p.z - q.p.z) < 1.9 && Math.abs(e.p.y - q.p.y) < 1) { q.trap = 0; q.end = .25; if (H.damage(e, 45, q.s, false, V3(e.p.x, e.p.y + .5, e.p.z)) && e.alive) e.slowT = 2.5; break; } if (q.trap <= 0 && !q.end) q.end = .3; continue;
      }
      if (q.pom) this.skrec(q, dt);
      if (w.homing && !(q.pom && q.cel)) {      // lasso samo lekko skręca za najbliższym przeciwnikiem
        let best = null, bd = 12; for (const e of H.soldiers) { if (!e.alive || e.team === q.team) continue; _v.set(e.p.x - q.p.x, e.p.y + 1 - q.p.y, e.p.z - q.p.z); const d = _v.length(); if (d < bd && _v.dot(q.v) / d / w.speed > .8 && !Sprzet.hides(q.p, e.p)) { bd = d; best = e; } }
        if (best) { _v.set(best.p.x - q.p.x, best.p.y + 1 - q.p.y, best.p.z - q.p.z).normalize().multiplyScalar(w.speed); q.v.lerp(_v, Math.min(1, dt * w.homing)); }
      }
      q.v.y -= w.grav * dt; prev.copy(q.p); const from = prev.clone(), sp = q.v.length(), len = sp * dt, dir = q.v.clone().multiplyScalar(1 / (sp || 1)), r = w.r + (w.grow ? Math.min(w.grow, q.d / w.max * w.grow * 1.6) : 0);
      const c = rayWorld(from, dir, len), bar = Ratunek.bariera(from, dir, c.t); if (bar < c.t) { c.t = bar; c.col = null; Ratunek.pac(from.clone().addScaledVector(dir, bar)); } const to = from.clone().addScaledVector(dir, c.t), h = this.touch(q, from, to, r); q.d += c.t; let stop = bar <= c.t;
      if (h) {
        const at = from.clone().lerp(to, h.k); q.hit.push(h.e); const got = H.damage(h.e, w.dmg, q.s, false, at); if (got && h.e.alive && w.slow) h.e.slowT = Math.max(h.e.slowT || 0, w.slow);
        if (w.many) q.p.copy(at); else { q.on = false; m.visible = false; continue; }
        if (q.hit.length >= w.many) { q.on = false; m.visible = false; } continue;
      }
      q.p.copy(to);
      if (c.col) {
        H.hitThing(c.col, dir, to, q.s, w); const n = this.normal(c.col, to); if (n.dot(dir) > 0) n.negate();
        if (q.n > 0) { q.n--; q.v.addScaledVector(n, -2 * q.v.dot(n)).multiplyScalar(.86); q.p.addScaledVector(n, .08); Snd.boing2(to); }
        else if (w.trap && n.y > .7 && !c.col.net && depthAt(to.x, to.z) < .1 && !(World.lava && World.lava(to.x, to.z) < 1.1)) { q.trap = w.trap; q.off.set(0, 0, 0); m.position.copy(to); m.quaternion.setFromUnitVectors(_v.set(0, 0, 1), n); m.scale.setScalar(1.8); continue; }
        else stop = true;
      } else if (q.d > w.max * 1.15) stop = true;
      q.off.multiplyScalar(Math.exp(-dt * 14)); m.position.copy(q.p).add(q.off); const vis = Math.min(1, .25 + q.t * 6) * (r * 1.25 + .12);
      if (w.id === 'klebki' || w.id === 'odbijanka') { m.rotation.x += dt * 13; m.rotation.y += dt * 9; } else { _q.setFromUnitVectors(_v.set(0, 0, 1), dir); m.quaternion.copy(_q); m.rotateZ(q.spin += dt * (w.id === 'strzala' ? 14 : 5)); }
      m.scale.setScalar(vis); if (w.id === 'strzala') { m.scale.setScalar(.32); beam(from, to, netGlow(q.team), .03); }
      if (stop) q.end = .3;
    }
    this.stepCocoons(dt, time);
  },

  // ---------- kokony ----------
  // kokon należy do żołnierzyka: idzie za nim, aż ktoś go uwolni
  wrap(e) { this.coc = this.coc.filter(c => c.s !== e); const c = { s: e, p: V3().copy(e.p), yaw: e.yaw, team: e.team, t: 0, ph: rnd(6), near: 0, go: 0 }; this.coc.push(c); return c; },
  unwrap(e) { this.coc = this.coc.filter(c => c.s !== e); },
  clear() { this.coc.length = 0; for (const q of this.fly) { q.on = false; q.m.visible = false; } this.draw(0); },
  stepCocoons(dt, time) {
    for (const c of this.coc) {
      const s = c.s; c.t += dt; c.p.copy(s.p); if (s.swim) c.p.y += .35; c.yaw = s.yaw; const v = s.ground ? Math.min(1, Math.hypot(s.v.x, s.v.z) / 1.6) : 0; c.go = lerp(c.go, v, Math.min(1, dt * 8)); c.st = (c.st || 0) + dt * 9 * c.go;
      c.near = 0; for (const o of this.hook.soldiers) if (o.alive && Math.abs(o.p.y - c.p.y) < 1.5) { const d = Math.hypot(o.p.x - c.p.x, o.p.z - c.p.z); if (d < 1.3) { c.near = 1.3 - d; c.nx = c.p.x - o.p.x; c.nz = c.p.z - o.p.z; } }
    }
    this.draw(time);
  },
  draw(time) {      // kokon się kołysze i podskakuje, a gdy ktoś przechodzi obok, uprzejmie się odchyla
    const n = [0, 0]; for (const c of this.coc) { const k = Math.max(0, 1 - c.t / 1.2), w = Math.sin(c.t * 16) * .22 * k + Math.sin(time * 1.6 + c.ph) * .05 + Math.sin(c.st || 0) * .16 * c.go, hop = Math.abs(Math.cos(c.st || 0)) * .16 * c.go; c.lean = lerp(c.lean || 0, c.near, .15);
      _q.setFromEuler(_e.set(Math.sin(time * 1.1 + c.ph) * .04, c.yaw, w, 'YXZ')); _e.order = 'XYZ'; if (c.lean > .02) { const l = Math.hypot(c.nx, c.nz) || 1; _q.premultiply(new THREE.Quaternion().setFromAxisAngle(_v.set(c.nz / l, 0, -c.nx / l), c.lean * .7)); }
      if (c.s.lezy) c.p.copy(c.s.p); if (c.s.niosacy) _q.setFromEuler(_e.set(-Math.PI / 2, c.s.yaw, Math.sin(time * 5) * .06, 'YXZ')), _e.order = 'XYZ';
      const sq = 1 + Math.sin(c.t * 18) * .16 * k; _mx.compose(_a.set(c.p.x, c.p.y + hop, c.p.z), _q, _b.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq))); this.inst[c.team].setMatrixAt(n[c.team]++, _mx); }
    this.inst.forEach((q, t) => { q.count = n[t]; q.instanceMatrix.needsUpdate = true; });
  },
};
