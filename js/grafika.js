// Grafika: poziomy jakości, faktury powierzchni, woda, trawa, kurz w powietrzu i obróbka gotowego obrazu.
// Wszystko liczy się na karcie graficznej, bez żadnych plików z obrazkami.
const Graf = (() => {
  // ---------- ustawienia ----------
  // skala - najwyższa gęstość pikseli   cienie - rozmiar mapy cieni (0 = brak)   detal - faktury   ao - cienie w zakamarkach
  // blask - poświata   trawa - ile kępek (1 = komplet)   zasieg - jak daleko widać trawę
  const PRESETY = {
    niska:   { skala: 1,    cienie: 1024, detal: 0, ao: 0, blask: 0, trawa: 0,   zasieg: 0,  pylki: 0 },
    srednia: { skala: 1.25, cienie: 2048, detal: 1, ao: 0, blask: 1, trawa: .25, zasieg: 34, pylki: 1 },
    wysoka:  { skala: 1.5,  cienie: 2048, detal: 1, ao: 1, blask: 1, trawa: .55, zasieg: 46, pylki: 1 },
    ultra:   { skala: 2,    cienie: 4096, detal: 1, ao: 2, blask: 1, trawa: 1,   zasieg: 64, pylki: 1 },
  };
  const KLUCZ = 'mini-troops-grafika', DRABINA = ['niska', 'srednia', 'wysoka', 'ultra'], coarse = matchMedia('(pointer: coarse)').matches;
  const u = { poziom: 'auto', ostrosc: 100, fps: false, wlasne: null };
  try { const o = JSON.parse(localStorage.getItem(KLUCZ) || '{}'); if (PRESETY[o.poziom] || o.poziom === 'auto' || o.poziom === 'wlasne' && o.wlasne) u.poziom = o.poziom; if (o.ostrosc >= 50 && o.ostrosc <= 150) u.ostrosc = +o.ostrosc; u.fps = !!o.fps; if (o.wlasne) u.wlasne = { ...PRESETY.wysoka, ...o.wlasne }; } catch (e) {}
  const zapisz = () => { try { localStorage.setItem(KLUCZ, JSON.stringify(u)); } catch (e) {} };
  let autoP = coarse ? 'srednia' : 'wysoka', autoSkala = 1, q, R = null, gl2 = true;
  const wybierz = () => { q = { ...(u.poziom === 'wlasne' ? u.wlasne : PRESETY[u.poziom === 'auto' ? autoP : u.poziom]) }; q.fx = gl2 && !!(q.ao || q.blask || q.detal); };
  wybierz();

  // ---------- szum: R i A miękkie plamy, G drobne ziarno, B źdźbła ----------
  const N = 256;
  function szum() {
    let s = 1234; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, D = new Uint8Array(N * N * 4);
    const plamy = okt => { const A = new Float32Array(N * N); let sum = 0; okt.forEach((k, o) => { const g = Float32Array.from({ length: k * k }, r), w = .5 ** o; sum += w; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x / N * k, b = y / N * k, i = a | 0, j = b | 0, e = a - i, f = b - j, h = e * e * (3 - 2 * e), v = f * f * (3 - 2 * f), i1 = (i + 1) % k, j1 = (j + 1) % k; A[y * N + x] += w * ((g[j * k + i] * (1 - h) + g[j * k + i1] * h) * (1 - v) + (g[j1 * k + i] * (1 - h) + g[j1 * k + i1] * h) * v); } }); for (let i = 0; i < A.length; i++) A[i] /= sum; return A; };
    const a = plamy([8, 16, 32, 64]), b = plamy([6, 14, 30, 62]), z = plamy([64, 128, 128]), t = new Float32Array(N * N).fill(.3);
    for (let i = 0; i < 1500; i++) { const x = r() * N, y = r() * N, l = 9 + r() * 20, k = (r() - .5) * .9, c = .25 + r() * .75; for (let j = 0; j < l; j++) { const X = (x + k * j + N) & 255, Y = (y + j) & 255, v = c * (.45 + .55 * j / l); t[Y * N + X] = v; t[Y * N + ((X + 1) & 255)] = v * .9; } }
    const st = (v, k) => Math.max(0, Math.min(255, (.5 + (v - .5) * k) * 255));
    for (let i = 0; i < N * N; i++) { D[i * 4] = st(a[i], 1.9); D[i * 4 + 1] = st(z[i], 1.7); D[i * 4 + 2] = t[i] * 255; D[i * 4 + 3] = st(b[i], 1.9); }
    const T = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.anisotropy = 8; T.needsUpdate = true; return T;
  }
  const U = { uSzum: { value: szum() }, uCzas: { value: 0 }, uNiebo: { value: new THREE.Color('#cfeaff') }, uObrys: { value: 1 }, uDwor: { value: 1 }, uDrewno: { value: 1 }, uOko: { value: new THREE.Vector3() }, uZasieg: { value: 40 },
    uPlamy: { value: Array.from({ length: 16 }, () => new THREE.Vector3(0, 0, 0)) }, uIlePlam: { value: 0 } };      // kałuże i lawa z losowych akcji: trawa się pod nimi kładzie

  // ---------- faktury dokładane do zwykłych materiałów ----------
  const FAKTURY = { matte: 0, fuzzy: 1, plastic: 2, tex: 3, woda: 4, trawa: 5 }, dostrojone = [];
  const VERT = `
    vLP = transformed; vLN = objectNormal;
    #ifdef USE_INSTANCING
      vLP = (instanceMatrix * vec4(transformed, 1.)).xyz; vLN = mat3(instanceMatrix) * objectNormal;
    #endif
    vWP = (modelMatrix * vec4(vLP, 1.)).xyz;`;
  const WIATR = `
    { vec3 o = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float d = distance(o.xz, uOko.xz);
      transformed *= 1. - smoothstep(uZasieg * .7, uZasieg, d);
      for (int i = 0; i < 16; i++) { if (i >= uIlePlam) break; transformed.y *= max(.04, smoothstep(uPlamy[i].z * .8, uPlamy[i].z * 1.05, distance(o.xz, uPlamy[i].xy))); }
      float w = sin(uCzas * 1.7 + o.x * .35 + o.z * .22) * .5 + sin(uCzas * 3.1 + o.x * 1.3 - o.z * .9) * .22;
      transformed.x += w * position.y * position.y * .55; transformed.z += w * position.y * position.y * .3; }`;
  const FRAG_GLOWA = `
    varying vec3 vLP; varying vec3 vLN; varying vec3 vWP; uniform sampler2D uSzum; uniform float uCzas; uniform vec3 uNiebo; uniform float uObrys; uniform float uDwor; uniform float uDrewno; float gH = 0.; float gFuzz = 0.;
    vec4 tri(vec3 p, vec3 w) { return texture2D(uSzum, p.zy) * w.x + texture2D(uSzum, p.xz) * w.y + texture2D(uSzum, p.xy) * w.z; }`;
  const FRAG_KOLOR = {
    0: `{ vec3 n = normalize(vLN), w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; vec3 c = diffuseColor.rgb;
      vec4 a = tri(vLP * .085, w), b = tri(vLP * .42, w); float up = smoothstep(.45, .8, n.y);
      float krzywa = length(fwidth(n)) / max(1e-4, length(fwidth(vLP))), os = max(abs(n.x), max(abs(n.y), abs(n.z)));
      float zielen = smoothstep(.02, .16, c.g - max(c.r, c.b)) * uDwor * max(up, (1. - smoothstep(1., 2.2, krzywa)) * max(smoothstep(.04, .14, krzywa), smoothstep(.995, .96, os))), braz = smoothstep(.02, .1, c.r - c.g) * smoothstep(.02, .1, c.g - c.b) * (1. - smoothstep(.45, .7, c.g)) * uDrewno;
      float sloje = tri(vec3(vLP.x * .9, vLP.y * .09, vLP.z * .9), vec3(w.x, 0., w.z) / max(.001, w.x + w.z)).r * (1. - w.y) + texture2D(uSzum, vLP.xz * vec2(.07, .7)).r * w.y;
      float trawnik = texture2D(uSzum, vLP.xz * .19).b, liscie = b.r * .65 + tri(vLP * 1.1, w).a * .35;
      float zwykly = (a.r - .5) * .1 + (b.g - .5) * .09;
      c *= 1. + zwykly * (1. - max(zielen, braz));
      vec3 t = c * mix(vec3(.72, .8, .7), vec3(1.16, 1.12, .92), trawnik) * (1. + (a.r - .5) * .42);
      vec3 l = c * mix(vec3(.62, .72, .72), vec3(1.26, 1.2, .9), smoothstep(.2, .8, liscie));
      c = mix(c, mix(l, t, up), zielen); c = mix(c, c * (.8 + sloje * .42), braz);
      diffuseColor.rgb = c; gH = mix(mix(b.g * .012, sloje * .03, braz), mix(liscie * .26, trawnik * .06, up), zielen); }`,
    1: `{ vec3 n = normalize(vLN), w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; vec4 a = tri(vLP * .5, w), b = tri(vLP * 1.7, w);
      float s = b.g * .6 + a.b * .4; diffuseColor.rgb *= .86 + s * .3; gH = s * .05; gFuzz = 1.; }`,
    2: `{ vec3 n = normalize(vLN), w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; vec4 a = tri(vLP * .16, w); diffuseColor.rgb *= 1. + (a.r - .5) * .07; gH = tri(vLP * .7, w).g * .0014; }`,
    3: `{ vec4 a = texture2D(uSzum, vWP.xz * .05 + vWP.y * .043), b = texture2D(uSzum, (vWP.xz + vWP.y * vec2(.7, .3)) * .4); diffuseColor.rgb *= 1. + (a.r - .5) * .13 + (b.g - .5) * .07; gH = b.g * .0025 + dot(diffuseColor.rgb, vec3(.02)); }`,
    4: ``, 5: `{ vec4 a = texture2D(uSzum, vWP.xz * .085); diffuseColor.rgb *= 1. + (a.r - .5) * .42; }`,
  };
  const FRAG_NORMALNA = `
    { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
      vec3 gr = sign(det) * (dFdx(gH) * r1 + dFdy(gH) * r2); normal = normalize(max(abs(det), 1e-9) * normal - gr * .85); }`;
  const FRAG_WODA = `
    { vec2 p = vWP.xz; vec4 a = texture2D(uSzum, p * .045 + uCzas * vec2(.011, .017)), b = texture2D(uSzum, p * .13 - uCzas * vec2(.021, .013));
      vec2 f = (a.ra - .5) * .34 + (b.ra - .5) * .3; vec3 nw = normalize(vec3(f.x, 1., f.y)); normal = normalize((viewMatrix * vec4(nw, 0.)).xyz);
      float fr = pow(1. - max(0., dot(normal, normalize(vViewPosition))), 4.); diffuseColor.rgb = mix(diffuseColor.rgb * (.82 + a.r * .36), uNiebo, fr * .6); diffuseColor.a = mix(diffuseColor.a, 1., fr * .75); }`;
  const OBRYS = `{ float k = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.); outgoingLight += uNiebo * mix(diffuseColor.rgb, vec3(1.), .25) * (pow(k, 3.5) * .3 + gFuzz * pow(k, 2.) * .22) * uObrys; }\n#include <opaque_fragment>`;

  function stroj(m, rodzaj) {
    const k = FAKTURY[rodzaj]; if (!dostrojone.includes(m)) dostrojone.push(m);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); if (!q.detal && k < 5) return;
      s.vertexShader = 'varying vec3 vLP; varying vec3 vLN; varying vec3 vWP; uniform float uCzas; uniform vec3 uOko; uniform float uZasieg; uniform vec3 uPlamy[16]; uniform int uIlePlam;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + (k === 5 ? WIATR : '') + VERT);
      s.fragmentShader = FRAG_GLOWA + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_KOLOR[k])
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (k === 4 ? FRAG_WODA : k === 5 ? '' : FRAG_NORMALNA))
        .replace('#include <opaque_fragment>', k === 4 || k === 5 ? '#include <opaque_fragment>' : OBRYS);
    };
    m.customProgramCacheKey = () => 'mt' + k + (q.detal || k === 5 ? 1 : 0);
    return m;
  }
  // rozpoznaje materiał po jego opisie: woda to przezroczysta, gładka tekstura
  const rodzajOf = o => o.transparent ? (o.map && o.roughness <= .12 ? 'woda' : null) : o.map ? 'tex' : 'plastic';
  const stroje = (m, o) => { const r = rodzajOf(o); return r ? stroj(m, r) : m; };

  // rzeczy, które świecą: przy włączonej poświacie dostają jasność ponad biel
  const swiecace = [];
  const swieci = (m, k) => { swiecace.push({ m, k, c: m.color.clone() }); return m; };
  const hdr = k => q.fx && q.blask ? k : 1;

  // ---------- trawa i kwiaty ----------
  let kepka, kwiat, trawaM, kwiatM;
  function geometrie() {
    const p = [], n = [], c = [], id = [];
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + (i % 2) * .4, r = .04 + (i % 3) * .05, h = .26 + (i * 37 % 10) * .02, w = .032, X = Math.cos(a), Z = Math.sin(a), b = p.length / 3, L = .1 + (i % 3) * .05;
      for (const [y, s, l] of [[0, 1, 0], [.55, .8, .35], [1, 0, 1]]) for (const e of s ? [-1, 1] : [0]) { p.push(X * (r + L * l) - Z * w * s * e, y * h, Z * (r + L * l) + X * w * s * e); n.push(0, 1, 0); const v = .7 + y * .5; c.push(v, v, v * .92); }
      id.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); kepka = g;
    const f = new Merge(); f.add(new THREE.CylinderGeometry(.012, .016, .34, 4), '#4f9f3a', xf(0, .17, 0)); for (let i = 0; i < 5; i++) { const a = i * 1.2566; f.add(G.sphL, '#ffffff', xf(Math.cos(a) * .065, .35, Math.sin(a) * .065, 0, -a, 0, .055, .018, .04)); } f.add(G.sphL, '#ffd23f', xf(0, .36, 0, 0, 0, 0, .038)); kwiat = f.mesh(M.matte).geometry;
    trawaM = stroj(mat({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }, .5), 'trawa'); trawaM.shadowSide = THREE.FrontSide;
    kwiatM = stroj(mat({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }, .5), 'trawa');
  }
  const KW = 16;      // bok kwadratu, który włącza się i wyłącza razem
  function trawa(map) {      // wywoływane po zbudowaniu mapy, zanim ozdoby zostaną dołożone do sceny
    map.trawa = []; map.wnetrze = !World.terrain && !map.graph; if (!World.terrain) return; if (!kepka) geometrie();
    const ter = root.children.filter(m => m.isMesh && !m.isInstancedMesh && m.material === M.matte), S = .25, X0 = -66, Z0 = -58, NX = 528, NZ = 420, zajete = new Uint8Array(NX * NZ), at = World.terrain.at;
    const A = V3(), B = V3(), C = V3();
    // rzut z góry wszystkiego, co stoi albo leży na ziemi
    const rzut = (P, I, mx) => { const n = I ? I.length : P.length / 3; for (let i = 0; i < n; i += 3) { [A, B, C].forEach((v, k) => { const j = (I ? I[i + k] : i + k) * 3; v.set(P[j], P[j + 1], P[j + 2]); if (mx) v.applyMatrix4(mx); });
      const x0 = Math.min(A.x, B.x, C.x), x1 = Math.max(A.x, B.x, C.x), z0 = Math.min(A.z, B.z, C.z), z1 = Math.max(A.z, B.z, C.z); if (x1 < X0 || x0 > -X0 || z1 < Z0 || z0 > 47 || x1 - x0 > 420) continue; const gy = at((A.x + B.x + C.x) / 3, (A.z + B.z + C.z) / 3); const duzy = x1 - x0 > 3 || z1 - z0 > 3; if (!duzy && (Math.min(A.y, B.y, C.y) > gy + 1.1 || Math.max(A.y, B.y, C.y) < gy - .06)) continue;
      const D = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z); for (let j = Math.max(0, Math.floor((z0 - Z0) / S)); j <= Math.min(NZ - 1, Math.floor((z1 - Z0) / S)); j++) for (let k = Math.max(0, Math.floor((x0 - X0) / S)); k <= Math.min(NX - 1, Math.floor((x1 - X0) / S)); k++) { if (Math.abs(D) > .05) { const x = X0 + (k + .5) * S, z = Z0 + (j + .5) * S, a = ((B.z - C.z) * (x - C.x) + (C.x - B.x) * (z - C.z)) / D, b = ((C.z - A.z) * (x - C.x) + (A.x - C.x) * (z - C.z)) / D; if (a < -.15 || b < -.15 || a + b > 1.15) continue; if (duzy) { const y = a * A.y + b * B.y + (1 - a - b) * C.y, t = at(x, z); if (y > t + 1.1 || y < t - .06) continue; } } else if (duzy) continue; zajete[j * NX + k] = 1; } } };
    for (const k in deco) rzut(deco[k].p, deco[k].i); root.updateMatrixWorld(true);
    root.traverse(m => { if (!m.isMesh || m.isInstancedMesh || ter.includes(m) || m.material.side === THREE.BackSide) return; rzut(m.geometry.attributes.position.array, m.geometry.index && m.geometry.index.array, m.matrixWorld); });
    let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, kaf = new Map(), kw = [], h = new THREE.Color(), kol = ['#ffffff', '#ffe14d', '#ff8fc0', '#b69cff', '#ff7a6b'];
    for (const m of ter) { const P = m.geometry.attributes.position.array, K = m.geometry.attributes.color.array, I = m.geometry.index.array;
      for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (Math.abs(P[a]) > 65 || P[a + 2] > 47 || P[a + 2] < -57) continue; const pole = Math.abs((P[b] - P[a]) * (P[c + 2] - P[a + 2]) - (P[c] - P[a]) * (P[b + 2] - P[a + 2])) / 2; if (pole > 1) continue;
        let ile = pole * 7; ile = (ile | 0) + (r() < ile % 1 ? 1 : 0);
        for (let q1 = 0; q1 < ile; q1++) { let e = r(), f = r(); if (e + f > 1) { e = 1 - e; f = 1 - f; } const g = 1 - e - f, v = o => P[a + o] * g + P[b + o] * e + P[c + o] * f, z = o => K[a + o] * g + K[b + o] * e + K[c + o] * f, x = v(0), y = v(1), w = v(2), cr = z(0), cg = z(1), cb = z(2);
          if (cg - Math.max(cr, cb) < .09) continue; const u1 = Math.floor((x - X0) / S), v1 = Math.floor((w - Z0) / S); if (u1 < 0 || v1 < 0 || u1 >= NX || v1 >= NZ || zajete[v1 * NX + u1]) continue;
          if (r() < .012) { kw.push([xf(x, y - .02, w, 0, r() * 6, 0, .8 + r() * .7), kol[(Math.sin(x * .11) + Math.cos(w * .13) + r() + 2) * 1.2 | 0] || '#fff']); continue; }
          const key = Math.floor(x / KW) + ',' + Math.floor(w / KW); if (!kaf.has(key)) kaf.set(key, []); const j = .9 + r() * .25; kaf.get(key).push([xf(x, y - .02, w, 0, r() * 6.28, 0, .85 + r() * .5, .7 + r() * .75), h.setRGB(cr * j, cg * j, cb * j).clone()]); } } }
    const dodaj = (L, geo, m) => { const o = new THREE.InstancedMesh(geo, m, L.length); L.forEach(([mx, c], i) => { o.setMatrixAt(i, mx); o.setColorAt(i, _c.set(c)); }); o.receiveShadow = true; o.computeBoundingSphere(); root.add(o); map.trawa.push({ o, n: L.length, c: o.boundingSphere.center.clone() }); };
    for (const L of kaf.values()) { for (let i = L.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } dodaj(L, kepka, trawaM); }
    if (kw.length) { dodaj(kw, kwiat, kwiatM); map.trawa.at(-1).kwiaty = true; map.trawa.at(-1).o.frustumCulled = false; }
  }

  // ---------- pyłki i kurz wokół kamery ----------
  let pyl, pylM; const PN = 220, PB = 26;
  function buildPyl() {
    const p = new Float32Array(PN * 3), f = new Float32Array(PN); for (let i = 0; i < PN; i++) { p[i * 3] = Math.random() * PB; p[i * 3 + 1] = Math.random() * PB; p[i * 3 + 2] = Math.random() * PB; f[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('faza', new THREE.BufferAttribute(f, 1));
    pylM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uCzas: U.uCzas, uOko: U.uOko, uK: { value: new THREE.Color() }, uS: { value: 1 } },
      vertexShader: `attribute float faza; uniform float uCzas, uS; uniform vec3 uOko; varying float vA; void main() { vec3 p = position + vec3(sin(uCzas * .3 + faza * 40.) * .8 + uCzas * .25, uCzas * (faza - .4) * .22, cos(uCzas * .23 + faza * 70.) * .8); p = mod(p - uOko, ${PB}.) - ${PB / 2}.; vec4 v = viewMatrix * vec4(p + uOko, 1.); vA = smoothstep(${PB / 2}., 6., length(p)) * smoothstep(.8, 2.5, length(p)) * (.5 + .5 * sin(uCzas * 1.6 + faza * 50.)); gl_Position = projectionMatrix * v; gl_PointSize = uS * (.03 + faza * .035) / -v.z; }`,
      fragmentShader: `uniform vec3 uK; varying float vA; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(uK, vA * smoothstep(.5, .1, d)); }` });
    pyl = new THREE.Points(g, pylM); pyl.frustumCulled = false; scene.add(pyl);
  }

  // ---------- obróbka obrazu ----------
  const pelny = new THREE.PlaneGeometry(2, 2), ps = new THREE.Scene(), pc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), pq = new THREE.Mesh(pelny); pq.frustumCulled = false; ps.add(pq);
  const PV = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const pas = (uniforms, fragmentShader, defines = {}) => new THREE.ShaderMaterial({ uniforms, defines, vertexShader: PV, fragmentShader: 'varying vec2 vUv;\n' + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
  const v = x => ({ value: x }), GLEBIA = 'uniform sampler2D tD; uniform vec2 uNF; uniform vec2 uTan; uniform vec2 uPix; float zz(vec2 u) { return uNF.x * uNF.y / ((uNF.y - uNF.x) * texture2D(tD, u).x - uNF.y); } vec3 poz(vec2 u) { u = (floor(u / uPix) + .5) * uPix; float z = zz(u); return vec3((u * 2. - 1.) * uTan * -z, z); }\n';
  let P = null, T = null, rozm = '';
  function buildPasy() {
    const d = { tD: v(null), uNF: v(new THREE.Vector2()), uTan: v(new THREE.Vector2()), uPix: v(new THREE.Vector2()) };
    P = { d,
      ao: pas({ ...d, uP: v(new THREE.Vector2()), uR: v(1.15) }, GLEBIA + `uniform vec2 uP; uniform float uR;
        void main() { vec2 vv = (floor(vUv / uPix) + .5) * uPix; vec3 p = poz(vv); if (p.z < -110.) { gl_FragColor = vec4(1.); return; }
          vec3 l = p - poz(vv - vec2(uP.x, 0.)), r = poz(vv + vec2(uP.x, 0.)) - p, b = p - poz(vv - vec2(0., uP.y)), t = poz(vv + vec2(0., uP.y)) - p;
          vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
          float fi = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0., promien = min(.16, uR * .5 / (uTan.y * -p.z));
          for (int i = 0; i < PROBKI; i++) { float a = (float(i) + .5) / float(PROBKI), k = fi + a * 6.2832 * 3.; vec2 o = vec2(cos(k) * uTan.y / uTan.x, sin(k)) * a * promien; vec3 w = poz(vv + o) - p; float dd = dot(w, w); s += max(0., dot(w, n) - .012 - .0012 * -p.z) / (dd + .02) * smoothstep(uR * uR * 1.6, uR * uR * .3, dd); }
          gl_FragColor = vec4(mix(max(0., 1. - s * 1.25 / float(PROBKI) * uR), 1., smoothstep(50., 100., -p.z))); }`, { PROBKI: 12 }),
      rozmyj: pas({ ...d, tA: v(null), uP: v(new THREE.Vector2()) }, GLEBIA + `uniform sampler2D tA; uniform vec2 uP; void main() { float z = zz(vUv), s = 0., w = 0.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 u = vUv + vec2(float(x), float(y)) * uP; float k = max(.001, 1. - abs(zz(u) - z) / (.12 - z * .02)); s += texture2D(tA, u).r * k; w += k; } gl_FragColor = vec4(s / w); }`),
      prog: pas({ tC: v(null), uP: v(new THREE.Vector2()), uPr: v(1.1) }, `uniform sampler2D tC; uniform vec2 uP; uniform float uPr; vec3 f(vec2 o) { vec3 c = min(texture2D(tC, vUv + o * uP).rgb, vec3(6.)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(uPr, uPr + .5, l) / (1. + l * .15); } void main() { gl_FragColor = vec4((f(vec2(-1.)) + f(vec2(1.)) + f(vec2(-1., 1.)) + f(vec2(1., -1.))) * .25, 1.); }`),
      dol: pas({ tC: v(null), uP: v(new THREE.Vector2()) }, `uniform sampler2D tC; uniform vec2 uP; void main() { gl_FragColor = vec4((texture2D(tC, vUv).rgb * 4. + texture2D(tC, vUv + uP).rgb + texture2D(tC, vUv - uP).rgb + texture2D(tC, vUv + vec2(uP.x, -uP.y)).rgb + texture2D(tC, vUv - vec2(uP.x, -uP.y)).rgb) / 8., 1.); }`),
      gora: pas({ tC: v(null), tB: v(null), uP: v(new THREE.Vector2()) }, `uniform sampler2D tC, tB; uniform vec2 uP; void main() { vec3 s = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture2D(tC, vUv + vec2(float(x), float(y)) * uP).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(texture2D(tB, vUv).rgb + s / 16., 1.); }`),
      koniec: pas({ ...d, tC: v(null), tA: v(null), tB: v(null), uAO: v(0), uBl: v(0), uMgla: v(0), uMK: v(new THREE.Color()), uNoc: v(0) }, GLEBIA + `uniform sampler2D tC, tA, tB; uniform float uAO, uBl, uMgla, uNoc; uniform vec3 uMK;
        void main() { vec3 c = texture2D(tC, vUv).rgb; float g = texture2D(tD, vUv).x;
          if (uAO > 0.) { float a = mix(1., texture2D(tA, vUv).r, uAO); c *= pow(vec3(a), 1.25 - .55 * clamp(c, 0., 1.)); }
          if (uMgla > 0. && g < 1.) c = mix(c, uMK, (1. - exp(-max(0., -zz(vUv) - 26.) * uMgla)) * .72);
          c += texture2D(tB, vUv).rgb * uBl;
          float l = dot(c, vec3(.2126, .7152, .0722)); c = max(vec3(0.), mix(vec3(l), c, 1.1)); c = mix(c, c * c * (3. - 2. * min(c, 1.)), step(c, vec3(1.)) * .2);
          vec3 h = .72 + .28 * tanh((c - .72) / .34); c = mix(c, h, step(vec3(.72), c));
          vec2 k = vUv - .5; c *= 1. - dot(k, k) * .34;
          c = mix(1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, c * 12.92, step(c, vec3(.0031308)));
          c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; gl_FragColor = vec4(c, 1.); }`),
    };
  }
  const zwolnij = () => { if (T) { T.g.dispose(); T.g.depthTexture.dispose(); for (const t of [T.a, T.b, ...T.m, ...T.s]) t && t.dispose(); T = null; } rozm = ''; };
  function cele(w, h) {
    const k = [w, h, q.ao, q.blask].join(); if (k === rozm) return; zwolnij(); rozm = k; const H = { type: THREE.HalfFloatType, depthBuffer: false }, B8 = { depthBuffer: false };
    T = { g: new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }), m: [], s: [] }; T.g.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    if (q.ao) { const d = q.ao > 1 ? 1 : 2, a = Math.ceil(w / d), b = Math.ceil(h / d); T.a = new THREE.WebGLRenderTarget(a, b, B8); T.b = new THREE.WebGLRenderTarget(a, b, B8); const n = q.ao > 1 ? 18 : 12; if (P.ao.defines.PROBKI !== n) { P.ao.defines.PROBKI = n; P.ao.needsUpdate = true; } }
    if (q.blask) { let a = w, b = h; for (let i = 0; i < 6 && Math.min(a, b) > 12; i++) { a = Math.max(1, a >> 1); b = Math.max(1, b >> 1); T.m.push(new THREE.WebGLRenderTarget(a, b, H)); T.s.push(new THREE.WebGLRenderTarget(a, b, H)); } }
  }
  const pusc = (m, cel) => { pq.material = m; R.setRenderTarget(cel); R.render(ps, pc); };
  const czarna = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); czarna.needsUpdate = true;
  const _s = new THREE.Vector2(), DZIEN = new THREE.Color('#cfeaff'), NOC = new THREE.Color('#1a2350');

  function rysuj(sc, cam) {
    U.uCzas.value = performance.now() / 1000 % 3600; U.uOko.value.copy(cam.position); U.uNiebo.value.copy(DZIEN).lerp(NOC, night); U.uDwor.value = cur.wnetrze ? 0 : 1; U.uDrewno.value = cur.id === 'sklep' ? 0 : 1; U.uObrys.value = lerp(cur.wnetrze ? .7 : 1, .35, night);
    if (cur.trawa) for (const t of cur.trawa) { const n = Math.floor(t.n * (t.kwiaty ? Math.min(1, q.trawa * 1.6) : q.trawa)); t.o.visible = n > 0 && (t.kwiaty || Math.hypot(t.c.x - cam.position.x, t.c.z - cam.position.z) < q.zasieg + KW * .75); t.o.count = n; }
    U.uZasieg.value = q.zasieg || 1; R.getDrawingBufferSize(_s);
    api.piksel = _s.y / Math.tan(cam.fov * Math.PI / 360) / 2;
    if (pyl) { pyl.visible = !!q.pylki && Akcje.ciemno < .1; pylM.uniforms.uS.value = _s.y / Math.tan(cam.fov * Math.PI / 360) / 2; pylM.uniforms.uK.value.set(night > .5 ? '#d9ff9a' : cur.wnetrze ? '#fff0cc' : '#ffffff').multiplyScalar(night > .5 ? 1.6 : .55); }
    if (!q.fx) { R.render(sc, cam); return; }
    if (!P) buildPasy(); cele(_s.x, _s.y);
    R.setRenderTarget(T.g); R.render(sc, cam); const info = { calls: R.info.render.calls, triangles: R.info.render.triangles };
    const t = Math.tan(cam.fov * Math.PI / 360); P.d.tD.value = T.g.depthTexture; P.d.uNF.value.set(cam.near, cam.far); P.d.uTan.value.set(t * cam.aspect, t); P.d.uPix.value.set(1 / _s.x, 1 / _s.y);
    const sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    if (q.ao) { P.ao.uniforms.uP.value.set(1 / _s.x, 1 / _s.y); pusc(P.ao, T.a); P.rozmyj.uniforms.tA.value = T.a.texture; P.rozmyj.uniforms.uP.value.set(1 / T.a.width, 1 / T.a.height); pusc(P.rozmyj, T.b); }
    if (q.blask) {
      const m = T.m, s = T.s, L = m.length; P.prog.uniforms.tC.value = T.g.texture; P.prog.uniforms.uP.value.set(1 / _s.x, 1 / _s.y); P.prog.uniforms.uPr.value = lerp(1.12, .62, night); pusc(P.prog, m[0]);
      for (let i = 1; i < L; i++) { P.dol.uniforms.tC.value = m[i - 1].texture; P.dol.uniforms.uP.value.set(1 / m[i - 1].width, 1 / m[i - 1].height); pusc(P.dol, m[i]); }
      let g = m[L - 1]; for (let i = L - 2; i >= 0; i--) { P.gora.uniforms.tC.value = g.texture; P.gora.uniforms.tB.value = m[i].texture; P.gora.uniforms.uP.value.set(1 / g.width, 1 / g.height); pusc(P.gora, s[i]); g = s[i]; } T.wynik = g;
    }
    const k = P.koniec.uniforms; k.tC.value = T.g.texture; k.tA.value = q.ao ? T.b.texture : czarna; k.tB.value = q.blask ? T.wynik.texture : czarna; k.uAO.value = q.ao ? .95 : 0; k.uBl.value = q.blask ? lerp(.2, .3, night) : 0; k.uMgla.value = (cur.wnetrze ? 0 : cur.graph ? .002 : .0036) * (1 - Math.max(Akcje.ciemno, Akcje.mgla)); k.uMK.value.set('#bfe3fb').lerp(NOC, night).multiplyScalar(lerp(1, .5, night)); k.uNoc.value = night;
    pusc(P.koniec, null); R.shadowMap.autoUpdate = sh; Object.assign(ostatnio, info);
  }
  const ostatnio = { calls: 0, triangles: 0 };

  // ---------- włączanie ustawień ----------
  function zastosuj() {
    const byl = q && q.detal; wybierz(); if (!R) return;
    R.setPixelRatio(Math.max(.4, Math.min(devicePixelRatio || 1, q.skala) * (u.poziom === 'auto' ? autoSkala : 1) * u.ostrosc / 100));
    const cien = q.cienie > 0; if (sun.castShadow !== cien) sun.castShadow = cien;
    if (cien && sun.shadow.mapSize.x !== q.cienie) { sun.shadow.mapSize.set(q.cienie, q.cienie); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    if (byl !== q.detal) for (const m of dostrojone) m.needsUpdate = true;
    for (const s of swiecace) s.m.color.copy(s.c).multiplyScalar(hdr(s.k));
    if (!q.fx) zwolnij(); applyNight(night); if (api.zmiana) api.zmiana();
  }
  // tryb automatyczny: gdy gra zwalnia, schodzi o jeden poziom, a na najniższym zmniejsza rozdzielczość
  let suma = 0, klatki = 0, odp = 2, fpsT = 0, fpsN = 0;
  function mierz(real, gra) {
    fpsT += real; fpsN++; if (fpsT > .5) { api.fps = Math.round(fpsN / fpsT); if (u.fps) { const e = document.getElementById('fps'); if (e) e.textContent = api.fps + ' FPS'; } fpsT = fpsN = 0; }
    if (!gra || real > .25 || document.hidden || u.poziom !== 'auto') { return; }
    if (odp > 0) { odp -= real; suma = klatki = 0; return; }
    suma += real; klatki++; if (suma < 3) return; const f = klatki / suma; suma = klatki = 0; if (f > 42) return;
    const i = DRABINA.indexOf(autoP); if (i > 0) autoP = DRABINA[i - 1]; else if (autoSkala > .5) autoSkala -= .15; else return; odp = 2.5; zastosuj();
  }
  const api = {
    PRESETY, U: u, jednostki: U, stroj, stroje, trawa, swieci, hdr, rysuj, zastosuj, mierz, zapisz, fps: 0, ostatnio, zmiana: null,
    get q() { return q; }, get autoP() { return autoP; },
    get slonce() { return q.fx ? 1.5 : 1; }, get niebo() { return q.fx ? .72 : 1; }, get otoczenie() { return q.fx ? .85 : 1; },
    start(r) { R = r; gl2 = r.capabilities.isWebGL2; wybierz(); buildPyl(); zastosuj(); },
    ustaw(k, x) { if (k === 'poziom') { u.poziom = x; if (x === 'auto') { autoP = coarse ? 'srednia' : 'wysoka'; autoSkala = 1; odp = 2; } } else if (k === 'ostrosc' || k === 'fps') u[k] = x; else { u.wlasne = { ...PRESETY.wysoka, ...q, [k]: x }; if (k === 'trawa') u.wlasne.zasieg = x > .8 ? 64 : x > .4 ? 46 : 34; u.poziom = 'wlasne'; } zastosuj(); zapisz(); },
  };
  return api;
})();
