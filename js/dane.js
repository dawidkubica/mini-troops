// Dane gry: bronie, drużyny, poziomy trudności. Tu najłatwiej zmieniać balans.
// 1 jednostka = ok. 2,8 cm w "prawdziwym" pokoju; żołnierzyk ma 1,8 jednostki.

const HP = 100;

// dmg  - obrażenia jednego promienia     rpm - strzały na minutę
// eff  - zasięg skuteczny (pełna moc)    max - zasięg maksymalny (dalej laser gaśnie)
// min  - jaka część obrażeń zostaje na końcu zasięgu maksymalnego
const LASERY = [
  { id: 'pistolet', name: 'Pistolet', opis: 'Celny i poręczny',
    dmg: 20, rpm: 300, eff: 20, max: 36, min: .45, mag: 12, reload: 1.1, spread: .012, ads: .005, pel: 1, auto: false, zoom: 48, kick: .010, run: 1.08, color: '#ffd23f' },
  { id: 'pm', name: 'PM', opis: 'Szybki z bliska',
    dmg: 12, rpm: 800, eff: 14, max: 28, min: .35, mag: 32, reload: 1.5, spread: .034, ads: .020, pel: 1, auto: true, zoom: 48, kick: .006, run: 1.05, color: '#ff5fa2' },
  { id: 'ar', name: 'AR', opis: 'Dobry na wszystko',
    dmg: 17, rpm: 480, eff: 38, max: 64, min: .5, mag: 30, reload: 1.9, spread: .018, ads: .007, pel: 1, auto: true, zoom: 40, kick: .008, run: 1, color: '#35c4ff' },
  { id: 'sniperka', name: 'Sniperka', opis: 'Przez cały pokój',
    dmg: 85, rpm: 45, eff: 110, max: 160, min: .8, mag: 5, reload: 2.6, spread: .050, ads: 0, pel: 1, auto: false, zoom: 14, kick: .035, run: .92, color: '#b07bff', scope: true },
  { id: 'szotgun', name: 'Szotgun', opis: 'Osiem promieni naraz',
    dmg: 14, rpm: 75, eff: 7, max: 18, min: .15, mag: 6, reload: 2.2, spread: .070, ads: .052, pel: 8, auto: false, zoom: 50, kick: .030, run: 1, color: '#ff8c2e' },
  // super broń ze zrzutu: nie ma jej w menu, znika po nokaucie
  { id: 'rkm', name: 'RKM', opis: 'Super broń ze zrzutu', super: true,
    dmg: 15, rpm: 780, eff: 45, max: 76, min: .6, mag: 150, reload: 6.5, spread: .026, ads: .013, pel: 1, auto: true, zoom: 46, kick: .004, run: .86, color: '#ffc21f' },
];

// Sieci: te same miejsca w pasku co lasery, ale każda leci i łapie inaczej.
// dmg - o ile procent oplątuje (100 = złapany)   speed, grav - prędkość i opadanie   r - promień, grow - o ile rośnie w locie
// homing - skręca za celem   bounce - liczba odbić   slow - na ile sekund spowalnia   many - ilu łapie naraz   trap - ile sekund leży jako pułapka
const SIECI = [
  { id: 'lasso', name: 'Lasso', opis: 'Samo skręca za celem', net: true, dmg: 34, rpm: 135, eff: 20, max: 30, min: 1, mag: 8, reload: 1.1, spread: .012, ads: .005, pel: 1, auto: false, zoom: 48, kick: .006, run: 1.08, color: '#ffd23f', speed: 32, grav: 3, r: .42, homing: 4.5 },
  { id: 'klebki', name: 'Kłębki', opis: 'Szybkie, spowalniają', net: true, dmg: 11, rpm: 560, eff: 15, max: 25, min: 1, mag: 30, reload: 1.5, spread: .034, ads: .020, pel: 1, auto: true, zoom: 48, kick: .004, run: 1.05, color: '#ff5fa2', speed: 42, grav: 6, r: .2, slow: .8 },
  { id: 'odbijanka', name: 'Odbijanka', opis: 'Odbija się od ścian', net: true, dmg: 26, rpm: 220, eff: 32, max: 60, min: 1, mag: 12, reload: 1.8, spread: .016, ads: .006, pel: 1, auto: true, zoom: 40, kick: .007, run: 1, color: '#35c4ff', speed: 46, grav: 7, r: .3, bounce: 3 },
  { id: 'strzala', name: 'Sieć-strzała', opis: 'Daleka, łapie od razu', net: true, dmg: 100, rpm: 42, eff: 110, max: 150, min: 1, mag: 3, reload: 2.6, spread: .050, ads: 0, pel: 1, auto: false, zoom: 14, kick: .025, run: .92, color: '#b07bff', scope: true, speed: 130, grav: 0, r: .16 },
  { id: 'wielka', name: 'Wielka sieć', opis: 'Łapie kilku, zostawia pułapkę', net: true, dmg: 75, rpm: 60, eff: 10, max: 17, min: 1, mag: 4, reload: 2.2, spread: .02, ads: .01, pel: 1, auto: false, zoom: 50, kick: .02, run: 1, color: '#ff8c2e', speed: 25, grav: 9, r: .6, grow: 1.1, many: 5, trap: 7 },
  { id: 'sieciomiot', name: 'Sieciomiot', opis: 'Super broń ze zrzutu', super: true, net: true, dmg: 18, rpm: 420, eff: 26, max: 46, min: 1, mag: 70, reload: 6.5, spread: .026, ads: .013, pel: 1, auto: true, zoom: 46, kick: .004, run: .86, color: '#ffc21f', speed: 46, grav: 5, r: .36, slow: .6 },
];
// Aktualny zestaw: gra zawsze czyta z tej listy
const BRONIE = SIECI.slice();
function setStyl(id) { BRONIE.splice(0, BRONIE.length, ...(id === 'laser' ? LASERY : SIECI)); }

// Time To Kill: czas od pierwszego do ostatniego potrzebnego trafienia (w zasięgu skutecznym).
const ttk = w => (Math.ceil(HP / (w.dmg * w.pel)) - 1) * 60 / w.rpm;

function falloff(w, d) {
  if (d <= w.eff) return 1;
  if (d >= w.max) return 0;
  return 1 + (w.min - 1) * (d - w.eff) / (w.max - w.eff);
}

const TEAMS = [
  { name: 'Zieloni', body: '#3fae3a', dark: '#2a7d2b', light: '#7be36b', laser: '#19e84a' },
  { name: 'Pomarańczowi', body: '#f27a1d', dark: '#b9520c', light: '#ffb066', laser: '#ff2e5b' },
];

// Każda drużyna: 5 żołnierzy. Pierwszy w drużynie 0 to gracz.
const SKLAD = [
  [['Ty', 2], ['Kapral Guzik', 2], ['Szeregowa Klocek', 1], ['Sierżant Sprężynka', 4], ['Zwiadowca Luneta', 3]],
  [['Major Modelina', 2], ['Kapral Kredka', 1], ['Szeregowy Bączek', 0], ['Sierżant Plastuś', 4], ['Zwiadowczyni Kulka', 3]],
];

// err - błąd celowania botów (radiany), react - czas reakcji, dmg - mnożnik obrażeń zadawanych graczowi
const POZIOMY = {
  latwy:    { err: .085, react: .85, dmg: .45, turn: 3.5, umie: .35 },
  normalny: { err: .050, react: .50, dmg: .75, turn: 5.5, umie: .75 },
  trudny:   { err: .026, react: .25, dmg: 1,   turn: 9, umie: 1 },
};

// Naprowadzanie sieci gracza (boty celują same). kat: jak daleko od celownika może stać przeciwnik (radiany), skret: o ile radianów sieć skręca na metr lotu
// auto: na padzie i telefonie „mocne”, na myszce „srednie”; latwy/normalny/trudny mnożą obie wartości
const NAPROWADZANIE = { brak: null, lekkie: { kat: .09, skret: .025 }, srednie: { kat: .2, skret: .09 }, mocne: { kat: .3, skret: .14 }, poziom: { latwy: 1.25, normalny: 1, trudny: .8 } };

const MECZ = { limit: 30, czas: 300, ochrona: 4 };   // ochrona: ile sekund po powrocie nikt nie może trafić żołnierzyka; czasy drona ratunkowego są w dron.js
const SLIZG = { czas: .72, szybko: 16, przerwa: .35 };   // wślizg pod C: ile sekund trwa, jak szybki, kiedy można następny
