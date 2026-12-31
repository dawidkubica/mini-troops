// Farba na mapie: pola podłogi i ścian, kto je pomalował, liczenie wyniku i obraz farby na powierzchniach.
// Nie zna zasad meczu. Obraz siedzi w teksturze 3D ułożonej w świecie gry, bo mapy są sklejone i nie mają własnych współrzędnych.

const FARBA = {
  pole: .5,      // bok pola liczonego do wyniku, w metrach; nie zależy od jakości grafiki
  x: [-60, 60], y: [-2, 14], z: [-54, 45],
  kolory: ['#6bff3a', '#ff8a1c'], swieci: [.35, .6],      // świecenie w dzień i w nocy
  baza: 6, stopy: .35, blokada: .3,      // promień bazy bez farby, zakres wysokości przy malowaniu nogami, po ilu sekundach pole może znowu zmienić kolor
  wagi: { podloga: 2, sciana: 3, wysoka: 4 },
  kostka: 16, naKlatke: 65536,      // zmiany wysyłane są kostkami, najwyżej tyle bajtów na klatkę
};

const Farba = (() => {
  const { x: [X0, X1], y: [Y0, Y1], z: [Z0, Z1], pole: P, kostka: K } = FARBA, BOK = 2, BX = Math.ceil((X1 - X0) / BOK), BZ = Math.ceil((Z1 - Z0) / BOK);
  // pola: położenie, kierunek (dla podłogi do góry), waga, stan (0 puste, 1-2 Zieloni, 3-4 Pomarańczowi) i kiedy ostatnio zmieniły kolor
  let czas = 0, n = 0, px, py, pz, nx, nz, waga, stan, kiedy, kosze, od, kom, tex3 = null, dane = null, zalane = new Uint8Array(0);      // zalane: pola pod wodą, na których farba się nie trzyma
  const h = FARBA.pole, W = (X1 - X0) / h, H = (Y1 - Y0) / h, D = (Z1 - Z0) / h; let brudne = new Map(), R = null, podmienione = [], warianty = new Map();
  const suma = [0, 0], m2 = [0, 0], stat = { kostki: 0, bajty: 0 }, box = new THREE.Box3(), poz = new THREE.Vector3(), mapy = new Map();
  const U = { tFarba: { value: null }, uFP: { value: new THREE.Vector3(X0, Y0, Z0) }, uFS: { value: new THREE.Vector3(1 / (X1 - X0), 1 / (Y1 - Y0), 1 / (Z1 - Z0)) }, uFH: { value: .5 }, uFS2: { value: .35 }, uFA: { value: new THREE.Color(FARBA.kolory[0]) }, uFB: { value: new THREE.Color(FARBA.kolory[1]) } };

  // ---------- pola mapy ----------
  function zbuduj(bazy) {
    const C = cols.filter(c => c.on && !c.ghost), siatka = new Map(), S = 4, kl = (i, j) => i * 1000 + j;
    for (const c of C) if (!c.floor) { const r = (c.br || c.r || 1) + .5; for (let i = Math.floor((c.x - r - X0) / S); i <= (c.x + r - X0) / S; i++) for (let j = Math.floor((c.z - r - Z0) / S); j <= (c.z + r - Z0) / S; j++) if (i >= 0 && j >= 0) { const k = kl(i, j); (siatka.get(k) || siatka.set(k, []).get(k)).push(c); } }
    const przy = (x, z) => siatka.get(kl(Math.floor((x - X0) / S), Math.floor((z - Z0) / S))) || [];
    const wew = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return c.t === 'box' ? Math.abs(dx * c.c - dz * c.s) <= c.hx && Math.abs(dx * c.s + dz * c.c) <= c.hz : c.t === 'cyl' && dx * dx + dz * dz <= c.r * c.r; };
    const pelne = (x, y, z, om) => przy(x, z).some(c => c !== om && c.t !== 'ramp' && (c.t === 'sph' ? (x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2 < c.r * c.r : y > c.y - c.hy + .01 && y < c.y + c.hy - .01 && wew(c, x, z)));
    const ruchoma = c => c.kin || c.block || c.domino || c.balloon || c.glass || c.zar, poza = (x, z) => x < X0 + .5 || x > X1 - .5 || z < Z0 + .5 || z > Z1 - .5 || cur.poza && cur.poza(x, z) || (M0.wylacz || []).some(q => x > q[0] && z > q[1] && x < q[2] && z < q[3]) || bazy.some(b => Math.hypot(b[0] - x, b[1] - z) < FARBA.baza);
    // kolizje, przy których nie widać powierzchni do malowania: lista z farbka-mapy.js, dopasowana po środku kolizji
    const kl2 = p => p.map(v => (Math.round(v * 10) + 0) / 10).join(), spis = A => new Map((A || []).map(p => [kl2(p.slice(0, 3)), p])), M0 = (typeof FARBKA_MAPY === 'object' && FARBKA_MAPY[cur.id]) || {}, bezS = spis(M0.sciany), bezP = spis(M0.podlogi), naL = (M, c) => M.size ? M.get(kl2([c.x, c.y, c.z])) : null;
    const L = [], wejdz = [], bez = [], daj = (x, y, z, a, b, w, k, nie) => { L.push(x, y, z, a, b, w); wejdz.push(k ? 1 : 0); bez.push(nie ? 1 : 0); }, pod = (x, z, y) => { let g = groundY(x, z); if (g > y + .1) g = -99; for (const c of przy(x, z)) if (c.t === 'box' || c.t === 'cyl') { const t = c.y + c.hy; if (t <= y + .1 && t > g && wew(c, x, z)) g = t; } return g; };
    for (let x = X0 + P / 2; x < X1; x += P) for (let z = Z0 + P / 2; z < Z1; z += P) {
      if (poza(x, z)) continue; const T = depthAt(x, z) > .05 || cur.graph || World.lava && World.lava(x, z) < .6 || Math.abs(groundY(x + .5, z) - groundY(x - .5, z)) > 1 || Math.abs(groundY(x, z + .5) - groundY(x, z - .5)) > 1 ? [] : [[groundY(x, z), 1]]; for (const c of przy(x, z)) if (!ruchoma(c) && c.floorPaintable !== false && wew(c, x, z)) T.push([c.y + c.hy, c.climb, naL(bezP, c)]);
      for (const c of przy(x, z)) if (c.t === 'ramp') { const rx = x - c.a.x, rz = z - c.a.z, u = rx * c.ux + rz * c.uz; if (u >= 0 && u <= c.len && Math.abs(-rx * c.uz + rz * c.ux) <= c.w && Math.abs(c.b.y - c.a.y) <= c.len) T.push([lerp(c.a.y, c.b.y, u / c.len) + .2, 1]); }
      for (const [y, k, nie] of T) if (y < Y1 - 2.2 && y > Y0 && !pelne(x, y + .35, z) && !pelne(x, y + 1.6, z)) daj(x, y, z, 0, 0, FARBA.wagi.podloga, k, nie);
    }
    for (const c of C) {
      if (c.t !== 'box' && c.t !== 'cyl' || c.floor || c.oneway || c.noRay || ruchoma(c) || c.wallPaintable === false || c.hy < P / 2) continue; const F = [], Z = naL(bezS, c); if (Z && Z.length < 4) continue;
      if (c.t === 'box') for (const [lx, lz, w, d] of [[1, 0, c.hz, c.hx], [-1, 0, c.hz, c.hx], [0, 1, c.hx, c.hz], [0, -1, c.hx, c.hz]]) { const m = Math.max(1, Math.round(2 * w / P)); for (let i = 0; i < m; i++) { const a = -w + (i + .5) * 2 * w / m, u = lx ? lx * d : a, v = lx ? a : lz * d; F.push([c.x + u * c.c + v * c.s, c.z - u * c.s + v * c.c, lx * c.c + lz * c.s, -lx * c.s + lz * c.c]); } }
      else { const m = Math.max(4, Math.round(6.2832 * c.r / P)); for (let i = 0; i < m; i++) { const a = i / m * 6.2832; F.push([c.x + Math.cos(a) * c.r, c.z + Math.sin(a) * c.r, Math.cos(a), Math.sin(a)]); } }
      const m = Math.max(1, Math.round(2 * c.hy / P)); for (const [x, z, a, b] of F) if (!poza(x, z)) for (let i = 0; i < m; i++) { const y = c.y - c.hy + (i + .5) * 2 * c.hy / m, ox = x + a * .1, oz = z + b * .1; if (Z && y > Z[3] && y < Z[4] || y < Y0 + .5 || y > Y1 - .5 || pelne(ox, y, oz, c) || pelne(x + a * .5, y, z + b * .5, c) || pelne(x + a * .9, y, z + b * .9, c)) continue; const g = y - pod(ox, oz, y); if (g >= 0 && g <= 4) daj(x, y, z, a, b, g > 2.4 ? FARBA.wagi.wysoka : FARBA.wagi.sciana); }
    }
    dojscie(L, wejdz, bez, bazy); const q = L.length / 6, o = { n: q, px: new Float32Array(q), py: new Float32Array(q), pz: new Float32Array(q), nx: new Float32Array(q), nz: new Float32Array(q), waga: new Uint8Array(q), stan: new Uint8Array(q), kiedy: new Float32Array(q), calosc: 0, podloga: 0 }, ile = new Uint32Array(BX * BZ + 1), kosz = new Uint16Array(q);
    for (let i = 0; i < q; i++) { [o.px[i], o.py[i], o.pz[i], o.nx[i], o.nz[i], o.waga[i]] = L.slice(i * 6, i * 6 + 6); o.calosc += o.waga[i]; if (!o.nx[i] && !o.nz[i]) o.podloga += o.waga[i]; kosz[i] = Math.floor((o.pz[i] - Z0) / BOK) * BX + Math.floor((o.px[i] - X0) / BOK); ile[kosz[i] + 1]++; }
    for (let i = 0; i < BX * BZ; i++) ile[i + 1] += ile[i]; const wsk = ile.slice(), lista = new Uint32Array(q); for (let i = 0; i < q; i++) lista[wsk[kosz[i]]++] = i; o.kosze = { ile, lista }; przydziel(o); return o;
  }

  // Zostają tylko pola, do których da się dojść. Od baz szuka się przejść: krok w bok, zeskok, podskok i wspinanie po tym, po czym gra pozwala się wspinać.
  // Pole ściany zostaje, gdy z przodu jest podłoga, z której sięga narzędzie.
  function dojscie(L, wejdz, bez, bazy) {
    const n = L.length / 6, N = (X1 - X0) / P, M = (Z1 - Z0) / P, glowa = new Int32Array(N * M).fill(-1), nast = new Int32Array(n).fill(-1), ma = new Uint8Array(n), Q = [], kom = (x, z) => { const a = Math.floor((x - X0) / P), b = Math.floor((z - Z0) / P); return a < 0 || b < 0 || a >= N || b >= M ? -1 : b * N + a; };
    for (let i = 0; i < n; i++) if (!L[i * 6 + 3] && !L[i * 6 + 4]) { const k = kom(L[i * 6], L[i * 6 + 2]); nast[i] = glowa[k]; glowa[k] = i; if (bazy.some(b => Math.hypot(b[0] - L[i * 6], b[1] - L[i * 6 + 2]) < FARBA.baza + 1.5 && Math.abs(b[2] - L[i * 6 + 1]) < 1.5)) { ma[i] = 1; Q.push(i); } }
    for (let q = 0; q < Q.length; q++) { const i = Q[q], y = L[i * 6 + 1], k = kom(L[i * 6], L[i * 6 + 2]), a = k % N, b = (k - a) / N; for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) { if (a + u < 0 || a + u >= N || b + v < 0 || b + v >= M) continue; for (let j = glowa[k + u + v * N]; j >= 0; j = nast[j]) { if (ma[j]) continue; const d = L[j * 6 + 1] - y; if (Math.abs(u) > 1 || Math.abs(v) > 1 ? d < .6 : false) continue; if (d < 2.1 || wejdz[j]) { ma[j] = 1; Q.push(j); } } } }
    let w = 0; for (let i = 0; i < n; i++) {
      const p = i * 6, a = L[p + 3], b = L[p + 4]; let ok = ma[i]; if (a || b) for (const d of [.4, .9, 1.4, 2, 3]) { const k = kom(L[p] + a * d, L[p + 2] + b * d); if (k >= 0) for (let j = glowa[k]; j >= 0; j = nast[j]) if (ma[j] && L[j * 6 + 1] < L[p + 1] + .1 && L[j * 6 + 1] > L[p + 1] - 4.2) ok = 1; if (ok) break; }
      if (!ok || bez[i]) continue; for (let e = 0; e < 6; e++) L[w + e] = L[p + e]; w += 6;
    }
    L.length = w;
  }

  // ---------- obraz ----------
  // Farba leży o jedną komórkę przed powierzchnią, dzięki temu dwie strony cienkiej ściany się nie mieszają.
  // Każda komórka tekstury należy do najbliższego pola. Osobne kanały (podłoga, ściany w osi X, ściany w osi Z) rozdzielają narożniki.
  function przydziel(o) {
    const ile = W * H * D, odl = new Float32Array(ile), czyj = new Int32Array(ile), kom = [], kto = [], dotk = [];
    for (let kan = 0; kan < 3; kan++) {
      odl.fill(1e9); dotk.length = 0;
      for (let i = 0; i < o.n; i++) {
        const a = o.nx[i], b = o.nz[i], pion = a || b; if (kan === 0 ? pion : !pion || (kan === 1 ? Math.abs(a) < Math.abs(b) * .75 : Math.abs(b) < Math.abs(a) * .75)) continue;
        const cx = (o.px[i] + a * h - X0) / h - .5, cy = (o.py[i] + (pion ? 0 : h) - Y0) / h - .5, cz = (o.pz[i] + b * h - Z0) / h - .5;
        for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) {
          const x = pion ? cx - b * u * .5 : cx + u * .5, y = pion ? cy + w * .5 : cy, z = pion ? cz + a * u * .5 : cz + w * .5, gx = Math.floor(x + 1e-4), gy = Math.floor(y + 1e-4), gz = Math.floor(z + 1e-4);
          for (let c = 0; c < 8; c++) { const X = gx + (c & 1), Y = gy + (c >> 1 & 1), Z = gz + (c >> 2); if (X < 0 || Y < 0 || Z < 0 || X >= W || Y >= H || Z >= D) continue; const k = X + W * (Y + H * Z), d = (X - cx) ** 2 + (Y - cy) ** 2 + (Z - cz) ** 2; if (odl[k] > 1e8) dotk.push(k); if (d < odl[k]) { odl[k] = d; czyj[k] = i; } }
        }
      }
      for (const k of dotk) { kom.push(k * 4 + kan); kto.push(czyj[k]); }
    }
    const od = new Uint32Array(o.n + 1); for (const i of kto) od[i + 1]++; for (let i = 0; i < o.n; i++) od[i + 1] += od[i]; const w = od.slice(), l = new Uint32Array(kom.length); for (let q = 0; q < kom.length; q++) l[w[kto[q]]++] = kom[q]; o.od = od; o.kom = l;
  }
  function plama(i) {
    const s = stan[i], v = !s ? 128 : s < 3 ? 255 : 1;
    for (let q = od[i]; q < od[i + 1]; q++) { const k = kom[q]; if (dane[k] === v) continue; dane[k] = v; const g = k >> 2, z = g / (W * H) | 0, r = g - z * W * H; brud(r % W, r / W | 0, z); }
  }
  function brud(x, y, z) { const k = (x / K | 0) + 64 * ((y / K | 0) + 64 * (z / K | 0)), b = brudne.get(k); if (!b) brudne.set(k, [x, y, z, x, y, z]); else { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (z < b[2]) b[2] = z; if (x > b[3]) b[3] = x; if (y > b[4]) b[4] = y; if (z > b[5]) b[5] = z; } }
  function wyslij() {
    stat.kostki = stat.bajty = 0; if (!tex3) return; const gl = R.getContext(), zr = brudne; if (!zr.size) return;
    R.copyTextureToTexture3D && R.initTexture(tex3); const t = R.properties.get(tex3).__webglTexture; if (!t) return;
    R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W); gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, H);
    for (const [k, b] of zr) {
      const w = b[3] - b[0] + 1, y = b[4] - b[1] + 1, d = b[5] - b[2] + 1, il = w * y * d * 4; if (stat.bajty && stat.bajty + il > FARBA.naKlatke) break;
      gl.texSubImage3D(gl.TEXTURE_3D, 0, b[0], b[1], b[2], w, y, d, gl.RGBA, gl.UNSIGNED_BYTE, dane, (b[0] + W * (b[1] + H * b[2])) * 4); zr.delete(k); stat.kostki++; stat.bajty += il;
    }
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }

  // ---------- wygląd ----------
  const GLOWA = 'uniform highp sampler3D tFarba; uniform vec3 uFP, uFS, uFA, uFB; uniform float uFH, uFS2; float gFarba = 0.;\n';
  const KOLOR = `
    { float sza = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(vec3(sza), diffuseColor.rgb, .55) * .86;      // niepomalowane jest trochę wyblakłe, dzięki temu zieloną farbę widać na trawie
      vec3 nw = inverseTransformDirection(normalize(vNormal) * faceDirection, viewMatrix); vec3 fp = (vWP + nw * uFH - uFP) * uFS;
      if (nw.y > -.5 && all(greaterThan(fp, vec3(0.))) && all(lessThan(fp, vec3(1.)))) {
        float pod = step(.6, nw.y), ka = floor(atan(nw.x, nw.z + 1e-5) / .7854 + .5) * .7854; vec2 uv = pod > .5 ? vWP.xz : vec2(dot(vWP.xz, vec2(-cos(ka), sin(ka))), vWP.y);      // osiem kierunków: na słupkach wzór się nie rozciąga
        vec3 ff = textureLod(tFarba, fp, 0.).rgb; float v = (mix(abs(nw.x) > abs(nw.z) ? ff.g : ff.b, ff.r, pod) - .50196) * 2., sz = texture2D(uSzum, uv * vec2(.31, mix(.12, .31, pod))).r - .5, dr = texture2D(uSzum, uv * vec2(.9, mix(.3, .9, pod)) + .3).g - .5;
        float il = abs(v) + sz * .55 + dr * .12, a = smoothstep(.42, .5, il), brzeg = a * (1. - smoothstep(.5, .72, il));
        // spływy na ścianach: w niektórych pionowych paskach farba ścieka 0,3–0,8 m niżej; to tylko ozdoba, wynik liczą pola
        if (a < .99 && abs(nw.y) < .35) {
          float ku = uv.x * 3.1, kh = fract(sin(floor(ku) * 12.9898) * 43758.5453), kc = abs(fract(ku) - .5 - (kh - .5) * .3) / (.15 + .13 * kh);
          if (kh > .3 && kc < 1.) { vec3 f2 = textureLod(tFarba, fp + vec3(0., (.3 + .5 * fract(kh * 7.3)) * sqrt(1. - kc * kc) * uFS.y, 0.), 0.).rgb; float v2 = ((abs(nw.x) > abs(nw.z) ? f2.g : f2.b) - .50196) * 2., s = smoothstep(.44, .52, abs(v2) + sz * .3); if (s > a) { v = v2; a = s; brzeg = s * smoothstep(.55, 1., kc) * .7; } }
        }
        if (a > .003) {
          vec3 kol = v > 0. ? uFA : uFB; float wz;
          if (v > 0.) { vec2 g = fract(uv * 1.6 + vec2(0., step(1., mod(uv.x * 1.6, 2.)) * .5)) - .5; wz = smoothstep(.2, .16, length(g)); } else wz = smoothstep(.36, .42, abs(fract((uv.x + uv.y) * .9) - .5) * 1.);
          float po = (texture2D(uSzum, uv * vec2(.17, 2.3) + .6).r - .5) * (1. - pod); kol *= 1. - wz * .13 - brzeg * .38 + po * .34;      // na ścianach widać poziome pociągnięcia
          float jas = dot(diffuseColor.rgb, vec3(.333)); kol *= mix(1., .72 + jas * .6, .3);
          diffuseColor.rgb = mix(diffuseColor.rgb, kol, a); roughnessFactor = mix(roughnessFactor, mix(.7 + po * .3, .45, pod), a); metalnessFactor *= 1. - a; gFarba = a;
          totalEmissiveRadiance += kol * uFS2 * a;
        } } }`;
  function wariant(m) {
    if (warianty.has(m)) return warianty.get(m); const c = m.clone(); c.userData.env = m.userData.env; c.onBeforeCompile = (s, r) => {
      m.onBeforeCompile(s, r); Object.assign(s.uniforms, U); if (!s.fragmentShader.includes('vWP')) return; s.fragmentShader = GLOWA + s.fragmentShader.replace('#include <lights_physical_fragment>', KOLOR + '\n#include <lights_physical_fragment>')
        .replace('#include <opaque_fragment>', 'if (gFarba > 0.) { float mx = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); outgoingLight *= mix(1., (mx < .6 ? 1. : (.6 + .35 * (1. - exp((.6 - mx) / .35))) / mx), gFarba); }\n#include <opaque_fragment>');      // farba nigdy nie jest tak jasna, żeby włączyć poświatę
    }; c.customProgramCacheKey = () => m.customProgramCacheKey() + 'farba'; c.shadowSide = m.shadowSide; mats.push(c); warianty.set(m, c); return c;
  }
  function ubierz() {      // tylko nieruchome części mapy: postacie i zabawki dzielą te same materiały, a farba zależy od miejsca
    const rusza = new Set(Graf.ruchome); for (const L of [balls, blocks, dominoes, balloons, powerups, panes, drums, [train, jack, switchKnob]]) for (const q of L || []) if (q) { if (q.isObject3D) rusza.add(q); for (const v of Object.values(q)) if (v && v.isObject3D) rusza.add(v); }
    for (let o = cur.root; o; o = o.parent) rusza.delete(o);
    const idz = o => { if (rusza.has(o)) return; if (o.isMesh && !Array.isArray(o.material) && o.material.isMeshStandardMaterial && !(o.material.transparent && o.material.map && o.material.roughness <= .12)) { podmienione.push([o, o.material]); o.material = wariant(o.material); } for (const d of o.children) idz(d); }; idz(cur.root);
  }
  function rozbierz() { for (const [o, m] of podmienione) o.material = m; podmienione = []; }

  function tekstura() {
    if (tex3) tex3.dispose(); dane = new Uint8Array(W * H * D * 4).fill(128); tex3 = new THREE.Data3DTexture(dane, W, H, D); tex3.format = THREE.RGBAFormat; tex3.minFilter = tex3.magFilter = THREE.LinearFilter; tex3.unpackAlignment = 1; tex3.needsUpdate = true; U.tFarba.value = tex3;
    for (let i = 0; i < n; i++) if (stan[i]) plama(i); brudne.clear();
  }
  // materiały kompilują się na zapas, inaczej pierwsza klatka z farbą zatrzymuje grę
  function rozgrzej() {
    const cel = Graf.q.fx ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }) : null, byl = R.getRenderTarget(); R.setRenderTarget(cel); const p = R.compileAsync(cur.root, World.cam, scene); R.setRenderTarget(byl); return p.then(() => { if (cel) cel.dispose(); });
  }

  // ---------- malowanie ----------
  function zmien(i, t, moc) {
    if (zalane[i]) return 0;
    const s = stan[i], kto = s ? s < 3 ? 0 : 1 : -1, pion = nx[i] || nz[i]; if (kto === t) { if (pion && (s & 1) && czas - kiedy[i] > .1) stan[i]++; return 0; }
    if (kto >= 0 && czas - kiedy[i] < FARBA.blokada) return 0;
    if (kto >= 0 && pion && moc < 2 && !(s & 1)) { stan[i]--; kiedy[i] = czas - FARBA.blokada + .1; return 0; }
    if (kto >= 0) suma[kto] -= waga[i]; suma[t] += waga[i]; stan[i] = t * 2 + (pion && moc > 1 && kto < 0 ? 2 : 1); kiedy[i] = czas; plama(i); return 1;
  }
  function kazde(x0, z0, x1, z1, f) { const a = Math.max(0, Math.floor((x0 - X0) / BOK)), b = Math.min(BX - 1, Math.floor((x1 - X0) / BOK)), c = Math.max(0, Math.floor((z0 - Z0) / BOK)), d = Math.min(BZ - 1, Math.floor((z1 - Z0) / BOK)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const k = j * BX + i; for (let q = kosze.ile[k]; q < kosze.ile[k + 1]; q++) f(kosze.lista[q]); } }

  const api = {
    suma, stat, get tex() { return tex3; }, get dane() { return dane; }, get wym() { return [W, H, D]; }, get n() { return n; }, get calosc() { return api.o ? api.o.calosc : 0; }, get podloga() { return api.o ? api.o.podloga : 0; }, get stan() { return stan; }, get kolejka() { return brudne.size; }, get podmienione() { return podmienione.length; }, on: false, o: null,
    start(renderer, bazy) {
      if (api.on) api.stop(); R = renderer; api.o = mapy.get(cur.id) || zbuduj(bazy); mapy.set(cur.id, api.o); ({ n, px, py, pz, nx, nz, waga, stan, kiedy, kosze, od, kom } = api.o); stan.fill(0); zalane = new Uint8Array(n); suma[0] = suma[1] = 0; kiedy.fill(-9); tekstura(); ubierz(); api.on = true; return rozgrzej();
    },
    stop() { if (!api.on) return; rozbierz(); tex3.dispose(); tex3 = U.tFarba.value = dane = null; brudne.clear(); suma[0] = suma[1] = 0; api.on = false; },
    czysc() { stan.fill(0); zalane.fill(0); kiedy.fill(-9); suma[0] = suma[1] = 0; dane.fill(128); brudne.clear(); tex3.needsUpdate = true; },
    jakosc() { for (const c of warianty.values()) c.needsUpdate = true; },
    pokaz(v) { if (v) { if (!podmienione.length) ubierz(); } else rozbierz(); },
    // ślad między dwoma położeniami stóp
    slad(a, b, szer, t) { const r = szer / 2, dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz; let ile = 0; if (l > 9) return 0; kazde(Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r, i => { if (nx[i] || nz[i]) return; const u = l ? clamp(((px[i] - a.x) * dx + (pz[i] - a.z) * dz) / l, 0, 1) : 0, ex = px[i] - a.x - dx * u, ez = pz[i] - a.z - dz * u; if (ex * ex + ez * ez > r * r || Math.abs(py[i] - lerp(a.y, b.y, u)) > FARBA.stopy) return; ile += zmien(i, t, 2); }); return ile; },
    // Pola ścian w stożku pędzla albo sprayu: p - trafione miejsce, d - kierunek od postaci, r - promień, oko - skąd maluje. Od najbliższego, najwyżej ile.
    // widac(i): dodatkowe sprawdzenie pól, które nie leżą na tej samej płaskiej ścianie co trafione miejsce, bo coś może je zasłaniać
    celuj(p, d, r, oko, ile, widac) {
      const L = [], q = r * 2.1; kazde(p.x - q, p.z - q, p.x + q, p.z + q, i => {
        if (!nx[i] && !nz[i]) return; const x = px[i] - p.x, y = py[i] - p.y, z = pz[i] - p.z, w = x * d.x + y * d.y + z * d.z, l = x * x + y * y + z * z; if (Math.abs(w) > r * 1.8 || l - w * w > r * r) return;
        const ex = oko.x - px[i], ey = oko.y - py[i], ez = oko.z - pz[i]; if (ex * nx[i] + ez * nz[i] < .1736 * Math.hypot(ex, ey, ez)) return; L.push([l, i]);
      });
      L.sort((a, b) => a[0] - b[0]); if (L.length > ile) L.length = ile; const W = L.map(a => a[1]); if (!widac || !W.length) return W;
      const a = nx[W[0]], b = nz[W[0]]; return W.filter(i => nx[i] * a + nz[i] * b > .99 && Math.abs((px[i] - p.x) * a + (pz[i] - p.z) * b) < .15 || widac(i));
    },
    sciany(L, t, moc) { let ile = 0; for (const i of L) ile += zmien(i, t, moc); return ile; },
    krok(dt) { czas += dt; },
    // woda: pole wraca do zwykłego podłoża i znika z sumy drużyny; zwraca, czyje było (-1: niczyje)
    zmyj(i) { const s = stan[i]; if (!s) return -1; const t = s < 3 ? 0 : 1; suma[t] -= waga[i]; stan[i] = 0; kiedy[i] = -9; plama(i); return t; },
    zalej(i, v) { zalane[i] = v ? 1 : 0; }, get zalane() { return zalane; }, wiek: i => czas - kiedy[i],
    wyslij(noc) { U.uFS2.value = lerp(FARBA.swieci[0], FARBA.swieci[1], noc || 0); wyslij(); },
    policz() { const s = [0, 0]; for (let i = 0; i < n; i++) if (stan[i]) s[stan[i] < 3 ? 0 : 1] += waga[i]; return s; },
    maluj(i, t) { return zmien(i, t, 2); }, pole: i => ({ x: px[i], y: py[i], z: pz[i], nx: nx[i], nz: nz[i], waga: waga[i] }),
  };
  return api;
})();
