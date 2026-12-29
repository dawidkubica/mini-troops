// Lampy, które można rozbić. Rozbita nie świeci do końca meczu, a w pomieszczeniu robi się wokół niej ciemniej także w dzień.
// Lamp może być dużo, ale prawdziwych świateł jest tylko kilka: dostają je lampy najbliżej kamery.
const Swiatla = (() => {
  const ILE = 4, miejsca = []; let zarM = null, zgaszonaM = null, odlamek = null, skok = true;
  const czarny = new THREE.Color('#ffffff');
  function start() {
    // światło lampy bywa ujemne (przyciemnia pokój), więc kolor nie może spaść poniżej czerni
    THREE.ShaderChunk.opaque_fragment = 'outgoingLight = max(outgoingLight, vec3(0.));\n' + THREE.ShaderChunk.opaque_fragment;
    for (let i = 0; i < ILE; i++) { const l = new THREE.PointLight('#ffffff', 0, 40, 1.1); scene.add(l); miejsca.push({ l, lampa: null, k: 0 }); }
    zarM = Graf.swieci(new THREE.MeshBasicMaterial({ color: '#fff3b0' }), 1.5); zgaszonaM = mat({ color: '#59607a', roughness: .35, side: THREE.DoubleSide }, .6);
    odlamek = new THREE.ConeGeometry(1, 1.1, 5, 1, true); odlamek.translate(0, .45, 0);      // resztka szkła przy oprawce
  }
  // x, y, z   r: jak łatwo trafić   skala: wielkość żarówki   noc, dzien: siła światła   zas: zasięg światła
  // ciemno: o ile przygasa pokój po rozbiciu, zasC: w jakim promieniu   blisko: z jakiej odległości światło ma znaczenie
  // stale: nie da się rozbić   wlacz: czy świeci   zbita(true/false): co jeszcze zmienić   kol: własny kształt do trafiania
  function dodaj(o) {
    const q = { r: .7, skala: .4, noc: 0, dzien: 0, zas: 40, ciemno: 0, zasC: 20, blisko: 90, zbitaT: false, ...o, kolor: new THREE.Color(o.kolor || '#ffd98a') };
    if (!q.stale) {
      if (!q.mesh) { q.zar = new THREE.Mesh(G.sphL, zarM); q.zar.position.set(q.x, q.y, q.z); q.zar.scale.setScalar(q.skala); root.add(q.zar); }
      q.col = q.kol ? q.kol(q) : colSph(q.x, q.y, q.z, q.r, { climb: false, nav: false, ghost: true }); q.col.zar = q;
    }
    (cur.lampy = cur.lampy || []).push(q); return q;
  }
  // lampa wisząca: sznur, klosz i żarówka
  function wisi(x, y, z, sufit, r, kolor, o) {
    P().add(limb([x, y + r * 1.6, z], [x, sufit, z], Math.max(.05, r * .06)), '#59627a'); P().add(new THREE.ConeGeometry(r * 2.1, r * 1.5, 24, 1, true), kolor, xf(x, y + r * .95, z)); P().add(G.sphL, '#ffffff', xf(x, y + r * 1.68, z, 0, 0, 0, r * .3));
    return dodaj({ x, y, z, skala: r, r: Math.max(.7, r * 2), ...o });
  }
  const P = () => deco.plastic;
  function wyglad(q) {
    const pali = !q.zbitaT && (!q.wlacz || q.wlacz()) && Akcje.ciemno < .5; if (q.zar && q.stan !== (q.zbitaT ? 2 : +pali)) { q.stan = q.zbitaT ? 2 : +pali; q.zar.material = pali ? zarM : zgaszonaM; q.zar.geometry = q.zbitaT ? odlamek : G.sphL; }
    return pali;
  }
  function zbij(q, at, moj) {
    if (q.zbitaT) return; q.zbitaT = true; q.col.on = false; for (const m of miejsca) if (m.lampa === q) m.k = 0; if (q.zbita) q.zbita(true); wyglad(q);
    const p = q.srodek ? at.clone() : V3(q.x, q.y, q.z), s = q.skala; Snd.lampa(p); flash(p, '#fff3b0', 40); ring(p, '#fff3b0', 2 + s, .25);
    burst(p, ['#fff3b0', '#ffd23f', '#ffffff'], 14, 6, .14, .5, .3); burst(p, ['#e9fbff', '#bfeaff', '#ffffff', '#ffeeb0'], 34, 4, .16 + s * .1, 1.6, .6); if (moj) World.say('Brzdęk! Lampa rozbita');
  }
  function reset() { if (cur.lampy) for (const q of cur.lampy) { if (q.zbitaT) { q.zbitaT = false; q.col.on = true; if (q.zbita) q.zbita(false); } wyglad(q); } for (const m of miejsca) { m.lampa = null; m.k = 0; m.l.intensity = 0; } skok = true; }
  const NOCNE = .42;      // nocą lampy tylko lekko rozjaśniają półmrok
  const moc = q => q.zbitaT ? -q.ciemno * hemi.intensity : !q.wlacz || q.wlacz() ? lerp(q.dzien, q.noc * NOCNE, night) * (q.moc ? q.moc() : 1) : 0;
  function krok(dt) {
    // awaria zasilania: lampy gasną, a jedno ze świateł staje się lampką na hełmie gracza
    const c = Akcje.ciemno; if (c > .02) { for (const q of cur.lampy || []) wyglad(q); const s = Akcje.h.me(), l = miejsca[0].l; for (const m of miejsca) { m.lampa = null; m.k = 0; m.l.intensity = 0; } l.position.set(s.p.x, s.p.y + 2.5, s.p.z); l.color.set('#fff1c9'); l.decay = .6; l.distance = AKCJE.awaria.widok + 2; l.intensity = 5.5 * c; skok = true; return; }
    const L = []; for (const q of cur.lampy || []) { wyglad(q); q.sila = moc(q); const d = Math.hypot(q.x - World.cam.position.x, q.y - World.cam.position.y, q.z - World.cam.position.z); q.dal = miejsca.some(m => m.lampa === q) ? d * .85 : d; if (Math.abs(q.sila) > .01 && d < q.blisko) L.push(q); }
    L.sort((a, b) => a.dal - b.dal); L.length = Math.min(L.length, ILE);
    for (const m of miejsca) if (m.lampa && !L.includes(m.lampa)) { m.k -= dt * 3; if (m.k <= 0 || skok) { m.lampa = null; m.k = 0; m.l.intensity = 0; } }
    for (const q of L) if (!miejsca.some(m => m.lampa === q)) { const m = miejsca.find(m => !m.lampa); if (m) { m.lampa = q; m.k = 0; m.l.position.set(q.x, q.y - (q.nizej || 0), q.z); } }
    for (const m of miejsca) { const q = m.lampa; if (!q) continue; if (L.includes(q)) m.k = skok ? 1 : Math.min(1, m.k + dt * 3); const c = q.zbitaT; m.l.color.copy(c ? czarny : q.kolor); m.l.decay = c ? 0 : 1.1; m.l.distance = c ? q.zasC : q.zas; m.l.intensity = q.sila * m.k; }
    skok = false;
  }
  return { start, dodaj, wisi, zbij, reset, krok, miejsca };
})();
