// Pogoda, która zostaje na ziemi: zaspy z wydeptanymi ścieżkami, przybierająca woda i gęsta mgła.
// Losowa akcja tylko włącza opad. Skutki narastają, a po jej końcu znikają powoli, przez ponad minutę.

const POGODA = {
  snieg: { rosnie: 92, topnieje: 95, gruby: .72, mgla: 28, wolno: .85, najwolniej: .34, slad: .62, zasypie: 150 },   // sekundy, metry, zasięg widoku, o ile zwalnia metr śniegu, najmniejsza prędkość, szerokość śladu, po ilu sekundach opadu ślad całkiem zasypie
  ulewa: { rosnie: 86, opada: 100, mgla: 40, kaluza: .22, rozlew: 2.3, brod: .42 },      // rozlew: ile razy większa robi się kałuża, brod: o ile zwalnia głęboka woda
  cukier: { mgla: 32 },
  mglaZnika: 75, bot: .85,      // ile sekund rozchodzi się mgła; boty widzą tylko taką część zasięgu mgły
  // do: najwyższy poziom wody, od: poziom na początku (gdy na mapie nie ma jeziora), nier: nierówności, przez które płaska ziemia zalewa się po kawałku
  mapy: { wulkan: { do: .95, nier: .1 }, osiedle: { do: .6, nier: .34 }, jezioro: { do: .8, nier: .14 }, basn: { od: -.05, do: .6, nier: .34 }, forteca: { od: -.05, do: 1.02, nier: .22 }, wanna: { do: .65, nier: .1 }, ogrod: { do: .5, nier: .3 },
    pokoj: { od: -.05, do: .6, nier: .34 }, sklep: { od: -.25, do: .55, nier: .3 }, dywan: { od: -.05, do: .55, nier: .34 }, lozko: { od: -.05, do: .6, nier: .26 } },
};

const Pogoda = (() => {
  const ziemia = (x, z) => World.terrain ? World.terrain.at(x, z) : groundY(x, z);      // pokój i sklep mają płaską podłogę zamiast terenu
  const X0 = -64, X1 = 64, Z0 = -56, Z1 = 50, PX = 136, PZ = 112, SN = 544, SM = 448;      // siatka pola i mapa śladów (kratka 25 cm)
  const slad = new Uint8Array(SN * SM); let sladT = null, brudny = false, sladC = 0, zasyp = 0, koszt = 0, P = null, mgT = null;
  const U = { uGr: { value: 0 }, tSlad: { value: null }, uL: { value: -99 }, uP: { value: 0 }, uKal: { value: POGODA.ulewa.kaluza } };
  const gladko = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const S = Geo.szum(77), szum = (x, z, k) => S(x * k, 3.7, z * k) * .65 + S(x * k * 2.7, 9.1, z * k * 2.7) * .35;

  function siatka(xs, zs, daj) {      // daj(x, z, i): wysokość i dwie dodatkowe liczby wierzchołka
    const n = xs.length, m = zs.length, p = new Float32Array(n * m * 3), a = new Float32Array(n * m * 3), I = new Uint32Array((n - 1) * (m - 1) * 6); let q = 0;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * n + i, d = daj(xs[i], zs[j], k); p[k * 3] = xs[i]; p[k * 3 + 1] = d[0]; p[k * 3 + 2] = zs[j]; a[k * 3] = d[1]; a[k * 3 + 1] = d[2]; a[k * 3 + 2] = d[3] || 0; }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { const k = j * n + i; I[q++] = k; I[q++] = k + n; I[q++] = k + 1; I[q++] = k + 1; I[q++] = k + n; I[q++] = k + n + 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aP', new THREE.BufferAttribute(a, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(V3(), 1e5); return { g, p, a, n, m };
  }
  const ciag = (a, b, k) => { const L = [], n = Math.round((b - a) / k); for (let i = 0; i <= n; i++) L.push(a + (b - a) * i / n); return L; };

  // ---------- materiały ----------
  let sniegM = null; const wodyM = {};
  function matSniegu() {
    if (sniegM) return sniegM; const m = sniegM = mat({ color: '#eef4ff', roughness: .95 }, .55); m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uSzum: Graf.jednostki.uSzum });
      s.vertexShader = 'attribute vec3 aP; uniform float uGr; uniform sampler2D tSlad; varying float vG; varying vec3 vWp; varying float vAp;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vAp = aP.x; vG = uGr * aP.x * (1. - texture2D(tSlad, position.xz / vec2(${PX}., ${PZ}.) + .5).r); transformed.y += vG - .03; vWp = position;`);
      s.fragmentShader = `uniform float uGr; uniform sampler2D tSlad, uSzum; varying float vG; varying vec3 vWp; varying float vAp;
        float wysS(vec2 p) { return uGr * vAp * (1. - texture2D(tSlad, p / vec2(${PX}., ${PZ}.) + .5).r) + texture2D(uSzum, p * .045).r * .22 * min(1., uGr * 3.) + texture2D(uSzum, p * .21).a * .035; }\n` + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          if (vG < .035) discard; float sl = texture2D(tSlad, vWp.xz / vec2(${PX}., ${PZ}.) + .5).r; diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .82, .95), smoothstep(.05, .6, sl)); diffuseColor.rgb *= .96 + texture2D(uSzum, vWp.xz * .5).g * .07;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float e = .16; vec2 p = vWp.xz; float h = wysS(p); vec3 g = vec3(h - wysS(p + vec2(e, 0.)), 0., h - wysS(p + vec2(0., e))) / e; normal = normalize(normal + (viewMatrix * vec4(g, 0.)).xyz * .9); }`);
    }; m.customProgramCacheKey = () => 'mt-zaspy'; return m;
  }
  function matWody() {
    const w = cur.lustra && cur.lustra[0], k = w ? cur.id : ''; if (wodyM[k]) return wodyM[k];
    const m = wodyM[k] = w ? mat({ map: w.material.map, roughness: w.material.roughness, transparent: true, opacity: Math.max(.66, w.material.opacity), depthWrite: false }, 1) : mat({ color: '#6fa9cc', roughness: .07, transparent: true, opacity: .68, depthWrite: false }, 1.4); if (!w) Graf.stroj(m, 'woda');
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; const f = m.onBeforeCompile, klucz = m.customProgramCacheKey;
    m.onBeforeCompile = (s, r) => {
      f.call(m, s, r); Object.assign(s.uniforms, U);
      // aP: x - o ile wyżej niż ziemia musi stać woda, żeby zalać to miejsce, y - przy jakim rozlaniu dochodzi tu kałuża
      s.vertexShader = 'attribute vec3 aP; uniform float uL, uP, uKal; varying float vG;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { float zal = uL - position.y - aP.x, kal = min(uP - aP.y, .7) * uKal; vG = max(zal, kal); transformed.y += max(min(uL - position.y, zal * 2.5), max(0., kal)) + .012; }`);
      s.fragmentShader = 'varying float vG;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        if (vG <= 0.) discard; diffuseColor.rgb *= mix(1.12, .72, smoothstep(0., .9, vG));`).replace('#include <opaque_fragment>', 'diffuseColor.a *= smoothstep(0., .035, vG) * mix(.72, 1., smoothstep(0., .3, vG));\n#include <opaque_fragment>');
    }; m.customProgramCacheKey = () => klucz.call(m) + 'powodz'; return m;
  }

  // ---------- pole mapy: liczone raz, na początku meczu ----------
  function przygotuj() {
    if (P && P.map === cur) return; zwolnij(); const kr = Graf.q.pbr ? .4 : Graf.q.detal ? .5 : .8; P = { map: cur };
    if (!sladT) { sladT = new THREE.DataTexture(slad, SN, SM, THREE.RedFormat); sladT.magFilter = sladT.minFilter = THREE.LinearFilter; sladT.unpackAlignment = 1; sladT.needsUpdate = true; U.tSlad.value = Graf.jednostki.tSlad.value = sladT; }
    const H = Graf.wysokosci(true), h = (x, z) => H(x, z), poziom = World.terrain && World.level != null ? World.level : -99;
    // śnieg: leży na wszystkim, co z góry jest w miarę równe, a przy krawędziach robi się cieńszy
    { const xs = ciag(X0, X1, kr), zs = ciag(Z0, Z1, kr), n = xs.length, m = zs.length, T = new Float32Array(n * m), F = new Float32Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) T[j * n + i] = h(xs[i], zs[j]);
      for (let j = 1; j < m - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i, a = T[k], x = xs[i], z = zs[j]; if (World.terrain && World.terrain.at(x, z) < poziom - .02 && a < poziom + .3 || !World.terrain && World.lake && groundY(x, z) < -.05 && a < .1 || World.lava && World.lava(x, z) < 1.25 && a < groundY(x, z) + .5) continue; const d = Math.max(Math.abs(a - T[k - 1]), Math.abs(a - T[k + 1]), Math.abs(a - T[k - n]), Math.abs(a - T[k + n]), Math.abs(a - T[k - n - 1]) * .7, Math.abs(a - T[k - n + 1]) * .7, Math.abs(a - T[k + n - 1]) * .7, Math.abs(a - T[k + n + 1]) * .7) / kr; F[k] = a < -50 || cur.graph && a < .5 ? 0 : 1 - gladko(.5, .95, d); }
      const s = siatka(xs, zs, (x, z, k) => { const i = k % n, j = (k / n) | 0; if (!i || !j || i === n - 1 || j === m - 1) return [T[k], 0, 0]; const f = Math.min(F[k], (F[k] * 2 + F[k - 1] + F[k + 1] + F[k - n] + F[k + n]) / 5, (F[k - 1 - n] + F[k + 1 - n] + F[k - 1 + n] + F[k + 1 + n]) / 3); return [T[k], f * (.55 + .85 * gladko(.25, .75, szum(x, z, .11))), 0]; });
      s.g.computeVertexNormals(); const o = new THREE.Mesh(s.g, matSniegu()); o.receiveShadow = true; o.frustumCulled = false; o.visible = false; scene.add(o); P.s = { ...s, o, kr: (X1 - X0) / (n - 1), krz: (Z1 - Z0) / (m - 1) }; }
    // woda: poziom rośnie od najniższych miejsc, a osobno rozlewają się kałuże
    { const o = POGODA.mapy[cur.id], kal = (cur.kaluze ? cur.kaluze.map(p => ({ ...p })) : Akcje.miejsca(cur.graph ? 18 : 30, 2.8, 6)), sk = cur.graph ? [] : [90, 140, 350], xs = [...sk.map(v => -v).reverse(), ...ciag(X0, X1, kr * 1.2), ...sk], zs = [...sk.map(v => -v).reverse(), ...ciag(Z0, Z1, kr * 1.2), ...sk];
      const g = cur.graph ? h : ziemia, sj = cur.skraj, n = xs.length, m = zs.length, D = new Float32Array(n * m).fill(1e3); if (poziom > -9) { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (g(xs[i], zs[j]) < poziom) D[j * n + i] = 0; const kk = (X1 - X0) / Math.round((X1 - X0) / (kr * 1.2)); for (let k = n; k < n * m; k++) D[k] = Math.min(D[k], k % n ? D[k - 1] + kk : 1e3, D[k - n] + kk); for (let k = n * m - n - 1; k >= 0; k--) D[k] = Math.min(D[k], k % n < n - 1 ? D[k + 1] + kk : 1e3, D[k + n] + kk); }
      const s = siatka(xs, zs, (x, z, k) => {
        const y = g(x, z), N = gladko(.22, .78, szum(x + 40, z, .075)); let b = 9; for (const p of kal) { const R = p.r * POGODA.ulewa.rozlew, d = Math.hypot(p.x - x, p.z - z); if (d > R * 1.2) continue; b = Math.min(b, d / R + (szum(x, z, .3) - .5) * .5 + Math.abs(y - p.y) * (cur.graph ? 9 : 2.2) + (cur.graph && d > p.r ? 9 : 0)); }
        const kraj = sj ? Math.max(0, Math.abs(x) - sj[0] + 3, Math.abs(z) - sj[1] + 3) * .4 : 0, lawa = World.lava && World.lava(x, z) < 1.1; return [y, lawa || !o ? 99 : y < poziom ? 0 : o.nier * (poziom > -9 ? N * .55 + Math.min(1, D[k] / 32) * .45 : N) + kraj, lawa ? 9 : b + kraj * 3]; });
      s.g.computeVertexNormals(); const mt = matWody(), w = cur.lustra && cur.lustra[0]; if (w) {      // ta sama faktura i skala co woda na mapie
        w.updateWorldMatrix(true, false); const q = w.geometry.attributes, a = V3(), W = []; for (const i of [0, 1, 2, q.position.count - 1, q.position.count >> 1]) { a.fromBufferAttribute(q.position, i).applyMatrix4(w.matrixWorld); W.push([a.x, a.z, q.uv.getX(i), q.uv.getY(i)]); } const uk = (e, f) => { let A = 0, B = W[0][e + 2], best = 0; for (const c of W) for (const d of W) if (Math.abs(c[e] - d[e]) > best) { best = Math.abs(c[e] - d[e]); A = (c[e + 2] - d[e + 2]) / (c[e] - d[e]); B = c[e + 2] - A * c[e]; } return [A, B]; }, [a1, b1] = uk(0), [a2, b2] = uk(1), uv = new Float32Array(n * m * 2); for (let k = 0; k < n * m; k++) { uv[k * 2] = s.p[k * 3] * a1 + b1; uv[k * 2 + 1] = s.p[k * 3 + 2] * a2 + b2; } s.g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
      const t = Graf.tafla(new THREE.Mesh(s.g, mt)); t.receiveShadow = true; t.frustumCulled = false; t.renderOrder = 1; t.visible = false; scene.add(t); P.w = { ...s, o: t, xs, zs, i0: sk.length, kr: xs[sk.length + 1] - xs[sk.length], krz: zs[sk.length + 1] - zs[sk.length], kal, op: o, od: o ? o.od ?? poziom : -99 }; }
  }
  function zwolnij() { if (!P) return; for (const k of ['s', 'w']) if (P[k]) { scene.remove(P[k].o); P[k].g.dispose(); } P = null; }

  // poziom wody i zasięg kałuż dla ilości wody od 0 do 1
  const wylej = v => { const o = P.w.op; U.uP.value = v ? .12 + Math.sqrt(v) * .98 : 0; U.uL.value = o && v > .004 ? P.w.od + (o.do - P.w.od) * v ** 1.35 : -99; };

  const api = {
    // tempo2: własne czasy ulewy w trybie, w którym trwa krócej { max, rosnie, opada, mgla }; null = zwykła pogoda
    tempo2: null,
    // liczy coś tak, jakby na mapie było tyle wody
    przyWodzie(v, f) { if (!P) return f(); const w = this.woda; this.woda = v; wylej(v); const r = f(); this.woda = w; wylej(w); return r; },
    U, zaspy: 0, woda: 0, przygotuj, get pole() { return P; }, mSnieg: 0, mDeszcz: 0, mCukier: 0, wDymie: 0, zasieg: 1e3,
    get grubosc() { return this.zaspy * POGODA.snieg.gruby; },
    zeruj() { this.tempo2 = null; this.zaspy = this.woda = this.mSnieg = this.mDeszcz = this.mCukier = this.wDymie = 0; this.zasieg = 1e3; slad.fill(0); brudny = true; pogK = null; przybor = 0; koszt = 0; U.uL.value = -99; U.uGr.value = U.uP.value = 0; },
    // ---------- głębokości w danym miejscu ----------
    snieg(x, z, y) {
      if (!P || this.zaspy < .01) return 0; const s = P.s, i = Math.round((x - X0) / s.kr), j = Math.round((z - Z0) / s.krz); if (i < 0 || j < 0 || i >= s.n || j >= s.m) return 0; const k = j * s.n + i; if (y !== undefined && Math.abs(s.p[k * 3 + 1] - y) > .7) return 0;
      const u = Math.round((x / PX + .5) * SN), v = Math.round((z / PZ + .5) * SM); return this.grubosc * s.a[k * 3] * (1 - (slad[clamp(v, 0, SM - 1) * SN + clamp(u, 0, SN - 1)] || 0) / 255);
    },
    // jak głęboko jest woda z ulewy nad punktem y; bez y liczy od ziemi
    glebia(x, z, y) {
      if (!P || this.woda < .004) return 0; const w = P.w, i = Math.round((x - X0) / w.kr), j = Math.round((z - Z0) / w.krz); if (i < 0 || j < 0 || i >= w.n - 2 * w.i0 || j >= w.m - 2 * w.i0) return 0;
      const k = (j + w.i0) * w.n + i + w.i0, g = w.p[k * 3 + 1], zal = U.uL.value - g - w.a[k * 3], kal = Math.min(U.uP.value - w.a[k * 3 + 1], .7) * POGODA.ulewa.kaluza; if (zal <= 0 && kal <= 0) return 0; return Math.max(0, g + Math.max(Math.min(U.uL.value - g, zal * 2.5), kal) - (y ?? g));
    },
    lustro(x, z) { const g = this.glebia(x, z); return g > .01 ? (cur.graph ? null : ziemia(x, z) + g) : null; },
    // wydeptuje śnieg wokół punktu
    depcz(x, z, r, k = 1) {
      const K = SN / PX, a = (x + PX / 2) * K, b = (z + PZ / 2) * K, R = r * K; for (let j = Math.max(0, Math.floor(b - R)); j <= Math.min(SM - 1, b + R); j++) for (let i = Math.max(0, Math.floor(a - R)); i <= Math.min(SN - 1, a + R); i++) { const d = Math.hypot(i - a, j - b) / R, v = 255 * Math.min(1, (1 - d) * 2.6) * k; if (d < 1 && slad[j * SN + i] < v) { slad[j * SN + i] = v; brudny = true; } }
    },
    // jak szybko idzie się w tym miejscu (1 = normalnie); śnieg liczy się przed nogami, więc wydeptaną ścieżką idzie się szybko
    tempo(s) {
      s.wZaspie = 0; let k = 1; if (!s.ground) return 1;
      if (this.zaspy > .01 && !s.naLodzie) { const v = Math.hypot(s.wish.x, s.wish.z), l = v > .1 ? .95 / v : 0, g = Math.max(this.snieg(s.p.x + s.wish.x * l, s.p.z + s.wish.z * l, s.p.y), this.snieg(s.p.x + s.wish.x * l * .75, s.p.z + s.wish.z * l * .75, s.p.y)); s.wZaspie = g; k = Math.max(POGODA.snieg.najwolniej, 1 - g * POGODA.snieg.wolno); if (g < .1) k = 1; }
      if (this.woda > .02) { const g = this.glebia(s.p.x, s.p.z, s.p.y); k *= 1 - POGODA.ulewa.brod * gladko(.18, .85, g); } return k;
    },
    // ---------- krok: w - trwająca akcja, t - ile jeszcze potrwa ----------
    krok(dt, w, t, S, pojazdy) {
      const sn = POGODA.snieg, ul = POGODA.ulewa, do_ = (v, c, a, b) => v + clamp(c - v, -dt / b, dt / a), u2 = this.tempo2, z = u2 ? u2.mgla : POGODA.mglaZnika;
      this.mSnieg = do_(this.mSnieg, w === 'snieg' ? 1 : 0, 7, z); this.mDeszcz = do_(this.mDeszcz, w === 'ulewa' ? 1 : 0, 7, z); this.mCukier = do_(this.mCukier, w === 'cukier' ? 1 : 0, 3, z);
      this.zaspy = do_(this.zaspy, w === 'snieg' ? 1 : 0, sn.rosnie, sn.topnieje); this.woda = u2 ? do_(this.woda, w === 'ulewa' ? u2.max : 0, u2.rosnie / u2.max, u2.opada / u2.max) : do_(this.woda, w === 'ulewa' ? 1 : 0, ul.rosnie, ul.opada);
      let q = 0; for (const [k, D] of this.mgly()) q = Math.max(q, k / D); this.zasieg = q > 0 ? 1 / Math.max(q, .0033) : 1e3;
      if (!P || P.map !== cur) return;
      U.uGr.value = this.grubosc; const o = P.w.op; wylej(this.woda); const lustro = World.level ?? (World.terrain || !World.lake ? null : -.25); przybor = o && lustro !== null && this.woda > .004 ? U.uL.value - lustro : 0;
      if (this.zaspy > .01) { for (const s of S) if (s.ground && !s.naLodzie && this.snieg(s.p.x, s.p.z, s.p.y) > 0) this.depcz(s.p.x, s.p.z, s.lezy || s.tied || s.slide > 0 || !s.alive ? .8 : sn.slad); for (const v of pojazdy) if (!v.pilka) this.depcz(v.c.x, v.c.z, 1.5); }
      else if (sladC) { slad.fill(0); brudny = true; } sladC = this.zaspy > .01;
      if (w === 'snieg' && (zasyp += dt * 255 / sn.zasypie) >= 3) { zasyp -= 3; for (let i = 0; i < slad.length; i++) if (slad[i]) slad[i] = Math.max(0, slad[i] - 3); brudny = true; }
      if ((koszt -= dt) <= 0) { koszt = 1; this.koszty(); }
    },
    // ile razy dłużej idzie się przez każdą kratkę siatki botów
    koszty() {
      if (cur.graph || this.zaspy < .08 && this.woda < .1) { pogK = null; return; } const K = pogK || (pogK = new Float32Array(NX * NZ)), sn = POGODA.snieg;
      for (let k = 0; k < NX * NZ; k++) { if (grid[k]) { K[k] = 1; continue; } const x = cellX(k % NX), z = cellZ((k / NX) | 0); let v = 1; if (this.zaspy >= .08) { let a = 9, b = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const g = this.snieg(x + i * .7, z + j * .7); a = Math.min(a, g); b += g / 9; } v = 1 / Math.max(sn.najwolniej, 1 - (a * .6 + b * .4) * sn.wolno); } if (this.woda >= .1) v /= 1 - POGODA.ulewa.brod * gladko(.18, .85, this.glebia(x, z)); K[k] = v; }
    },
    mgly() { return [[this.mSnieg, POGODA.snieg.mgla], [this.mDeszcz, POGODA.ulewa.mgla], [this.mCukier, POGODA.cukier.mgla]]; },
    // wysokość wody, w której widać odbicie
    tafla(o) { if (!P || this.woda < .02) return null; const w = P.w; if (w.op && U.uL.value > w.od + .1) return U.uL.value; let y = World.level != null ? U.uL.value : null, d = 16; for (const p of w.kal) { const e = Math.hypot(p.x - o.x, p.z - o.z) - p.r; if (e < d) { d = e; y = p.y + .06; } } return y; },
    // ---------- przed narysowaniem klatki ----------
    obraz(dt, ciemno, cieple) {
      if (brudny && sladT && (this.sT = (this.sT || 0) - (dt || .02)) <= 0) { this.sT = .1; brudny = false; sladT.needsUpdate = true; }
      if (P) { const tu = P.map === cur; P.s.o.visible = tu && (this.zaspy > .005 || cieple); P.w.o.visible = tu && (this.woda > .004 || cieple); if (cur.lustra) for (const w of cur.lustra) w.visible = !(przybor > .001); }
      // mgła: kolor i zasięg z tego, co akurat wisi w powietrzu, a w środku chmury dymu nie widać prawie nic
      const f = scene.fog; let q = 0, r = 0, g = 0, b = 0, sm = 0; const N = lerp(1, .2, night); for (const [i, [k, D]] of this.mgly().entries()) { if (k < .002) continue; const v = k / D; q = Math.max(q, v); sm += v; _c.set(['#e6eefa', '#a9b9c9', '#fff2f8'][i]); r += _c.r * v; g += _c.g * v; b += _c.b * v; }
      let kryje = 0; if (q > 0) { f.color.setRGB(r / sm, g / sm, b / sm).multiplyScalar(.9 * N); f.far = 1 / Math.max(q, 1 / 900); f.near = f.far * .1; kryje = clamp(40 / f.far * 1.3 - .12, 0, 1); } else { f.near = 5e3; f.far = 1e4; }
      if (ciemno > .01) { f.color.lerp(_c.setRGB(0, 0, 0), q > 0 ? ciemno : 1); f.near = Math.min(f.near, lerp(60, 6, ciemno)); f.far = Math.min(f.far, lerp(260, AKCJE.awaria.widok + 5.5, ciemno)); }
      const w = this.wDymie; if (w > .01) { f.color.lerp(_c.set(this.kolorDymu || '#ffffff').multiplyScalar(N * .8 * (1 - ciemno * .8)), w); f.near = lerp(Math.min(f.near, 40), this.kamera - .5, w); f.far = lerp(Math.min(f.far, 90), this.kamera + 2.1, w); kryje = Math.max(kryje, w); }
      // niebo nie zna mgły, więc zasłania je kopuła w jej kolorze
      if (!mgT) { mgT = new THREE.Mesh(new THREE.SphereGeometry(185, 20, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false })); mgT.renderOrder = -5; mgT.frustumCulled = false; scene.add(mgT); }
      mgT.visible = kryje > .005 || cieple; mgT.material.opacity = kryje; mgT.material.color.copy(f.color); mgT.position.copy(World.cam.position);
    },
  };
  return api;
})();
