// Tryb „Porządek w pokoju”: spokojna zabawa bez broni. Podróżnicy zbierają śmieci rozrzucone po mapie
// i wrzucają je do pięciu koszy w swojej bazie. Dobry kosz daje punkt, zły wypluwa śmieć przed siebie.
// Punktów ujemnych nie ma. Pełny opis zasad jest w docs/porzadek.md.

// czas: długość meczu w sekundach, ile: ile śmieci leży na mapie (po równo z każdej frakcji), plecak: ile sztuk jednej frakcji można nieść
// zasieg: z jak daleka się podnosi, wrzut: co ile sekund wpada do kosza jedna sztuka, instrukcja: po ilu sekundach sama znika plansza „Co gdzie wrzucamy?”
// kosz: odstep - najmniejsza odległość między koszami jednej bazy, zasieg - jak blisko kosza trzeba podejść, żeby wrzucić,
//   kat - wrzuca się tylko od przodu: cosinus kąta między przodem kosza a kierunkiem do gracza musi być większy
// wyplun: jak daleko i pod jakim kątem zły kosz odrzuca śmieć   koniec: ile sekund po wrzuceniu ostatniego śmiecia kończy się mecz
// bot: podnosi - po ilu sekundach przy śmieciu go podnosi, myli - jak często wybiera zły kosz (koledzy gracza zawsze jak „normalni”), zbiera - w jakim promieniu dobiera drugą sztukę tej samej frakcji
const PORZADEK = {
  czas: 240, ile: 120, plecak: 3, zasieg: 1.9, wrzut: .35, instrukcja: 20, koniec: 1.6,
  kosz: { odstep: 4.2, zasieg: 1.4, kat: .3 }, wyplun: { daleko: [2.4, 3.3], kat: .45 },
  mapy: ['pokoj', 'sklep', 'wulkan', 'osiedle', 'jezioro', 'basn', 'forteca', 'dywan', 'wanna', 'ogrod', 'lozko'],
  bot: { podnosi: { latwy: .8, normalny: .4, trudny: .2 }, myli: { latwy: .16, normalny: .08, trudny: .03 }, zbiera: 10 },
};
// kosze stoją w każdej bazie w tej samej kolejności; jasny: pokrywa, ciemny: spód
const FRAKCJE = [
  { id: 'plastik', nazwa: 'Plastik', kosz: 'żółty', doKosza: 'do żółtego kosza', kolor: '#ffd23f', jasny: '#ffe680', ciemny: '#c99a12', opis: 'Plastikowe butelki, kubeczki po jogurcie, zakrętki i słomki.' },
  { id: 'metal', nazwa: 'Metal', kosz: 'czerwony', doKosza: 'do czerwonego kosza', kolor: '#e8463c', jasny: '#c9d1da', ciemny: '#a52a22', opis: 'Puszki po napojach, wieczka od słoików, kapsle i spinacze.' },
  { id: 'papier', nazwa: 'Papier', kosz: 'niebieski', doKosza: 'do niebieskiego kosza', kolor: '#2f8fe0', jasny: '#7cc0ff', ciemny: '#1d5fa3', opis: 'Kulki ze zmiętego papieru, kartoniki po przekąskach, paragony i chusteczki.' },
  { id: 'bio', nazwa: 'Bio', kosz: 'brązowy', doKosza: 'do brązowego kosza', kolor: '#9a6438', jasny: '#c48a58', ciemny: '#6b4122', opis: 'Resztki jedzenia: ogryzki, skórki od banana, skorupki jajek i fusy z kawy.' },
  { id: 'specjalne', nazwa: 'Specjalne', kosz: 'fioletowy', doKosza: 'do fioletowego kosza', kolor: '#8f4bd6', jasny: '#c29bff', ciemny: '#5e2b99', opis: 'Zużyte baterie, stare kable i pęknięte żarówki. W domu oddaje się je do PSZOK-u albo do sklepu.' },
];
const frakcja = id => FRAKCJE.find(f => f.id === id);
// biernik: „Niesiesz zgniecioną butelkę”
const ODPADY = [
  { id: 'butelka', f: 'plastik', nazwa: 'Zgnieciona butelka', b: 'zgniecioną butelkę' }, { id: 'kubeczek', f: 'plastik', nazwa: 'Kubeczek po jogurcie', b: 'kubeczek po jogurcie' }, { id: 'zakretka', f: 'plastik', nazwa: 'Zakrętka', b: 'zakrętkę' }, { id: 'slomka', f: 'plastik', nazwa: 'Słomka', b: 'słomkę' },
  { id: 'puszka', f: 'metal', nazwa: 'Pognieciona puszka', b: 'pogniecioną puszkę' }, { id: 'wieczko', f: 'metal', nazwa: 'Wieczko', b: 'wieczko' }, { id: 'kapsel', f: 'metal', nazwa: 'Kapsel', b: 'kapsel' }, { id: 'spinacz', f: 'metal', nazwa: 'Spinacz', b: 'spinacz' },
  { id: 'kulka', f: 'papier', nazwa: 'Zmięty papier', b: 'zmięty papier' }, { id: 'kartonik', f: 'papier', nazwa: 'Kartonik po przekąskach', b: 'kartonik' }, { id: 'paragon', f: 'papier', nazwa: 'Paragon', b: 'paragon' }, { id: 'chusteczka', f: 'papier', nazwa: 'Chusteczka', b: 'chusteczkę' },
  { id: 'ogryzek', f: 'bio', nazwa: 'Ogryzek', b: 'ogryzek' }, { id: 'banan', f: 'bio', nazwa: 'Skórka od banana', b: 'skórkę od banana' }, { id: 'skorupki', f: 'bio', nazwa: 'Skorupki jajka', b: 'skorupki jajka' }, { id: 'fusy', f: 'bio', nazwa: 'Fusy z kawy', b: 'fusy z kawy' },
  { id: 'bateria', f: 'specjalne', nazwa: 'Zużyta bateria', b: 'zużytą baterię' }, { id: 'kabel', f: 'specjalne', nazwa: 'Stary kabel', b: 'stary kabel' }, { id: 'zarowka', f: 'specjalne', nazwa: 'Pęknięta żarówka', b: 'pękniętą żarówkę' },
];
// „2 wyplute śmieci”, „5 wyplutych śmieci”
const kilka = n => n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14);
const zaokr = v => Math.round(v * 100);

// krótkie podpisy nad śmieciami na mapie
const KROTKO = { butelka: 'Butelka', kubeczek: 'Kubeczek', puszka: 'Puszka', kulka: 'Papier', kartonik: 'Kartonik', banan: 'Skórka', skorupki: 'Skorupki', fusy: 'Fusy', bateria: 'Bateria', kabel: 'Kabel', zarowka: 'Żarówka' };
const Porzadek = {
  on: false, S: [], kosze: [[], []], obraz: {}, plotno: {}, h: null, gotowe: false,
  // h: { soldiers, score, me(), gracz(s), zegar(), poziom(), toast(t, ile), kamera(), wGrze(), zart() }
  // modele budują się z własnym, stałym losem: śmieci wyglądają zawsze tak samo, a reszta gry dostaje te same liczby losowe co bez tego trybu
  build(h) { const R0 = Math.random; let z = 20251; Math.random = () => (z = z * 16807 % 2147483647) / 2147483647; try { this.zbuduj(h); } finally { Math.random = R0; } },
  zbuduj(h) {
    this.h = h; this.modele = {}; for (const o of ODPADY) this.modele[o.id] = this.model(o.id);
    this.obrazki();
    this.kosze = [0, 1].map(t => FRAKCJE.map((f, i) => this.kosz(i, t)));
    this.obrazKosza = FRAKCJE.map((f, i) => this.zdjecie(this.kosze[0][i].g, 200, 1.15));
    this.r.dispose(); this.r.forceContextLoss(); this.r = null;
    // śmieci: stała pula modeli, każdy z małym kółkiem na ziemi, żeby łatwiej je dostrzec
    const kolo = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, depthWrite: false });
    this.S = Array.from({ length: PORZADEK.ile }, (_, i) => { const g = new THREE.Group(), m = new THREE.Mesh(this.modele.butelka.geometry, M.plastic); m.castShadow = true; g.add(m); g.visible = false; scene.add(g); Graf.ruchomy(g); const o = new THREE.Mesh(new THREE.TorusGeometry(.5, .035, 6, 28).rotateX(Math.PI / 2), kolo); o.visible = false; o.renderOrder = 3; scene.add(o); return { i, g, m, kolo: o, p: V3(), stan: 'brak', f: 'plastik', typ: 'butelka', faza: rnd(6) }; });
  },

  // ---------- modele śmieci ----------
  // każdy ma około pół metra i stoi na y = 0; kulki papieru i chusteczki są pogniecione losowo, ale zawsze tak samo
  model(id) {
    const q = new Merge(), P = Math.PI, zgniec = (r, d, s) => { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.sin(x * 41.3 + y * 17.1 + z * 29.7) * 43758.5, k = 1 + (h - Math.floor(h) - .5) * s; p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
    const rurka = (pts, r, k) => q.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), pts.length * 8, r, 7), k);
    switch (id) {
      case 'butelka': q.add(G.cyl, '#a9e4ff', xf(-.04, .08, 0, .35, 0, P / 2, .075, .46, .13)); q.add(G.cyl, '#c9f0ff', xf(.1, .08, 0, -.3, 0, P / 2, .085, .2, .12)); q.add(G.cyl, '#ff5a5f', xf(-.06, .08, 0, .35, 0, P / 2, .08, .14, .135)); q.add(G.cone, '#a9e4ff', xf(.27, .08, 0, 0, 0, -P / 2, .075, .14, .075)); q.add(G.cyl, '#2f7de1', xf(.36, .08, 0, 0, 0, P / 2, .045, .06, .045)); break;
      case 'kubeczek': q.add(new THREE.CylinderGeometry(.16, .12, .3, 20), '#fff8ef', xf(0, .15, 0)); q.add(new THREE.CylinderGeometry(.163, .145, .09, 20), '#ff8fc2', xf(0, .19, 0)); q.add(G.cyl, '#d9dde6', xf(.07, .31, .02, .1, 0, .45, .17, .012, .17)); q.add(G.sphL, '#ffc6dd', xf(.02, .3, -.04, 0, 0, 0, .09, .03, .09)); break;
      case 'zakretka': q.add(G.cyl, '#2fbf5b', xf(0, .07, 0, 0, 0, 0, .16, .14, .16)); q.add(G.cyl, '#7be36b', xf(0, .145, 0, 0, 0, 0, .13, .012, .13)); for (let i = 0; i < 16; i++) { const a = i * P / 8; q.add(G.box, '#25964a', xf(Math.cos(a) * .16, .07, Math.sin(a) * .16, 0, -a, 0, .02, .12, .03)); } break;
      case 'slomka': { const L = [[-.3, .05, -.06], [-.1, .05, -.03], [.1, .05, .01], [.2, .06, .03], [.27, .14, .07]]; for (let i = 0; i < L.length - 1; i++) q.add(limb(L[i], L[i + 1], .032), i % 2 ? '#ffffff' : '#ff4a5e'); for (let i = 0; i < L.length - 2; i++) q.add(G.sphL, i % 2 ? '#ff4a5e' : '#ffffff', xf(...L[i + 1], 0, 0, 0, .033)); break; }
      case 'puszka': q.add(G.cyl, '#e8463c', xf(-.11, .12, 0, 0, 0, P / 2 + .3, .12, .22, .11)); q.add(G.cyl, '#e8463c', xf(.11, .12, 0, 0, 0, P / 2 - .3, .12, .22, .11)); q.add(G.cyl, '#cfd6de', xf(0, .09, 0, 0, 0, P / 2, .075, .09, .1)); q.add(G.cyl, '#cfd6de', xf(-.23, .16, 0, 0, 0, P / 2 + .3, .118, .03, .108)); q.add(G.cyl, '#cfd6de', xf(.23, .16, 0, 0, 0, P / 2 - .3, .118, .03, .108)); q.add(G.cyl, '#ffffff', xf(-.13, .13, 0, 0, 0, P / 2 + .3, .123, .05, .113)); break;
      case 'wieczko': q.add(G.cyl, '#cfd6de', xf(0, .025, 0, 0, 0, 0, .2, .04, .2)); q.add(new THREE.TorusGeometry(.19, .022, 6, 28), '#aeb9cc', xf(0, .045, 0, P / 2, 0, 0)); q.add(G.cyl, '#ff5a5f', xf(0, .05, 0, 0, 0, 0, .12, .01, .12)); q.add(new THREE.TorusGeometry(.05, .014, 6, 14), '#9aa6b8', xf(.17, .06, 0, P / 2, 0, 0)); break;
      case 'kapsel': q.add(G.cyl, '#ffc21f', xf(0, .04, 0, 0, 0, 0, .15, .06, .15)); for (let i = 0; i < 18; i++) { const a = i * P / 9; q.add(G.cone, '#e0a000', xf(Math.cos(a) * .15, .025, Math.sin(a) * .15, 0, 0, 0, .035, .05, .035)); } q.add(G.cyl, '#e8463c', xf(0, .072, 0, 0, 0, 0, .09, .01, .09)); break;
      case 'spinacz': rurka([[-.25, .04, -.05], [.2, .04, -.05], [.26, .04, 0], [.2, .04, .05], [-.2, .04, .05], [-.25, .04, .01], [-.2, .04, -.02], [.15, .04, -.02], [.18, .04, .01]], .018, '#c6ccd6'); break;
      case 'kulka': q.add(zgniec(.2, 1, .45), '#f4f1e8', xf(0, .19, 0)); q.add(zgniec(.12, 1, .6), '#e6e1d2', xf(.1, .24, .08)); break;
      case 'kartonik': q.add(rbox(.36, .24, .22, .02), '#ff9f1c', xf(0, .12, 0, 0, .2, 0)); q.add(rbox(.2, .14, .01, .005), '#fff3c4', xf(-.02, .13, .11, 0, .2, 0)); q.add(G.box, '#e8871a', xf(-.02, .27, -.1, -.6, .2, 0, .34, .01, .14)); q.add(G.box, '#e8871a', xf(.02, .27, .1, .6, .2, 0, .34, .01, .14)); for (const [x, z] of [[-.08, 0], [.06, .03]]) q.add(G.sphL, '#ffd23f', xf(x, .25, z, 0, 0, 0, .05)); break;
      case 'paragon': for (let i = 0; i < 7; i++) { const a = i * .34, x = -.24 + i * .075, y = .02 + Math.max(0, i - 3) ** 2 * .018; q.add(G.box, '#fbfbf6', xf(x, y, 0, 0, 0, a * (i > 3 ? .5 : 0), .08, .008, .17)); if (i % 2) q.add(G.box, '#8a93a6', xf(x, y + .006, 0, 0, 0, a * (i > 3 ? .5 : 0), .012, .004, .13)); } break;
      case 'chusteczka': q.add(zgniec(.2, 1, .7), '#ffe3ef', xf(0, .1, 0, 0, 0, 0, 1.15, .55, 1)); q.add(zgniec(.11, 1, .6), '#ffd1e3', xf(-.1, .17, .05)); break;
      case 'ogryzek': q.add(G.sph, '#e8463c', xf(0, .08, 0, 0, 0, 0, .14, .09, .14)); q.add(G.sph, '#e8463c', xf(0, .37, 0, 0, 0, 0, .13, .08, .13)); q.add(new THREE.CylinderGeometry(.075, .06, .26, 14), '#fff2c9', xf(0, .22, 0)); for (const a of [0, 2.1, 4.2]) q.add(G.sphL, '#4a2c1a', xf(Math.cos(a) * .07, .23, Math.sin(a) * .07, 0, a, 0, .02, .03, .015)); q.add(limb([0, .44, 0], [.03, .55, 0], .015), '#6b4122'); q.add(G.sphL, '#5fc24a', xf(.08, .52, 0, 0, 0, -.6, .07, .025, .04)); break;
      case 'banan': for (let i = 0; i < 4; i++) { const a = i * P / 2 + .4; q.add(G.sph, '#ffd84a', xf(Math.cos(a) * .15, .04, Math.sin(a) * .15, 0, -a, 0, .2, .03, .07)); q.add(G.sphL, '#6b4122', xf(Math.cos(a) * .33, .04, Math.sin(a) * .33, 0, 0, 0, .025)); } q.add(new THREE.CylinderGeometry(.045, .07, .16, 12), '#ffd84a', xf(0, .1, 0)); q.add(G.cyl, '#6b4122', xf(0, .19, 0, 0, 0, 0, .03, .04, .03)); break;
      case 'skorupki': for (const [x, z, r, k] of [[-.08, 0, .14, 0], [.14, .06, .11, .5]]) { q.add(G.sph, '#fff3dd', xf(x, r * .55, z, k, 0, k * .6, r, r * .7, r)); q.add(G.cyl, '#fffdf7', xf(x, r * .95, z, k, 0, k * .6, r * .86, .012, r * .86)); for (let i = 0; i < 9; i++) { const a = i * .7; q.add(G.cone, '#f5e3c4', xf(x + Math.cos(a) * r * .88, r * 1.02, z + Math.sin(a) * r * .88, k, 0, k * .6, .03, .07, .03)); } } break;
      case 'fusy': q.add(G.cone, '#4a2c1a', xf(0, .07, 0, 0, 0, 0, .24, .14, .24)); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .06 + (i % 3) * .06; q.add(G.sphL, i % 3 ? '#5a3520' : '#7a4a2a', xf(Math.cos(a) * r, .05 + (3 - i % 3) * .02, Math.sin(a) * r, 0, 0, 0, .05)); } break;
      case 'bateria': q.add(G.cyl, '#2b2b33', xf(-.03, .08, 0, 0, 0, P / 2, .08, .36, .08)); q.add(G.cyl, '#ffc21f', xf(.17, .08, 0, 0, 0, P / 2, .081, .12, .081)); q.add(G.cyl, '#cfd6de', xf(.25, .08, 0, 0, 0, P / 2, .03, .04, .03)); q.add(G.cyl, '#cfd6de', xf(-.215, .08, 0, 0, 0, P / 2, .07, .015, .07)); q.add(G.box, '#ffffff', xf(-.05, .16, 0, 0, 0, 0, .1, .006, .02)); q.add(G.box, '#ffffff', xf(-.05, .16, 0, 0, 0, 0, .02, .006, .1)); break;
      case 'kabel': rurka([[-.3, .03, .1], [-.18, .03, -.08], [0, .03, .06], [.12, .03, -.06], [.22, .03, 0]], .028, '#39405a'); q.add(rbox(.13, .1, .11, .03), '#f4f4f4', xf(.27, .05, 0)); for (const z of [-.025, .025]) q.add(limb([.33, .05, z], [.4, .05, z], .011), '#ffc21f'); break;
      case 'zarowka': q.add(G.sph, '#fff6b8', xf(.06, .15, 0, 0, 0, 0, .15)); q.add(G.cone, '#fff6b8', xf(-.1, .15, 0, 0, 0, P / 2, .08, .12, .08)); q.add(G.cyl, '#aeb9cc', xf(-.2, .15, 0, 0, 0, P / 2, .065, .12, .065)); for (const x of [-.24, -.2, -.16]) q.add(new THREE.TorusGeometry(.066, .012, 6, 16), '#8a93a6', xf(x, .15, 0, 0, P / 2, 0)); q.add(G.sphL, '#39405a', xf(-.27, .15, 0, 0, 0, 0, .03)); for (const [a, b] of [[[.05, .3, .0], [.12, .22, .05]], [[.12, .22, .05], [.1, .14, .12]], [[.12, .22, .05], [.2, .2, .04]]]) q.add(limb(a, b, .008), '#8a6d2a'); q.add(limb([-.02, .17, .02], [.06, .25, .02], .008), '#ff9f1c'); break;
    }
    return q.mesh(M.plastic);
  },

  // ---------- kosze ----------
  // kosz na kółkach z pokrywą na zawiasie, naklejką z obrazkiem i parą oczu; pasek w barwie drużyny
  kosz(i, t) {
    const F = FRAKCJE[i], c = TEAMS[t], g = new THREE.Group(), cialo = new THREE.Group(), put = fn => { const q = new Merge(); fn(q); return q.mesh(M.plastic); }; g.add(cialo);
    cialo.add(put(q => {
      q.add(rbox(1, 1.16, .86, .12), F.kolor, xf(0, .7, 0)); q.add(rbox(1.04, .18, .9, .06), F.ciemny, xf(0, .16, 0)); q.add(rbox(1.05, .1, .91, .04), c.body, xf(0, 1.16, 0));
      for (const s of [-1, 1]) { q.add(G.cyl, '#39405a', xf(s * .36, .1, -.38, 0, 0, P2, .1, .08, .1)); q.add(G.cyl, '#aeb9cc', xf(s * .4, .1, -.38, 0, 0, P2, .04, .03, .04)); }
      q.add(limb([-.3, 1.02, -.47], [.3, 1.02, -.47], .035), c.dark); for (const s of [-1, 1]) q.add(limb([s * .3, 1.02, -.47], [s * .3, .96, -.43], .035), c.dark);
      for (const s of [-1, 1]) { q.add(G.sph, '#ffffff', xf(s * .2, .97, .41, 0, 0, 0, .13, .13, .07)); }
    }));
    const oczy = new THREE.Group(); this.zrenica = this.zrenica || new THREE.MeshStandardMaterial({ color: '#1d2b53', roughness: .3 }); for (const s of [-1, 1]) { const o = new THREE.Mesh(G.sphL, this.zrenica); o.scale.set(.06, .07, .04); o.position.set(s * .19, .95, .47); oczy.add(o); } cialo.add(oczy);
    const nal = new THREE.Mesh(new THREE.PlaneGeometry(.82, .48), new THREE.MeshBasicMaterial({ map: this.etykieta(i) })); nal.position.set(0, .56, .436); cialo.add(nal);
    const pokrywa = new THREE.Group(); pokrywa.position.set(0, 1.29, -.45); pokrywa.add(put(q => { q.add(rbox(1.1, .12, .95, .05), F.jasny, xf(0, 0, .47)); q.add(rbox(.34, .07, .1, .03), F.ciemny, xf(0, .07, .88)); })); cialo.add(pokrywa);
    g.visible = false; scene.add(g); Graf.ruchomy(g); return { g, cialo, oczy, pokrywa, f: F.id, i, t, otw: 0, hop: 0, nie: 0, mrug: rnd(2, 6), p: V3() };
  },
  // naklejka na kosz: obrazek śmiecia z tej frakcji i nazwa
  etykieta(i) {
    const F = FRAKCJE[i], o = this.plotno[ODPADY.find(o => o.f === F.id).id];
    return tex(256, 150, (x, w, h) => { x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 22); x.fill(); x.lineWidth = 8; x.strokeStyle = '#1d2b53'; x.stroke(); if (o) x.drawImage(o, 8, 14, 112, 112); x.fillStyle = '#1d2b53'; x.textAlign = 'center'; x.textBaseline = 'middle'; const n = F.nazwa.toUpperCase(); x.font = `${n.length > 7 ? 30 : 40}px "Lilita One","Titan One",sans-serif`; x.fillText(n, 184, 76); });
  },

  // ---------- obrazki do planszy, naklejek i HUD ----------
  obrazki() {
    const r = this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true }); r.setSize(200, 200, false);
    const sc = this.sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#cde', 1.7)); const d = new THREE.DirectionalLight('#ffffff', 2.1); d.position.set(-2, 4, 3); sc.add(d); this.ok = new THREE.PerspectiveCamera(28, 1, .02, 60);
    for (const o of ODPADY) { const c = this.zdjecie(this.modele[o.id], 160, 1); this.plotno[o.id] = c; this.obraz[o.id] = c.toDataURL('image/png'); }
  },
  // rysuje model z ukosa do płótna w rozmiarze n × n; powieksz < 1 robi margines
  zdjecie(m, n, odd) {
    const r = this.r, p = m.parent, v = m.visible; this.sc.add(m); m.visible = true; r.setSize(n, n, false); const b = new THREE.Box3().setFromObject(m), c = b.getCenter(V3()), s = b.getSize(V3()).length() * odd;
    this.ok.position.copy(c).add(V3(.5, .55, .85).normalize().multiplyScalar(s / (2 * Math.tan(14 * Math.PI / 180)))); this.ok.lookAt(c); r.render(this.sc, this.ok);
    const k = document.createElement('canvas'); k.width = k.height = n; k.getContext('2d').drawImage(r.domElement, 0, 0); this.sc.remove(m); if (p) p.add(m); m.visible = v; return k;
  },
  // obraz na karcie trybu w menu: pięć koszy w rzędzie i kilka śmieci przed nimi
  scenaKarty() {
    const g = new THREE.Group(); this.kosze[0].forEach((q, i) => { const k = q.g.clone(); k.visible = true; k.position.set(-1.5 + i * .75, -.62, -.6); k.rotation.y = -.25 + i * .12; k.scale.setScalar(.62); g.add(k); });
    for (const [id, x, z, a] of [['butelka', -1.2, .5, .4], ['ogryzek', -.3, .6, 0], ['kulka', .5, .55, 0], ['bateria', 1.2, .5, -.5], ['puszka', .05, .9, .8]]) { const m = new THREE.Mesh(this.modele[id].geometry, M.plastic); m.position.set(x, -.62, z); m.rotation.y = a; m.scale.setScalar(.9); g.add(m); } return g;
  },

  // ---------- miejsca na mapie ----------
  // pięć koszy w rzędzie przed bazą, przodem do środka mapy, między koszami co najmniej odstep metrów;
  // gdy rząd się nie mieści, łuk wokół bazy (każdy kosz przodem na zewnątrz), a na końcu dowolne wolne miejsca w pobliżu
  miejscaKoszy() {
    if (cur.koszePoz) return cur.koszePoz; if (!cur.osiag) Ratunek.zasiegBotow(); const B = Tryb.spots().base, K = PORZADEK.kosz, sp = cur.base.flat(), gora = V3(0, 1, 0);
    const ok = (x, z, y0, L, odst, a) => {
      for (const d of [1.3, 2.6]) { const u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (!cur.osiag[toJ(v) * NX + toI(u)] || floorBlocked(u, v, .5) || Math.abs(Listonosz.wys(u, v) - y0) > .8) return null; }
      if (Math.abs(x) > 56 || Math.abs(z) > 41 || !cur.osiag[toJ(z) * NX + toI(x)] || floorBlocked(x, z, .8) || depthAt(x, z) > .02 || World.lava && World.lava(x, z) < 2.5) return null;
      const y = Listonosz.wys(x, z); if (Math.abs(y - y0) > .6) return null; for (const [u, v] of [[.8, 0], [-.8, 0], [0, .8], [0, -.8]]) if (Math.abs(Listonosz.wys(x + u, z + v) - y) > .3) return null;
      if (rayWorld(V3(x, y + .3, z), gora, 1.9).col || powerups.some(p => Math.hypot(p.x - x, p.z - z) < 2) || sp.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.7) || cols.some(c => (c.bounce || c.net) && Math.hypot(c.x - x, c.z - z) < (c.br || 2) + 1.5)) return null;
      return L.some(q => Math.hypot(q.x - x, q.z - z) < odst) ? null : y;
    };
    // rząd: d - obrót względem kierunku na rywali, D - odległość od bazy, sh - przesunięcie w bok
    const kat0 = t => Math.atan2(B[1 - t][1] - B[t][1], B[1 - t][0] - B[t][0]);
    const rzad = (t, d, D, sh) => { const b = B[t], f = kat0(t) + d, L = []; for (let i = 0; i < 5; i++) { const w = (i - 2) * K.odstep + sh, x = b[0] + Math.cos(f) * D - Math.sin(f) * w, z = b[1] + Math.sin(f) * D + Math.cos(f) * w, y = ok(x, z, b[2], L, K.odstep - .1, f); if (y === null) return null; L.push({ x, z, y, a: f }); } return L; };
    const odl = (t, L) => Math.max(...L.map(q => Math.hypot(q.x - B[t][0], q.z - B[t][1])));
    // osobno dla każdej bazy: rząd najbliżej bazy albo łuk, jeśli rząd wypada dużo dalej
    const luzem = t => { let rz = null; for (const d of [0, .3, -.3, .6, -.6, 1, -1]) for (const D of [4.2, 5.2, 3.4, 6.4, 7.6]) for (const sh of [0, 1.5, -1.5, 3, -3, 5, -5]) { const L = rzad(t, d, D, sh); if (L && (!rz || odl(t, L) < odl(t, rz))) rz = L; } const lk = luk(t); return rz && odl(t, rz) <= odl(t, lk) + 1.5 ? rz : lk; };
    const luk = t => {
      const b = B[t], a0 = kat0(t), miej = (a, R, L, odst, f = a) => { const x = b[0] + Math.cos(a) * R, z = b[1] + Math.sin(a) * R, y = ok(x, z, b[2], L, odst, f); return y === null ? null : { x, z, y, a: f }; };
      for (const R of [4.8, 5.6, 4.2, 6.6, 3.7, 7.6]) for (const d of [0, .45, -.45, .9, -.9, 1.5, -1.5, 2.2, -2.2, Math.PI]) { const st = 2 * Math.asin(Math.min(1, (K.odstep + .25) / 2 / R)), L = []; for (let i = 0; i < 5; i++) { const q = miej(a0 + d + (i - 2) * st, R, L, K.odstep); if (!q) break; L.push(q); } if (L.length === 5) return L; }
      const L = []; for (const odst of [K.odstep, 3.4, 2.8, 2.2]) { for (let R = 3.5; R <= 10 && L.length < 5; R += .5) for (let k = 0; k < 32 && L.length < 5; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .2, q = miej(a, R, L, odst); if (q) L.push(q); } if (L.length === 5) break; }
      while (L.length < 5) L.push({ x: b[0] + (L.length - 2) * 2, z: b[1], y: b[2], a: a0 }); L.sort((p, q) => ((p.a - a0 + 9.42) % 6.283) - ((q.a - a0 + 9.42) % 6.283)); return L;
    };
    // obie bazy tak samo: pierwszy układ, który pasuje do jednej bazy i, wprost albo w lustrze, do drugiej
    for (const D of [4.2, 5.2, 3.4, 6.4]) for (const d of [0, .3, -.3, .6, -.6]) for (const sh of [0, 1.5, -1.5, 3, -3]) { const A = rzad(0, d, D, sh); if (!A) continue; const Q = rzad(1, d, D, sh) || rzad(1, -d, D, -sh); if (Q) return cur.koszePoz = [A, Q]; }
    return cur.koszePoz = [luzem(0), luzem(1)];
  },
  // miejsca śmieci: po równo bliżej jednej i drugiej bazy oraz na środku, z dala od koszy; na środku tyle samo drogi od obu baz
  miejsca() {
    if (cur.porzadekPkt) return cur.porzadekPkt; if (!cur.osiag) Ratunek.zasiegBotow(); const B = Tryb.spots().base, KZ = this.miejscaKoszy().flat(), kat = cols.filter(c => c.bounce || c.net), C = [];
    const flood = b => { const F = new Int16Array(NX * NZ).fill(-1), Q = [freeCell(b[0], b[1])]; F[Q[0]] = 0; for (let q = 0; q < Q.length; q++) for (const e of [1, -1, NX, -NX]) { const k = Q[q] + e; if (k < 0 || k >= NX * NZ || Math.abs(k % NX - Q[q] % NX) > 1 || F[k] >= 0 || grid[k] || !wolnyKrok(Q[q], k)) continue; F[k] = F[Q[q]] + 1; Q.push(k); } return F; }, A = flood(B[0]), O = flood(B[1]);
    for (let k = 0; k < NX * NZ; k++) {
      if (A[k] < 0 || O[k] < 0 || !cur.osiag[k]) continue; const x = cellX(k % NX), z = cellZ((k / NX) | 0); if (Math.abs(x) > 55 || Math.abs(z) > 40 || floorBlocked(x, z, 1) || World.lava && World.lava(x, z) < 2.5) continue;
      const y = Listonosz.wys(x, z); if (depthAt(x, z) > .05 && Listonosz.woda(x, z) !== null) continue; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => Math.abs(Listonosz.wys(x + u, z + v) - y) > .5)) continue;
      if (KZ.some(q => Math.hypot(q.x - x, q.z - z) < 7) || B.some(b => Math.hypot(b[0] - x, b[1] - z) < 9) || powerups.some(p => Math.hypot(p.x - x, p.z - z) < 2) || kat.some(c => Math.hypot(c.x - x, c.z - z) < (c.br || 2) + 1.5)) continue;
      C.push({ x, z, y, a: A[k], b: O[k] });
    }
    const wybrane = [], min = p => { let m = 1e9; for (const q of wybrane) m = Math.min(m, Math.hypot(p.x - q.x, p.z - q.z)); return m; };
    // najdalszy od już wybranych, a wśród podobnie dalekich ten, który lepiej pasuje do reguły
    const najlepszy = (L, ocena) => { let b = null, bv = -1e9; for (const p of L) { if (p.u) continue; const v = Math.min(min(p), 10) - ocena(p); if (v > bv) { bv = v; b = p; } } return b; };
    const I = PORZADEK.ile, nS = Math.round(I * .375), nM = I - 2 * nS, bok = [0, 1].map(t => C.filter(p => { const u = (t ? p.b : p.a) / (p.a + p.b); return u > .16 && u < .44; })), srodek = C.filter(p => Math.abs(p.a - p.b) <= 2), wez = (L, oc) => { const p = najlepszy(L, oc); if (p) { p.u = true; wybrane.push(p); } return p; };
    const P = [];
    for (let i = 0; i < nS; i++) { const p = wez(bok[0], () => 0); if (!p) break; const q = wez(bok[1], r => Math.abs(r.b - p.a) * 4 + Math.abs(r.a - p.b) * 1.6); if (!q) { wybrane.pop(); break; } P.push({ ...p, strona: 0 }, { ...q, strona: 1 }); }
    for (let i = 0; i < nM; i++) { const p = wez(srodek.some(p => !p.u) ? srodek : C, r => Math.abs(r.a - r.b)); if (!p) break; P.push({ ...p, strona: -1 }); }
    // reszta wolnych kratek, gdy na bokach i na środku zabrakło miejsc
    for (let i = P.length; i < I; i++) { const p = wez(C, () => 0); if (!p) break; P.push({ ...p, strona: p.a < p.b ? 0 : p.a > p.b ? 1 : -1 }); }
    // za mało miejsca: obok już wybranych, ale nie jeden na drugim
    for (let i = 0; P.length < I && P.length && i < I * 40; i++) { const q = P[i % P.length], a = i * 2.4, d = 1 + (i / P.length | 0) % 3 * .5, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (floorBlocked(x, z, .4) || !cur.osiag[toJ(z) * NX + toI(x)] || Math.abs(Listonosz.wys(x, z) - q.y) > .3 || P.some(p => Math.hypot(p.x - x, p.z - z) < .9) || KZ.some(k => Math.hypot(k.x - x, k.z - z) < 5)) continue; P.push({ ...q, x, z, y: Listonosz.wys(x, z) }); }
    // ostatecznie: kolejne śmieci obok już wybranych
    for (let i = 0; P.length < I && P.length; i++) { const q = P[i % P.length], a = i * 2.4, x = q.x + Math.cos(a) * 1.4, z = q.z + Math.sin(a) * 1.4; P.push({ ...q, x, z, y: floorBlocked(x, z, .4) ? q.y : Listonosz.wys(x, z), x0: q.x, z0: q.z }); if (floorBlocked(x, z, .4)) { P[P.length - 1].x = q.x + .5; P[P.length - 1].z = q.z; } }
    return cur.porzadekPkt = P.map(p => ({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), y: +p.y.toFixed(2), strona: p.strona, a: p.a, b: p.b }));
  },

  // ---------- początek i koniec ----------
  start() {
    if (!this.h) return; this.on = true; this.gotowe = false; this.koniecT = 0; this.czas = 0; this.licznik = { dobre: [0, 0], zle: [0, 0] }; Tryb.gwiazdki(true);
    const KZ = this.miejscaKoszy(), P = this.miejsca();
    if (!cur.koszeCols) cur.koszeCols = KZ.map(L => L.map(q => colBox(q.x, q.y + .72, q.z, .98, 1.44, .84, Math.atan2(Math.cos(q.a), Math.sin(q.a)), { nav: false }))); for (const L of cur.koszeCols) for (const c of L) c.on = true;
    this.kosze.forEach((L, t) => L.forEach((q, i) => { const m = KZ[t][i]; q.p.set(m.x, m.y, m.z); q.wyj = V3(Math.cos(m.a), 0, Math.sin(m.a)); q.g.position.set(m.x, m.y + .02, m.z); q.g.rotation.y = Math.atan2(q.wyj.x, q.wyj.z); q.g.visible = true; q.otw = q.hop = q.nie = 0; q.pokrywa.rotation.x = 0; q.cialo.position.set(0, 0, 0); q.cialo.scale.set(1, 1, 1); }));
    // frakcje po równo; i-ty śmieć po stronie zielonych ma tę samą frakcję co i-ty po stronie pomarańczowych, a śmieci bez pary i środek dostają resztę
    const strona = t => P.filter(p => p.strona === t), tasuj = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }, kolej = n => tasuj(Array.from({ length: n }, (_, i) => FRAKCJE[i % 5].id));
    const para = Math.min(strona(0).length, strona(1).length), bok = kolej(para), ile = {}, typy = {}; for (const f of kolej(P.length)) ile[f] = (ile[f] || 0) + 1; for (const f of bok) ile[f] -= 2;
    const reszta = tasuj(Object.entries(ile).flatMap(([f, n]) => Array(Math.max(0, n)).fill(f))); while (reszta.length < P.length - 2 * para) reszta.push(FRAKCJE[reszta.length % 5].id);
    let a = 0, b = 0; P.forEach((p, i) => { const f = p.strona === 0 && a < para ? bok[a++] : p.strona === 1 && b < para ? bok[b++] : reszta.pop(), L = ODPADY.filter(o => o.f === f); typy[f] = (typy[f] ?? Math.floor(Math.random() * L.length)) + 1; const k = this.S[i]; k.f = f; k.typ = L[typy[f] % L.length].id; k.m.geometry = this.modele[k.typ].geometry; k.dom = p; k.p.set(p.x, p.y, p.z); k.stan = 'lezy'; k.by = null; k.lot = null; k.yaw = rnd(6.28); k.ladT = 0; k.g.visible = true; k.g.scale.setScalar(1); if (k.g.parent !== scene) scene.add(k.g); });
    for (let i = P.length; i < this.S.length; i++) { const k = this.S[i]; k.stan = 'brak'; k.g.visible = k.kolo.visible = false; }
    for (const s of this.h.soldiers) { ubierz(s, true); s.m.siatka.visible = false; s.smieci = []; s.dobre = s.zle = 0; s.frak = {}; s.najT = Infinity; s.pcel = null; s.zly = null; s.wezT = s.wrzutT = 0; s.safe = 0; s.poza = true; }
  },
  stop() {
    if (!this.h) return; const byl = this.on; if (byl) Tryb.gwiazdki(false); this.on = false; this.gotowe = false; for (const k of this.S) { this.zdejmij(k); k.stan = 'brak'; k.g.visible = k.kolo.visible = false; } for (const L of this.kosze) for (const q of L) q.g.visible = false;
    for (const m of MAPY) if (m.koszeCols) for (const L of m.koszeCols) for (const c of L) c.on = false; if (byl) for (const s of this.h.soldiers) { s.smieci = null; ubierz(s, false); }
  },
  get zostalo() { let n = 0; for (const k of this.S) if (k.stan !== 'brak' && k.stan !== 'kosz') n++; return n; },

  // ---------- podnoszenie i odkładanie ----------
  zdejmij(k) { if (k.by) { const i = k.by.smieci ? k.by.smieci.indexOf(k) : -1; if (i >= 0) k.by.smieci.splice(i, 1); k.by = null; } if (k.g.parent !== scene) { scene.add(k.g); k.g.rotation.set(0, 0, 0); } k.g.scale.setScalar(1); },
  // najbliższy śmieć w zasięgu ręki: tej samej frakcji co niesione albo dowolny, gdy ręce są puste
  zaReka(s, kazdy) { if (!s.alive || !s.smieci) return null; let b = null, bd = PORZADEK.zasieg; for (const k of this.S) { if (k.stan !== 'lezy' || Math.abs(k.p.y - s.p.y) > 2.2) continue; if (!kazdy && s.smieci.length && (k.f !== s.smieci[0].f || s.smieci.length >= PORZADEK.plecak)) continue; const d = Math.hypot(k.p.x - s.p.x, k.p.z - s.p.z); if (d < bd) { bd = d; b = k; } } return b; },
  podnies(s) {
    const k = this.zaReka(s), ja = this.h.gracz(s); if (!k) { const o = ja && this.zaReka(s, true); if (o) { const n = frakcja(s.smieci[0].f); this.h.toast(s.smieci.length >= PORZADEK.plecak ? 'Więcej nie uniesiesz. Najpierw wrzuć śmieci do kosza!' : 'Niesiesz ' + n.nazwa.toLowerCase() + '. Naraz tylko jeden rodzaj!'); Snd.empty(); } return false; }
    k.stan = 'niesie'; k.by = s; k.wzietoT = this.czas; s.poza = !this.kosze[s.team].some(q => this.przyKoszu(s, q)); s.smieci.push(k); s.m.up.add(k.g); k.g.rotation.set(0, 0, 0); k.g.scale.setScalar(.85); k.kolo.visible = false; this.ulozWRekach(s); burst(V3(k.p.x, k.p.y + .4, k.p.z), ['#ffffff', frakcja(k.f).kolor], 8, 3.5, .12, .5); Snd.smiec(s.p);
    if (ja) this.h.toast('Masz ' + ODPADY.find(o => o.id === k.typ).b + '!'); return true;
  },
  ulozWRekach(s) { s.smieci.forEach((k, i) => { k.g.position.set(0, .05 + i * .26, -.52); k.g.rotation.set(0, i * .9, 0); }); },
  uzyj(s) { if (s.cd > 0) return; s.cd = .25; this.podnies(s); },
  // R: odkłada na ziemię wszystko, co niesie
  odloz(s) { if (!s.smieci || !s.smieci.length || (s.odlT || 0) > this.czas) return; s.odlT = this.czas + .6; const n = s.smieci.length; for (let i = 0; i < n; i++) { const k = s.smieci[s.smieci.length - 1], a = s.yaw + (i - (n - 1) / 2) * .6; this.zdejmij(k); this.lec(k, V3(s.p.x, s.p.y + 1, s.p.z), V3(s.p.x - Math.sin(a) * 1.2, s.p.y, s.p.z - Math.cos(a) * 1.2), .45, .8); } Snd.paczkaSpada(s.p); },
  // wypadł poza mapę: śmieci wracają na swoje miejsca
  lose(s) { if (!s.smieci) return; while (s.smieci.length) { const k = s.smieci[0]; this.zdejmij(k); k.stan = 'lezy'; k.p.set(k.dom.x, k.dom.y, k.dom.z); k.g.position.copy(k.p); } },
  // lot po łuku do punktu cel; miejsce lądowania sprawdza listonosz.js (woda, lawa, trampoliny, przepaść)
  lec(k, z0, cel, T, h, przez) {
    const g = Listonosz.gdzie(cel), m = g.plywa || g.wysoko ? g.brzeg || Ratunek.miejsce(g.p) || g.p : g.p, tor = [], luk = (a, b, hh, n) => { for (let i = 1; i <= n; i++) { const u = i / n; tor.push(V3().lerpVectors(a, b, u).setY(lerp(a.y, b.y, u) + Math.sin(u * Math.PI) * hh)); } };
    tor.push(z0.clone()); if (przez) { luk(z0, przez, .5, 6); luk(przez, m, h, 12); } else luk(z0, m, h, 12); k.stan = 'leci'; k.lot = { tor, T, u: 0 }; k.p.copy(z0); k.g.visible = true;
  },

  // ---------- kosze: wrzut i wyplucie ----------
  wrzuc(s, q) {
    const k = s.smieci[s.smieci.length - 1], me = this.h.me(), ja = s === me, F = frakcja(k.f), Q = frakcja(q.f), zart = this.h.zart(), nazwa = ODPADY.find(o => o.id === k.typ); this.zdejmij(k); this.ulozWRekach(s); if (!s.smieci.length) s.zly = null;
    const gora = V3(q.p.x, q.p.y + 1.45, q.p.z), z0 = V3(s.p.x, s.p.y + 1.1, s.p.z);
    if (k.f === q.f) {
      k.stan = 'wpada'; k.lot = { tor: [z0, V3().lerpVectors(z0, gora, .5).setY(Math.max(z0.y, gora.y) + .5), gora], T: .28, u: 0 }; k.q = q; q.otw = 1; q.jeT = .5;
      this.h.score[s.team]++; s.pts++; s.dobre++; this.licznik.dobre[s.team]++; s.frak[k.f] = (s.frak[k.f] || 0) + 1; s.najT = Math.min(s.najT, this.czas - k.wzietoT);
      if (ja) this.h.toast((zart ? pick(['Mniam! Kosz zadowolony. ', 'Pyszne! Kosz mlaska. ', 'Idealnie! Kosz się uśmiecha. ']) : 'Dobrze! ') + '+1');
    } else {
      // zły kosz: śmieć wpada, kosz podskakuje, kręci „nie” i wypluwa go przed siebie
      const W = PORZADEK.wyplun, a = Math.atan2(q.wyj.z, q.wyj.x) + rnd(-W.kat, W.kat), d = rnd(...W.daleko); this.lec(k, z0, V3(q.p.x + Math.cos(a) * d, q.p.y, q.p.z + Math.sin(a) * d), .95, 1.7, gora); k.ostatni = s;
      q.otw = 1; q.hop = .7; q.nie = .9; s.zle++; this.licznik.zle[s.team]++; Snd.wyplul(q.p); burst(gora, ['#ffffff', Q.kolor], 10, 4, .12, .6);
      if (ja) this.h.toast(zart ? pick([`Bleee! Kosz na ${Q.nazwa.toLowerCase()} wypluł ${nazwa.b}!`, `Ptfu! ${nazwa.nazwa} to nie ${Q.nazwa.toLowerCase()}!`, `Kosz kręci nosem. ${nazwa.nazwa} leci ${F.doKosza}.`, 'Hop! Kosz oddaje prezent. Zły adres!']) : `To nie ten kosz. ${nazwa.nazwa}: ${F.doKosza}.`, 2.6);
    }
  },

  // ---------- co klatkę ----------
  step(dt, time) {
    const S = this.h.soldiers, me = this.h.me(), L = PORZADEK; this.dt = dt; this.czas += dt; Tryb.bar = null;
    for (const k of this.S) this.krok(k, dt, time);
    for (const s of S) {
      if (!s.smieci) continue; s.wrzutT = Math.max(0, s.wrzutT - dt); if (!s.alive) continue; if (!this.h.gracz(s)) this.botKrok(s, dt);
      // wrzuca tylko ten, kto podszedł do kosza z zewnątrz: kto podniósł wypluty śmieć tuż przed koszem, musi najpierw odejść
      // bot wrzuca tylko do kosza, do którego idzie, a gracz musi stać przodem do kosza, więc idąc bokiem wzdłuż rzędu niczego nie wrzuci
      const gr = this.h.gracz(s), q = this.kosze[s.team].find(q => this.przyKoszu(s, q) && (gr ? -Math.sin(s.yaw) * (q.p.x - s.p.x) - Math.cos(s.yaw) * (q.p.z - s.p.z) > .35 * Math.hypot(q.p.x - s.p.x, q.p.z - s.p.z) : !s.smieci.length || !s.zly || s.zly.q === q)); if (!q) s.poza = true; else if (s.smieci.length && s.poza && s.wrzutT <= 0) { s.wrzutT = L.wrzut; this.wrzuc(s, q); }
    }
    for (const T of this.kosze) for (const q of T) this.koszKrok(q, dt, time);
    this.napisy(me);
    if (!this.gotowe && !this.zostalo) { this.koniecT += dt; if (this.koniecT > L.koniec) { this.gotowe = true; if (!this.h.wGrze()) this.start(); } }
  },
  // stoi przed koszem: blisko i od strony naklejki
  przyKoszu(s, q) { const x = s.p.x - q.p.x, z = s.p.z - q.p.z, d = Math.hypot(x, z), K = PORZADEK.kosz; return d < K.zasieg && Math.abs(s.p.y - q.p.y) < 2.2 && (x * q.wyj.x + z * q.wyj.z) > K.kat * d; },
  krok(k, dt, time) {
    if (k.stan === 'brak' || k.stan === 'kosz') return;
    if (k.stan === 'leci' || k.stan === 'wpada') {
      const l = k.lot; l.u = Math.min(1, l.u + dt / l.T); const f = l.u * (l.tor.length - 1), i = Math.min(l.tor.length - 2, f | 0); k.p.lerpVectors(l.tor[i], l.tor[i + 1], f - i); k.g.position.copy(k.p); k.g.rotation.set(time * 7 % 6.283, k.yaw, 0);
      if (l.u >= 1) { k.lot = null; if (k.stan === 'wpada') { k.stan = 'kosz'; k.g.visible = false; k.kolo.visible = false; burst(V3(k.p.x, k.p.y + .2, k.p.z), [TEAMS[k.q.t].light, '#ffffff', frakcja(k.f).kolor], 14, 4.5, .14, .7); Snd.koszDobry(k.p); return; } k.stan = 'lezy'; k.ladT = .35; const w = Listonosz.woda(k.p.x, k.p.z); if (w !== null && k.p.y < w + .1) { splash(k.p); Snd.chlup(k.p); } else { Snd.wood(k.p); Czastki.kurz(V3(k.p.x, k.p.y + .1, k.p.z), 4); } }
      k.kolo.visible = false; return;
    }
    if (k.stan === 'lezy') { k.ladT = Math.max(0, k.ladT - dt); k.g.position.set(k.p.x, k.p.y + .04 + Math.abs(Math.sin(time * 2.2 + k.faza)) * .07, k.p.z); k.g.rotation.set(0, k.yaw + Math.sin(time * 1.1 + k.faza) * .3, 0); k.g.scale.set(1.15 + k.ladT * .5, 1.15 - k.ladT * .8, 1.15 + k.ladT * .5); k.kolo.visible = true; k.kolo.position.set(k.p.x, k.p.y + .06, k.p.z); const r = 1 + Math.sin(time * 3 + k.faza) * .08; k.kolo.scale.set(r, 1, r); k.kolo.material.opacity = .75 * (1 - night * .4); }
  },
  koszKrok(q, dt, time) {
    if (!q.g.visible) return; q.jeT = Math.max(0, (q.jeT || 0) - dt); q.hop = Math.max(0, q.hop - dt); q.nie = Math.max(0, q.nie - dt); q.mrug -= dt; if (q.mrug < -.12) q.mrug = rnd(2, 6);
    const cel = q.jeT > 0 || q.hop > .3 ? 1 : 0; q.otw += (cel - q.otw) * Math.min(1, dt * 12); q.pokrywa.rotation.x = -q.otw * 1.15 - (q.hop > 0 ? Math.abs(Math.sin(q.hop * 22)) * .35 : 0);
    const h = q.hop > 0 ? Math.abs(Math.sin(q.hop / .7 * Math.PI * 2)) * .32 * q.hop / .7 : q.jeT > 0 ? Math.sin(q.jeT / .5 * Math.PI) * .08 : 0; q.cialo.position.y = h; q.cialo.rotation.y = q.nie > 0 ? Math.sin(q.nie * 28) * .28 * q.nie : 0; q.cialo.scale.set(1 + h * .3, 1 - h * .35 + Math.sin(time * 2 + q.i) * .01, 1 + h * .3);
    q.oczy.scale.y = q.mrug < 0 || q.nie > 0 ? .25 : 1;
  },

  // ---------- napisy i znaczniki ----------
  // co pokazać nad przyciskiem: podnieś, albo dlaczego nie można
  guzik(s) { const k = this.zaReka(s); if (k) return { t: ODPADY.find(o => o.id === k.typ).nazwa.toLowerCase(), k }; const o = this.zaReka(s, true); return o ? { nie: s.smieci.length >= PORZADEK.plecak ? 'Masz pełne ręce' : 'Naraz tylko jeden rodzaj', k: o } : null; },
  niesie(s) { if (!s.smieci || !s.smieci.length) return null; const k = s.smieci[0], o = ODPADY.find(o => o.id === k.typ), B = Tryb.spots().base[s.team], d = this.h.kamera().d, x = B[0] - s.p.x, z = B[1] - s.p.z; return { n: s.smieci.length, o, obraz: this.obraz[k.typ], kat: Math.atan2(-x * d.z + z * d.x, x * d.x + z * d.z), m: Math.round(Math.hypot(x, z)) }; },
  napisy(me) {
    const K = Tryb.marks; K.length = 0; if (!me.smieci) return; const n = me.smieci.length, B = Tryb.spots().base[me.team], z = this.zostalo;
    Tryb.text = n ? 'Niesiesz: ' + ODPADY.find(o => o.id === me.smieci[0].typ).nazwa.toLowerCase() + (n > 1 ? ' × ' + n : '') + '. Wrzuć do właściwego kosza' : z ? 'Zbieraj śmieci i segreguj je w swojej bazie. Zostało: ' + z : 'Pokój posprzątany!';
    if (!me.alive) return; if (n) K.push({ x: B[0], y: B[2] + 3.4, z: B[1], t: 'Kosze', c: 'cel' });
    if (n < PORZADEK.plecak) { const d = k => Math.hypot(k.p.x - me.p.x, k.p.z - me.p.z); for (const k of this.S.filter(k => k.stan === 'lezy' && (!n || k.f === me.smieci[0].f)).sort((a, b) => d(a) - d(b)).slice(0, n ? 1 : 2)) K.push({ x: k.p.x, y: k.p.y + 1.5, z: k.p.z, t: (KROTKO[k.typ] || ODPADY.find(o => o.id === k.typ).nazwa), c: 'cel' }); }
  },

  // ---------- boty ----------
  botKrok(s, dt) { const k = this.zaReka(s); if (k && (!s.pcel || s.pcel === k || Math.hypot(k.p.x - s.p.x, k.p.z - s.p.z) < 1.2)) { s.wezT += dt; if (s.wezT > (s.team === this.h.me().team ? PORZADEK.bot.podnosi.normalny : PORZADEK.bot.podnosi[this.h.poziom()])) { s.wezT = 0; if (this.podnies(s)) { s.pcel = null; s.zly = null; } } } else s.wezT = 0; },
  // który kosz wybierze bot: zwykle dobry, czasem (zależnie od poziomu) inny
  koszBota(s) {
    const f = s.smieci[0].f; if (s.zly && s.zly.f0 === f) return s.zly.q; const L = this.kosze[s.team], myli = PORZADEK.bot.myli[s.team === this.h.me().team ? 'normalny' : this.h.poziom()];
    const q = Math.random() < myli ? pick(L.filter(q => q.f !== f)) : L.find(q => q.f === f); s.zly = { f0: f, q }; return q;
  },
  mission(s) {
    if (!s.smieci) return null; const n = s.smieci.length, c = this.h.zegar(), S = this.h.soldiers, me = this.h.me(), G = this.h.gracz(me), d = k => Math.hypot(k.p.x - s.p.x, k.p.z - s.p.z);
    // z pełnymi rękami albo gdy w pobliżu nie ma nic tej samej frakcji: do kosza
    let best = null, bv = -1e9;
    if (n < PORZADEK.plecak && !(n && c < 15)) for (const k of this.S) {
      if (k.stan !== 'lezy' || n && k.f !== s.smieci[0].f) continue; const dk = d(k); if (n && dk > PORZADEK.bot.zbiera) continue;
      if (S.some(o => o !== s && o.team === s.team && o.pcel === k) || G && s.team === me.team && !me.smieci.length && Math.hypot(k.p.x - me.p.x, k.p.z - me.p.z) < 5 && dk > 4) continue;
      const v = -dk - (k.omin === s ? 40 : 0) + rnd(3); if (v > bv) { bv = v; best = k; }
    }
    if (best) { if (s.pcel !== best) { s.pcel = best; s.pT = 0; } else if ((s.pT += this.dt || 0) > 14) { best.omin = s; s.pcel = null; } return { x: best.p.x, y: best.p.y, z: best.p.z, r: .6, carry: true, dokl: true }; }
    // do kosza od przodu: najpierw na punkt 2,6 m przed nim, potem prosto pod naklejkę
    s.pcel = null; if (n) { const q = this.koszBota(s), x = s.p.x - q.p.x, z = s.p.z - q.p.z, d = Math.hypot(x, z), przod = d < 3.4 && x * q.wyj.x + z * q.wyj.z > .55 * d; return przod ? { x: q.p.x + q.wyj.x * .95, y: q.p.y, z: q.p.z + q.wyj.z * .95, r: .3, carry: true, dokl: true } : { x: q.p.x + q.wyj.x * 2.6, y: q.p.y, z: q.p.z + q.wyj.z * 2.6, r: .9, carry: true, dokl: true }; }
    // nic nie leży: czeka przy środku mapy na wyplute śmieci
    const B = Tryb.spots().base, m = { x: (B[0][0] + B[1][0]) / 2, z: (B[0][1] + B[1][1]) / 2 }; return { x: lerp(B[s.team][0], m.x, .5), y: B[s.team][2], z: lerp(B[s.team][1], m.z, .5), r: 7 };
  },

  // ---------- wyniki ----------
  czystosc(d, z) { return d + z ? zaokr(d / (d + z)) : null; },
  tabela(s) { const c = this.czystosc(s.dobre || 0, s.zle || 0), f = Object.entries(s.frak || {}).sort((a, b) => b[1] - a[1])[0]; return [s.dobre || 0, c === null ? '–' : c + '%', f ? frakcja(f[0]).nazwa : '–']; },
  // odznaki: tylko dobre rzeczy; żart o słoiku tylko przy żartobliwym tonie i gdy jakiś kosz coś wypluł
  odznaki() {
    const S = this.h.soldiers, naj = (v, min) => { let b = null, bv = min; for (const s of S) if (v(s) > bv) { bv = v(s); b = s; } return b ? { s: b, v: bv } : null; }, L = [];
    const pl = naj(s => s.frak.plastik || 0, 0); if (pl) L.push({ nazwa: 'Mistrz plastiku', s: pl.s, ile: 'plastik: ' + pl.v });
    const sz = naj(s => s.najT < Infinity ? -s.najT : -1e9, -1e8); if (sz) L.push({ nazwa: 'Szybki wślizg', s: sz.s, ile: 'do kosza w ' + (-sz.v).toFixed(1).replace('.', ',') + ' s' });
    const ps = naj(s => s.frak.specjalne || 0, 0); if (ps) L.push({ nazwa: 'Kurier PSZOK', s: ps.s, ile: 'specjalne: ' + ps.v });
    const z = this.licznik.zle[0] + this.licznik.zle[1]; if (this.h.zart() && z) L.push({ nazwa: 'Kto pomylił słoik z puszką?', kto: 'Kosze się śmieją', ile: z === 1 ? '1 wypluty śmieć' : z + (kilka(z) ? ' wyplute śmieci' : ' wyplutych śmieci') });
    return L;
  },
  wynik() { const D = this.licznik.dobre, Z = this.licznik.zle; return [0, 1].map(t => this.czystosc(D[t], Z[t])); },
};
const P2 = Math.PI / 2;
