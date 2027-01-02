// Tryb „Porządek w pokoju”: spokojna zabawa bez broni. Podróżnicy zbierają śmieci rozrzucone po mapie
// i wrzucają je do pięciu koszy w swojej bazie. Dobry kosz daje punkt, zły wypluwa śmieć przed siebie.
// Punktów ujemnych nie ma. Pełny opis zasad jest w docs/porzadek.md.

// czas: długość meczu w sekundach, ile: ile śmieci leży na mapie na początku (po równo z każdej frakcji), plecak: ile sztuk jednej frakcji można nieść
// fala: po tylu dobrych wrzutach obu drużyn (po) wysypuje się drugie tyle śmieci (ile)
// zasieg: z jak daleka się podnosi, wrzut: co ile sekund wpada do kosza jedna sztuka, instrukcja: po ilu sekundach sama znika plansza „Co gdzie wrzucamy?”
// kosz: odstep - odległość między koszami w rzędzie (gdy rząd się nie mieści, gra próbuje kolejnych, mniejszych), zasieg - jak blisko kosza trzeba stać,
//   kat - wrzuca się tylko od przodu: cosinus kąta między przodem kosza a kierunkiem do gracza musi być większy,
//   postoj - ile sekund trzeba stać przy koszu, żeby śmieć wpadł (przejście obok niczego nie wrzuca), ruch - przy jakiej prędkości (m/s) to jeszcze postój
// wyplun: jak daleko i pod jakim kątem zły kosz odrzuca śmieć   koniec: ile sekund po wrzuceniu ostatniego śmiecia kończy się mecz
// bot: podnosi - po ilu sekundach przy śmieciu go podnosi, myli - jak często wybiera zły kosz (koledzy gracza zawsze jak „normalni”), zbiera - w jakim promieniu dobiera drugą sztukę tej samej frakcji
const PORZADEK = {
  czas: 360, ile: 120, fala: { po: 60, ile: 120 }, plecak: 3, zasieg: 1.9, wrzut: .35, instrukcja: 20, koniec: 1.6,
  kosz: { odstep: [4.2, 3.6, 3, 2.6], zasieg: 1.4, kat: .3, postoj: .5, ruch: .8 }, wyplun: { daleko: [2.4, 3.3], kat: .45 },
  mapy: ['pokoj', 'sklep', 'wulkan', 'osiedle', 'jezioro', 'basn', 'forteca', 'dywan', 'wanna', 'ogrod', 'lozko'],
  bot: { podnosi: { latwy: .8, normalny: .4, trudny: .2 }, myli: { latwy: .16, normalny: .08, trudny: .03 }, zbiera: 10 },
};
// kosze stoją w każdej bazie w tej samej kolejności; jasny: pokrywa, ciemny: spód; napis: naklejka na koszu
// metal wrzuca się do żółtego kosza razem z plastikiem, tak jak w Polsce
const FRAKCJE = [
  { id: 'plastik', nazwa: 'Plastik i metal', napis: ['PLASTIK', 'I METAL'], kosz: 'żółty', doKosza: 'do żółtego kosza', kolor: '#ffd23f', jasny: '#ffe680', ciemny: '#c99a12', opis: 'Plastikowe butelki, kubeczki, zakrętki, słomki, folia i kartony po sokach. Tu trafia też metal: puszki, wieczka, kapsle i spinacze.' },
  { id: 'szklo', nazwa: 'Szkło', kosz: 'zielony', doKosza: 'do zielonego kosza', kolor: '#2fae4f', jasny: '#8fe39a', ciemny: '#1d7a35', opis: 'Szklane słoiki i butelki. Talerze, kubki i szyby tu nie pasują.' },
  { id: 'papier', nazwa: 'Papier', kosz: 'niebieski', doKosza: 'do niebieskiego kosza', kolor: '#2f8fe0', jasny: '#7cc0ff', ciemny: '#1d5fa3', opis: 'Zmięty papier, kartoniki, gazety, zeszyty, rolki po papierze, paragony i chusteczki.' },
  { id: 'bio', nazwa: 'Bio', kosz: 'brązowy', doKosza: 'do brązowego kosza', kolor: '#9a6438', jasny: '#c48a58', ciemny: '#6b4122', opis: 'Resztki jedzenia i roślin: ogryzki, skórki, obierki, skorupki jajek, fusy z kawy i zwiędłe liście.' },
  { id: 'specjalne', nazwa: 'Specjalne', kosz: 'fioletowy', doKosza: 'do fioletowego kosza', kolor: '#8f4bd6', jasny: '#c29bff', ciemny: '#5e2b99', opis: 'Baterie, kable, żarówki, stare telefony, piloty i puszki po farbie. W domu oddaje się je do PSZOK-u albo do sklepu.' },
];
const frakcja = id => FRAKCJE.find(f => f.id === id);
// biernik: „Niesiesz zgniecioną butelkę”
const ODPADY = [
  { id: 'butelka', f: 'plastik', nazwa: 'Zgnieciona butelka', b: 'zgniecioną butelkę' }, { id: 'kubeczek', f: 'plastik', nazwa: 'Kubeczek po jogurcie', b: 'kubeczek po jogurcie' }, { id: 'zakretka', f: 'plastik', nazwa: 'Zakrętka', b: 'zakrętkę' }, { id: 'slomka', f: 'plastik', nazwa: 'Słomka', b: 'słomkę' },
  { id: 'karton', f: 'plastik', nazwa: 'Karton po soku', b: 'karton po soku' }, { id: 'reklamowka', f: 'plastik', nazwa: 'Foliowa torebka', b: 'foliową torebkę' },
  { id: 'puszka', f: 'plastik', nazwa: 'Pognieciona puszka', b: 'pogniecioną puszkę' }, { id: 'wieczko', f: 'plastik', nazwa: 'Wieczko', b: 'wieczko' }, { id: 'kapsel', f: 'plastik', nazwa: 'Kapsel', b: 'kapsel' }, { id: 'spinacz', f: 'plastik', nazwa: 'Spinacz', b: 'spinacz' },
  { id: 'sloik', f: 'szklo', nazwa: 'Słoik po dżemie', b: 'słoik po dżemie' }, { id: 'flaszka', f: 'szklo', nazwa: 'Szklana butelka', b: 'szklaną butelkę' }, { id: 'syrop', f: 'szklo', nazwa: 'Buteleczka po syropie', b: 'buteleczkę po syropie' },
  { id: 'kulka', f: 'papier', nazwa: 'Zmięty papier', b: 'zmięty papier' }, { id: 'kartonik', f: 'papier', nazwa: 'Kartonik po przekąskach', b: 'kartonik' }, { id: 'paragon', f: 'papier', nazwa: 'Paragon', b: 'paragon' }, { id: 'chusteczka', f: 'papier', nazwa: 'Chusteczka', b: 'chusteczkę' },
  { id: 'gazeta', f: 'papier', nazwa: 'Stara gazeta', b: 'starą gazetę' }, { id: 'rolka', f: 'papier', nazwa: 'Rolka po papierze', b: 'rolkę po papierze' }, { id: 'zeszyt', f: 'papier', nazwa: 'Zużyty zeszyt', b: 'zużyty zeszyt' },
  { id: 'ogryzek', f: 'bio', nazwa: 'Ogryzek', b: 'ogryzek' }, { id: 'banan', f: 'bio', nazwa: 'Skórka od banana', b: 'skórkę od banana' }, { id: 'skorupki', f: 'bio', nazwa: 'Skorupki jajka', b: 'skorupki jajka' }, { id: 'fusy', f: 'bio', nazwa: 'Fusy z kawy', b: 'fusy z kawy' },
  { id: 'pomarancza', f: 'bio', nazwa: 'Skórka pomarańczy', b: 'skórkę pomarańczy' }, { id: 'obierki', f: 'bio', nazwa: 'Obierki z ziemniaków', b: 'obierki z ziemniaków' }, { id: 'liscie', f: 'bio', nazwa: 'Zwiędłe liście', b: 'zwiędłe liście' },
  { id: 'bateria', f: 'specjalne', nazwa: 'Zużyta bateria', b: 'zużytą baterię' }, { id: 'kabel', f: 'specjalne', nazwa: 'Stary kabel', b: 'stary kabel' }, { id: 'zarowka', f: 'specjalne', nazwa: 'Pęknięta żarówka', b: 'pękniętą żarówkę' },
  { id: 'telefon', f: 'specjalne', nazwa: 'Stary telefon', b: 'stary telefon' }, { id: 'pilot', f: 'specjalne', nazwa: 'Zepsuty pilot', b: 'zepsuty pilot' }, { id: 'farba', f: 'specjalne', nazwa: 'Puszka po farbie', b: 'puszkę po farbie' },
];
// „2 wyplute śmieci”, „5 wyplutych śmieci”
const kilka = n => n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14);
const zaokr = v => Math.round(v * 100);

// krótkie podpisy nad śmieciami na mapie
const KROTKO = { butelka: 'Butelka', kubeczek: 'Kubeczek', puszka: 'Puszka', karton: 'Karton', reklamowka: 'Torebka', sloik: 'Słoik', flaszka: 'Butelka', syrop: 'Buteleczka', kulka: 'Papier', kartonik: 'Kartonik', gazeta: 'Gazeta', rolka: 'Rolka', zeszyt: 'Zeszyt', banan: 'Skórka', skorupki: 'Skorupki', fusy: 'Fusy', pomarancza: 'Skórka', obierki: 'Obierki', liscie: 'Liście', bateria: 'Bateria', kabel: 'Kabel', zarowka: 'Żarówka', telefon: 'Telefon', pilot: 'Pilot', farba: 'Farba' };
const WSZYSTKIE = PORZADEK.ile + PORZADEK.fala.ile;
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
    this.S = Array.from({ length: WSZYSTKIE }, (_, i) => { const g = new THREE.Group(), m = new THREE.Mesh(this.modele.butelka.geometry, M.plastic); m.castShadow = true; g.add(m); g.visible = false; scene.add(g); Graf.ruchomy(g); const o = new THREE.Mesh(new THREE.TorusGeometry(.5, .035, 6, 28).rotateX(Math.PI / 2), kolo); o.visible = false; o.renderOrder = 3; scene.add(o); return { i, g, m, kolo: o, p: V3(), stan: 'brak', f: 'plastik', typ: 'butelka', faza: rnd(6) }; });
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
      case 'karton': q.add(rbox(.24, .34, .18, .02), '#fff8ef', xf(0, .17, 0)); q.add(rbox(.245, .13, .185, .02), '#ff9f1c', xf(0, .19, 0)); q.add(G.box, '#ece5d6', xf(0, .355, 0, 0, 0, 0, .24, .05, .03)); q.add(G.cyl, '#2fbf5b', xf(.06, .345, .05, 0, 0, 0, .035, .04, .035)); q.add(G.sphL, '#ffd23f', xf(-.03, .19, .095, 0, 0, 0, .05, .05, .01)); q.add(G.sphL, '#5fc24a', xf(.0, .25, .095, 0, 0, .6, .03, .015, .01)); break;
      case 'reklamowka': q.add(zgniec(.2, 1, .55), '#e8f7ff', xf(0, .1, 0, 0, 0, 0, 1.25, .5, 1)); q.add(new THREE.TorusGeometry(.07, .018, 6, 14, Math.PI), '#e8f7ff', xf(-.07, .16, 0, 0, .3, 0)); q.add(new THREE.TorusGeometry(.07, .018, 6, 14, Math.PI), '#e8f7ff', xf(.09, .15, .03, 0, -.4, .2)); q.add(G.sphL, '#2fbf5b', xf(.04, .19, .1, 0, 0, 0, .06, .02, .04)); break;
      case 'sloik': q.add(new THREE.CylinderGeometry(.14, .14, .26, 20), '#d6f5ee', xf(0, .13, 0)); q.add(new THREE.CylinderGeometry(.128, .128, .14, 20), '#c0223b', xf(0, .08, 0)); q.add(new THREE.CylinderGeometry(.142, .142, .09, 20), '#fff3c4', xf(0, .15, 0)); q.add(G.cyl, '#e8463c', xf(0, .285, 0, 0, 0, 0, .148, .05, .148)); for (let i = 0; i < 6; i++) { const a = i * P / 3; q.add(G.sphL, '#ffffff', xf(Math.cos(a) * .148, .285, Math.sin(a) * .148, 0, 0, 0, .02)); } break;
      case 'flaszka': q.add(G.cyl, '#2fae4f', xf(-.06, .09, 0, 0, 0, P / 2, .09, .34, .09)); q.add(G.cone, '#2fae4f', xf(.15, .09, 0, 0, 0, -P / 2, .09, .1, .09)); q.add(G.cyl, '#2fae4f', xf(.25, .09, 0, 0, 0, P / 2, .035, .12, .035)); q.add(G.cyl, '#fff3c4', xf(-.08, .09, 0, 0, 0, P / 2, .093, .14, .093)); q.add(G.box, '#8fe39a', xf(-.08, .16, .03, 0, 0, 0, .22, .01, .02)); break;
      case 'syrop': q.add(G.cyl, '#9a5a22', xf(0, .12, 0, 0, 0, 0, .09, .24, .09)); q.add(G.cone, '#9a5a22', xf(0, .28, 0, 0, 0, 0, .09, .08, .09)); q.add(G.cyl, '#9a5a22', xf(0, .33, 0, 0, 0, 0, .035, .06, .035)); q.add(G.cyl, '#ffffff', xf(0, .38, 0, 0, 0, 0, .045, .06, .045)); q.add(G.cyl, '#ffffff', xf(0, .12, 0, 0, 0, 0, .093, .1, .093)); q.add(G.box, '#ff5a5f', xf(0, .12, .094, 0, 0, 0, .05, .016, .01)); q.add(G.box, '#ff5a5f', xf(0, .12, .094, 0, 0, 0, .016, .05, .01)); break;
      case 'gazeta': q.add(G.box, '#f1efe6', xf(0, .015, 0, 0, .25, 0, .42, .03, .3)); q.add(G.box, '#e6e3d8', xf(.02, .04, .01, 0, .35, .06, .4, .02, .28)); q.add(G.box, '#2f8fe0', xf(-.07, .052, -.04, 0, .35, .06, .12, .005, .09)); for (let i = 0; i < 4; i++) q.add(G.box, '#8a93a6', xf(.07, .053, -.08 + i * .05, 0, .35, .06, .16, .005, .012)); break;
      case 'rolka': q.add(G.cyl, '#c48a58', xf(0, .09, 0, 0, .4, P / 2, .09, .3, .09)); for (const s of [-1, 1]) q.add(G.cyl, '#5a3520', xf(Math.cos(.4) * .151 * s, .09, -Math.sin(.4) * .151 * s, 0, .4, P / 2, .066, .004, .066)); q.add(limb([-.1, .18, .05], [.1, .18, -.03], .006), '#9a6438'); break;
      case 'zeszyt': q.add(rbox(.3, .02, .4, .008), '#ff5a5f', xf(0, .01, 0, 0, -.2, 0)); q.add(G.box, '#fbfbf6', xf(0, .028, 0, 0, -.2, 0, .28, .02, .38)); q.add(rbox(.3, .012, .4, .006), '#ff5a5f', xf(-.03, .07, -.01, 0, -.2, .35)); q.add(G.box, '#ffffff', xf(-.03, .08, -.01, 0, -.2, .35, .14, .004, .08)); break;
      case 'pomarancza': for (let i = 0; i < 6; i++) { const a = i * 1.1, r = .08 + i * .022; q.add(G.sph, '#ff9f1c', xf(Math.cos(a) * r, .04 + i * .012, Math.sin(a) * r, 0, -a, .3, .1, .03, .06)); q.add(G.sph, '#fff1c9', xf(Math.cos(a) * r, .025 + i * .012, Math.sin(a) * r, 0, -a, .3, .095, .02, .055)); } break;
      case 'obierki': rurka([[-.22, .04, -.06], [-.1, .09, .02], [.02, .04, -.04], [.14, .08, .04], [.22, .04, -.02]], .035, '#b57b45'); rurka([[-.15, .03, .12], [-.02, .07, .16], [.1, .03, .1]], .03, '#a66b38'); for (const [x, z] of [[-.1, .02], [.13, .04]]) q.add(G.sphL, '#f4e1b0', xf(x, .1, z, 0, 0, 0, .03, .012, .03)); break;
      case 'liscie': for (const [x, z, a, k] of [[-.1, 0, .3, '#d9822b'], [.1, .06, 1.8, '#c0392b'], [.02, -.1, 3.4, '#e0b43a']]) { q.add(G.sph, k, xf(x, .03, z, 0, a, 0, .15, .02, .08)); q.add(limb([x - Math.cos(a) * .13, .04, z + Math.sin(a) * .13], [x + Math.cos(a) * .19, .04, z - Math.sin(a) * .19], .008), '#6b4122'); } break;
      case 'telefon': q.add(rbox(.22, .04, .4, .03), '#39405a', xf(0, .02, 0, 0, .3, 0)); q.add(G.box, '#7cc0ff', xf(0, .042, 0, 0, .3, 0, .17, .004, .3)); for (const [a, b] of [[[-.04, .046, -.06], [.05, .046, .04]], [[.05, .046, .04], [.02, .046, .11]], [[.05, .046, .04], [.08, .046, .02]]]) q.add(limb(a, b, .005), '#ffffff'); q.add(G.cyl, '#aeb9cc', xf(Math.sin(.3) * .17, .04, Math.cos(.3) * .17, 0, 0, 0, .022, .01, .022)); break;
      case 'pilot': q.add(rbox(.14, .05, .42, .03), '#2b2b33', xf(0, .025, 0, 0, -.5, 0)); for (let i = 0; i < 6; i++) { const u = (i % 2 - .5) * .06, v = -.1 + (i >> 1) * .07; q.add(G.cyl, ['#e8463c', '#2fbf5b', '#ffd23f', '#2f8fe0', '#cfd6de', '#cfd6de'][i], xf(u * Math.cos(.5) + v * Math.sin(.5), .055, -u * Math.sin(.5) + v * Math.cos(.5), 0, 0, 0, .018, .012, .018)); } q.add(G.box, '#e8463c', xf(.15 * Math.sin(.5), .052, .15 * Math.cos(.5), 0, -.5, 0, .05, .008, .02)); break;
      case 'farba': q.add(G.cyl, '#cfd6de', xf(0, .13, 0, 0, 0, 0, .14, .26, .14)); q.add(G.cyl, '#ff5a5f', xf(0, .12, 0, 0, 0, 0, .143, .12, .143)); q.add(G.cyl, '#aeb9cc', xf(0, .265, 0, 0, 0, 0, .15, .02, .15)); q.add(G.sphL, '#2f8fe0', xf(.13, .22, .04, 0, 0, 0, .03, .07, .03)); q.add(G.cyl, '#2f8fe0', xf(0, .276, 0, 0, 0, 0, .1, .005, .1)); rurka([[-.14, .24, 0], [-.1, .4, 0], [.1, .4, 0], [.14, .24, 0]], .01, '#8a93a6'); break;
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
    return tex(256, 150, (x, w, h) => { x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 22); x.fill(); x.lineWidth = 8; x.strokeStyle = '#1d2b53'; x.stroke(); if (o) x.drawImage(o, 8, 14, 112, 112); x.fillStyle = '#1d2b53'; x.textAlign = 'center'; x.textBaseline = 'middle'; const N = F.napis || [F.nazwa.toUpperCase()], m = Math.max(...N.map(n => n.length)); x.font = `${m > 7 ? 30 : 40}px "Lilita One","Titan One",sans-serif`; N.forEach((n, i) => x.fillText(n, 184, 76 + (i - (N.length - 1) / 2) * 34)); });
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
  // pięć koszy zawsze w jednym prostym rzędzie przed bazą, przodem do środka mapy; gdy rząd się nie mieści, kolejne próby
  // mają mniejsze odstępy i mniej miejsca przed koszami, a rząd może stać dalej od bazy albo obrócony
  miejscaKoszy() {
    if (cur.koszePoz) return cur.koszePoz; if (!cur.osiag) Ratunek.zasiegBotow(); const B = Tryb.spots().base, K = PORZADEK.kosz, sp = cur.base.flat(), gora = V3(0, 1, 0);
    // luz: 0 - pełne wymagania (2,6 m wolnego przed koszem), 1 - 2,2 m, 2 - 1,9 m, 3 - także niższy sufit; rząd najwyżej 60 cm wyżej albo niżej niż baza
    // cały rząd stoi na płaskim: kosze różnią się wysokością najwyżej o 35 cm
    const ok = (x, z, y0, L, odst, a, luz) => {
      for (const d of [1.3, [2.6, 2.2, 1.9, 1.9][luz]]) { const u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (!cur.osiag[toJ(v) * NX + toI(u)] || floorBlocked(u, v, .5) || Math.abs(Listonosz.wys(u, v) - Listonosz.wys(x, z)) > .3) return null; }
      if (Math.abs(x) > 56 || Math.abs(z) > 41 || !cur.osiag[toJ(z) * NX + toI(x)] || floorBlocked(x, z, luz > 2 ? .6 : .8) || depthAt(x, z) > .02 || World.lava && World.lava(x, z) < 2.5) return null;
      const y = Listonosz.wys(x, z); if (Math.abs(y - y0) > (L.length ? .35 : .6)) return null; for (const [u, v] of [[.8, 0], [-.8, 0], [0, .8], [0, -.8]]) if (Math.abs(Listonosz.wys(x + u, z + v) - y) > .3) return null;
      if (rayWorld(V3(x, y + .3, z), gora, luz > 2 ? 1.5 : 1.9).col || powerups.some(p => Math.hypot(p.x - x, p.z - z) < 2) || sp.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.7) || cols.some(c => (c.bounce || c.net) && Math.hypot(c.x - x, c.z - z) < (c.br || 2) + 1.5)) return null;
      return L.some(q => Math.hypot(q.x - x, q.z - z) < odst - .1) ? null : y;
    };
    // rząd: d - obrót względem kierunku na rywali, D - odległość od bazy, sh - przesunięcie w bok, o - odstęp między koszami
    const kat0 = t => Math.atan2(B[1 - t][1] - B[t][1], B[1 - t][0] - B[t][0]);
    const rzad = (t, d, D, sh, o, luz) => { const b = B[t], f = kat0(t) + d, L = []; for (let i = 0; i < 5; i++) { const w = (i - 2) * o + sh, x = b[0] + Math.cos(f) * D - Math.sin(f) * w, z = b[1] + Math.sin(f) * D + Math.cos(f) * w, y = ok(x, z, L.length ? L[0].y : b[2], L, o, f, luz); if (y === null) return null; L.push({ x, z, y, a: f }); } return L; };
    const odl = (t, L) => Math.max(...L.map(q => Math.hypot(q.x - B[t][0], q.z - B[t][1])));
    const DD = [4.2, 5.2, 3.4, 6.4, 7.6, 9, 10.5, 12], OB = [0, .3, -.3, .6, -.6, 1, -1, 1.57, -1.57, 2.2, -2.2, 3.14], SH = [0, 1.5, -1.5, 3, -3, 5, -5, 7, -7, 9, -9];
    for (let luz = 0; luz < 4; luz++) for (const o of K.odstep) {
      // obie bazy tak samo (wprost albo w lustrze), jeśli to się da przy tych wymaganiach
      for (const D of DD.slice(0, 5)) for (const d of OB.slice(0, 5)) for (const sh of SH.slice(0, 5)) { const A = rzad(0, d, D, sh, o, luz); if (!A) continue; const Q = rzad(1, d, D, sh, o, luz) || rzad(1, -d, D, -sh, o, luz); if (Q) return cur.koszePoz = [A, Q]; }
      // osobno dla każdej bazy: rząd najbliżej bazy
      const W = [0, 1].map(t => { let rz = null; for (const d of OB) for (const D of DD) for (const sh of SH) { const L = rzad(t, d, D, sh, o, luz); if (L && (!rz || odl(t, L) < odl(t, rz))) rz = L; } return rz; });
      if (W[0] && W[1]) return cur.koszePoz = W;
    }
    // nigdzie nie pasuje (nie zdarza się na żadnej mapie): rząd tuż przed bazą
    return cur.koszePoz = [0, 1].map(t => { const b = B[t], f = kat0(t); return [0, 1, 2, 3, 4].map(i => { const w = (i - 2) * 2.6, x = b[0] + Math.cos(f) * 3.4 - Math.sin(f) * w, z = b[1] + Math.sin(f) * 3.4 + Math.cos(f) * w; return { x, z, y: Listonosz.wys(x, z), a: f }; }); });
  },
  // miejsca śmieci: po równo bliżej jednej i drugiej bazy oraz na środku, z dala od koszy; na środku tyle samo drogi od obu baz
  // dwa zestawy: na początek i na drugą falę; druga fala trafia w luki między miejscami pierwszej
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
    const bok = [0, 1].map(t => C.filter(p => { const u = (t ? p.b : p.a) / (p.a + p.b); return u > .16 && u < .44; })), srodek = C.filter(p => Math.abs(p.a - p.b) <= 2), wez = (L, oc) => { const p = najlepszy(L, oc); if (p) { p.u = true; wybrane.push(p); } return p; }, wszystkie = [];
    const zestaw = I => { const nS = Math.round(I * .375), nM = I - 2 * nS, P = [];
    for (let i = 0; i < nS; i++) { const p = wez(bok[0], () => 0); if (!p) break; const q = wez(bok[1], r => Math.abs(r.b - p.a) * 4 + Math.abs(r.a - p.b) * 1.6); if (!q) { wybrane.pop(); break; } P.push({ ...p, strona: 0 }, { ...q, strona: 1 }); }
    for (let i = 0; i < nM; i++) { const p = wez(srodek.some(p => !p.u) ? srodek : C, r => Math.abs(r.a - r.b)); if (!p) break; P.push({ ...p, strona: -1 }); }
    // reszta wolnych kratek, gdy na bokach i na środku zabrakło miejsc
    for (let i = P.length; i < I; i++) { const p = wez(C, () => 0); if (!p) break; P.push({ ...p, strona: p.a < p.b ? 0 : p.a > p.b ? 1 : -1 }); }
    // za mało miejsca: obok już wybranych, ale nie jeden na drugim
    for (let i = 0; P.length < I && wszystkie.length + P.length && i < I * 40; i++) { const Z = wszystkie.concat(P), q = Z[i % Z.length], a = i * 2.4, d = 1 + (i / Z.length | 0) % 3 * .5, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (floorBlocked(x, z, .4) || !cur.osiag[toJ(z) * NX + toI(x)] || Math.abs(Listonosz.wys(x, z) - q.y) > .3 || Z.some(p => Math.hypot(p.x - x, p.z - z) < .9) || KZ.some(k => Math.hypot(k.x - x, k.z - z) < 5)) continue; P.push({ ...q, x, z, y: Listonosz.wys(x, z) }); }
    // ostatecznie: kolejne śmieci obok już wybranych
    for (let i = 0; P.length < I && P.length; i++) { const q = P[i % P.length], a = i * 2.4, x = q.x + Math.cos(a) * 1.4, z = q.z + Math.sin(a) * 1.4; P.push({ ...q, x, z, y: floorBlocked(x, z, .4) ? q.y : Listonosz.wys(x, z), x0: q.x, z0: q.z }); if (floorBlocked(x, z, .4)) { P[P.length - 1].x = q.x + .5; P[P.length - 1].z = q.z; } }
    wszystkie.push(...P); return P.map(p => ({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), y: +p.y.toFixed(2), strona: p.strona, a: p.a, b: p.b })); };
    return cur.porzadekPkt = [zestaw(PORZADEK.ile), zestaw(PORZADEK.fala.ile)];
  },

  // ---------- początek i koniec ----------
  start() {
    if (!this.h) return; this.on = true; this.gotowe = false; this.koniecT = 0; this.czas = 0; this.licznik = { dobre: [0, 0], zle: [0, 0] }; Tryb.gwiazdki(true);
    const KZ = this.miejscaKoszy(), [P] = this.miejsca(); this.fala = false;
    if (!cur.koszeCols) cur.koszeCols = KZ.map(L => L.map(q => colBox(q.x, q.y + .72, q.z, .98, 1.44, .84, Math.atan2(Math.cos(q.a), Math.sin(q.a)), { nav: false }))); for (const L of cur.koszeCols) for (const c of L) c.on = true;
    this.kosze.forEach((L, t) => L.forEach((q, i) => { const m = KZ[t][i]; q.p.set(m.x, m.y, m.z); q.wyj = V3(Math.cos(m.a), 0, Math.sin(m.a)); q.g.position.set(m.x, m.y + .02, m.z); q.g.rotation.y = Math.atan2(q.wyj.x, q.wyj.z); q.g.visible = true; q.otw = q.hop = q.nie = 0; q.pokrywa.rotation.x = 0; q.cialo.position.set(0, 0, 0); q.cialo.scale.set(1, 1, 1);
      // podejście dla botów: najdalszy wolny punkt przed koszem, na tej samej wysokości, do którego z kosza widać prostą drogę
      q.dojscie = [3, 2.6, 2.2, 1.9, 1.6].find(d => { const x = m.x + q.wyj.x * d, z = m.z + q.wyj.z * d; return !floorBlocked(x, z, .45) && Math.abs(Listonosz.wys(x, z) - m.y) < .3 && !rayWorld(V3(m.x + q.wyj.x * .6, m.y + .5, m.z + q.wyj.z * .6), q.wyj, d - .4).col; }) || 1.3; }));
    this.rozsyp(P, 0, false);
    for (let i = P.length; i < this.S.length; i++) { const k = this.S[i]; k.stan = 'brak'; k.g.visible = k.kolo.visible = false; }
    for (const s of this.h.soldiers) { ubierz(s, true); s.m.siatka.visible = false; s.smieci = []; s.dobre = s.zle = 0; s.frak = {}; s.najT = Infinity; s.pcel = null; s.zly = null; s.wezT = s.wrzutT = s.stojT = 0; s.stojQ = null; s.safe = 0; s.poza = true; }
  },
  // kładzie śmieci na miejscach P, od śmiecia nr od w puli; z nieba: spadają z góry w różnych chwilach
  // frakcje po równo; i-ty śmieć po stronie zielonych ma tę samą frakcję co i-ty po stronie pomarańczowych, a śmieci bez pary i środek dostają resztę
  rozsyp(P, od, zNieba) {
    const strona = t => P.filter(p => p.strona === t), tasuj = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }, kolej = n => tasuj(Array.from({ length: n }, (_, i) => FRAKCJE[i % 5].id));
    const para = Math.min(strona(0).length, strona(1).length), bok = kolej(para), ile = {}, typy = {}; for (const f of kolej(P.length)) ile[f] = (ile[f] || 0) + 1; for (const f of bok) ile[f] -= 2;
    const reszta = tasuj(Object.entries(ile).flatMap(([f, n]) => Array(Math.max(0, n)).fill(f))); while (reszta.length < P.length - 2 * para) reszta.push(FRAKCJE[reszta.length % 5].id);
    let a = 0, b = 0; P.forEach((p, i) => { const f = p.strona === 0 && a < para ? bok[a++] : p.strona === 1 && b < para ? bok[b++] : reszta.pop(), L = ODPADY.filter(o => o.f === f); typy[f] = (typy[f] ?? Math.floor(Math.random() * L.length)) + 1; const k = this.S[od + i]; k.f = f; k.typ = L[typy[f] % L.length].id; k.m.geometry = this.modele[k.typ].geometry; k.dom = p; k.p.set(p.x, p.y, p.z); k.stan = 'lezy'; k.by = null; k.lot = null; k.yaw = rnd(6.28); k.ladT = 0; k.cicho = false; k.g.visible = true; k.g.scale.setScalar(1); if (k.g.parent !== scene) scene.add(k.g);
      if (zNieba) { const h = rnd(6, 9); k.stan = 'leci'; k.lot = { tor: [V3(p.x, p.y + h, p.z), V3(p.x, p.y + h * .5, p.z), V3(p.x, p.y, p.z)], T: rnd(.6, 2.2), u: -rnd(0, .6) }; k.cicho = i % 9 > 0; k.g.visible = false; k.p.copy(k.lot.tor[0]); } });
  },
  // druga fala: wysypuje się, gdy obie drużyny razem wrzuciły dobrze fala.po śmieci
  nowaFala() { this.fala = true; this.rozsyp(this.miejsca()[1], PORZADEK.ile, true); Snd.paczkaSpada(this.h.me().p); this.h.toast('Wysypało się ' + PORZADEK.fala.ile + ' nowych śmieci!', 2.6); },
  stop() {
    if (!this.h) return; const byl = this.on; if (byl) Tryb.gwiazdki(false); this.on = false; this.gotowe = false; for (const k of this.S) { this.zdejmij(k); k.stan = 'brak'; k.g.visible = k.kolo.visible = false; } for (const L of this.kosze) for (const q of L) q.g.visible = false;
    for (const m of MAPY) if (m.koszeCols) for (const L of m.koszeCols) for (const c of L) c.on = false; if (byl) for (const s of this.h.soldiers) { s.smieci = null; ubierz(s, false); }
  },
  get zostalo() { let n = this.fala ? 0 : PORZADEK.fala.ile; for (const k of this.S) if (k.stan !== 'brak' && k.stan !== 'kosz') n++; return n; },
  get doFali() { return this.fala ? 0 : Math.max(0, PORZADEK.fala.po - this.licznik.dobre[0] - this.licznik.dobre[1]); },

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
      // wrzut to postój: śmieć wpada dopiero, gdy ktoś stoi przed koszem co najmniej kosz.postoj sekundy, więc przejście obok niczego nie wrzuca
      // kto podniósł wypluty śmieć tuż przed koszem, musi najpierw odejść; bot stoi tylko przed koszem, do którego szedł
      const q = this.koszPrzed(s), ruch = s.stojP ? Math.hypot(s.p.x - s.stojP.x, s.p.z - s.stojP.z) / dt : 1e9; (s.stojP = s.stojP || V3()).copy(s.p);
      if (!q) { s.poza = true; s.stojT = 0; s.stojQ = null; }
      else if (!s.smieci.length || !s.poza || ruch > L.kosz.ruch || s.stojQ !== q) { s.stojT = 0; s.stojQ = q; }
      else if ((s.stojT += dt) >= L.kosz.postoj && s.wrzutT <= 0) { s.wrzutT = L.wrzut; this.wrzuc(s, q); }
    }
    for (const T of this.kosze) for (const q of T) this.koszKrok(q, dt, time);
    this.napisy(me);
    if (!this.fala && !this.doFali) this.nowaFala();
    if (!this.gotowe && !this.zostalo) { this.koniecT += dt; if (this.koniecT > L.koniec) { this.gotowe = true; if (!this.h.wGrze()) this.start(); } }
  },
  // kosz, przed którym ktoś stoi; bot z pełnymi rękami liczy się tylko przed koszem, który wybrał
  koszPrzed(s) { const bot = !this.h.gracz(s) && s.smieci.length && s.zly; return this.kosze[s.team].find(q => this.przyKoszu(s, q) && (!bot || s.zly.q === q)) || null; },
  // stoi przed koszem: blisko i od strony naklejki
  przyKoszu(s, q) { const x = s.p.x - q.p.x, z = s.p.z - q.p.z, d = Math.hypot(x, z), K = PORZADEK.kosz; return d < K.zasieg && Math.abs(s.p.y - q.p.y) < 2.2 && (x * q.wyj.x + z * q.wyj.z) > K.kat * d; },
  krok(k, dt, time) {
    if (k.stan === 'brak' || k.stan === 'kosz') return;
    if (k.stan === 'leci' || k.stan === 'wpada') {
      const l = k.lot; l.u = Math.min(1, l.u + dt / l.T); if (l.u < 0) return; k.g.visible = true; const f = l.u * (l.tor.length - 1), i = Math.min(l.tor.length - 2, f | 0); k.p.lerpVectors(l.tor[i], l.tor[i + 1], f - i); k.g.position.copy(k.p); k.g.rotation.set(time * 7 % 6.283, k.yaw, 0);
      if (l.u >= 1) { k.lot = null; if (k.stan === 'wpada') { k.stan = 'kosz'; k.g.visible = false; k.kolo.visible = false; burst(V3(k.p.x, k.p.y + .2, k.p.z), [TEAMS[k.q.t].light, '#ffffff', frakcja(k.f).kolor], 14, 4.5, .14, .7); Snd.koszDobry(k.p); return; } k.stan = 'lezy'; k.ladT = .35; const w = Listonosz.woda(k.p.x, k.p.z); if (w !== null && k.p.y < w + .1) { splash(k.p); if (!k.cicho) Snd.chlup(k.p); } else { if (!k.cicho) Snd.wood(k.p); Czastki.kurz(V3(k.p.x, k.p.y + .1, k.p.z), 4); } k.cicho = false; }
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
  guzik(s) { if (s.smieci.length && s.poza && this.koszPrzed(s)) return { nie: s.stojT > 0 ? 'Stój, śmieć zaraz wpadnie…' : 'Zatrzymaj się, żeby wrzucić' }; const k = this.zaReka(s); if (k) return { t: ODPADY.find(o => o.id === k.typ).nazwa.toLowerCase(), k }; const o = this.zaReka(s, true); return o ? { nie: s.smieci.length >= PORZADEK.plecak ? 'Masz pełne ręce' : 'Naraz tylko jeden rodzaj', k: o } : null; },
  // co niesie: każda sztuka osobno (obrazki) i nazwy zebrane po rodzaju, np. „Pognieciona puszka × 2, kapsel”
  opis(s) { const L = []; for (const k of s.smieci) { const w = L.find(w => w.typ === k.typ); if (w) w.n++; else L.push({ typ: k.typ, n: 1 }); } return L.map((w, i) => { const t = ODPADY.find(o => o.id === w.typ).nazwa; return (i ? t.toLowerCase() : t) + (w.n > 1 ? ' × ' + w.n : ''); }).join(', '); },
  niesie(s) { if (!s.smieci || !s.smieci.length) return null; const B = Tryb.spots().base[s.team], d = this.h.kamera().d, x = B[0] - s.p.x, z = B[1] - s.p.z; return { n: s.smieci.length, klucz: s.smieci.map(k => k.typ).join(), obrazy: s.smieci.map(k => this.obraz[k.typ]), nazwa: this.opis(s), kat: Math.atan2(-x * d.z + z * d.x, x * d.x + z * d.z), m: Math.round(Math.hypot(x, z)) }; },
  napisy(me) {
    const K = Tryb.marks; K.length = 0; if (!me.smieci) return; const n = me.smieci.length, B = Tryb.spots().base[me.team], z = this.zostalo;
    Tryb.text = n ? 'Niesiesz: ' + this.opis(me).toLowerCase() + '. Wrzuć do właściwego kosza' : z ? 'Zbieraj śmieci i segreguj je w swojej bazie. Zostało: ' + z + (this.doFali ? '. Nowe śmieci po ' + this.doFali + ' dobrych wrzutach' : '') : 'Pokój posprzątany!';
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
    // do kosza od przodu: najpierw na punkt podejścia przed nim, potem prosto pod naklejkę
    s.pcel = null; if (n) { const q = this.koszBota(s), D = q.dojscie || 2.6, x = s.p.x - q.p.x, z = s.p.z - q.p.z, d = Math.hypot(x, z), przod = d < D + .9 && x * q.wyj.x + z * q.wyj.z > .55 * d; return przod ? { x: q.p.x + q.wyj.x * .95, y: q.p.y, z: q.p.z + q.wyj.z * .95, r: .3, carry: true, dokl: true, stoj: true, px: q.p.x, pz: q.p.z } : { x: q.p.x + q.wyj.x * D, y: q.p.y, z: q.p.z + q.wyj.z * D, r: .7, carry: true, dokl: true }; }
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
