// Dane map dla trybu „Listonosz”. Wszystko jest w jednostkach świata, pole po polu:
//   footprintScale             skala powierzchni mapy względem Słodkiego sklepu (ta sama co w farbka-mapy.js), zależy od niej zasięg podania
//   parcelSpawns[]             { x, z, y?, typ: 'priorytet' | 'zwykla', strona: 0 zieloni | 1 pomarańczowi, nazwa: odpowiada na pytanie „gdzie?” }
//   dropOffZones.neutral[]     { x, z, y?, nazwa }: miejsca, w których otwiera się okienko pocztowe
// Te pola listonosz.js bierze z samej mapy, więc nie trzeba ich tu powtarzać:
//   dropOffZones.green / .orange   skrzynki stoją przy bazach drużyn
//   waterZone(x, z), puddleZones(x, z)   wysokość wody albo kałuży w punkcie, null gdy sucho
//   catapults[]                wszystko, co wybija w górę: tam paczki nie spadają
// Bez y wysokość liczy się z mapy. Mapa bez wpisu też działa: Listonosz.wyznacz() sam szuka miejsc.
// Priorytety i okienka leżą po tyle samo drogi od obu baz, zwykłe paczki po równo bliżej jednej i drugiej.
const pocztaMapa = (footprintScale, P, N, Z, O) => ({ footprintScale,
  parcelSpawns: [...P.map(([x, z, nazwa]) => ({ x, z, nazwa, typ: 'priorytet' })), ...[Z, O].flatMap((L, strona) => L.map(([x, z]) => ({ x, z, strona, typ: 'zwykla' })))],
  dropOffZones: { neutral: N.map(([x, z, nazwa]) => ({ x, z, nazwa })) } });
const LISTONOSZ_MAPY = {
  pokoj: pocztaMapa(1.05, [[17, -16, 'przy torach kolejki'], [-3, 2, 'na macie z ulicami'], [-11, 26, 'przy pudełku z pajacykiem']],
    [[-21, 24, 'przy linijce'], [13, -22, 'przy dominie']],
    [[-7, -24], [-21, 0], [-29, -38], [-37, 12]], [[37, -10], [33, -36], [7, 16], [5, 36]]),
  sklep: pocztaMapa(1.0, [[-3, -14, 'przy wielkim lizaku'], [-35, 27, 'przy pudełku z cukierkami'], [-21, 30, 'przy makaroniku']],
    [[-13, -4, 'przy ciasteczkowym brzegu'], [9, -24, 'przy gumie balonowej']],
    [[-33, -10], [-13, -30], [-45, 10], [-21, -18]], [[33, -2], [7, -8], [-5, 16], [-15, 40]]),
  wulkan: pocztaMapa(0.89, [[-1, 20, 'przy pomoście'], [5, -18, 'pod dinozaurem'], [5, -40, 'na wzgórzu']],
    [[-3, -12, 'na polanie'], [5, -40, 'na wzgórzu']],
    [[-35, -40], [-17, 8], [-41, 24], [-13, -18]], [[43, -32], [13, -2], [39, 24], [33, -14]]),
  osiedle: pocztaMapa(1.15, [[-1, 0, 'na moście'], [1, -32, 'na drewnianym moście'], [-1, 34, 'na mostku przy ogrodach']],
    [[7, -20, 'nad rzeką'], [-9, 14, 'nad rzeką']],
    [[-21, -14], [-23, 12], [-29, -40], [-31, 38]], [[23, -12], [21, 14], [31, -32], [27, 32]]),
  malpi: pocztaMapa(1, [[0, 0, 'na środkowej platformie'], [0, -36, 'na niebieskiej platformie'], [0, 36, 'na niebieskiej platformie']],
    [[0, -36, 'na wysokiej platformie'], [0, 36, 'na wysokiej platformie']],
    [[-24, 28], [-24, -28], [-50, 32], [-50, -32], [-27.4, 2.6]], [[24, -28], [24, 28], [50, -32], [50, 32], [27.4, -2.6]]),
  jezioro: pocztaMapa(1.01, [[-1, -8, 'na molo'], [-1, 20, 'na plaży'], [-1, -32, 'przy dyskotece']],
    [[-1, 20, 'na plaży'], [-3, 30, 'przy ognisku']],
    [[-27, -30], [-15, 6], [-27, 26], [-35, -10]], [[27, -30], [17, 4], [27, 26], [35, 10]]),
  basn: pocztaMapa(0.86, [[3, -2, 'na rynku'], [1, -38, 'na tylnej uliczce'], [-3, 28, 'na dolnej uliczce']],
    [[7, 2, 'na rynku'], [15, 10, 'przy kładce']],
    [[-15, -10], [-25, 34], [-27, -34], [-29, 10]], [[25, -30], [33, 26], [19, -4], [43, -12]]),
  forteca: pocztaMapa(0.9, [[1, 4, 'na piaskowej arenie'], [27, -24, 'w kartonowej wieży'], [-23, 26, 'przy murze z klocków']],
    [[17, -16, 'w kartonowym zamku'], [-13, 10, 'pod murem']],
    [[7, -26], [-21, 2], [-9, -20], [-29, 14]], [[27, -6], [21, 10], [5, 20], [-9, 28]]),
  dywan: pocztaMapa(0.99, [[1, -4, 'przy rondzie'], [-9, 30, 'przy drewnianym moście'], [1, -40, 'przy niebieskim domku']],
    [[-1, -24, 'na skrzyżowaniu'], [-1, 12, 'przy rondzie']],
    [[-23, -26], [-13, 8], [-27, 34], [-23, -8]], [[19, -30], [21, 28], [15, 4], [19, -12]]),
  wanna: pocztaMapa(0.75, [[-3, 0, 'na koszyku'], [-1, 20, 'na fioletowej gąbce'], [-7, -18, 'na ręcznikach']],
    [[-1, -16, 'na gąbkach'], [-1, 20, 'na fioletowej gąbce']],
    [[-21, -20], [-19, 8], [-11, 24]], [[17, 22], [15, -14], [23, 6]]),
  ogrod: pocztaMapa(0.86, [[-1, 4, 'na wyspie'], [-1, -30, 'przy donicach'], [-1, 34, 'za taczką']],
    [[-1, -30, 'przy donicach'], [3, 14, 'przy kładce']],
    [[-27, -34], [-17, -4], [-25, 34], [-23, 16]], [[27, -34], [17, -12], [25, 34], [25, 10]]),
  lozko: pocztaMapa(0.86, [[-17, 22, 'przy niebieskiej poduszce'], [1, -34, 'pod oknem']],
    [[-25, 28, 'w rogu łóżka'], [-7, 14, 'przy narzucie']],
    [[-23, -10], [-23, 4], [-29, 14], [-21, -24]], [[25, -24], [5, 16], [39, -2], [35, 26]]),
};
