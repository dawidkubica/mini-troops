// Niebo i słońce: rozpraszanie światła w powietrzu (Rayleigh i Mie) połączone z barwami każdej mapy.
// W trakcie meczu słońce powoli schodzi od południa ku popołudniu, a cienie i barwa światła idą za nim.
const Niebo = {
  // wysokość słońca w stopniach na początku i na końcu meczu
  gora: 55, dol: 27,
  // metnosc - ile pyłu w powietrzu, moc - ile fizycznego nieba w obrazie mapy (reszta to jej własne barwy)
  MAPY: { wulkan: { metnosc: 4, moc: .36 }, osiedle: { metnosc: 1.6, moc: .4 }, malpi: { metnosc: 1.5, moc: .4 }, jezioro: { metnosc: 1.8, moc: .4 }, basn: { metnosc: 3.2, moc: .2 } },
  ziemia: new THREE.Color('#fff0cf'), barwa: new THREE.Color('#fff0cf'), postep: 0, kat: -1, env: {}, S0: null,
  U: { uSlonce: { value: new THREE.Vector3(0, 1, 0) }, uMet: { value: 2 }, uMoc: { value: .5 }, uNoc: { value: 0 }, uSila: { value: 1 } },

  // zamienia zwykłą kopułę nieba na kopułę z rozpraszaniem; stary materiał zostaje dla niskiej jakości
  przygotuj(map) {
    const s = World.sky, o = this.MAPY[map.id]; if (!s || !o || map.wnetrze) return; const stary = s.material, kolor = { value: new THREE.Color(1, 1, 1) };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...this.U, tMapa: { value: stary.map }, uKolor: kolor },
      vertexShader: 'varying vec3 vP; varying vec2 vU; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vP; varying vec2 vU; uniform sampler2D tMapa; uniform vec3 uKolor, uSlonce; uniform float uMet, uMoc, uNoc, uSila;
        const vec3 BR = vec3(5.8e-6, 13.5e-6, 33.1e-6); const float HR = 8400., HM = 1250.;
        float masa(float y) { float z = degrees(acos(clamp(y, 0., 1.))); return 1. / (max(y, 0.) + .15 * pow(max(.1, 93.885 - z), -1.253)); }
        float los(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5); }
        void main() { vec3 d = normalize(vP - cameraPosition), S = normalize(uSlonce); float mu = dot(d, S), y = max(d.y, 0.);
          vec3 bM = vec3(uMet * 7.5e-6), tR = BR * HR, tM = bM * HM; float am = masa(y);
          vec3 F = exp(-(tR + tM) * am), sl = exp(-(tR + tM) * masa(S.y));
          float fR = .0597 * (1. + mu * mu), g = .76, fM = .0796 * (1. - g * g) / pow(max(1e-3, 1. + g * g - 2. * g * mu), 1.5);
          vec3 L = (tR * fR + tM * fM) / (tR + tM) * (1. - F) * sl * 24.;                                     // światło rozproszone w stronę oka
          L += sl * F * smoothstep(.99955, .9998, mu) * 9. * uSila;                                             // tarcza słońca
          L += sl * pow(max(mu, 0.), 220.) * .5 * uSila;                                                         // blask wokół tarczy
          L = max(vec3(0.), mix(vec3(dot(L, vec3(.2126, .7152, .0722))), L, 1.35)); vec3 baza = texture2D(tMapa, vU).rgb * 1.22, c = mix(baza, L, uMoc * smoothstep(-.02, .1, d.y)) + sl * pow(max(mu, 0.), 9.) * .13 * uSila;
          c *= uKolor; vec3 q = floor(d * 190.); float gw = step(.9975, los(q)) * smoothstep(.08, .4, d.y); c += vec3(.75, .85, 1.) * gw * uNoc * .9;
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }` });
    m.color = kolor.value; map.nieba = [stary, m]; s.material = m;
  },
  // barwa słońca po przejściu przez powietrze na danej wysokości
  swiatlo(s, met) { const m = 1 / (s + .15 * Math.pow(93.885 - THREE.MathUtils.radToDeg(Math.acos(s)), -1.253)), f = b => Math.exp(-(b * 8400 + met * 7.5e-6 * 1250) * m), r = f(5.8e-6), g = f(13.5e-6), b = f(33.1e-6), k = Math.max(r, g, b); return [r / k, g / k, b / k]; },
  // ustawia słońce; stopien - ile stopni nad widnokręgiem
  ustaw(stopien) {
    if (!this.S0) this.S0 = SUN.clone(); const az = Math.atan2(this.S0.z, this.S0.x), e = THREE.MathUtils.degToRad(stopien); this.kat = stopien; SUN.set(Math.cos(e) * Math.cos(az), Math.sin(e), Math.cos(e) * Math.sin(az)); sR.crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(); sU.crossVectors(SUN, sR); this.U.uSlonce.value.copy(SUN);
    const o = this.MAPY[cur.id], [r, g, b] = this.swiatlo(SUN.y, o ? o.metnosc : 2); this.barwa.copy(this.ziemia); if (o && this.czynne()) { this.barwa.r *= lerp(1, r, .55); this.barwa.g *= lerp(1, g, .55); this.barwa.b *= lerp(1, b, .55); this.U.uMet.value = o.metnosc; this.U.uMoc.value = o.moc; }
  },
  czynne() { return !!Graf.q.niebo && !!cur.nieba; },
  // postep: 0 - początek meczu, 1 - koniec. Słońce przesuwa się małymi krokami, żeby cienie nie migotały.
  krok(postep) {
    const k = this.czynne() ? this.gora + (this.dol - this.gora) * clamp(postep, 0, 1) : this.gora; if (Math.abs(k - this.kat) < .3 && this.mapa === cur) return;
    const nowa = this.mapa !== cur; this.mapa = cur; this.ustaw(k); if (cur.nieba) World.sky.material = cur.nieba[+this.czynne()]; applyNight(night); if (nowa || Math.abs(k - (this.katEnv ?? 99)) > 7) this.odbij();
  },
  odswiez() { this.mapa = null; this.krok(this.postep); },
  // otoczenie do odbić na plastiku: małe studio z tłem w barwach nieba. Liczone tylko po zmianie mapy albo gdy słońce wyraźnie się przesunie.
  odbij() {
    if (!this.R) return; this.katEnv = this.kat; const czyn = this.czynne(), k = czyn ? cur.id : 'studio'; if (k === 'studio' && this.env.studio) { scene.environment = this.env.studio.texture; return; }
    const s = this.studio; let kop = null; if (czyn) { kop = new THREE.Mesh(this.kula = this.kula || new THREE.SphereGeometry(40, 24, 16), cur.nieba[1]); kop.scale.setScalar(1); s.add(kop); this.U.uSila.value = .15; } const w = this.P.fromScene(s, .03, .1, 60); this.U.uSila.value = 1; if (kop) s.remove(kop);
    if (k !== 'studio') { if (this.env.mapa) this.env.mapa.dispose(); this.env.mapa = w; } else this.env.studio = w; scene.environment = w.texture;
  },
  start(renderer, studio) { this.R = renderer; this.studio = studio; this.P = new THREE.PMREMGenerator(renderer); this.odbij2 = 1; },
};
