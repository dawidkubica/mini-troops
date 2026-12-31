// Zachowanie botów. Liczby w MOZG sprawdzone w meczach bot kontra bot na wszystkich mapach:
// boty używające tych sztuczek wygrały 128 ze 192 meczów z botami bez nich (13 remisów). Dalsze strojenie treningiem nic już nie dawało.
// W POZIOMY (dane.js) „umie” mówi, jak chętnie boty korzystają z tych sztuczek na danym poziomie.

const MOZG = {
  slizgTraf: 2.2,     // wślizgi na sekundę zaraz po oberwaniu
  slizgWalka: .3,     // wślizgi na sekundę podczas pojedynku
  slizgBieg: .12,     // wślizgi na sekundę w biegu
  skok: .14,          // szansa na skok przy zmianie kierunku w walce
  zwrot: 1.1,         // co ile sekund zmienia kierunek uników
  dystans: .55,       // ulubiona odległość walki (część zasięgu broni)
  odwrot: 35,         // przy tylu punktach baterii chowa się za osłonę
  dymHp: 45,          // przy tylu punktach puszcza dym
  dym: .4,            // jak szybko decyduje się na dym
  tarcza: .3,         // szansa, że pójdzie po tarczę
  turbo: .15,         // szansa, że pójdzie po gwiazdkę
  zmiana: .5,         // szansa na szybkie wyjęcie pistoletu zamiast przeładowania
  slabi: .8,          // mniej niż 1: chętniej celuje w osłabionych
  punkt: .3,          // szansa, że strzelec z lunetą wejdzie na punkt widokowy
};

// miejsce w pobliżu, którego przeciwnik nie widzi
function oslona(s, t) {
  const e = V3(t.p.x, t.p.y + 1.5, t.p.z), d = V3(); let best = null, bs = 1e9;
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4 + s.i, r = 3 + i * .75, x = s.p.x + Math.cos(a) * r, z = s.p.z + Math.sin(a) * r; if (Math.abs(x) > 56 || z < -42 || z > 42 || grid[toJ(z) * NX + toI(x)] || depthAt(x, z) > .4) continue;
    d.set(x - e.x, groundY(x, z) + 1 - e.y, z - e.z); const L = d.length(); if (L < 4 || !rayWorld(e, d.multiplyScalar(1 / L), L).col) continue; const v = r + (L < 9 ? 6 : 0); if (v < bs) { bs = v; best = { x, z, t: 5 }; }
  }
  return best;
}
// drobne kroki wokół punktu, żeby nikt nie stał jak słup; pewne: sprawdza, czy ma pod nogami podłoże
function kroki(s, x, z, r, dt, pewne) {
  const b = s.bot; b.krT = (b.krT || 0) - dt;
  if (b.krT <= 0 || !b.kr) { b.krT = rnd(.6, 1.3); b.kr = null; for (let i = 0; i < 5 && !b.kr; i++) { const a = rnd(6.28), q = r * rnd(.45, 1), u = x + Math.cos(a) * q, v = z + Math.sin(a) * q; if (Math.hypot(u - s.p.x, v - s.p.z) > r * .5 && (!pewne || rayWorld(V3(u, s.p.y + 1, v), V3(0, -1, 0), 1.9).col)) b.kr = [u, v]; } }
  s.jump = false; if (!b.kr) { s.wish.x = s.wish.z = 0; return; } const dx = b.kr[0] - s.p.x, dz = b.kr[1] - s.p.z, l = Math.hypot(dx, dz); if (l < .35) { b.krT = Math.min(b.krT, .15); s.wish.x = s.wish.z = 0; return; }
  const k = pewne ? .4 : .7; s.wish.x = dx / l * k; s.wish.z = dz / l * k;
}

// ---------- różne drogi zamiast jednej ----------
// Każdy bot losuje sobie, które części mapy lubi, a drużyna omija miejsca, w których niedawno ktoś z niej oberwał.
// ruch pamięta, gdzie ostatnio chodzono: nowe cele wypadają częściej tam, gdzie dawno nikogo nie było.
const Slady = {
  K: 6, W: 10, H: 8, ruch: new Float32Array(80), wpadki: [[], []],
  pole(x, z) { return clamp((z + 45) / 90 * this.H | 0, 0, this.H - 1) * this.W + clamp((x + 60) / 120 * this.W | 0, 0, this.W - 1); },
  reset() { this.ruch.fill(0); this.wpadki = [[], []]; },
  krok(dt, S) { const k = Math.exp(-dt / 25); for (let i = 0; i < 80; i++) this.ruch[i] *= k; for (const s of S) if (s.alive) this.ruch[this.pole(s.p.x, s.p.z)] += dt; for (const w of this.wpadki) { for (const q of w) q.t -= dt; while (w.length && w[0].t <= 0) w.shift(); } },
  wpadka(s) { const w = this.wpadki[s.team]; w.push({ x: s.p.x, z: s.p.z, t: 22 }); if (w.length > 6) w.shift(); },
  gusta(s) {      // własna mapa kosztów: łagodne plamy 1–3 i świeże wpadki kolegów
    const b = s.bot, n = 7, m = 6; b.plamy = Array.from({ length: n * m }, () => 1 + 2.4 * Math.random() ** 1.6); b.kara = b.kara || new Float32Array(NX * NZ); this.kary(s);
  },
  kary(s) {
    const b = s.bot, P = b.plamy, K = b.kara, W = this.wpadki[s.team];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const u = i / NX * 5.99, v = j / NZ * 4.99, a = u | 0, c = v | 0, f = u - a, g = v - c, q = c * 7 + a; let k = lerp(lerp(P[q], P[q + 1], f), lerp(P[q + 7], P[q + 8], f), g); const x = cellX(i), z = cellZ(j); for (const w of W) { const d = (w.x - x) ** 2 + (w.z - z) ** 2; if (d < 64) k += (1 - d / 64) * 2; } K[j * NX + i] = k + (Tryb.ratuje && Ratunek.obca(s.team, x, z, 1.3) || Farbka.obca(s.team, x, z) ? 80 : 0) + Akcje.koszt(x, z); }
  },
  droga(s, x, z) { const b = s.bot; if (!b.plamy) this.gusta(s);
    // pływak pod mostem najpierw wypływa spod niego, bo kratka nad nim należy do mostu
    if (cur.navY && s.p.y < Math.max(cur.navY(s.p.x, s.p.z), cur.navY(cellX(toI(s.p.x)), cellZ(toJ(s.p.z)))) - 1.4) { let q = -1, bd = 1e9; for (let k = 0; k < NX * NZ; k++) if (!grid[k] && krok[k]) { const u = cellX(k % NX), v = cellZ((k / NX) | 0), d = (u - s.p.x) ** 2 + (v - s.p.z) ** 2; if (d < bd && cur.navY(u, v) < -.5) { bd = d; q = k; } } if (q >= 0) { const u = cellX(q % NX), v = cellZ((q / NX) | 0); return [{ x: u, z: v }, ...findPath(u, v, x, z, b.kara)]; } }
    return findPath(s.p.x, s.p.z, x, z, b.kara); },
  // cel w okolicy przeciwnika, ale z tej strony, z której dawno nikt nie szedł
  cel(e) { let best = null, bs = 1e9; for (let i = 0; i < 6; i++) { const a = rnd(6.28), r = rnd(5, 24), k = freeCell(clamp(e.p.x + Math.cos(a) * r, -56, 56), clamp(e.p.z + Math.sin(a) * r, -42, 42)); if (k < 0 || wet[k] > 1) continue; const x = cellX(k % NX), z = cellZ((k / NX) | 0), v = this.ruch[this.pole(x, z)] + rnd(3); if (v < bs) { bs = v; best = { x, z }; } } return best; },
  // dodatkowe miejsca powrotu: osłonięte, pod gołym niebem i osiągalne z bazy; liczone raz dla każdej mapy
  powroty() {
    if (cur.powroty) return cur.powroty; const L = []; if (cur.graph) return cur.powroty = L;
    const F = new Uint8Array(NX * NZ), Q = [freeCell(cur.base[0][0][0], cur.base[0][0][1])], o = V3(), d = V3(); F[Q[0]] = 1;
    for (let q = 0; q < Q.length; q++) for (const e of [1, -1, NX, -NX]) { const k = Q[q] + e; if (k < 0 || k >= NX * NZ || Math.abs(k % NX - Q[q] % NX) > 1 || F[k] || grid[k] || !wolnyKrok(Q[q], k)) continue; F[k] = 1; Q.push(k); }
    for (const k of Q) { const i = k % NX, j = (k / NX) | 0, x = cellX(i), z = cellZ(j); if ((i + j * 2) % 5 || Math.abs(x) > 56 || Math.abs(z) > 42 || depthAt(x, z) > 0 || (World.lava && World.lava(x, z) < 2) || floorBlocked(x, z, 1.4)) continue;
      o.set(x, groundY(x, z) + 1.5, z); if (rayWorld(o, d.set(0, 1, 0), 40).col) continue; let bl = 0; for (let a = 0; a < 8; a++) if (rayWorld(o, d.set(Math.cos(a * .785), 0, Math.sin(a * .785)), 14).col) bl++; if (bl >= 4) L.push([x, z]); }
    return cur.powroty = L;
  },
};
