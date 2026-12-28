// Cząstki liczone na karcie graficznej: iskry, kurz, krople i smugi.
// Procesor zapisuje tylko chwilę startu, prędkość i barwę. Cały ruch, opadanie i odbicie od podłogi wynika z czasu.
const Czastki = {
  N: 3000, i: 0, t0: performance.now(),
  // rodzaje: 0 iskra (świeci, spada, odbija się), 1 kurz (puchnie i zwalnia), 2 kropla (spada)
  start() {
    const N = this.N, g = new THREE.BufferGeometry(), A = this.A = { position: 3, ruch: 3, zycie: 4, barwa: 4 }; for (const k in A) { const a = new THREE.BufferAttribute(new Float32Array(N * A[k]), A[k]); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); A[k] = a; }
    this.A.zycie.array.fill(-99); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: { value: 0 }, uP: { value: 700 }, uJ: { value: 1 }, uK: { value: 1 } },
      vertexShader: `attribute vec3 ruch; attribute vec4 zycie; attribute vec4 barwa; uniform float uT, uP, uJ, uK; varying vec4 vK; varying float vR;
        void main() { float t = uT - zycie.x, L = zycie.y, k = t / L, r = zycie.z; if (t < 0. || k > 1. || L <= 0.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
          vec3 p = position; float s = zycie.w, a = 1.;
          if (r > .5 && r < 1.5) { p += ruch * (1. - exp(-3. * t)) / 3.; p.y += t * .35; s *= 1. + k * 2.6; a = smoothstep(0., .12, k) * (1. - k) * .42; }
          else { float G = r < .5 ? 15. : 19., f = barwa.w, D = ruch.y * ruch.y + 2. * G * max(0., p.y - f), u = (ruch.y + sqrt(D)) / G;      // u: kiedy dotknie podłogi
            if (t < u) p += ruch * t - vec3(0., .5 * G * t * t, 0.); else { float w = t - u, v = r < .5 ? .42 * sqrt(D) : 0.; p.xz += ruch.xz * (u + w * (r < .5 ? .5 : 0.)); p.y = f + max(0., v * w - .5 * G * w * w); if (r > 1.5) a = max(0., 1. - w * 9.); } a *= 1. - k * k; s *= 1. - k * .5; }
          vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = min(90., uP * s / max(.3, -v.z)); a *= smoothstep(.3, 1.2, -v.z);
          vK = vec4(barwa.rgb * (r < .5 ? uJ : uK), a); vR = r; }`,
      fragmentShader: 'varying vec4 vK; varying float vR; void main() { float d = length(gl_PointCoord - .5) * 2., m = vR < .5 ? smoothstep(1., .25, d) : vR < 1.5 ? pow(max(0., 1. - d), 1.4) * 1.5 : smoothstep(1., .7, d); float a = clamp(vK.a * m, 0., 1.); gl_FragColor = vec4(vK.rgb * a, vR < .5 ? a * .25 : a);\n#include <colorspace_fragment>\n}' });
    this.o = new THREE.Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 3; scene.add(this.o);
  },
  get czas() { return (performance.now() - this.t0) / 1000; },
  dodaj(p, n, rodzaj, kolory, o) {
    if (!this.o || !Graf.q.czastki) return; const A = this.A, ile = Math.max(1, Math.round(n * Graf.q.czastki)), t = this.czas, f = o.podloga ?? (World.terrain ? groundY(p.x, p.z) : 0) + .03, od = this.i;
    for (let q = 0; q < ile; q++) { const i = this.i; this.i = (i + 1) % this.N; const s = o.rozrzut || 0, v = o.v; A.position.setXYZ(i, p.x + rnd(-s, s), p.y + rnd(-s, s) * .5, p.z + rnd(-s, s)); A.ruch.setXYZ(i, rnd(-v, v) + (o.x || 0), rnd(o.y0 ?? -v * .4, o.y1 ?? v), rnd(-v, v) + (o.z || 0)); A.zycie.setXYZW(i, t, o.t * rnd(.6, 1.2), rodzaj, o.r * rnd(.6, 1.3)); _c.set(pick(kolory)); A.barwa.setXYZW(i, _c.r, _c.g, _c.b, Math.min(f, p.y)); }
    // na kartę leci tylko zmieniony kawałek
    for (const k in A) { const a = A[k], s = a.itemSize; if (od + ile <= this.N) a.addUpdateRange(od * s, ile * s); else { a.addUpdateRange(od * s, (this.N - od) * s); a.addUpdateRange(0, this.i * s); } a.needsUpdate = true; }
  },
  iskry(p, kolor, n = 10) { this.dodaj(p, n, 0, [kolor, '#ffffff', '#ffe27a'], { v: 5, t: .55, r: .07 }); },
  kurz(p, n = 5, x = 0, z = 0) { const m = World.terrain && !cur.wnetrze; this.dodaj(p, n, 1, m ? ['#d9cfae', '#e9e1c6', '#c9c79c'] : ['#ffffff', '#f3eadb', '#e8dcc8'], { v: 1.5, y0: .1, y1: .7, t: .75, r: .34, rozrzut: .2, x, z }); },
  krople(p, kolory, n = 10) { this.dodaj(p, n, 2, kolory, { v: 2.6, y0: 2, y1: 5.5, t: .9, r: .09, rozrzut: .2 }); },
  rysuj() { if (!this.o) return; const u = this.m.uniforms; this.o.visible = !!Graf.q.czastki; u.uT.value = this.czas; u.uP.value = Graf.piksel || 700; u.uJ.value = Graf.hdr(3.4); u.uK.value = lerp(.95, .25, Math.max(night, Akcje.ciemno)); },
};
