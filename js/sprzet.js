// Sprzęt dodatkowy: zasłona dymna (klawisz G) i tarcze do znalezienia na mapie.

const SPRZET = {
  dym: { rzadki: 1.5, ile: 2, odnowa: 18, czas: 8, r: 4.4, granaty: 12, deszcz: 72 },   // ładunki, co ile sekund wraca jeden, jak długo wisi, promień, ile chmur naraz z granatów i z deszczu dymu
  tarcza: { sila: 200, blisko: 1.6, daleko: .6, zasieg: 25 },   // zużycie = siła sieci razy mnożnik zależny od odległości rzucającego
};
const ZWIAZANY = { min: 3, ochrona: 5, tempo: .25, zasieg: 2.8, bot: [7, 11] };   // po ilu sekundach można uwolnić, ochrona potem, prędkość, zasięg klawisza E, kiedy bot uwalnia się sam

const Sprzet = {
  clouds: [], o: null,
  // Dym ma dwie warstwy: pełne jądro, przez które nic nie prześwituje, i miękkie, postrzępione kłęby, które je całe przykrywają.
  // Kanał alfa powyżej 1 mówi grafice, żeby nie dorysowywała w dymie cieni zakamarków. Obie cieniowane są tak samo, od środka całej chmury, więc nie widać, gdzie kończy się jedna, a zaczyna druga.
  // Blisko żołnierzyka dym rzednie i jest półprzezroczysty, a pełne jądro zaczyna się dopiero `rzadki` metrów od niego (tyle samo widzą w dymie boty).
  build() {
    const D = SPRZET.dym, ile = D.granaty + D.deszcz, K = this.klebow = 16; this.klab = [];
    for (let k = 0; k < K; k++) { const a = k * 2.4, r = Math.sqrt((k + .5) / K) * 3.15; this.klab.push([Math.cos(a) * r, .85 + (k * .37 % 1) * 2.7 * (1 - r / 5.5), Math.sin(a) * r, 1.75 + k % 3 * .25]); }
    for (let i = 0; i < ile; i++) this.clouds.push({ t: 0, czas: 1, k: 0, p: V3(), tint: '#ffffff', deszcz: i >= D.granaty });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(V3(), 1e5);
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(ile * K * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(ile * K * 4), 4); this.A.setUsage(THREE.DynamicDrawUsage); this.B.setUsage(THREE.DynamicDrawUsage); this.C = new THREE.InstancedBufferAttribute(new Float32Array(ile * K * 3), 3); this.C.setUsage(THREE.DynamicDrawUsage); g.setAttribute('chmura', this.C); g.setAttribute('kula', this.A); g.setAttribute('barwa', this.B); g.instanceCount = 0;
    const uniforms = { uSzum: Graf.jednostki.uSzum, uG: { value: 0 }, uP: { value: V3() }, uPion: { value: V3(0, 1, 0) }, uRz: { value: SPRZET.dym.rzadki }, uS: { value: V3(0, 1, 0) }, uJ: { value: 1 }, uF: { value: new THREE.Vector2(5e3, 1e4) }, uFK: { value: new THREE.Color() }, uT: { value: 0 } };
    const mat = (miekki, extra) => new THREE.ShaderMaterial({ uniforms, defines: miekki ? { MIEKKI: 1 } : {}, ...extra,
      vertexShader: `attribute vec4 kula, barwa; attribute vec3 chmura; varying vec2 vU, vP; varying vec3 vC, vK, vO; varying float vR, vN; uniform float uG; uniform vec3 uP;
        void main() { vec4 v = viewMatrix * vec4(kula.xyz, 1.); vC = v.xyz; vK = barwa.rgb; vN = barwa.a; vO = (viewMatrix * vec4(chmura, 1.)).xyz; vU = position.xy;
          #ifdef MIEKKI
          vR = kula.w * 1.65;
          #else
          vR = kula.w * .72;
          #endif
          v.xy += vU * vR; vP = vec2(projectionMatrix[2][2], projectionMatrix[3][2]); gl_Position = projectionMatrix * v;
          #ifdef MIEKKI
          float z = min(vC.z + kula.w * .95 * (uG > 0. ? smoothstep(1.5, 5., distance(vC, uP)) : 1.), -.12); gl_Position.z = (vP.x * z + vP.y) / -z * gl_Position.w;
          #endif
          if (vC.z - vR > -.05) gl_Position = vec4(0., 0., 9., 1.); }`,
      fragmentShader: `uniform sampler2D uSzum; uniform float uG, uJ, uT, uRz; uniform vec3 uS, uFK, uP, uPion; uniform vec2 uF; varying vec2 vU, vP; varying vec3 vC, vK, vO; varying float vR, vN;
        void main() { float d = length(vU); if (d > 1.) discard; vec2 q = vU * .17 + vN * vec2(.37, .71); vec4 a = texture2D(uSzum, q + uT * .005), b = texture2D(uSzum, q * 2.3 - uT * .008); float n = a.r * .6 + b.a * .4, h = sqrt(max(0., 1. - d * d)), z = vC.z + h * vR, alfa = 2.;
          #ifdef MIEKKI
          alfa = smoothstep(1., .42, d + (n - .5) * .8) * smoothstep(1., .75, d) * .94; if (uG > 0.) { vec3 X = vec3(vC.xy + vU * vR, vC.z); float D = distance(X, uP), k = smoothstep(-.6, uRz + .9, D); alfa *= mix(smoothstep(-.9, .5, dot(X - vO, uPion)), 1., smoothstep(5., 9., D)) * k * mix(.13, 1., smoothstep(-.5, 1.1, -vC.z - uG)) * smoothstep(.4, 1.8, -vC.z); } if (alfa < .01) discard;
          #else
          if (uG > 0.) { vec2 e = (vC.xy + vU * vR) * (uG + 1.) / -vC.z - uP.xy; float g = uG + .3 + (uRz - .3) * exp(-dot(e, e) * .06); if (-(vC.z - h * vR) < g) discard; z = min(z, -g); } z = min(z, -.12);
          #endif
          vec3 N = normalize(normalize(vec3(vC.xy + vU * vR, vC.z + h * vR * .6) - vO) + vec3(vU, h) * .55); vec2 w = (vC.xy + vU * vR - vO.xy) * .045 + vN * .02; float m = texture2D(uSzum, w + uT * .003).r * .6 + texture2D(uSzum, w * 2.6 - uT * .006).a * .4, l = dot(N, uS) * .42 + N.y * .1 + .5 + (m - .5) * 1.1; if (uG > 0.) l = mix(.72 + (m - .5) * .5, l, smoothstep(uG + .6, uG + 3.5, -z));
          vec3 c = vK * mix(vec3(.56, .6, .7), vec3(1.), smoothstep(.0, .95, l)) * uJ; c = mix(c, uFK, smoothstep(uF.x, uF.y, -z)); gl_FragColor = vec4(c, alfa);
          #include <colorspace_fragment>
          #ifndef MIEKKI
          gl_FragDepthEXT = clamp((vP.x * z + vP.y) / -z * .5 + .5, 0., 1.);
          #endif
        }` });
    this.m = mat(false, { extensions: { fragDepth: true } }); this.o = new THREE.Mesh(g, this.m); this.o2 = new THREE.Mesh(g, mat(true, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor })); this.o2.renderOrder = 4;
    for (const o of [this.o, this.o2]) { o.frustumCulled = false; o.visible = false; scene.add(o); }
  },
  // w „Gorącym Posterunku” są dwa dymy na cały mecz: nie wracają z czasem ani po powrocie do gry
  get naMecz() { return Tryb.modul === Posterunek; },
  puff(s) {      // zwraca true, gdy udało się puścić dym
    if (!(s.smoke >= 1) || s.smokeCd > 0 || !s.alive && Tryb.taktyka) return false; s.smoke--; s.smokeCd = .6; return this.chmura(s.p, s.team ? '#fff1e2' : '#ecffe8');
  },
  // czas: jak długo wisi; bez niego to zwykła zasłona dymna
  chmura(p, kolor, czas) { let q = null; for (const c of this.clouds) if (c.deszcz === !!czas && (!q || c.t < q.t)) q = c; q.t = q.czas = czas || SPRZET.dym.czas; q.k = 0; q.zanik = czas ? 5 : 1.2; q.p.copy(p); q.tint = kolor; Snd.smoke(p); return true; },
  clear() { for (const q of this.clouds) q.t = q.k = 0; if (this.o) this.o.visible = this.o2.visible = false; },
  // jak głęboko w chmurze jest punkt: 0 na brzegu, 1 w środku, poniżej 0 na zewnątrz
  wChmurze(q, x, y, z) { const R = SPRZET.dym.r * .92 * q.k; return R < .5 ? -1 : 1 - Math.sqrt((x - q.p.x) ** 2 + ((y - q.p.y - 1.6) * 1.35) ** 2 + (z - q.p.z) ** 2) / R; },
  // czy dym zasłania odcinek a-b; tak samo dla botów i dla gracza. Z bardzo bliska widać mimo dymu
  hides(a, b) {
    for (const q of this.clouds) { if (q.t <= 0 || q.k < .3) continue; const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = x * x + y * y + z * z; if (L < 4) return false; const cy = q.p.y + 1.6, k = clamp(((q.p.x - a.x) * x + (cy - a.y) * y + (q.p.z - a.z) * z) / L, 0, 1); if (this.wChmurze(q, a.x + x * k, a.y + y * k, a.z + z * k) > .06) return true; } return false;
  },
  step(dt, time, soldiers) {
    for (const s of soldiers) { s.smokeCd = Math.max(0, (s.smokeCd || 0) - dt); if (s.smoke < SPRZET.dym.ile && !this.naMecz) s.smoke = Math.min(SPRZET.dym.ile, s.smoke + dt / SPRZET.dym.odnowa); }
    for (const q of this.clouds) if (q.t > 0) { q.t -= dt; q.k = q.t <= 0 ? 0 : Math.min(1, (q.czas - q.t) * 2.6, .25 + .75 * q.t / q.zanik); }
  },
  // przed narysowaniem klatki: ustawia kłęby i sprawdza, czy oglądany żołnierzyk stoi w dymie
  rysuj(dt, ciemno) {
    const A = this.A.array, B = this.B.array, C = this.C.array, u = this.m.uniforms, gra = Akcje.h.wGrze(), camDist = Akcje.h.kamera(), s = Akcje.h.oglada(), t = performance.now() / 1000 % 1000; let n = 0, w = 0;
    for (const q of this.clouds) { if (q.t <= 0) continue; _c.set(q.tint); this.klab.forEach((p, i) => { const k = n * 4; A[k] = q.p.x + p[0] * q.k; A[k + 1] = q.p.y + p[1] * (.4 + .6 * q.k) + Math.sin(t * .8 + i + q.p.x) * .1; A[k + 2] = q.p.z + p[2] * q.k; A[k + 3] = p[3] * q.k; B[k] = _c.r; B[k + 1] = _c.g; B[k + 2] = _c.b; B[k + 3] = i * .13 + q.p.x; C[n * 3] = q.p.x; C[n * 3 + 1] = q.p.y + .9; C[n * 3 + 2] = q.p.z; n++; }); if (gra) { const g = clamp(this.wChmurze(q, s.p.x, s.p.y + 1.5, s.p.z) * 5, 0, 1); if (g > w) { w = g; Pogoda.kolorDymu = q.tint; } } }
    Pogoda.wDymie = gra ? lerp(Pogoda.wDymie, w, Math.min(1, dt * 7)) : 0; Pogoda.kamera = camDist; this.o.visible = this.o2.visible = n > 0 || !!Akcje.cieple; this.o.geometry.instanceCount = n || 1; if (!this.o.visible) return;
    this.A.needsUpdate = this.B.needsUpdate = this.C.needsUpdate = true; u.uG.value = gra ? Math.max(.01, camDist) : 0; u.uP.value.set(s.p.x, s.p.y + 1.1, s.p.z).applyMatrix4(World.cam.matrixWorldInverse); u.uPion.value.set(0, 1, 0).transformDirection(World.cam.matrixWorldInverse); u.uS.value.copy(SUN).transformDirection(World.cam.matrixWorldInverse); u.uJ.value = lerp(1, .24, night) * (1 - ciemno * .8); u.uT.value = t; const f = scene.fog; u.uF.value.set(f.near, f.far); u.uFK.value.copy(f.color);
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
