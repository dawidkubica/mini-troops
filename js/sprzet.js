// Sprzęt dodatkowy: zasłona dymna (klawisz G) i tarcze do znalezienia na mapie.

const SPRZET = {
  dym: { ile: 2, odnowa: 18, czas: 8, r: 4.4 },   // ładunki, co ile sekund wraca jeden, jak długo wisi, promień
  tarcza: { sila: 200, blisko: 1.6, daleko: .6, zasieg: 25 },   // zużycie = siła sieci razy mnożnik zależny od odległości rzucającego
};
const ZWIAZANY = { min: 3, ochrona: 5, tempo: .25, zasieg: 2.8, bot: [7, 11] };   // po ilu sekundach można uwolnić, ochrona potem, prędkość, zasięg klawisza E, kiedy bot uwalnia się sam

const Sprzet = {
  clouds: [],
  build() {
    const t = tex(128, 128, c => { const q = c.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.6, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); });
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group(), m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }), parts = [];
      for (let k = 0; k < 20; k++) { const a = k * 2.4, r = Math.sqrt(k / 20) * 3.3, s = new THREE.Sprite(m); s.position.set(Math.cos(a) * r, .8 + (k * .37 % 1) * 2.6 * (1 - r / 5), Math.sin(a) * r); s.scale.setScalar(3 + k % 4 * .45); g.add(s); parts.push({ s, x: s.position.x, y: s.position.y, z: s.position.z }); }
      g.visible = false; scene.add(g); this.clouds.push({ g, m, parts, t: 0, p: V3() });
    }
  },
  puff(s) {      // zwraca true, gdy udało się puścić dym
    if (!(s.smoke >= 1) || s.smokeCd > 0 || !s.alive && Tryb.taktyka) return false; s.smoke--; s.smokeCd = .6; const q = this.clouds.reduce((a, b) => b.t < a.t ? b : a); return this.chmura(s.p, s.team ? '#fff1e2' : '#ecffe8', q);
  },
  chmura(p, kolor, q = this.clouds.reduce((a, b) => b.t < a.t ? b : a)) { q.t = SPRZET.dym.czas; q.p.copy(p); q.g.position.copy(p); q.g.visible = true; q.tint = kolor; Snd.smoke(p); return true; },
  clear() { for (const q of this.clouds) { q.t = 0; q.g.visible = false; } },
  // czy dym zasłania odcinek a-b; z bardzo bliska widać mimo dymu
  hides(a, b) {
    for (const q of this.clouds) { if (q.t < .5 || SPRZET.dym.czas - q.t < .25) continue; const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = x * x + y * y + z * z; if (L < 9) continue; const cy = q.p.y + 1.6, k = clamp(((q.p.x - a.x) * x + (cy - a.y) * y + (q.p.z - a.z) * z) / L, 0, 1), dx = a.x + x * k - q.p.x, dy = (a.y + y * k - cy) * 1.4, dz = a.z + z * k - q.p.z; if (dx * dx + dy * dy + dz * dz < (SPRZET.dym.r * .8) ** 2) return true; } return false;
  },
  step(dt, time, soldiers) {
    for (const s of soldiers) { s.smokeCd = Math.max(0, (s.smokeCd || 0) - dt); if (s.smoke < SPRZET.dym.ile) s.smoke = Math.min(SPRZET.dym.ile, s.smoke + dt / SPRZET.dym.odnowa); }
    for (const q of this.clouds) { if (q.t <= 0) continue; q.t -= dt; if (q.t <= 0) { q.g.visible = false; continue; } const age = SPRZET.dym.czas - q.t, k = Math.min(1, age * 3), o = Math.min(1, q.t / 1.2); q.m.opacity = .93 * o; q.m.color.set(q.tint).multiplyScalar(lerp(1, .3, night) * (1 - Akcje.ciemno * .8)); q.parts.forEach((p, i) => p.s.position.set(p.x * k, p.y * k + Math.sin(time * .9 + i) * .18, p.z * k)); }
  },

  // ---------- tarcze na mapie ----------
  shieldModel(x, y, z) {
    const m = new Merge(), s = new THREE.Shape(); s.moveTo(0, -.8); s.bezierCurveTo(.75, -.35, .72, .2, .68, .62); s.quadraticCurveTo(.3, .6, 0, .82); s.quadraticCurveTo(-.3, .6, -.68, .62); s.bezierCurveTo(-.72, .2, -.75, -.35, 0, -.8);
    const e = (k, d, c, o) => m.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 10 }), c, xf(0, 0, o, 0, 0, 0, k, k, 1)); e(1, .16, '#ffffff', -.08); e(.8, .26, '#35a7e8', -.13); for (const q of [-1, 1]) m.add(G.sph, '#ffd23f', xf(0, .06, q * .2, 0, 0, 0, .22, .22, .08));
    const o = m.mesh(mat({ vertexColors: true, roughness: .2, emissive: '#1c6cb0', emissiveIntensity: .45 }, .9)); o.position.set(x, y + 1, z); root.add(o); return { type: 'tarcza', x, y, z, m: o, off: 0 };
  },
  // rzadka znajdźka w trybie „Do ostatniego”: mały dron, który daje jedno wezwanie
  dronModel() {
    const q = new Merge(); q.add(rbox(.8, .34, .66, .14), '#fffaf0', xf(0, 0, 0)); q.add(rbox(.84, .12, .7, .06), '#8f6bff', xf(0, -.02, 0)); q.add(G.sph, '#ffd23f', xf(0, .18, 0, 0, 0, 0, .24, .16, .24)); for (const x of [-1, 1]) for (const z of [-1, 1]) { q.add(limb([x * .26, .02, z * .22], [x * .66, .14, z * .56], .06), '#5a3fc0'); q.add(G.cyl, '#ffffff', xf(x * .66, .22, z * .56, 0, 0, 0, .34, .035, .34)); } for (const s of [-1, 1]) q.add(G.sphL, '#20242f', xf(s * .16, .04, -.34, 0, 0, 0, .08, .1, .05));
    const o = q.mesh(mat({ vertexColors: true, roughness: .2, emissive: '#5a3fc0', emissiveIntensity: .35 }, .9)); o.scale.setScalar(1.15); o.visible = false; root.add(o); return { type: 'dron', x: 0, y: 0, z: 0, m: o, off: 1e9 };
  },
  place() {      // raz na mapę: dostępne miejsca z dala od siebie i od innych znajdziek
    if (cur.tarcze) return; cur.tarcze = true; let P = [];
    if (cur.graph) P = [[-9, -34, 13], [9, 34, 13], [5.4, -3.6, 18]];
    else {
      const S = Tryb.spots(), K = []; for (let k = 0; k < NX * NZ; k++) { const x = cellX(k % NX), z = cellZ((k / NX) | 0); if (grid[k] || Math.abs(x) > 38 || Math.abs(z) > 30 || depthAt(x, z) > 0 || floorBlocked(x, z, 1.2)) continue; if (powerups.some(p => Math.hypot(p.x - x, p.z - z) < 7) || S.base.some(b => Math.hypot(b[0] - x, b[1] - z) < 12) || S.oven.some(b => Math.hypot(b[0] - x, b[1] - z) < 7)) continue; const p = findPath(S.base[0][0], S.base[0][1], x, z), e = p[p.length - 1]; if (e && Math.hypot(e.x - x, e.z - z) < .5) K.push([x, z, groundY(x, z)]); }
      K.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1])); if (K.length) P.push(K[0]); while (P.length < 4 && K.length) P.push(K.reduce((a, b) => { const f = q => Math.min(...P.map(p => Math.hypot(p[0] - q[0], p[1] - q[1]))); return f(b) > f(a) ? b : a; }));
    }
    for (const [x, z, y] of P) powerups.push(this.shieldModel(x, y, z)); powerups.push(this.dronModel());
  },
  // ile tarczy zabiera trafienie: mocna sieć z bliska dużo, słaba z daleka mało
  wear(d, dist) { const t = SPRZET.tarcza; return d * lerp(t.blisko, t.daleko, clamp(dist / t.zasieg, 0, 1)); },
};
