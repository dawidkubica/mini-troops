// Pętla gry: gracz, boty, strzelanie, punkty, kamera i ekran.
{
const $ = id => document.getElementById(id);
const canvas = $('scena');
let renderer, cam, state = 'menu', level = 'normalny', soldiers = [], me, score = [0, 0], clock = 0, time = 0, startGun = 2, styl = 'laser', auto = false;
const key = {}, look = { yaw: 0, pitch: 0 }, mouse = { fire: false, ads: false, clicked: false }, touch = { x: 0, y: 0, on: false };
const camP = V3(), camD = V3(), tmp = V3(), tmp2 = V3(); let camDist = 4.6, fov = 62, shake = 0, freeLook = false; const spokojnie = matchMedia('(prefers-reduced-motion: reduce)').matches;


// ---------- żołnierze ----------
function addSoldier(team, i) {
  const [name, w] = SKLAD[team][i];
  const s = { name, team, i, p: V3(), v: V3(), wn: { x: 0, z: 0 }, r: .45, h: 1.8, yaw: 0, pitch: 0, hp: HP, alive: true, tags: 0, outs: 0, pts: 0, helps: 0, slowT: 0, shield: 0, smoke: SPRZET.dym.ile, tied: false, tiedT: 0, m: makeSoldier(team, name), dron: Dron.build(team), slide: 0, slideCd: 0, want: 0, low: false, baseW: w,
    cd: 0, rel: 0, ammo: BRONIE.map(b => b.mag), star: 0, safe: 0, hitT: 0, hitColor: '#fff', hurtT: 9, flashT: 0, kick: 0, crouchK: 0, fall: 0, fallDir: 1, stepT: 0, bloom: 0,
    wish: { x: 0, z: 0 }, bot: { scan: rnd(.3), target: null, react: 0, err: 0, path: [], pi: 0, repath: 0, strafe: 1, strafeT: 0, burst: 0, rest: 0, goal: null, perch: null, hold: 0, stuck: 0, lx: 0, lz: 0, last: null, ex: 0, ey: 0, eT: 0 } };
  setGun(s, w); spawn(s, true); soldiers.push(s); return s;
}
// Powrót do gry: losowe miejsce z listy mapy, z dala od przeciwników i nie to samo co ostatnio.
function pickSpawn(s) {
  let best = null, bs = -1e9;
  const L = Slady.powroty(), miejsca = L.length ? [...cur.spawns, ...Array.from({ length: 10 }, () => pick(L))] : cur.spawns;
  for (const q of miejsca) {
    let near = 60, seen = false;
    for (const o of soldiers) { if (o === s || !o.alive) continue; const d = Math.hypot(o.p.x - q[0], o.p.z - q[1]); if (o.team === s.team) { if (d < 2) near = 0; continue; } near = Math.min(near, d); if (d < 50 && canSee(tmp2.set(q[0], (q[2] ?? groundY(q[0], q[1])) + 1.5, q[1]), tmp.set(o.p.x, o.p.y + 1.4, o.p.z).clone())) seen = true; }
    let side = 0; if (state === 'play' && Tryb.on) { const b = Tryb.spots().base, d = t => Math.hypot(b[t][0] - q[0], b[t][1] - q[1]); side = clamp((d(1 - s.team) - d(s.team)) * .7, -45, 30); }
    const v = side + Math.min(near, 38) + rnd(22) - (seen ? 45 : 0) - (near < 14 ? 60 : near < 22 ? 25 : 0) - (s.lastSpawn === q ? 200 : 0) - (time - (q.used ?? -99) < 5 ? 40 : 0) - (state === 'play' && Tryb.modul === Posterunek ? Posterunek.kara(q[0], q[1]) : 0);
    if (v > bs) { bs = v; best = q; }
  }
  best.used = time; s.lastSpawn = best; return best;
}
function spawn(s, first, at) {
  if (s.rkm) oddajRkm(s);
  Lina.czysc(s);
  Ratunek.czysc(s);
  if (at) Dron.leave(s); else Dron.stop(s); s.slide = s.want = 0; s.crouch = s.low = false;
  if (s.m) { s.m.g.visible = true; s.coc = null; Siec.unwrap(s); s.tied = false; s.shield = 0; if (!Sprzet.naMecz) s.smoke = SPRZET.dym.ile; s.slowT = 0; Tryb.lose(s); }
  const q = first ? cur.base[s.team][s.i] : at ? [at.x, at.z] : pickSpawn(s); if (first) s.lastSpawn = null; s.p.set(q[0] + rnd(-.6, .6), .02, q[1] + rnd(-.6, .6)); s.v.set(0, 0, 0);
  s.p.y = (q[2] ?? Math.max(0, groundY(s.p.x, s.p.z))) + .02; if (at) s.p.copy(at); s.oy = s.topY = s.p.y; s.ax = s.p.x; s.az = s.p.z; s.zip = s.swing = s.flip = null; s.chute = false; s.roll = s.unA = 0; s.rcd = 0; s.yaw = Math.atan2(s.p.x, s.p.z); s.pitch = 0; s.hp = HP; s.alive = true; s.fall = 0; s.safe = Tryb.cechy.zycie ? MECZ.ochrona : 0; s.star = 0; s.ammo = BRONIE.map(b => b.mag); s.rel = 0; s.cd = 0; s.ground = null; s.wall = null; s.climbing = false; s.hitT = 0;
  Object.assign(s.bot, { target: null, path: [], pi: 0, goal: null, perch: null, last: null, repath: 0, edge: null, lost: false, gn: -1, dive: -1, hide: null, kr: null, zm: false, plamy: null, gust: null }); if (at && !isPlayer(s)) setGun(s, s.baseW);
  if (at) s.yaw = s.m.ry; if (s === me && state !== 'menu') { if (at) s.yaw = look.yaw; else { look.yaw = s.yaw; look.pitch = 0; } }
}
// miejsce, na które dron odstawi żołnierzyka
function dajRkm(s) {
  s.rkm = true; if (s.baseW < 5) s.baseW0 = s.baseW; s.baseW = 5; s.ammo[5] = BRONIE[5].mag; s.rel = 0; setGun(s, 5); feed(s, s, false, 'ma super broń:'); if (isPlayer(s)) { hudGuns(); toast(BRONIE[5].name + '! Super broń!'); } else toast(s.name + ' ma super broń!');
}
function oddajRkm(s) { s.rkm = false; s.baseW = s.baseW0; if (s.w === 5) { setGun(s, s === me ? startGun : s.baseW); s.rel = 0; } if (s === me) hudGuns(); }
function dropSpot(s) { const q = pickSpawn(s), x = q[0] + rnd(-.6, .6), z = q[1] + rnd(-.6, .6); return { x, y: (q[2] ?? Math.max(0, groundY(x, z))) + .02, z }; }
const isPlayer = s => s === me && state !== 'menu' && !auto;

const LIQ = () => World.liquid || ['#d98a26', '#f0b04c', '#ffd58a'];
function splash(p, n) { Czastki.krople(tmp.set(p.x, .1, p.z), LIQ(), n); burst(tmp.set(p.x, .1, p.z), LIQ(), n, 5, .22, .8, .6); ripple(p.x, p.z); }
function touchCol(s, c, nx, nz) {
  if (c.ball) { const b = c.ball, k = Math.hypot(s.v.x, s.v.z) + 1.5; b.vx -= nx * k * .55 / b.m * 1.6; b.vz -= nz * k * .55 / b.m * 1.6; b.still = 0; if (!b.kt || time - b.kt > .5) { b.kt = time; Snd.land(b); } if (b.r < 2.6) { s.p.x += nx * .03; s.p.z += nz * .03; return true; } }
  if (c.domino) { tipDomino(c.domino); return true; }
  if (c.balloon) return true;
  return false;
}

// ---------- akrobacje ----------
// losowe salto po wybiciu: im wyższy skok, tym pewniejsze i tym więcej obrotów
function trick(s, v) {
  if (s.ads || s.swim || s.tied) return; const sp = Math.hypot(s.v.x, s.v.z); if (Math.random() > (v > 13 ? 1 : sp > 3 ? .6 : .25)) return;
  const side = Math.random() < .3 ? pick([-1, 1]) : 0, mv = sp > 2 && !side, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), air = 2 * v / Akcje.g;
  s.flip = { t: 0, T: Math.min(air * .88, 2), turns: v > 30 ? pick([2, 3]) : v > 19 ? pick([1, 2]) : 1, dir: !side && Math.random() < .4 ? -1 : 1, twist: Math.random() < .3, dx: side ? -fz * side : mv ? s.v.x / sp : fx, dz: side ? fx * side : mv ? s.v.z / sp : fz }; s.roll = 0; Snd.whoosh(s.p);
}
// lądowanie: po dalekim skoku albo spadku z wysoka przewrót, inaczej szybkie wyprostowanie
function touchDown(s) {
  if (s.tied) return; if (s.want > 0) { s.flip = null; return; }
  const far = Math.hypot(s.p.x - s.ax, s.p.z - s.az), drop = s.topY - s.p.y, sp = Math.hypot(s.v.x, s.v.z), f = s.flip; s.flip = null;
  if ((far > 7.2 || drop > 4.5) && !s.swim) { s.roll = .55; s.rdx = sp > 1 ? s.v.x / sp : -Math.sin(s.yaw); s.rdz = sp > 1 ? s.v.z / sp : -Math.cos(s.yaw); Snd.roll(s.p); burst(s.p, ['#ffffff', '#e8dcc0'], 6, 2.6, .12, .45); }
  else if (f) { s.unA = angle(s.lastAng || 0); s.udx = f.dx; s.udz = f.dz; }
}
// zjazd na linie i bujanie; gracz łapie linę, idąc albo skacząc w jej stronę, a puszcza spacją
function grab(s) {
  if (s.rcd > 0) return; const wl = Math.hypot(s.wish.x, s.wish.z);
  for (const z of cur.zips) { const u = clamp((s.p.x - z.a.x) * z.d.x + (s.p.y + 2.2 - z.a.y) * z.d.y + (s.p.z - z.a.z) * z.d.z, 0, z.L); if (u > z.L * .85) continue; const d = Math.hypot(z.a.x + z.d.x * u - s.p.x, z.a.y + z.d.y * u - s.p.y - 2.2, z.a.z + z.d.z * u - s.p.z); if (d < 1 && wl > .2 && (s.wish.x * z.d.x + s.wish.z * z.d.z) / wl > .4) { s.zip = { z, u, v: 5, n: 0 }; s.flip = null; s.roll = 0; s.climbing = false; Snd.grab(s.p); return; } }
  for (const o of cur.swings) if (Math.hypot(o.ex - s.p.x, o.ey - s.p.y - 1.4, o.ez - s.p.z) < 1.7 && (!s.ground || wl > .2)) { s.swing = o; s.flip = null; s.roll = 0; s.climbing = false; Snd.grab(s.p); if (isPlayer(s)) toast('Spacja: puść linę'); return; }
}
function ride(s, dt) {
  s.chute = false;
  const free = s.jump && !s.jumped; if (!s.jump) s.jumped = false; let off = false, long = false; s.wasGround = false; s.ground = s.wall = null; s.canClimb = false; s.h = 1.8; s.slide = 0; s.crouch = false;
  if (s.zip) { const q = s.zip, z = q.z; q.v = Math.min(17, q.v + 14 * dt); q.u += q.v * dt; if ((q.n -= dt) <= 0) { q.n = .13; Snd.zip(s.p); } off = q.u >= z.L || free; const u = Math.min(q.u, z.L); s.p.set(z.a.x + z.d.x * u, z.a.y + z.d.y * u - 2.3, z.a.z + z.d.z * u); s.v.copy(z.d).multiplyScalar(free ? q.v : 7); if (off) { s.zip = null; if (free) s.v.y = 9; else { s.v.y = 1; long = true; } } }
  else { const o = s.swing, k = o.om * o.L; s.p.set(o.ex, o.ey - 1.6, o.ez); s.v.set(o.ux * k * Math.cos(o.th), k * Math.sin(o.th), o.uz * k * Math.cos(o.th)); if (free) { off = true; s.swing = null; const g = Math.sign(o.th) || 1, a = Math.max(6.5, Math.abs(k)); s.v.set(o.ux * g * a, 9, o.uz * g * a); } }
  s.oy = s.topY = s.p.y; if (long) s.topY += 5; if (off) { s.ax = s.p.x; s.az = s.p.z; s.rcd = .7; if (free) { s.jumped = true; Snd.jump(s.p); trick(s, 14); } }
}
// wślizg pod C: krótki zryw po ziemi w stronę ruchu; wciśnięty w powietrzu rusza zaraz po lądowaniu
function slideStep(s, dt, wl) {
  if (s.tied) { s.slide = s.want = 0; s.crouch = false; return; }
  s.slideCd = Math.max(0, s.slideCd - dt); s.want = Math.max(0, s.want - dt); if (s.low && !s.lowWas) s.want = .4; s.lowWas = s.low;
  if (s.swim) { s.crouch = s.low; s.slide = s.want = 0; return; }
  if (s.want > 0 && s.ground && !s.ground.net && !s.climbing && s.slide <= 0 && !s.slideCd) {
    const v = Math.hypot(s.v.x, s.v.z); if (wl > .2) { s.sx = s.wish.x / wl; s.sz = s.wish.z / wl; } else if (v > 3) { s.sx = s.v.x / v; s.sz = s.v.z / v; } else { s.sx = -Math.sin(s.yaw); s.sz = -Math.cos(s.yaw); }
    s.slide = SLIZG.czas; s.want = 0; s.roll = s.unA = 0; s.flip = null; Snd.slide(s.p); burst(s.p, ['#ffffff', '#e8dcc0'], 7, 3, .13, .5, .3);
  }
  if (s.slide > 0) {
    const mokro = s.naLodzie ? 'woda' : Akcje.pod(s); s.slide -= dt * (mokro === 'woda' ? .42 : mokro === 'sok' ? 2.2 : s.ground ? 1 : 2.5); s.crouch = true; if (wl > .2) { const q = Math.min(1, dt * (mokro === 'woda' ? .7 : 2.2)), x = s.sx + s.wish.x / wl * q, z = s.sz + s.wish.z / wl * q, l = Math.hypot(x, z); if (l > .3) { s.sx = x / l; s.sz = z / l; } }
    if (s.ground && Math.random() < dt * 30) Czastki.kurz(tmp.set(s.p.x, s.p.y + .12, s.p.z), 2);
    if (s.ground && Math.random() < dt * 9) burst(tmp.set(s.p.x, s.p.y + .1, s.p.z), ['#ffffff', '#e8dcc0'], 1, 2, .11, .4, .2);
    if (s.jump && !s.jumped && s.ground) s.slide = 0; if (s.slide <= 0) { s.slide = 0; s.slideCd = SLIZG.przerwa; }
  }
  if (s.slide <= 0 && s.crouch) s.crouch = !!rayWorld(tmp2.set(s.p.x, s.p.y + .6, s.p.z), Dron.UP, 1.25).col;   // pod niskim blatem zostaje schylony
}
// spadochron: otwiera go i zwija szybkie podwójne naciśnięcie skoku, ale tylko wysoko nad ziemią
// opada: prędkość opadania   wysoko: ile metrów musi być pod nogami   szybko: najdłuższa przerwa między naciśnięciami w sekundach
const SPADOCHRON = { opada: 4.6, wysoko: 6, szybko: .35 };
const podNogami = s => Math.min(rayWorld(tmp.set(s.p.x, s.p.y + .5, s.p.z), DOL, 60, true).t - .5, s.p.y - (depthAt(s.p.x, s.p.z) > .1 ? World.level ?? -.12 : groundY(s.p.x, s.p.z)));
const DOL = V3(0, -1, 0);
function spadochron(s, on) { if (!!s.chute === on) return; s.chute = on; if (on) { s.flip = null; s.unA = 0; Snd.spadochron(s.p); if (isPlayer(s)) toast('Spadochron!'); } else Snd.whoosh(s.p); }
function spadaj(s, dt) {
  const klik = s.jump && !s.jumpP; s.jumpP = s.jump; s.klikT = (s.klikT ?? 9) + dt; const dwa = klik && s.klikT <= SPADOCHRON.szybko; if (klik) s.klikT = dwa ? 9 : 0;
  if (s.ground || s.climbing || s.swim || s.tied) { if (s.chute) spadochron(s, false); return; }
  if (isPlayer(s)) { if (dwa && !s.canClimb && (s.chute || podNogami(s) >= SPADOCHRON.wysoko)) { s.jumped = true; spadochron(s, !s.chute); } }
  // boty otwierają go tylko przy długim spadaniu; w małpim gaju wcale, bo na dole jest trampolina
  else if (!s.chute && !cur.graph && s.v.y < -7 && podNogami(s) >= SPADOCHRON.wysoko) spadochron(s, true);
  if (s.chute && s.paczki && Akcje.wiatr) { s.v.x += Akcje.wiatr.x * LISTONOSZ.podanie.czasza * dt; s.v.z += Akcje.wiatr.z * LISTONOSZ.podanie.czasza * dt; }
  if (s.chute && s.v.y < -SPADOCHRON.opada) { s.v.y += Akcje.g * dt; s.v.y += (-SPADOCHRON.opada - s.v.y) * Math.min(1, dt * 7); }
}
function move(s, dt) {
  if (s.lina && Lina.ruch(s, dt)) return;
  s.rcd = Math.max(0, (s.rcd || 0) - dt); if (cur.zips && !s.tied && !s.lezy) { if (!s.zip && !s.swing) grab(s); if (s.zip || s.swing) return ride(s, dt); }
  if (s.ground && s.ground.kin && s.ground.on) carry(s);
  const w = BRONIE[s.w], wl = Math.hypot(s.wish.x, s.wish.z), n = wl > 1 ? 1 / wl : 1; slideStep(s, dt, wl);
  let sp = 8.2 * (Tryb.cechy.bron ? w.run : 1) * (s.star > 0 ? 1.3 : 1) * (s.crouch ? .5 : s.ads ? .6 : s.sprint ? 1.45 : 1);
  if (w.net) { sp *= .72 + .28 * s.hp / HP; if (s.slowT > 0) { s.slowT -= dt; sp *= .6; } }
  if (s.chlap > 0) sp *= FARBKA.chlap.tempo; if (s.niesie) sp = Math.min(sp, 8.2) * RATUNEK.tempo; if (s.paczki) sp *= Listonosz.tempo(s) * (s.rozped > 0 ? LISTONOSZ.podanie.tempo : 1); if (s.tied) sp = 8.2 * wiaz().tempo; if (s.lezy) sp = RATUNEK.czolg * (s.szarp || 1);
  const lod = s.naLodzie = zamarzniete && !!s.ground && !!s.ground.floor && naLodzie(s.p.x, s.p.z), pod = Akcje.pod(s); if (pod === 'sok') sp *= AKCJE.sok.tempo; const brnie = s.brnie = Pogoda.tempo(s); sp *= brnie;
  const k = Math.min(1, dt * (lod && !s.lezy ? (wl > .1 ? 2.2 : .3) : pod === 'woda' ? (wl > .1 ? 5 : 1.6) : s.ground ? 13 : 4.5));
  if (s.slide > 0) { const q = 1 - s.slide / SLIZG.czas, v = SLIZG.szybko * (Tryb.cechy.narzedzia ? 1 : w.run) * (s.paczki && pod !== 'woda' ? Listonosz.tempo(s) : 1) * Math.min(1, brnie * 1.15) * (s.star > 0 ? 1.2 : 1) * (1 - .5 * q * q), e = Math.min(1, dt * 22); s.v.x += (s.sx * v - s.v.x) * e; s.v.z += (s.sz * v - s.v.z) * e; }
  else { s.v.x += (s.wish.x * n * sp - s.v.x) * k; s.v.z += (s.wish.z * n * sp - s.v.z) * k; }
  // na lodzie nie da się stanąć: bez sterowania dalej się ślizga
  if (lod && wl <= .1 && !s.tied && !s.lezy) { const v = Math.hypot(s.v.x, s.v.z), q = 2.6; if (v < q) { const x = v > .2 ? s.v.x / v : -Math.sin(s.yaw), z = v > .2 ? s.v.z / v : -Math.cos(s.yaw); s.v.x = x * q; s.v.z = z * q; } }
  s.wallT = s.wall ? .12 : Math.max(0, (s.wallT || 0) - dt); if (s.wall) { s.lastWall = s.wall; s.lwx = s.wn.x; s.lwz = s.wn.z; }
  s.canClimb = s.wallT > 0 && s.lastWall.climb && s.lastWall.on && wl > .2 && (s.wish.x * s.lwx + s.wish.z * s.lwz) / wl < -.35;
  s.climbing = !!(!s.tied && !s.lezy && s.canClimb && (s.jump || s.lastWall.ladder)); if (s.climbing) { s.flip = null; s.slide = 0; }
  // jezioro: pływanie, a pod C nurkowanie (najwyżej 4 sekundy)
  const wd = depthAt(s.p.x, s.p.z), fala = wd > .1 ? przybor : 0, deep = wd > .1 && wd + fala > 1.05 + fala * .3; s.swim = deep && !s.climbing && s.p.y < -.7 + fala;
  if (wd > .1 && s.p.y < -.15) { if (!s.wet && s.v.y < -6) { splash(s.p, 26); Snd.splash(s.p); } s.wet = 2.5; } else if (s.wet > 0) { s.wet -= dt; if (Math.random() < dt * 9) burst(tmp.set(s.p.x, s.p.y + .7, s.p.z), LIQ(), 1, .6, .13, .6, .3); }
  if (s.swim) {
    const f = Math.max(0, 1 - dt * 3.2); s.v.x *= f; s.v.z *= f; s.puff = Math.max(0, (s.puff || 0) - dt); if (!s.crouch && !s.puff) s.tired = false; s.dive = s.crouch && !s.tired ? (s.dive || 0) + dt : 0; if (s.dive > 4) { s.dive = 0; s.tired = true; s.puff = 1.5; }   // po 4 s wypływa; kolejny nurek dopiero po puszczeniu C
    if (s.jump && !s.jumped && !s.dive) { s.v.y = 10.5; s.jumped = true; splash(s.p, 8); Snd.splash(s.p); }
    else if (s.v.y < 3) { const goal = s.dive > 0 ? Math.max(-2.1, -wd) : -1 + fala + Math.sin(time * 2.4 + s.i) * .07; s.v.y += ((goal - s.p.y) * 6 - s.v.y) * Math.min(1, dt * 7) + Akcje.g * dt; }
    s.stroke = (s.stroke || 0) - dt * (1 + Math.hypot(s.v.x, s.v.z)); if (s.stroke <= 0) { s.stroke = 2.6; ripple(s.p.x, s.p.z); if (wl > .2) Snd.blub(s.p); }
  }
  if (s.climbing) { s.v.y = 8.5; s.grabT = (s.grabT || 0) - dt; if (s.grabT <= 0) { s.grabT = .24; Snd.grab(s.p); } }
  else if (s.jump && s.ground && !s.jumped) { s.v.y = 11; s.jumped = true; Snd.jump(s.p); trick(s, 11); }
  if (!s.jump) s.jumped = false;
  s.v.y -= Akcje.g * dt; if (s.v.y < -45) s.v.y = -45; spadaj(s, dt);
  const vy = s.v.y; s.wasGround = !!s.ground; s.ground = null; s.wall = null; s.h = s.crouch || s.lezy ? 1.25 : 1.8;
  s.oy = s.p.y; s.p.x += s.v.x * dt; s.p.y += s.v.y * dt; s.p.z += s.v.z * dt;
  collide(s, touchCol); collide(s, touchCol);
  const g = s.ground;
  if (g) {
    if (!s.wasGround && vy < -9) { Snd.land(s.p); Czastki.kurz(tmp.set(s.p.x, s.p.y + .1, s.p.z), vy < -16 ? 12 : 5); if (vy < -16) burst(s.p, ['#ffffff', '#e8dcc0'], 7, 3, .12, .5); }
    s.zBalonu = !!g.bounce; if ((g.net || g.bounce) && s.chute) spadochron(s, false);
    // wielka trampolina: odbija wyżej niż wysokość, z której się spadło
    if (g.net) { const G2 = Akcje.g * 2, H = vy * vy / G2; s.v.y = Math.sqrt(G2 * Math.min(35, H * 1.15 + 4)); s.ground = null; s.jumped = true; Snd.boing(s.p); ripple(s.p.x, s.p.z); burst(s.p, RAINBOW, 12, 5, .2, .9, .3); s.roll = 0; trick(s, s.v.y); }
    else if (g.bounce) { s.v.y = g.bounce; s.ground = null; g.sq = 1; s.jumped = true; Snd.boing(s.p); s.roll = 0; trick(s, g.bounce); }
    else if (!s.wasGround) { touchDown(s); if (s.paczki && vy < -LISTONOSZ.upadek) Listonosz.upadek(s); }
    if (g.note !== undefined && s.noteCol !== g) Snd.note(g.note, s.p); s.noteCol = g;
    if (g.jack) popJack();
    const v = Math.hypot(s.v.x, s.v.z); if (v > 2) { s.stepT -= dt * v; if (s.stepT <= 0) { s.stepT = 3.1; Snd.step(s.p); } }
  }
  if (s.ground || s.climbing || s.swim) { s.ax = s.p.x; s.az = s.p.z; s.topY = s.p.y; if (s.swim) s.flip = null; } else s.topY = Math.max(s.topY, s.p.y);
  if (s.ground || s.climbing || s.swim) { if (s.chute) spadochron(s, false); } else if (s.chute) { s.ax = s.p.x; s.az = s.p.z; s.topY = s.p.y; }
  if (!s.tied) for (const o of soldiers) if (o !== s && o.alive) { const dx = s.p.x - o.p.x, dz = s.p.z - o.p.z, d = Math.hypot(dx, dz); if (d < .95 && d > .01 && Math.abs(s.p.y - o.p.y) < 1.7) { const q = (.95 - d) * .5 / d; s.p.x += dx * q; s.p.z += dz * q; } }
  // lawa parzy i wyrzuca w górę, ale sama nikogo nie eliminuje
  if (World.lava && s.v.y <= .5 && World.lava(s.p.x, s.p.z) < .92 && s.p.y < groundY(s.p.x, s.p.z) + .5) { hot(s, 14); const q = World.lavaOut(s.p.x, s.p.z); s.v.x = q[0] * 9; s.v.z = q[1] * 9; }
  s.p.x = clamp(s.p.x, -59.5, 59.5); s.p.z = clamp(s.p.z, -54, 44.5); if (s.p.y < -4) wypadl(s);
}

// w trybie z jednym życiem kto wypadł poza mapę, wraca do bazy z taką samą baterią
function wypadl(s) { if (!Tryb.taktyka) { spawn(s); if (Tryb.modul === Farbka) Farbka.powrot(s); return; } if (!s.alive) { const q = cur.base[s.team][s.i]; s.p.set(q[0], (q[2] ?? Math.max(0, groundY(q[0], q[1]))) + .02, q[1]); s.v.set(0, 0, 0); return; } const hp = s.hp; spawn(s, true); s.hp = hp; s.safe = 0; }
function hot(s, up) {
  s.v.y = up; s.ground = null; s.p.y += .1; s.jumped = true; if (s.safe <= 0 && Tryb.cechy.zycie) s.hp = Math.max(Math.min(s.hp, 10), s.hp - 25); s.hurtT = s.spokoj = 0; s.hitT = .42; s.hitColor = '#ff8a1f'; const p = V3(s.p.x, s.p.y + .5, s.p.z);
  burst(p, ['#ff5a1f', '#ffb52e', '#fff06a'], 14, 5, .2, .8, .4); Snd.sizzle(p); Snd.boing(p); if (isPlayer(s)) { toast('Gorące!'); shake = .4; }
}
// bomba z wulkanu
World.blast = p => {
  flash(p, '#ff7a1f', 40); ring(p, '#ffb52e', 9, .45); burst(p, ['#ff5a1f', '#ffb52e', '#5a4350', '#fff06a'], 26, 8, .32, 1.1, .8); Snd.boom(p); const d = p.distanceTo(cam.position); shake = Math.max(shake, .5 - d * .012);
  for (const s of soldiers) if (s.alive && s.p.distanceTo(p) < 3.6) { hot(s, 15); const dx = s.p.x - p.x, dz = s.p.z - p.z, l = Math.hypot(dx, dz) || 1; s.v.x += dx / l * 9; s.v.z += dz / l * 9; }
};
World.say = t => { if (state === 'play') toast(t); }; World.shake = v => { if (state === 'play') shake = Math.max(shake, v); };

// ---------- strzelanie ----------
function hitSoldier(o, d, max, s, assist) {
  let best = null, t = max;
  for (const e of soldiers) {
    if (!e.alive || e.team === s.team) continue; const c = e.slide > 0 ? .56 : e.crouch || e.roll > 0 ? .62 : 1, a = assist ? .1 : 0;
    const dx = e.p.x - o.x, dy = e.p.y + .9 - o.y, dz = e.p.z - o.z, b = dx * d.x + dy * d.y + dz * d.z; if (b < -2 || dx * dx + dy * dy + dz * dz - b * b > 3) continue;
    if (e.p.y < -1.6) continue;      // schowany pod karmelem
    for (const [h, r, hd] of [[1.68, .33, 1], [1.2, .46, 0], [.75, .42, 0], [.32, .38, 0]]) { const q = raySphere(o.x, o.y, o.z, d, e.p.x, e.p.y + h * c, e.p.z, r + a * (hd ? .3 : 1), t); if (q >= 0 && q < t) { t = q; best = { e, head: !!hd }; } }
  }
  return best && { ...best, t };
}
const eye = (s, out) => out.set(s.p.x, s.p.y + (s.crouch ? 1.05 : 1.55), s.p.z);
const dirOf = (yaw, pitch, out) => out.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));

function shoot(s, aimAt) {
  if (!Tryb.cechy.bron) return Tryb.modul.uzyj(s);
  const w = BRONIE[s.w]; if (s.cd > 0 || s.rel > 0 || !s.alive || Tryb.stoi(s)) return;
  if (s.ammo[s.w] <= 0) { reload(s); return; }
  s.spokoj = 0; s.ammo[s.w]--; s.cd = 60 / w.rpm / (s.star > 0 ? 1.35 : 1); s.kick = 1; s.flashT = .06;
  const o = eye(s, V3()), base = V3().subVectors(aimAt, o).normalize(), mz = V3(); s.m.g.updateMatrixWorld(true); s.m.muzzle.getWorldPosition(mz);
  const player = isPlayer(s), sp = (s.ads ? w.ads : w.spread) * (player ? 1 + s.bloom + Math.min(1, Math.hypot(s.v.x, s.v.z) / 12) * .8 : .6), col = TEAMS[s.team].laser; let hits = null;
  Snd.shot(w.id, s.p); if (!w.net) flash(mz, col, 7); else s.flashT = 0;
  if (w.net) Siec.toss(s, w, o, aimAt, mz, sp);
  else for (let i = 0; i < w.pel; i++) {
    const d = base.clone(), a = rnd(6.283), r = Math.sqrt(Math.random()) * sp; tmp.set(-d.z, 0, d.x).normalize(); tmp2.crossVectors(tmp, d); d.addScaledVector(tmp, Math.cos(a) * r).addScaledVector(tmp2, Math.sin(a) * r).normalize();
    const c = rayWorld(o, d, w.max), bar = Ratunek.bariera(o, d, c.t); if (bar < c.t) { c.t = bar; c.col = null; Ratunek.pac(o.clone().addScaledVector(d, bar)); }
    const h = hitSoldier(o, d, c.t, s, player), t = h ? h.t : c.t, end = o.clone().addScaledVector(d, t);
    beam(mz, end, col, w.id === 'sniperka' ? .09 : w.pel > 1 ? .032 : .05);
    if (h) { const q = w.dmg * falloff(w, t) * (h.head ? (w.id === 'sniperka' ? 2 : 1.5) : 1); hits = hits || new Map(); const z = hits.get(h.e) || { d: 0, head: false, p: end }; z.d += q; z.head = z.head || h.head; hits.set(h.e, z); }
    else if (c.col) hitThing(c.col, d, end, s, w); else ring(end, col, .5, .2);
  }
  if (hits) for (const [e, z] of hits) damage(e, z.d, s, z.head, z.p);
  if (player) { Pad.drgaj(70, .3, w.auto ? 0 : .35); s.bloom = Math.min(1.2, s.bloom + .18); look.pitch = Math.min(1.45, look.pitch + w.kick); shake = Math.min(.5, shake + w.kick * 4); if (s.ammo[s.w] === 0) reload(s); }
  if (s.ammo[s.w] <= 0) reload(s);
}
function reload(s) { const w = BRONIE[s.w]; if (s.rel > 0 || s.ammo[s.w] >= w.mag || !s.alive) return; s.rel = w.reload; Snd.reload(s.p); }

function damage(e, d, by, head, at) {
  if (e.safe > 0) { ring(at, '#ffffff', 2.4, .3); Snd.plastic(at); return false; }
  if (isPlayer(e)) d *= POZIOMY[level].dmg; if (Tryb.ratuje) d *= RATUNEK.sila;
  if (e.shield > 0) { e.shield -= Sprzet.wear(d, by.p.distanceTo(e.p)); e.shT = .3; ring(at, '#7fd4ff', 2.6, .3); Snd.shield(at); if (isPlayer(by)) mark(false, false); if (e.shield <= 0) { e.shield = 0; burst(tmp.set(e.p.x, e.p.y + 1, e.p.z), ['#7fd4ff', '#ffffff', '#35a7e8'], 22, 6, .2, 1, .5); Snd.pop(at); if (isPlayer(e)) toast('Tarcza pękła!'); } return false; }
  const net = BRONIE[0].net, c = net ? netGlow(by.team) : TEAMS[by.team].laser; e.hp -= d; e.hurtT = e.spokoj = 0; e.hitT = net ? .18 : .42; e.hitColor = c;
  ring(at, c, 2.6, .34); ring(at, '#ffffff', 1.4, .22); if (!net) flash(at, c, 26); Czastki.iskry(at, c, net ? 5 : 14); burst(at, [c, '#ffffff', '#ffe27a'], 7, 4, .13, .5, .1); net ? Snd.tangle(at, isPlayer(by)) : Snd.hit(at, isPlayer(by));
  const b = e.bot; if (!b.target && by.alive) { b.last = { x: by.p.x, z: by.p.z }; b.heard = by; b.scan = 0; }
  if (isPlayer(by)) mark(head, e.hp <= 0);
  if (isPlayer(e)) { Pad.drgaj(e.hp <= 0 ? 450 : 160, .5, e.hp <= 0 ? .9 : .45); if (!net) Snd.hurt(); hurtFrom(by); shake = net ? .12 : .35; }
  const lis = Tryb.modul === Listonosz; if (lis) Listonosz.trafiony(e, d, by);
  if (e.hp <= 0) {
    Tryb.lose(e); if (e.rkm) oddajRkm(e); e.hp = 0; e.alive = false; e.zip = e.swing = e.flip = null; e.roll = e.unA = 0; e.slide = e.want = 0; e.crouch = e.low = false; e.outs++; by.tags++; e.odpadl = time; e.fall = 0; e.climbing = false; e.hitT = .9; e.v.set(0, 0, 0);
    Slady.wpadka(e); if (Tryb.ratuje) Ratunek.padl(e); else if (lis && !net) { e.tied = true; e.tiedT = 0; e.selfT = rnd(...wiaz().bot); e.jump = e.sprint = false; } else if (!net) Dron.start(e);
    if (net && !Tryb.ratuje) { e.coc = Siec.wrap(e); e.m.g.visible = false; e.tied = true; e.tiedT = 0; e.selfT = rnd(...wiaz().bot); e.jump = e.crouch = e.sprint = false; }
    if (state !== 'menu' && !Tryb.on) score[by.team]++; net ? Snd.wrapped(e.p) : Snd.tag(e.p); burst(tmp.set(e.p.x, e.p.y + 1.2, e.p.z), RAINBOW, 26, 6.5, .2, 1.3); feed(by, e, head); if (isPlayer(by)) { Snd.scored(); toast(net ? pick(['Złapany!', 'Owinięty!', 'Hop, do sieci!']) : lis ? pick(['Kurier zatrzymany!', 'Oszołomiony!', 'Trafiony!']) : head ? 'Nokaut w hełm!' : pick(['Nokaut!', 'Wyłączony!', Tryb.ratuje ? 'Bateria pusta!' : Tryb.taktyka ? 'Odpada do końca rundy!' : 'Dron już po niego leci!'])); }
    if (isPlayer(e)) { e.killer = by; e.ads = false; } if (lis) Listonosz.padl(e, by);
  }
  return true;
}

// ---------- uwalnianie z sieci ----------
// w trybie Listonosz wstaje się szybciej niż w innych
const wiaz = () => Tryb.modul === Listonosz ? Listonosz.wiaz : ZWIAZANY, wiazK = () => wiaz().minK ?? ZWIAZANY.min;
const near2 = (a, b) => Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) < ZWIAZANY.zasieg && Math.abs(a.p.y - b.p.y) < 2.5;
function release(s, by) {
  s.tied = false; s.alive = true; s.hp = HP; s.slowT = 0; s.safe = wiaz().ochrona; s.coc = null; Siec.unwrap(s); s.m.g.visible = true; s.hitT = 0; s.rel = 0; s.ax = s.p.x; s.az = s.p.z; s.topY = s.p.y; s.jumped = true; if (s === me) s.killer = null;
  Object.assign(s.bot, { target: null, path: [], pi: 0, goal: null, perch: null, last: null, repath: 0, edge: null, lost: false, gn: -1, dive: -1 });
  Snd.freed(s.p); burst(tmp.set(s.p.x, s.p.y + 1, s.p.z), RAINBOW, 24, 6, .2, 1.1, .4); if (by) { by.helps++; feed(by, s, false, BRONIE[0].net ? 'uwalnia' : Tryb.modul === Listonosz ? 'stawia na nogi:' : 'ładuje'); }
  if (isPlayer(s)) toast(Tryb.ratuje ? 'Znowu w grze!' : by ? by.name + (BRONIE[0].net ? ' uwalnia cię!' : ' stawia cię na nogi!') : BRONIE[0].net ? 'Jesteś wolny!' : 'Znowu na nogach!'); else if (by && isPlayer(by)) toast(Tryb.ratuje ? 'Kolega uratowany!' : BRONIE[0].net ? 'Kolega uwolniony!' : 'Kolega znowu biega!');
}
// najbliższy związany kolega w zasięgu ręki
function tiedMate(s) { if (Tryb.taktyka) return null; let best = null, bd = 9; for (const o of soldiers) if (o.tied && o !== s && o.team === s.team && near2(s, o)) { const d = s.p.distanceTo(o.p) + (o.tiedT < wiazK() ? 4 : 0); if (d < bd) { bd = d; best = o; } } return best; }
function stepTied(s, dt) {
  if (Tryb.taktyka) { if (isPlayer(s)) player(s, dt); s.wish.x = s.wish.z = 0; s.jump = s.crouch = s.low = s.sprint = s.ads = s.climbing = false; return move(s, dt); }      // czeka na następną rundę
  s.tiedT += dt; if (isPlayer(s)) player(s, dt);
  else {      // bot drepcze w stronę kolegi, a po dłuższej chwili uwalnia się sam
    s.wish.x = s.wish.z = 0; if (!cur.graph) { let b = null, bd = 30; for (const o of soldiers) if (o.alive && o.team === s.team) { const d = s.p.distanceTo(o.p); if (d < bd) { bd = d; b = o; } } if (b && bd > 2) { const x = b.p.x - s.p.x, z = b.p.z - s.p.z, l = Math.hypot(x, z) || 1, u = s.p.x + x / l * 1.5, v = s.p.z + z / l * 1.5; if (depthAt(u, v) < .3 && !(World.lava && World.lava(u, v) < 1.2)) { s.wish.x = x / l; s.wish.z = z / l; turn(s, Math.atan2(-x, -z), 0, dt, 2); } } }
    if (s.tiedT >= Math.min(s.selfT, wiaz().bot[1])) { release(s); return; }
  }
  s.jump = s.crouch = s.low = s.sprint = s.ads = s.climbing = false; move(s, dt); if (s.tied && isPlayer(s) && (key.KeyQ || Pad.wolny) && s.tiedT >= wiaz().min) release(s);
}
// bot idzie na pomoc, jeśli to on ma najbliżej
function help(s) {
  if (Tryb.taktyka) return null;
  for (const o of soldiers) { if (!o.tied || o.team !== s.team) continue; const d = s.p.distanceTo(o.p); if (d > (Tryb.modul === Listonosz ? 8 : isPlayer(o) ? 40 : 24) || (cur.graph && nodeAt(o.p) < 0) || soldiers.some(q => q !== s && q.alive && q.team === s.team && !isPlayer(q) && q.p.distanceTo(o.p) < d)) continue; return { x: o.p.x, y: o.p.y, z: o.p.z, r: 1.7, stay: true, help: true }; }
  return null;
}

function hitThing(c, d, at, s, w) {
  const col = w.net ? netGlow(s.team) : TEAMS[s.team].laser; ring(at, col, .9, .22);
  if (c.floor && World.lava && World.lava(at.x, at.z) < 1) { burst(at, ['#ff5a1f', '#ffb52e', '#fff06a'], 7, 5, .2, .7, .1); if (Math.random() < .5) Snd.sizzle(at); }
  else if (c.floor && depthAt(at.x, at.z) > .05) { burst(at, LIQ(), 6, 4, .18, .6, .1); ripple(at.x, at.z); if (Math.random() < .5) Snd.blub(at); }
  else if (c.nut) { Snd.wood(at); burst(at, ['#46b548', '#7fdc5c'], 8, 4, .22, .8, .5); if (time - (c.nt || -9) > 3) { c.nt = time; cur.spill(c.x, c.y, c.z, 2); } }
  else if (c.choco) { burst(at, ['#6b3518', '#8a4a24', '#b06a3a'], 9, 4.5, .2, .8, .1); Snd.blub(at); }
  else if (c.gum) { if (time - (World.gt || -9) > .35) { World.gt = time; const g = cur.gumAt; cur.spill(g[0], g[1], g[2], 3, 7); Snd.pop(at); Snd.kasa(at); } }
  else if (c.kasa) { if (cur.kasa <= 0) { cur.kasa = 2; Snd.kasa(at); burst(at, ['#ffd23f', '#ffe98a'], 14, 6, .24, 1.2, .3); } }
  else if (c.zar) Swiatla.zbij(c.zar, at, isPlayer(s));
  else if (c.glass) {
    c.hp -= w.pel > 1 ? .5 : w.scope || w.many ? 2 : 1;
    if (c.hp > 0) { Snd.crack(at); burst(at, ['#ffffff', '#d5f4ff'], 5, 2, .12, .5); }
    else { c.on = false; c.mesh.visible = false; Snd.glass(at); const hx = c.hx || c.r, hz = c.hz || c.r; if (c.spill) { cur.spill(c.x, c.y, c.z, c.spill); burst(tmp.set(c.x, c.y, c.z), c.colors, 40, 6, .4, 1.5, 1.2); gridDirty = .3; } for (let i = 0; i < 5; i++) burst(tmp.set(c.x + rnd(-hx, hx), c.y + rnd(-c.hy, c.hy), c.z + rnd(-hz, hz)), ['#e9fbff', '#bfeaff', '#ffffff', '#9fdcf5'], 20, 5, .5, 1.6, 2.2); if (isPlayer(s)) toast(c.spill ? 'Deszcz landrynek!' : 'Brzdęk! Szyba rozbita'); }
  } else if (c.ball) { const b = c.ball, k = (w.dmg * .32 + 2) / b.m; b.vx += d.x * k; b.vy += d.y * k + k * .35; b.vz += d.z * k; b.still = 0; Snd.land(at); }
  else if (c.block) { const k = Math.min(16, 5 + w.dmg * .22) / (w.pel > 1 ? 2.5 : 1); wakeBlock(c.block, d.x * k, 4.5 + d.y * k, d.z * k); Snd.wood(at); }
  else if (c.domino) tipDomino(c.domino);
  else if (c.balloon) { const b = c.balloon; b.dead = 25; b.g.visible = false; c.on = false; Snd.pop(at); burst(b.g.position, [b.color, '#ffffff', '#ffd23f'], 32, 7, .28, 1.4, 1.2); }
  else if (c.lightSwitch) { if (time - (World.sw || -9) > .4) { World.sw = time; switchKnob.rotation.x *= -1; if (World.lava) Snd.gong(at); else Snd.click(); if (isPlayer(s)) toast('Dzień i noc zmieniają się dopiero w nowym meczu'); } }
  else if (c.lamp) { if (time - (World.lt || -9) > .3) { World.lt = time; lampOn = !lampOn; Snd.click(at); } }
  else if (c.train) { if (time - (World.tt || -9) > .5) { World.tt = time; if (isPlayer(s)) train.on = !train.on; Snd.toot(at); } }
  else if (c.car) { if (c.car.t <= 0) { c.car.t = 2.2; Snd.alarm(at); } else Snd.plastic(at); burst(at, ['#ffffff', '#ffe14d'], 5, 3, .12, .5, .1); }
  else if (c.duck) { if (time - (c.nt || -9) > .3) { c.nt = time; Snd.quack(at); } burst(at, ['#ffd23f', '#ffffff'], 6, 3.5, .16, .6, .3); }
  else if (c.jack) popJack();
  else if (c.fn) { c.fn(at, isPlayer(s)); burst(at, [col, '#ffffff'], 5, 3, .12, .5, .1); }
  else if (c.note !== undefined) Snd.note(c.note, at);
  else if (c.bounce) { c.sq = .7; Snd.boing(at); }
  else { Czastki.iskry(at, col, 5); if (Math.random() < .6) Snd.plastic(at); burst(at, [col, '#ffffff'], 3, 2.5, .09, .35, .04); }
}
function popJack() {
  if (!jack || jack.t > 0) return; jack.t = 4; const p = V3(jack.x, 5, jack.z); Snd.jack(p); burst(p, RAINBOW, 40, 9, .24, 1.6, .5);
  for (const s of soldiers) if (s.alive && Math.hypot(s.p.x - jack.x, s.p.z - jack.z) < 4 && s.p.y < 7) { s.v.y = 24; s.ground = null; s.p.y += .1; const dx = s.p.x - jack.x, dz = s.p.z - jack.z; s.v.x += dx * 3; s.v.z += dz * 3; }
}

// ---------- boty ----------
// bot, który od kilku sekund próbuje iść, a stoi (na przykład wcisnął się między słupki), odskakuje w losową stronę
function wyrwij(s, dt) {
  const b = s.bot; if (b.wyrwij > 0) { b.wyrwij -= dt; s.wish.x = Math.cos(b.wk); s.wish.z = Math.sin(b.wk); s.jump = true; return; }
  // w zakamarku, z którego nie prowadzi żadna droga: idzie do najbliższego dostępnego miejsca i wspina się na to, co zagradza
  const kr = toJ(s.p.z) * NX + toI(s.p.x), pozaDroga = !cur.graph && cur.osiag && !(cur.osiag[kr] && !grid[kr]); b.pozaT = pozaDroga && (s.swim || !b.perch && !b.target) ? (b.pozaT || 0) + dt : 0;
  if (pozaDroga && (b.pozaT > 2.5 || b.wyjscie)) { if (!b.wyjscie || (b.wyjT += dt) > 5) { b.wyjscie = Ratunek.miejsce(s.p); b.wyjT = 0; } if (b.wyjscie) { const x = b.wyjscie.x - s.p.x, z = b.wyjscie.z - s.p.z, d = Math.hypot(x, z) || 1, k = b.wyjT > 3 ? s.i - 2 : 0; s.wish.x = (x - z * k * .4) / d; s.wish.z = (z + x * k * .4) / d; s.jump = true; return; } } else b.wyjscie = null;
  if (b.wt === undefined || Math.hypot(s.p.x - b.wx, s.p.z - b.wz) > 1.5 || b.target || b.perch || b.hide || b.naMiejscu || Math.hypot(s.wish.x, s.wish.z) < .3) { b.wx = s.p.x; b.wz = s.p.z; b.wt = 0; } else if ((b.wt += dt) > 4) { b.wt = 0; b.wyrwij = .9; b.wk = rnd(6.28); b.repath = 0; b.edge = null; } b.naMiejscu = false;
}
function think(s, dt) {
  const b = s.bot, L = POZIOMY[level], Z = s.mozg || MOZG, umie = s.mozg ? 1 : L.umie, w = BRONIE[s.w], e0 = eye(s, V3()); s.wish.x = s.wish.z = 0; s.jump = false; s.sprint = false; s.low = false;
  b.scan -= dt; if (!Tryb.cechy.bron) { b.scan = 1; b.target = b.last = b.perch = null; }
  if (b.scan <= 0) {
    b.scan = rnd(.18, .34); let best = null, bs = 1e9; const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    for (const e of soldiers) { if (!e.alive || e.team === s.team || (Tryb.ratuje && (s.wStrefie || Ratunek.obca(s.team, e.p.x, e.p.z)))) continue; const dx = e.p.x - s.p.x, dz = e.p.z - s.p.z, d = Math.hypot(dx, dz, e.p.y - s.p.y); if (d > Akcje.widok) continue; if (d > 9 && e !== b.target && e !== b.heard && (dx * fx + dz * fz) / d < .25) continue;
      let q = d * (e === b.target ? .65 : 1) * (e.safe > 0 ? 6 : 1) * lerp(1, Z.slabi, 1 - e.hp / HP); if (isPlayer(e)) { let n = 0; for (const o of soldiers) if (o !== s && o.alive && o.bot.target === e) n++; if (n >= 2) q *= 2.5; } if (q >= bs) continue; if (canSee(e0, tmp2.set(e.p.x, e.p.y + 1.3, e.p.z))) { bs = q; best = e; } }
    b.heard = null; if (best && best !== b.target) { b.react = L.react * rnd(.7, 1.4); b.err = 2.4; } if (!best && b.target) { b.last = { x: b.target.p.x, z: b.target.p.z }; b.repath = 0; } b.target = best;
  }
  const t = b.target && b.target.alive ? b.target : null; let gx = null, gz = null;
  if (t) {
    const far = w.net ? Math.min(.8, t.p.distanceTo(s.p) / w.speed) * .8 : 0, dx = t.p.x + t.v.x * far - s.p.x, dz = t.p.z + t.v.z * far - s.p.z, dy = t.p.y + 1.15 - e0.y, d = Math.hypot(dx, dz), D = Math.hypot(d, dy);
    b.err = Math.max(1, b.err - dt * 1.3); b.eT -= dt; if (b.eT <= 0) { b.eT = rnd(.12, .3); const a = rnd(6.28), r = L.err * b.err * rnd(1.5) * (1 + Math.hypot(t.v.x, t.v.z) * .03); b.ex = Math.cos(a) * r; b.ey = Math.sin(a) * r * .7; }
    const yaw = Math.atan2(-dx, -dz), pit = Math.atan2(dy, d); turn(s, yaw, pit, dt, L.turn);
    b.react -= dt; let dyw = Math.abs(angle(yaw - s.yaw));
    if (b.react <= 0 && dyw < .14 && D < w.max * .92 && !(t.safe > .3) && !(s.safe > 0)) {      // w czasie ochrony nikt do nikogo nie strzela
      if (b.rest > 0) b.rest -= dt; else { dirOf(yaw + b.ex, pit + b.ey, tmp); shoot(s, tmp2.copy(e0).addScaledVector(tmp, w.net ? D : 20).clone()); b.burst -= dt; if (w.auto ? b.burst <= 0 : s.cd > .01) { b.rest = w.auto ? rnd(.25, .6) : rnd(.05, .35) + (w.id === 'pistolet' || w.homing ? .1 : 0); b.burst = rnd(.35, .8); } }
    }
    s.ads = D > 20;
    if (!(b.perch && b.up)) {
      if (D > w.eff * 1.05) { gx = t.p.x; gz = t.p.z; }
      else { b.strafeT -= dt; if (b.strafeT <= 0) { b.strafeT = Z.zwrot * rnd(.55, 1.45); b.strafe = Math.random() < .75 ? -Math.sign(b.strafe || pick([-1, 1])) : pick([-1, 1]); if (Math.random() < Z.skok && s.ground) s.jump = true; } if (s.wall) b.strafe *= -1; const lub = w.eff * Z.dystans, k = D < lub * .6 && w.id !== 'szotgun' && !w.many ? -.7 : D > lub * 1.15 ? .6 : 0, u = d || 1; s.wish.x = (-dz / u) * b.strafe * .8 + dx / u * k; s.wish.z = (dx / u) * b.strafe * .8 + dz / u * k; }
    }
    // pusta broń z bliska: szybko wyjmuje pistolet
    if (s.rel > .7 && s.w && s.ammo[0] > 0 && D < BRONIE[0].max * .7 && !b.zm) { b.zm = true; if (Math.random() < Z.zmiana * umie) { setGun(s, 0); s.rel = 0; s.cd = .3; } } if (s.rel <= 0) b.zm = false;
  } else { s.ads = false; if (s.w !== s.baseW && s.rel <= 0) setGun(s, s.baseW); if (s.ammo[s.w] < w.mag * .5) reload(s); }
  if (s.w !== s.baseW && s.ammo[s.w] <= 0) { setGun(s, s.baseW); s.rel = 0; if (s.ammo[s.w] <= 0) reload(s); }

  // zadanie w trybie flagi albo pieczenia jest ważniejsze niż gonienie przeciwnika
  let M = state === 'play' || Tryb.cechy.tlo ? Tryb.mission(s) : null; if (!(M && M.carry)) { let P = Akcje.misja(s); if (P && Tryb.taktyka && (!M || M.stay || Math.hypot(P.x - s.p.x, P.z - s.p.z) > 18)) P = null; M = help(s) || (P && (!M || Math.hypot(P.x - s.p.x, P.z - s.p.z) < 28) ? P : M); }
  // dym: gdy bot jest mocno oplątany albo ratuje kolegę pod ostrzałem
  if (t && s.smoke >= 1 && (s.hp < Z.dymHp || (M && (M.help || M.dym) && Math.hypot(M.x - s.p.x, M.z - s.p.z) < (M.dym ? 9 : 5))) && Math.random() < dt * Z.dym * umie * 2) Sprzet.puff(s);
  // osłabiony chowa się za osłonę albo biegnie po baterię, a potem wraca do gry
  if (!cur.graph && !(M && (M.carry || M.stay))) {
    b.hideCd = (b.hideCd || 0) - dt; if (!b.hide && t && s.hp < Z.odwrot * umie && b.hideCd <= 0) { b.hideCd = 6; b.perch = null; const p = powerups.find(p => p.type === 'bateria' && p.off <= 0 && Math.hypot(p.x - s.p.x, p.z - s.p.z) < 14 && Math.abs(p.y - s.p.y) < 1.5); b.hide = p ? { x: p.x, z: p.z, t: 5 } : oslona(s, t); if (b.hide && Tryb.taktyka) b.hide.t = 20; b.repath = 0; }
    if (b.hide) { b.hide.t -= dt; const d = Math.hypot(b.hide.x - s.p.x, b.hide.z - s.p.z); if (b.hide.t <= 0 || s.hp > 75) { b.hide = null; b.repath = 0; } else if (d > 1.6) { const h = b.hide; follow(s, h.x, h.z, dt, !t); return; } else return kroki(s, b.hide.x, b.hide.z, 1.2, dt); }
  } else b.hide = null;
  if (M) {
    b.perch = null; const d = Math.hypot(M.x - s.p.x, M.z - s.p.z); M.go = d > M.r || Math.abs(M.y - s.p.y) > 2.2; b.naMiejscu = !M.go;
    // stoj: stoi w miejscu (przed koszem w porządku w pokoju), zwrócony do punktu px, pz
    if (M.stoj && !M.go) { s.wish.x = s.wish.z = 0; s.sprint = false; s.jump = false; b.path = []; if (!t && M.px !== undefined) turn(s, Math.atan2(s.p.x - M.px, s.p.z - M.pz), 0, dt, 6); return; }
    if (M.stay && !M.go && s.ground) { kroki(s, M.x, M.z, M.r * .7, dt, !!cur.graph); b.edge = null; b.lost = false; if (!t) { if (M.px !== undefined) turn(s, Math.atan2(s.p.x - M.px, s.p.z - M.pz) + Math.sin(time * .7 + s.i) * .6, 0, dt, 3); else s.yaw += Math.sin(time * .9 + s.i) * dt * 2; } return; }
    // dokl: ostatnie metry prosto do celu, bo droga po kratkach kończy się nawet 2 m obok (śmieci i kosze w porządku w pokoju)
    // cel na stopniu do 0,9 m wyżej: wskakuje, a promienie sprawdzają drogę nad krawędzią stopnia
    const dyM = M.y - s.p.y;
    if (M.go && M.dokl && d < 3.2 && s.ground && !cur.graph && Math.abs(dyM) < .9 && (dyM > .3 ? [dyM + .3, dyM + .9] : [.25, .6, 1.2]).every(h => !rayWorld(V3(s.p.x, s.p.y + h, s.p.z), V3((M.x - s.p.x) / d, 0, (M.z - s.p.z) / d), d).col)) { const dx = (M.x - s.p.x) / d, dz = (M.z - s.p.z) / d, k = d < .8 ? .5 : 1; s.wish.x = dx * k; s.wish.z = dz * k; s.sprint = false; s.jump = dyM > .3; b.path = []; if (!t) turn(s, Math.atan2(-dx, -dz), 0, dt, 6); return; }
    if (M.go) { b.last = null; if (!cur.graph) return follow(s, M.x, M.z, dt, !t); }
    else if (!t && !cur.graph) { b.offT = (b.offT || 0) - dt; if (b.offT <= 0) { b.offT = rnd(1, 2.2); const a = rnd(6.28), r = M.r * rnd(.2, .8); b.off = [Math.cos(a) * r, Math.sin(a) * r]; } if (M.r > 3 && Math.hypot(M.x + b.off[0] - s.p.x, M.z + b.off[1] - s.p.z) > 1.8) return follow(s, M.x + b.off[0], M.z + b.off[1], dt, true); s.yaw += Math.sin(time * .9 + s.i) * dt * 2; return; }
  }
  if (cur.graph) return nav3(s, dt, t, gx !== null, M);
  // wspinaczka na punkt widokowy
  if (b.perch) {
    const P = b.perch; b.hold -= dt;
    if (!b.up) { const T = P.t, dx = T[0] - s.p.x, dz = T[2] - s.p.z, d = Math.hypot(dx, dz); if (b.climbGo) { if (s.p.y > b.cy + .8) { b.cy = s.p.y; b.ct = 0; } else if ((b.ct += dt) > 2.2) { b.perch = null; return; } s.wish.x = dx / (d || 1); s.wish.z = dz / (d || 1); s.jump = true; if (!t) turn(s, Math.atan2(-dx, -dz), .2, dt, 6); if (d < 2.2 || (s.ground && s.p.y > T[1] - 2)) { b.up = true; b.hold = w.scope ? rnd(5, 9) : rnd(2, 4); b.nud = 0; } if (b.hold <= 0) b.perch = null; return; } gx = P.a[0]; gz = P.a[1]; if (Math.hypot(gx - s.p.x, gz - s.p.z) < 1.8) { b.climbGo = true; b.hold = 9; b.cy = s.p.y; b.ct = 0; } else if (b.hold <= 0) b.perch = null; }
    else { if (!t) { s.yaw += Math.sin(time * .7 + s.i) * dt * .9; s.pitch += (-.25 - s.pitch) * dt * 2; } b.nud = t ? 0 : (b.nud || 0) + dt; if (s.ground) kroki(s, P.t[0], P.t[2], 1.3, dt, true); if (b.hold <= 0 || b.nud > 3 || (s.hurtT < .3 && s.hp < 60)) { b.perch = null; b.goal = null; } return; }
  }
  if (gx === null && !t) {
    if (b.last) { gx = b.last.x; gz = b.last.z; if (Math.hypot(gx - s.p.x, gz - s.p.z) < 3) b.last = null; }
    else { if (!b.goal || Math.hypot(b.goal.x - s.p.x, b.goal.z - s.p.z) < 2.2) newGoal(s); if (b.goal) { gx = b.goal.x; gz = b.goal.z; } }
  }
  if (gx !== null) follow(s, gx, gz, dt, !t);
}
// ---------- boty w małpim gaju: chodzą po sieci platform ----------
function nodeAt(p) { const N = cur.graph.nodes; for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; if (Math.abs(p.y - n.y) < 1 && (n.r ? Math.hypot(p.x - n.x, p.z - n.z) < n.r : Math.abs(p.x - n.x) < n.hx + .3 && Math.abs(p.z - n.z) < n.hz + .3)) return i; } return -1; }
function nearNode(p, y) { const N = cur.graph.nodes; let b = 0, bd = 1e9; for (let i = 0; i < N.length; i++) { const n = N[i], d = Math.hypot(Math.max(0, Math.abs(p.x - n.x) - n.hx), Math.max(0, Math.abs(p.z - n.z) - n.hz)) + (y === undefined ? 0 : Math.abs(y - n.y) * .5); if (d < bd) { bd = d; b = i; } } return b; }
function route(a, b, s) {      // Dijkstra; każdy bot ma własne gusta co do platform i omija te, na których jego drużyna niedawno oberwała
  const Q = s.bot, G = Q.gust = Q.gust || cur.graph.nodes.map(() => rnd(.7, 2.6)), kara = cur.graph.nodes.map((n, i) => { let k = G[i]; for (const w of Slady.wpadki[s.team]) if (Math.hypot(w.x - n.x, w.z - n.z) < 8) k += .8; if (Tryb.ratuje && Ratunek.obca(s.team, n.x, n.z, 1)) k += 80; return k; });
  const E = cur.graph.edges, n = E.length, D = Array(n).fill(1e9), via = Array(n).fill(null), done = Array(n).fill(false); D[a] = 0;
  for (;;) { let k = -1; for (let i = 0; i < n; i++) if (!done[i] && D[i] < 1e9 && (k < 0 || D[i] < D[k])) k = i; if (k < 0) return null; if (k === b) break; done[k] = true; for (const e of E[k]) { const d = D[k] + e.cost * kara[e.to]; if (d < D[e.to]) { D[e.to] = d; via[e.to] = { e, k }; } } }
  let k = b, e = null; while (k !== a) { e = via[k].e; k = via[k].k; } return e;
}
function nav3(s, dt, t, far, M) {
  const N = cur.graph.nodes, b = s.bot, look3 = (x, z) => { if (!t) turn(s, Math.atan2(-x, -z), 0, dt, 7); }, go = (x, z, k = 1) => {
    const d = Math.hypot(x, z) || 1; x /= d; z /= d;
    if (s.ground) for (const p of cur.slupy) {      // słup na drodze: obejdź go łukiem
      const u = p.x - s.p.x, v = p.z - s.p.z, l = Math.hypot(u, v), wzdl = u * x + v * z, bok = u * z - v * x; if (Math.abs(p.y - s.p.y) > 2 || l > p.r + 1.9 || wzdl <= 0 || wzdl > d || Math.abs(bok) > p.r + .6) continue;
      const q = bok > 0 ? -1 : 1, w = clamp((l - p.r - .5) / 1.4, 0, 1), a = v / l * q, c = -u / l * q; x = x * w + a * (1.4 - w); z = z * w + c * (1.4 - w); const m = Math.hypot(x, z) || 1; x /= m; z /= m;
    }
    s.wish.x = x * k; s.wish.z = z * k;
  };
  if (s.zip) { b.k = 1; go(s.zip.z.d.x, s.zip.z.d.z); look3(s.zip.z.d.x, s.zip.z.d.z); return; }
  if (s.swing) { const o = s.swing, e = b.edge, w = e && e.sw === o ? e.side : (b.swSide = b.swSide || 1); if (e && e.sw === o) { b.k = 2; b.et = 0; } go(o.ux * w, o.uz * w); look3(o.ux * w, o.uz * w); s.jump = o.th * w > o.A * .88; return; }
  const on = s.ground && !s.ground.net ? nodeAt(s.p) : -1;
  if (b.edge) {
    const e = b.edge; b.et += dt; if (s.p.y < e.low - 2.4 || b.et > 9) { b.edge = null; b.lost = true; }
    else {
      s.ads = false; let q = e.pts[b.k];
      if (e.sw && b.k === 1) { const o = e.sw, a = e.pts[0], x = o.ex - s.p.x, z = o.ez - s.p.z, d = Math.hypot(x, o.ey - s.p.y - 1.4, z); b.et = Math.min(b.et, 5); if (d < 2.9) { go(x, z); s.jump = d > 1.7; } else if (Math.hypot(a.x - s.p.x, a.z - s.p.z) > .5) go(a.x - s.p.x, a.z - s.p.z, .5); look3(o.x - s.p.x, o.z - s.p.z); return; }
      let x = q.x - s.p.x, z = q.z - s.p.z, d = Math.hypot(x, z);
      if (d < (q.r || .9) && Math.abs(s.p.y - q.y) < 1.4 && (s.ground || !q.j)) { b.k++; b.et = 0; b.slow = 0; if (b.k >= e.pts.length) { b.edge = null; return; } if (e.sw) return; q = e.pts[b.k]; x = q.x - s.p.x; z = q.z - s.p.z; d = Math.hypot(x, z); }
      go(x, z, s.ground || s.climbing ? 1 : Math.min(1, d * .5)); look3(x, z);
      if (q.j && s.ground) { const p = e.pts[b.k - 1]; if (Math.hypot(s.p.x - p.x, s.p.z - p.z) > .55 || d < 4) s.jump = true; }
      // coś stoi na drodze: podskocz i obejdź
      if (s.ground && !q.j && Math.hypot(s.v.x, s.v.z) < 1.2) { b.slow = (b.slow || 0) + dt; if (b.slow > .35) { s.jump = true; const k = b.sd || (b.sd = pick([-1, 1])), u = s.wish.x; s.wish.x = u * .3 - s.wish.z * k; s.wish.z = s.wish.z * .3 + u * k; if (b.slow > .9) { b.slow = 0; b.sd = -k; } } }
      return;
    }
  }
  if (on < 0 && b.dive >= 0) { b.ln = b.dive; b.lt = 7; b.lost = true; b.dive = -1; }
  if (on < 0) {      // w powietrzu albo na trampolinie: steruj na najbliższą platformę
    if (b.lost || !s.ground) { if (!b.lost) b.ln = nearNode(s.p, s.p.y); else if (!(b.lt > 0)) { b.ln = nearNode(s.p); b.lt = 3; } b.lost = true; b.lt -= dt; const n = N[b.ln], x = (n.lx ?? n.x) - s.p.x, z = (n.lz ?? n.z) - s.p.z, d = Math.hypot(x, z); if ((s.ground && !s.ground.net && d < 4 && s.p.y > n.y + 1) || (s.zBalonu && Math.hypot(n.x - s.p.x, n.z - s.p.z) < 7.5 && s.p.y > n.y + 11)) { const w = s.zBalonu && s.p.y > n.y + 11 ? Math.atan2(s.p.z - n.z, s.p.x - n.x) : d > .4 ? Math.atan2(-z, -x) : s.i * 1.3; go(Math.cos(w), Math.sin(w)); look3(s.wish.x, s.wish.z); return; }      // stoi na słupie albo daszku, albo odbija się od balonu nad platformą: ucieka na bok
      go(x, z, Math.min(1, d * .35)); look3(x, z); s.jump = !!s.ground; } else { b.lost = true; b.lt = 0; }
    return;
  }
  b.lost = false; b.lt = 0; const n = N[on];
  // czasem skok na trampolinę i odbicie prosto na inną platformę
  if (b.dive >= 0) { const m = N[b.dive], x = (m.lx ?? m.x) - s.p.x, z = (m.lz ?? m.z) - s.p.z; b.dt -= dt; if (b.dive === on || b.dt < 0) b.dive = -1; else { s.ads = false; go(x, z); look3(x, z); if (n.r ? Math.hypot(s.p.x - n.x, s.p.z - n.z) > n.r - 1 : Math.abs(s.p.x - n.x) > n.hx - .9 || Math.abs(s.p.z - n.z) > n.hz - .9) s.jump = true; return; } }
  if (M && (M.go || !t)) {
    const to = nearNode(M, M.y); b.gn = -1; if (to === on) { if (!M.go) { kroki(s, M.x, M.z, 1.4, dt, true); s.yaw += Math.sin(time * .9 + s.i) * dt * 2; return; } go(M.x - s.p.x, M.z - s.p.z); look3(s.wish.x, s.wish.z); b.slow = Math.hypot(s.v.x, s.v.z) < 1.2 ? (b.slow || 0) + dt : 0; if (b.slow > .4) { s.jump = true; const u = s.wish.x, k = b.sd || (b.sd = pick([-1, 1])); s.wish.x = u * .3 - s.wish.z * k; s.wish.z = s.wish.z * .3 + u * k; if (b.slow > 1) { b.slow = 0; b.sd = -k; } } return; }
    if (!M.carry && Math.random() < .15 && Math.hypot(N[to].x - n.x, N[to].z - n.z) > 14) { b.dive = to; b.dt = 3; return; }
    const e = route(on, to, s); if (e) { b.edge = e; b.k = 0; b.et = 0; b.slow = 0; return; }
  }
  if (t && !far) { if ((b.inT = (b.inT || 0) - dt) > 0) { kroki(s, n.lx ?? n.x, n.lz ?? n.z, Math.min(n.lx ? 3 : 9, n.r || Math.min(n.hx, n.hz), 6) * .75, dt, true); return; } const x = s.p.x + s.wish.x * 1.3 - n.x, z = s.p.z + s.wish.z * 1.3 - n.z; if (n.r ? Math.hypot(x, z) > n.r - .9 : Math.abs(x) > n.hx - .8 || Math.abs(z) > n.hz - .8) { b.strafe *= -1; b.inT = rnd(.7, 1.3); b.kr = null; go(n.x - s.p.x, n.z - s.p.z, .8); s.jump = false; } return; }
  let to = far && t ? nearNode(t.p, t.p.y) : b.gn;
  if (to === undefined || to < 0 || to === on) { if (far && t) { s.wish.x = s.wish.z = 0; return; }
    if (!s.shield && Math.random() < .3) { const p = pick(powerups.filter(p => p.type === 'tarcza' && p.off <= 0)); if (p) { to = nearNode(p, p.y); if (to === on) { go(p.x - s.p.x, p.z - s.p.z); return; } } }
    if (s.hp < 65) { let d = 60; to = -1; for (const p of powerups) if (p.type === 'bateria' && p.off <= 0) { const q = Math.hypot(p.x - s.p.x, p.z - s.p.z); if (q < d) { d = q; to = nearNode(p, p.y); } } if (to === on) { const p = powerups.find(p => p.type === 'bateria' && p.off <= 0 && nearNode(p, p.y) === on); if (p) { go(p.x - s.p.x, p.z - s.p.z); return; } } }
    if (to < 0 || to === on || to === undefined) { const e = pick(soldiers.filter(o => o.team !== s.team)); to = nearNode(e.p, e.p.y); const r = Math.random(); if (r < .3) to = (Math.random() * N.length) | 0; else if (r < .6 && cur.graph.edges[to].length) to = pick(cur.graph.edges[to]).to; if (Math.random() < .4) b.gust = null; } b.gn = to; if (to === on) return; }
  if (Math.random() < .12 && Math.hypot(N[to].x - n.x, N[to].z - n.z) > 14) { b.dive = to; b.dt = 3; return; }
  const e = route(on, to, s); if (!e) { b.gn = -1; return; } b.edge = e; b.k = 0; b.et = 0; b.slow = 0;
}
function newGoal(s) {
  const b = s.bot, Z = s.mozg || MOZG, umie = s.mozg ? 1 : POZIOMY[level].umie; b.repath = 0; b.goal = null;
  if (Math.random() < (BRONIE[s.w].scope ? Z.punkt : .07)) { b.perch = pick(cur.perches.filter(p => Math.hypot(p.a[0] - s.p.x, p.a[1] - s.p.z) < 60)) || null; if (b.perch) { b.up = b.climbGo = false; b.hold = 14; return; } }
  if (s.hp < 65) { let d = 45; for (const p of powerups) if (p.type === 'bateria' && p.off <= 0 && p.y - groundY(p.x, p.z) < 1) { const q = Math.hypot(p.x - s.p.x, p.z - s.p.z); if (q < d) { d = q; b.goal = { x: p.x, z: p.z }; } } if (b.goal) return; }
  for (const [typ, szansa, d] of [['tarcza', s.shield ? 0 : Z.tarcza, 200], ['turbo', s.star > 0 ? 0 : Z.turbo, 45]]) if (Math.random() < szansa * umie) { const p = powerups.filter(p => (typ === 'tarcza' ? p.type === typ : p.type !== 'tarcza' && p.type !== 'bateria' && p.type !== 'dron') && p.off <= 0 && Math.hypot(p.x - s.p.x, p.z - s.p.z) < d && p.y - groundY(p.x, p.z) < 1.5).sort((a, c) => Math.hypot(a.x - s.p.x, a.z - s.p.z) - Math.hypot(c.x - s.p.x, c.z - s.p.z))[0]; if (p) { b.goal = { x: p.x, z: p.z }; return; } }
  if (cur.lubiane && Math.random() < .3) { const q = pick(cur.lubiane); b.goal = { x: q[0], z: q[1] }; return; }
  if (b.plamy) { if (Math.random() < .4) Slady.gusta(s); else Slady.kary(s); }
  const e = pick(soldiers.filter(o => o.team !== s.team)); b.goal = Slady.cel(e) || { x: clamp(e.p.x + rnd(-12, 12), -56, 56), z: clamp(e.p.z + rnd(-12, 12), -42, 42) };
}
function follow(s, x, z, dt, face) {
  if (Tryb.ratuje) [x, z] = Ratunek.omin(s.team, x, z);
  const b = s.bot; b.repath -= dt;
  if (b.repath <= 0 || !b.path.length) { b.path = Slady.droga(s, x, z); b.pi = b.path.length > 1 ? 1 : 0; b.repath = rnd(1.4, 2.2); }
  let q = b.path[b.pi]; if (!q) { b.goal = null; b.last = null; return; }
  if (Math.hypot(q.x - s.p.x, q.z - s.p.z) < 1.1 && !(cur.navY && s.p.y < cur.navY(q.x, q.z) - 1)) { b.pi++; q = b.path[b.pi]; if (!q) { b.path = []; b.goal = null; b.last = null; return; } }
  let dx = q.x - s.p.x, dz = q.z - s.p.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  b.stuck += dt; if (b.stuck > .7) { if (Math.hypot(s.p.x - b.lx, s.p.z - b.lz) < (s.brnie ?? 1)) { b.side = .45; b.sd = pick([-1, 1]); b.repath = 0; b.fails = (b.fails || 0) + 1; if (b.fails > 4) { b.goal = b.last = null; b.fails = 0; } } else b.fails = 0; b.stuck = 0; b.lx = s.p.x; b.lz = s.p.z; }
  if (b.side > 0) { b.side -= dt; s.jump = true; const a = dx; dx = dx * .4 - dz * b.sd; dz = dz * .4 + a * b.sd; }
  if (cur.navY && (s.swim || s.wallT > 0) && s.p.y < cur.navY(q.x, q.z) - .7) s.jump = true;      // z wody na ręcznik albo podest
  s.wish.x = dx; s.wish.z = dz; if (face) { turn(s, Math.atan2(-dx, -dz), 0, dt, 6); s.sprint = !s.bot.last && d > 6; }
}
const angle = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
function turn(s, yaw, pitch, dt, k) { const q = Math.min(1, dt * k); s.yaw += angle(yaw - s.yaw) * q; s.pitch += (pitch - s.pitch) * q; }

// ---------- gracz ----------
const right = V3(), pivot = V3(); let namierzony = 9;      // o ile radianów celownik mija przeciwnika, za którym poleci sieć
function player(s, dt) {
  const f = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0) - touch.y - Pad.y, r = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + touch.x + Pad.x, sy = Math.sin(look.yaw), cy = Math.cos(look.yaw);
  s.wish.x = -sy * f + cy * r; s.wish.z = -cy * f - sy * r; s.jump = !!(key.Space || Pad.skok); s.low = !!(key.KeyC || Pad.wslizg); s.ads = mouse.ads && s.rel <= 0 && (Tryb.cechy.bron || !!Tryb.cechy.narzedzia);
  s.sprint = (key.ShiftLeft || key.ShiftRight || Pad.sprint || touch.on && -touch.y > .92) && f > 0 && !s.ads && !mouse.fire; const y0 = s.yaw; s.yaw = look.yaw; s.pitch = look.pitch;
  s.bloom = Math.max(0, s.bloom - dt * 2.4);
  // bez przechwyconej myszy: kursor przy krawędzi ekranu dalej obraca widok
  if (freeLook && !Pad.aktywny && !document.pointerLockElement && mouse.x !== undefined) { const e = v => v < .06 ? -1 : v > .94 ? 1 : 0; look.yaw -= e(mouse.x) * dt * 2.4; look.pitch = clamp(look.pitch - e(mouse.y) * dt * .8, -1.4, 1.45); }
  const bylE = s.trzymaE; s.trzymaE = !!(key.KeyE || Pad.wolny); if (s.tied || s.lezy) return; if (s.trzymaE && !bylE) { if (Tryb.modul === Listonosz) Listonosz.podnies(s); else if (Tryb.modul === Porzadek) Porzadek.podnies(s); }
  if (Tryb.cechy.narzedzia) { s.trzyma = mouse.fire; mouse.clicked = false; return; }
  if (!Tryb.cechy.bron) { if (mouse.clicked && s.cd <= 0) { mouse.clicked = false; Tryb.modul.uzyj(s); } if (!mouse.fire) mouse.clicked = false; if (key.KeyR) Tryb.modul.odloz(s); return; }
  const w = BRONIE[s.w]; if (mouse.fire && (w.auto || mouse.clicked)) { if (s.cd <= 0) { mouse.clicked = false; shoot(s, aimPoint(s)); } } else if (!mouse.fire) mouse.clicked = false;
  if (key.KeyR) reload(s);
}
function aimPoint(s) {
  const w = BRONIE[s.w]; camera(0); const start = camP.clone().addScaledVector(camD, Math.max(0, V3().subVectors(eye(s, tmp), camP).dot(camD)));
  const c = rayWorld(start, camD, 170), h = hitSoldier(start, camD, c.t, s, true); return start.addScaledVector(camD, Math.max(1.5, h ? h.t : c.t));
}
// w biegu z farbką zmienia się narzędzie: 1 pędzel, 2 spray, a kółko i pad przełączają
function narzedzie(i, cicho) { const N = Object.keys(FARBKA.narz), k = i ?? 1 - N.indexOf(me.narz); if (N[k]) Farbka.zmien(me, N[k], cicho); }
function switchTo(i) { if (!Tryb.cechy.bron || !me.alive || i === me.w || !BRONIE[i] || (BRONIE[i].super && !me.rkm)) return; setGun(me, i); me.rel = 0; me.cd = .25; Snd.reload(me.p); if (i < 5) startGun = i; hudGuns(); if (me.ammo[i] <= 0) reload(me); }

// kto odpadł w trybie z jednym życiem, ogląda kolegów z drużyny; strzał przełącza na następnego
let widz = null, widzP = null;
function koledzy() { return soldiers.filter(s => s.team === me.team && s !== me && s.alive); }
function ogladany() {
  if (!Tryb.taktyka || me.alive || state !== 'play' || time - (me.odpadl ?? 0) < 2.5) { widz = null; return me; }
  if (!widz || !widz.alive && time - widz.odpadl > 1.5) { const L = koledzy(); if (L.length) { widz = L[0]; look.yaw = widz.yaw; look.pitch = -.12; } else if (!widz) return me; } return widz;
}
function nastepny() { const L = koledzy(); if (!L.length || !widz) return; widz = L[(L.indexOf(widz) + 1) % L.length]; look.yaw = widz.yaw; look.pitch = -.12; Snd.click(); }
function camera(dt) {
  const s = ogladany(), ja = s === me, ads = ja && s.ads, scope = ads && s.alive && Tryb.cechy.bron && BRONIE[s.w].scope; if (widzP && widzP !== s) widzP.m.g.visible = !widzP.coc; widzP = s; if (!ja) me.m.g.visible = !me.coc; dirOf(look.yaw, look.pitch, camD); right.set(Math.cos(look.yaw), 0, -Math.sin(look.yaw));
  if (!s.alive && s.killer) { const k = s.killer.p; pivot.set(s.p.x, s.p.y + 1.6, s.p.z); }
  else pivot.set(s.p.x, s.p.y + 1.9 - .55 * Math.max(s.crouchK, s.slideK || 0), s.p.z);
  const side = ads ? .62 : .78; if (!(s.carried > 0)) { const q = rayWorld(pivot, right, side + .3); pivot.addScaledVector(right, Math.min(side, q.t - .3)); }
  const want = scope ? 0 : ads ? 2.3 : s.alive || s.tied ? 4.7 : 7; tmp.copy(camD).negate(); const c = rayWorld(pivot, tmp, want + .35), lim = s.carried > 0 ? 6.5 : Math.max(.05, Math.min(want, c.t - .35));
  if (dt) camDist = lim < camDist ? lim : lerp(camDist, lim, Math.min(1, dt * 9)); if (scope) camDist = 0;
  camP.copy(pivot).addScaledVector(camD, -camDist); if ((World.lake || World.terrain) && camP.y < .35 + przybor && depthAt(camP.x, camP.z) > 0) camP.y = .35 + przybor; { const g = Pogoda.woda > .02 && Pogoda.lustro(camP.x, camP.z); if (g && camP.y < g + .3 && camP.y > g - 1) camP.y = g + .3; }
  if (dt) {
    const z = ads && s.alive ? Tryb.cechy.bron ? BRONIE[s.w].zoom : 48 : s.lina && s.lina.ciag ? 76 : s.slide > 0 ? 72 : s.sprint && s.v.x * s.v.x + s.v.z * s.v.z > 60 ? 68 : 62; fov = lerp(fov, z, Math.min(1, dt * 14)); shake = spokojnie ? 0 : Math.max(0, shake - dt * 2.5);
    cam.position.copy(camP); cam.rotation.set(look.pitch + Math.sin(time * 70) * shake * .012 + (Graf.U.ruch ? Math.sin(time * 23) * Graf.ped * .0011 : 0), look.yaw + Math.sin(time * 57) * shake * .012, 0, 'YXZ'); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    s.m.g.visible = camDist > .9 && !s.coc; $('luneta').hidden = !scope;
  }
}
let star = null, starT = 0; const menuAt = V3(), menuEye = V3();
function menuCamera(dt) {     // na plakacie w menu kamera krąży wokół walczących żołnierzyków
  starT -= dt; const cut = !star || starT <= 0 || (!star.alive && star.fall >= 1 && star.back < 1.5);
  if (cut) { const c = soldiers.filter(s => s.alive && (cur.graph ? s.p.y > 8 : s.p.y - groundY(s.p.x, s.p.z) < 3)); star = c.find(s => s !== star && (s.bot.target || s.motyl)) || pick(c) || me; starT = 9; menuAt.copy(star.p); }
  menuAt.lerp(star.p, Math.min(1, dt * 4)); const a = time * .22, half = innerWidth > 820 ? 1.9 : 2.6;
  pivot.set(menuAt.x, menuAt.y + 1.5, menuAt.z); let best = null, bl = 0;
  for (let i = 0; i < 6; i++) { const q = a + i * Math.PI / 3; tmp.set(Math.sin(q), .22, Math.cos(q)).normalize(); const L = Math.min(6.5, rayWorld(pivot, tmp, 7, true).t - .4); if (L > bl + (i ? 1 : 0)) { bl = L; best = tmp.clone(); } }
  if (best) { best.multiplyScalar(bl).add(pivot); if (cut || !menuEye.lengthSq()) menuEye.copy(best); else menuEye.lerp(best, Math.min(1, dt * 1.6)); }
  cam.position.copy(menuEye); cam.fov = 60; cam.updateProjectionMatrix(); cam.lookAt(menuAt.x, menuAt.y + 1 - half, menuAt.z); camP.copy(cam.position); camD.set(0, 0, -1).applyQuaternion(cam.quaternion);
}

// ---------- krok gry ----------
function step(dt) {
  time += dt; const playing = state === 'play';
  if (playing) { if (Tryb.taktyka) clock = Math.max(.01, Ciasto.zegar); else clock -= dt; if (clock <= 0 || (Tryb.taktyka ? Ciasto.state === 'gotowe' : Tryb.ratuje ? Tryb.state === 'gotowe' : (Math.max(...score) >= Tryb.lim || Tryb.modul === Porzadek && Porzadek.gotowe) && Tryb.state !== 'koniec')) return Tryb.modul === Farbka ? zGory() : finish(); }
  stepWorld(dt, time); if (playing || Tryb.cechy.tlo) Tryb.step(dt, time); if (playing) Akcje.step(dt, time); Siec.step(dt, time);
  Sprzet.step(dt, time, soldiers); Lina.krok(dt, soldiers); Slady.krok(dt, soldiers);
  for (const s of soldiers) {
    s.hurtT += dt; s.safe = Math.max(0, s.safe - dt); s.star = Math.max(0, s.star - dt);
    if (s.lezy) continue; if (s.tied) { stepTied(s, dt); if (s.tied && !s.coc) oszolom(s, dt); continue; }
    if (!s.alive) { const lies = s.ko.faza === 'lezy'; if (lies && s.ground && s.ground.kin && s.ground.on) carry(s); if (!lies) ; else if (depthAt(s.p.x, s.p.z) > .4) s.p.y += (-.45 - s.p.y) * Math.min(1, dt * 4); else if (s.p.y > groundY(s.p.x, s.p.z) + .05) { s.wish.x = s.wish.z = 0; s.v.y -= 28 * dt; s.oy = s.p.y; s.p.y += s.v.y * dt; s.ground = null; collide(s, touchCol); if (s.ground) s.v.y = 0; }
      if (lies && World.lava && World.lava(s.p.x, s.p.z) < 1.1) { const q = World.lavaOut(s.p.x, s.p.z); s.p.x += q[0] * dt * 9; s.p.z += q[1] * dt * 9; }
      if (Tryb.taktyka) s.lie = -Math.PI / 2 * Math.min(1, s.fall) ** 2; else if (Dron.step(s, dt, dropSpot)) { if (isPlayer(s)) setGun(s, startGun); spawn(s, false, s.p.clone()); if (isPlayer(s)) { hudGuns(); toast('Znowu w grze!'); } } animate(s, dt, time); continue; }
    s.cd = Math.max(0, s.cd - dt); if (s.rel > 0) { s.rel -= dt; if (s.rel <= 0) { s.ammo[s.w] = BRONIE[s.w].mag; if (isPlayer(s)) Snd.ready(); } }
    s.spokoj = (s.spokoj || 0) + dt; if (Tryb.taktyka) { if (s.spokoj > CIASTO.spokoj && s.hp < HP) s.hp = Math.min(HP, s.hp + CIASTO.laduje * dt); } else if (s.hurtT > 5 && s.hp < HP) s.hp = Math.min(HP, s.hp + 22 * dt);
    if (isPlayer(s)) player(s, dt); else { think(s, dt); wyrwij(s, dt); if (Tryb.cechy.slizgBotow && !cur.graph && s.ground && !s.slideCd && s.slide <= 0 && Math.random() < dt * (s.mozg ? 1 : POZIOMY[level].umie) * (s.hurtT < .5 ? (s.mozg || MOZG).slizgTraf : s.bot.target ? (s.mozg || MOZG).slizgWalka : s.sprint ? (s.mozg || MOZG).slizgBieg : 0)) s.low = slideOk(s); }
    if (Tryb.stoi(s)) { s.wish.x = s.wish.z = 0; s.jump = s.low = s.sprint = s.ads = false; s.bot.wt = s.bot.stuck = 0; if (s.praca) turn2(s); }
    if ((BRONIE[0].net || Tryb.modul === Listonosz) && (isPlayer(s) ? key.KeyE || Pad.wolny : true)) { const o = tiedMate(s); if (o && o.tiedT >= wiazK()) release(o, s); }
    if (s.niesie) s.low = s.sprint = false; move(s, dt);
    for (const p of powerups) if (p.off <= 0 && Math.abs(p.x - s.p.x) < 1.3 && Math.abs(p.z - s.p.z) < 1.3 && Math.abs(p.y - s.p.y) < 2) {
      if (p.type === 'dron') { if (!Tryb.ratuje || s.wezwania >= WEZWANIE.najwiecej) continue; burst(p.m.position, ['#8f6bff', '#ffffff', '#ffd23f'], 22, 6, .2, 1); Snd.power(s.p); Ratunek.wzial(s, p); continue; }
      if (p.type === 'tarcza') { if (s.shield >= SPRZET.tarcza.sila) continue; s.shield = SPRZET.tarcza.sila; p.off = Tryb.taktyka ? 1e6 : 25; p.m.visible = false; Snd.power(s.p); burst(p.m.position, ['#7fd4ff', '#ffffff', '#ffd23f'], 18, 5, .18, .9); if (isPlayer(s)) toast('Masz tarczę!'); continue; }
      if (p.type === 'bateria') { if (s.hp >= HP) continue; s.hp = HP; } else { s.star = 10; s.ammo = BRONIE.map(b => b.mag); s.rel = 0; }
      p.off = Tryb.taktyka ? 1e6 : 25; p.m.visible = false; Snd.power(s.p); burst(p.m.position, p.type === 'bateria' ? ['#41d95d', '#fff'] : ['#ffd23f', '#fff'], 18, 5, .18, .9); if (isPlayer(s)) toast(p.type === 'bateria' ? (styl === 'siec' ? 'Rozplątany!' : 'Bateria naładowana!') : !Tryb.cechy.bron ? 'Szybkie nogi! Biegasz szybciej' : styl === 'siec' ? 'Turbo! Szybciej biegasz i rzucasz' : 'Turbo! Szybciej biegasz i strzelasz');
    }
    animate(s, dt, time);
  }
  if (Tryb.ratuje) Ratunek.ustaw(dt, time, animate);
  Dron.animate(soldiers, dt, time, Snd.ear); Lina.rysuj(soldiers, time); stepFx(dt);
}
// oszołomiony w trybie Listonosz: stoi, chwieje się i zwiesza głowę, gwiazdki dorysowuje listonosz.js
function oszolom(s, dt) { s.alive = true; animate(s, dt, time); s.alive = false; const m = s.m; m.g.rotateZ(Math.sin(time * 5 + m.ph) * .13); m.g.rotateX(Math.cos(time * 4 + m.ph) * .08); m.head.rotation.x = -.35; m.aim.rotation.x = -.75; }
// przy pracy stoi przodem do piekarnika
function turn2(s) { if (isPlayer(s)) return; const o = Ciasto.piec || Tryb.ovens.find(o => Ciasto.przy(o, s)); if (o) { s.yaw = Math.atan2(s.p.x - o.g.position.x, s.p.z - o.g.position.z); s.pitch = 0; } }
// bot robi wślizg tylko tam, gdzie ma przed sobą równy, wolny kawałek
function slideOk(s) {
  const l = Math.hypot(s.wish.x, s.wish.z); if (l < .5) return false; const x = s.wish.x / l, z = s.wish.z / l; if (rayWorld(tmp2.set(s.p.x, s.p.y + .6, s.p.z).clone(), V3(x, 0, z), 9).col) return false;
  for (let d = 2; d <= 9; d += 1.75) { const u = s.p.x + x * d, v = s.p.z + z * d; if (Math.abs(groundY(u, v) - s.p.y) > .9 || depthAt(u, v) > .2 || (World.lava && World.lava(u, v) < 1.3)) return false; } return true;
}
let prev = 0;
function frame(t) {
  requestAnimationFrame(frame); const real = (t - prev) / 1000 || .016, dt = Math.min(.05, real); prev = t; Pad.krok(dt);
  if (state === 'play' || state === 'menu') { const n = Math.ceil(dt / .0168); for (let i = 0; i < n; i++) { step(dt / n); if (state !== 'play' && state !== 'menu') break; } } else if (state === 'widok') podsumowanie(dt);
  draw(dt);
  Graf.mierz(real, state === 'play'); const muz = TRYBY[Tryb.id].cechy.muzyka; if (muz) Muz.krok(state === 'menu' ? 'play' : state, muz, 99); else Muz.krok(state === 'widok' ? 'end' : state, cur.id, clock);
}
function draw(dt) {
  if (state === 'menu') menuCamera(dt); else if (widokZ) kameraZGory(); else if (state !== 'pause') camera(dt);
  cam.updateMatrixWorld(); const e = cam.matrixWorld.elements; Snd.ear = { x: cam.position.x, y: cam.position.y, z: cam.position.z, rx: e[0], rz: e[2] };
  Niebo.postep = state === 'menu' ? 0 : pora; Niebo.krok(Niebo.postep); Graf.ped = state === 'play' && me.alive ? me.slide > 0 ? 1 : me.sprint ? clamp((Math.hypot(me.v.x, me.v.z) - 8.5) / 4, 0, .8) : 0 : 0;
  aimSun(tmp.copy(cam.position).addScaledVector(camD, state === 'menu' ? 8 : 16).setY(widokZ ? 0 : state === 'menu' ? (cur.graph ? cam.position.y - 2 : 2) : Math.max(0, me.p.y - 2)));
  for (const s of soldiers) s.m.tag.visible = state !== 'menu' && !widokZ && s !== me && s.team === me.team && s.alive && !(me.ads && Tryb.cechy.bron && BRONIE[me.w].scope) && (me.alive || s.p.distanceTo(cam.position) > 3.5);
  Akcje.obraz(dt); if (state === 'play') { hud(dt); Akcje.hud(); } if (Tryb.modul === Farbka) Farba.wyslij(Math.max(night, Akcje.ciemno * 1.5)); Graf.rysuj(scene, cam, dt || 1 / 60);
}

// ---------- ekran ----------
const put = (el, v) => { if (el._v !== v) { el._v = v; el.textContent = v; } };
let toastT = 0, markT = 0;
function toast(t, ile = 1.6) { put($('komunikat'), t); $('komunikat').classList.add('on'); toastT = ile; }
function mark(head, kill) { const m = $('trafienie'); m.className = 'on' + (kill ? ' kill' : head ? ' head' : ''); markT = kill ? .35 : .16; }
function hurtFrom(by) { const a = Math.atan2(by.p.x - me.p.x, by.p.z - me.p.z) - Math.atan2(-Math.sin(look.yaw), -Math.cos(look.yaw)), q = $('kierunek'); q.style.transform = `rotate(${-a}rad)`; q.classList.remove('on'); void q.offsetWidth; q.classList.add('on'); }
function feed(a, b, head, txt) {
  if (state === 'menu') return; const li = document.createElement('li'), n = (s, t) => { const e = document.createElement(t || 'b'); e.className = 't' + s.team + (s === me ? ' ja' : ''); e.textContent = s.name; return e; }, i = document.createElement('span'); i.textContent = txt || BRONIE[a.w].name + (head ? ', w hełm' : '');
  li.append(n(a), i, n(b)); $('wpisy').prepend(li); while ($('wpisy').children.length > 4) $('wpisy').lastChild.remove(); setTimeout(() => li.remove(), 5000);
}
function hudGuns() { $('pasek').querySelectorAll('button').forEach((b, i) => { b.setAttribute('aria-pressed', i === me.w); b.hidden = !!BRONIE[i].super && !me.rkm; }); }
function hud(dt) {
  const s = me, w = BRONIE[s.w]; if (Tryb.modul !== Farbka) { put($('p0'), score[0]); put($('p1'), score[1]); $('b0').style.width = Math.min(1, score[0] / Tryb.lim) * 100 + '%'; $('b1').style.width = Math.min(1, score[1] / Tryb.lim) * 100 + '%'; }
  const c = Math.max(0, Math.ceil(clock)); put($('zegar'), (c / 60 | 0) + ':' + String(c % 60).padStart(2, '0'));
  if (Tryb.modul === Laka) return hudMotyle(s, dt); if (Tryb.modul === Farbka) return hudFarbka(s, dt); if (Tryb.modul === Porzadek) return hudPorzadek(s, dt);
  const cells = Math.ceil(s.hp / 20); $('zycie').querySelectorAll('i').forEach((e, i) => e.className = i < cells ? (cells <= 2 ? 'low' : 'full') : ''); put($('hp'), Math.ceil(s.hp));
  put($('bron'), w.name); put($('ammo'), s.rel > 0 ? 'Ładuję…' : s.ammo[s.w] + ' / ' + w.mag); $('energia').style.width = (s.rel > 0 ? 1 - s.rel / w.reload : s.ammo[s.w] / w.mag) * 100 + '%';
  { const m = s.mana ?? 1, e = $('mana'); e.style.setProperty('--m', (m * 100).toFixed(1) + '%'); e.classList.toggle('pusty', m < LINA.koszt - .001); $('dLina').classList.toggle('pusty', m < LINA.koszt - .001); $('hak').toggleAttribute('hidden', !(Lina.moze(s) && !(s.ads && w.scope) && !Lina.cel(s, camP, camD).nie)); }
  $('turbo').hidden = s.star <= 0; if (s.star > 0) put($('turbo'), 'Turbo ' + Math.ceil(s.star) + ' s');
  $('ochrona').hidden = !(s.alive && s.safe > 0); if (s.safe > 0) put($('ochrona'), s.wStrefie ? 'Strefa ochronna' : 'Ochrona ' + Math.ceil(s.safe) + ' s'); $('tarcza').hidden = !(s.shield > 0); if (s.shield > 0) put($('tarcza'), 'Tarcza ' + Math.ceil(s.shield / SPRZET.tarcza.sila * 100) + '%'); put($('dym').lastElementChild, 'Dym ' + Math.floor(s.smoke + .001)); $('dym').classList.toggle('pusty', s.smoke < 1);
  const rt = Tryb.ratuje, dr = s.wezwania || 0; $('dronW').hidden = !rt; $('dDron').hidden = !(rt && dr); $('paczki').hidden = $('wez').hidden = true; if (rt) { put($('dDron'), 'Dron'); put($('dronW').lastElementChild, dr ? 'Dron' + (dr > 1 ? ' ' + dr : '') : 'Dron wykorzystany'); $('dronW').classList.toggle('pusty', !dr); }
  const sk = Tryb.modul === Diament; $('skarb').hidden = !sk; if (sk) { put($('skarb').lastElementChild, (s.stos || 0) + ' / ' + DIAMENT.plecak); $('skarb').classList.toggle('pusty', !s.stos); $('skarb').classList.toggle('duzy', s.stos >= DIAMENT.cenny); }
  const mate = s.alive ? tiedMate(s) : null, left = x => Math.ceil((x === s ? wiaz().min : wiazK()) - x.tiedT); $('pomoz').hidden = !mate; if (mate) { put($('pomozK'), mate.name); put($('pomozT'), left(mate) > 0 ? ' (za ' + left(mate) + ' s)' : ''); } { const g = Tryb.taktyka ? Ciasto.guzik(s) : Tryb.modul === Listonosz ? hudListonosz(s, mate) : null; $('dFree').hidden = !(g || mate && left(mate) <= 0 || s.tied && !Tryb.taktyka && left(s) <= 0); put($('dFree'), g || (BRONIE[0].net ? 'Uwolnij' : s.tied ? 'Wstań' : 'Pomóż')); put($('pomozC'), BRONIE[0].net ? 'uwolnij' : 'postaw na nogi'); rundaHud(); }
  // celownik mówi, czy cel jest w zasięgu tej broni
  const st = tmp.copy(camP).addScaledVector(camD, Math.max(0, camDist)).clone(), q = rayWorld(st, camD, 170), h0 = hitSoldier(st, camD, q.t, s, true), h = h0 && h0.t < Akcje.widok + 6 && !Sprzet.hides(st, h0.e.p) ? h0 : null, d = h ? h.t : q.t, x = $('celownik'), lock = w.net && s.alive ? Siec.sila() : null; const na = lock && Siec.cel(st, camD, w, s.team, lock.kat); namierzony = na ? na.k : 9;
  const z = na ? 'cel' : !h ? '' : d <= w.eff ? 'cel' : d <= w.max ? 'slabo' : 'daleko'; if (x.className !== z) x.className = z;
  const gap = 7 + (s.ads ? w.ads : w.spread) * (1 + s.bloom) * 420; x.style.setProperty('--g', gap.toFixed(1) + 'px'); x.hidden = !s.alive || (s.ads && w.scope); put($('dystans'), h ? (d <= w.eff ? 'W zasięgu' : d <= w.max ? (w.net ? 'Dość daleko' : 'Słabszy laser') : 'Za daleko') : '');
  $('wspinaj').hidden = !(s.alive && s.canClimb && !s.climbing && s.ground);
  if (toastT > 0 && (toastT -= dt) <= 0) $('komunikat').classList.remove('on'); if (markT > 0 && (markT -= dt) <= 0) $('trafienie').className = '';
  const tk = Tryb.taktyka; $('przerwa').hidden = s.alive || (s.lezy && s.lezyT > 3) || tk && time - s.odpadl > 2.5; if (!s.alive && tk) { put($('kto'), s.killer ? s.killer.name : ''); $('zwykly').hidden = false; $('zwiazany').hidden = $('wraca').hidden = true; put($('przerwaW'), 'Wracasz w następnej rundzie. Kibicuj kolegom!'); } else if (!s.alive) { put($('kto'), s.killer ? s.killer.name : ''); $('zwykly').hidden = s.tied; $('zwiazany').hidden = !s.tied; const osz = !BRONIE[0].net; put($('przerwaT'), !osz ? 'Owinięty siecią!' : s.tied ? 'Oszołomiony!' : 'Nokaut!'); put($('zwInfo'), osz ? 'Kolega też może postawić cię na nogi.' : 'Możesz powoli iść. Kolega też może cię uwolnić.'); if (s.tied) { put($('zwCzas'), left(s) > 0 ? (osz ? 'Wstaniesz za ' : 'Uwolnisz się za ') + left(s) + ' s' : Pad.aktywny ? `Naciśnij ${Pad.nazwa('wolny')}, żeby ${osz ? 'wstać' : 'się uwolnić'}!` : coarse ? (osz ? 'Dotknij „Wstań”!' : 'Dotknij „Uwolnij”!') : BRONIE[0].net ? 'Naciśnij Q, żeby się uwolnić!' : 'Naciśnij Q, żeby wstać!'); $('zwiazany').classList.toggle('gotowe', left(s) <= 0); } if (!s.tied) put($('przerwaW'), s.ko && s.ko.faza === 'leci' ? 'Dron cię niesie! Lądujesz za' : 'Dron już po ciebie leci! Wracasz za'); $('wraca').hidden = s.lezy; if (s.lezy) put($('przerwaW'), s.ko ? 'Dron zabiera cię do ' + Ratunek.stacjaN + '!' : s.laduje > 0 ? 'Zaraz wstajesz!' : s.niosacy ? 'Kolega cię niesie!' : s.awaria > 0 ? (BRONIE[0].net ? 'Kicaj do kolegów! Siły starczy na ' : 'Zasilanie awaryjne! Czołgaj się jeszcze ') + Math.ceil(s.awaria) + ' s' : 'Koledzy cię zabiorą. Trzymaj się!'); else put($('wraca'), Math.max(1, Math.ceil(s.back))); }
  goals(); const tab = key.Tab || Pad.wyniki; $('tabela').hidden = !tab; if (tab) table($('tabela'));
}
// niesione paczki ze strzałką do skrzynki, podpowiedź podnoszenia i podanie koledze; zwraca napis na przycisk dotykowy
function hudListonosz(s, mate) {
  const n = s.paczki ? s.paczki.length : 0, g = s.alive && !mate ? Listonosz.guzik(s) : null, a = Listonosz.strzalka(s), e = $('paczki'); e.hidden = false; e.classList.toggle('pusty', !n); e.classList.toggle('duzy', n && s.paczki.some(k => !k.nr)); put($('paczkiN'), n + ' / ' + LISTONOSZ.plecak); $('paczkiS').toggleAttribute('hidden', !a); put($('paczkiM'), a ? a.m + ' m' : ''); if (a) $('paczkiS').style.transform = `rotate(${Math.round(a.kat * 57.3)}deg)`;
  $('wez').hidden = !g; if (g) { $('wezK').hidden = false; put($('wezT'), 'podnieś paczkę'); } $('dronW').hidden = !n; if (n) { put($('dronW').lastElementChild, 'Podaj paczkę'); $('dronW').classList.toggle('pusty', !Listonosz.adr); } $('dDron').hidden = !n; put($('dDron'), 'Podaj'); return g;
}
// F: dron, a w trybie Listonosz podanie paczki
function klawiszF() { if (state !== 'play' || auto) return; if (Tryb.modul === Listonosz) Listonosz.podaj(me); else if (Tryb.cechy.dron) Ratunek.wezwij(me); }
// na wyprawie po motyle ekran jest prawie pusty: mana liny, motyl w siatce i mała kropka, która zmienia się w kółko, gdy motyl jest w zasięgu
let kartaT = 0;
function hudBezBroni(s, dt) {
  const m = s.mana ?? 1; $('mana').style.setProperty('--m', (m * 100).toFixed(1) + '%'); $('mana').classList.toggle('pusty', m < LINA.koszt - .001); $('dLina').classList.toggle('pusty', m < LINA.koszt - .001); $('hak').toggleAttribute('hidden', !(Lina.moze(s) && !Lina.cel(s, camP, camD).nie));
  $('turbo').hidden = s.star <= 0; if (s.star > 0) put($('turbo'), 'Szybkie nogi ' + Math.ceil(s.star) + ' s');
  $('wspinaj').hidden = !(s.canClimb && !s.climbing && s.ground); if (toastT > 0 && (toastT -= dt) <= 0) $('komunikat').classList.remove('on');
  goals(); const tab = key.Tab || Pad.wyniki; $('tabela').hidden = !tab; if (tab) table($('tabela'));
}
function hudMotyle(s, dt) {
  hudBezBroni(s, dt); const o = s.motyl, blisko = !o && Laka.wZasiegu(s), x = $('celownik'), z = blisko ? 'cel' : ''; if (x.className !== z) x.className = z; x.hidden = !!o; $('dRel').hidden = !o; put($('dystans'), blisko ? 'Machnij siatką!' : '');
  $('wSiatce').hidden = !o; if (o) { put($('wSiatceN'), o.g.nazwa); if ($('wSiatce')._id !== o.g.id) { $('wSiatce')._id = o.g.id; Skrzydla.portret($('wSiatceO'), o.g.id); } }
  if (kartaT > 0 && (kartaT -= dt) <= 0) $('kartaM').hidden = true;
}
// porządek w pokoju: obrazek niesionego śmiecia ze strzałką do koszy i podpowiedź podnoszenia
function hudPorzadek(s, dt) {
  hudBezBroni(s, dt); const x = $('celownik'); if (x.className) x.className = ''; put($('dystans'), ''); const g = s.alive ? Porzadek.guzik(s) : null, n = Porzadek.niesie(s), e = $('odpad');
  $('wez').hidden = !g; if (g) { $('wezK').hidden = !!g.nie; put($('wezT'), g.nie || 'podnieś: ' + g.t); } e.hidden = !n; $('dRel').hidden = !n;
  if (n) { if (e._o !== n.klucz) { e._o = n.klucz; const o = $('odpadO'); o.dataset.n = n.n; o.replaceChildren(...n.obrazy.map(src => Object.assign(document.createElement('img'), { src, alt: '' }))); } put($('odpadN'), n.nazwa); put($('odpadI'), n.n >= PORZADEK.plecak ? 'Ręce pełne. Do kosza!' : 'Do którego kosza?'); $('odpadS').style.transform = `rotate(${Math.round(n.kat * 57.3)}deg)`; put($('odpadM'), n.m + ' m'); }
}
// bieg z farbką: procenty zamalowanej podłogi, odświeżane cztery razy na sekundę
let procT = 0;
function hudFarbka(s, dt) {
  hudBezBroni(s, dt); const x = $('celownik'), N = Farbka.narz(s), malo = s.zb < 30 || s.pusty, z = (malo ? 'malo' : '') + (s.pusty ? ' pusty' : ''), dom = Farbka.wSwojej(s) && !s.duze; if (x.className !== z) x.className = z; x.hidden = false; if (malo) x.style.setProperty('--zb', (s.zb * 3.6).toFixed(0) + 'deg'); put($('dystans'), '');
  put($('bron'), N.nazwa); put($('ammo'), s.duze ? Math.ceil(s.duzeT) + ' s' : s.pusty ? 'Napełniam…' : Math.round(s.zb) + '%'); { const z = (s.duze ? s.duzeT / FARBKA.duze.czas * 100 : s.zb).toFixed(0) + '%'; $('energia').style.width = z; if (coarse) { $('dFire').style.setProperty('--zb', z); $('dFire').classList.toggle('pusty', s.pusty); if ($('dFire').dataset.narz !== N.nazwa) $('dFire').dataset.narz = N.nazwa; } } $('prawy').classList.toggle('pusty', s.pusty); $('dRel').hidden = !dom; put($('dRel'), s.narz === 'spray' ? 'Pędzel' : 'Spray'); put($('dym').lastElementChild, 'Dym ' + Math.floor(s.smoke + .001)); $('dym').classList.toggle('pusty', s.smoke < 1); $('zegar').classList.toggle('final', Farbka.final);
  if ((procT -= dt) > 0) return; procT = .25; for (const t of [0, 1]) { const p = Farbka.procent(t); put($('p' + t), p.toFixed(1).replace('.', ',') + '%'); $('b' + t).style.width = Math.min(100, p * 1.5) + '%'; }
}
function karta(g, typ) {
  Skrzydla.portret($('kartaO'), g.id); $('kartaM').className = typ; $('kartaM').style.setProperty('--r', RZADKOSCI[g.rz].kolor); put($('kartaT'), typ === 'legenda' ? 'Przyleciał legendarny motyl!' : typ === 'nowy' ? 'Nowy w albumie!' : RZADKOSCI[g.rz].nazwa); put($('kartaN'), g.nazwa); put($('kartaL'), g.lac); put($('kartaI'), typ === 'legenda' ? 'Gdzie żyje: ' + g.gdzie + '. Tutaj zostanie tylko na chwilę.' : typ === 'nowy' ? g.opis : ''); $('kartaM').hidden = false; kartaT = typ === 'legenda' ? 8 : typ === 'nowy' ? 7 : 2.6;
}
// runda, żołnierzyki w grze, kogo oglądamy i ładowanie baterii w trybie z jednym życiem
let pionki = '';
function rundaHud() {
  const tk = Tryb.taktyka; $('hud').classList.toggle('rundy', tk); $('hud').classList.toggle('kibic', tk && !me.alive); $('runda').hidden = !tk; const w = tk ? ogladany() : me; $('widz').hidden = w === me; $('ladow').hidden = !(tk && me.alive && me.hp < HP); if (!tk) return;
  const p = Ciasto.runda + '|' + soldiers.map(s => +s.alive).join('') + Ciasto.team; if (p !== pionki) { pionki = p; const E = $('runda').children; put(E[1], 'Runda ' + Ciasto.runda + ' z ' + Ciasto.wszystkich); for (const t of [0, 1]) E[t * 2].innerHTML = (Ciasto.team === t ? '<b>Pieką</b>' : '<b>Bronią</b>') + soldiers.filter(s => s.team === t).map(s => `<i class="${s.alive ? 'gra' : ''}${s === me ? ' ja' : ''}"></i>`).join(''); }
  if (w !== me) { put($('widzK'), w.name); put($('widzJ'), Pad.aktywny ? Pad.nazwa('strzal') : coarse ? $('dFire').textContent : 'Klik'); }
  if (!$('ladow').hidden) { const c = Math.ceil(CIASTO.spokoj - me.spokoj); put($('ladow'), (BRONIE[0].net ? 'Swoboda' : 'Bateria') + (c > 0 ? ' wraca za ' + c + ' s' : ' się ładuje')); }
}
// zadanie, pasek postępu i znaczniki celów (także poza ekranem)
function goals() {
  $('zadanie').hidden = !Tryb.text; put($('zadanie'), Tryb.text); const b = me.lezy && !$('przerwa').hidden ? null : Tryb.bar; $('postep').hidden = !b; $('postep').classList.toggle('gora', !!me.lezy); if (b) { put($('postep').firstElementChild, b[0]); $('postep').lastElementChild.firstElementChild.style.width = clamp(b[1], 0, 1) * 100 + '%'; }
  const L = [...Akcje.znaki(), ...Tryb.marks]; for (const o of soldiers) if (o.tied && !Tryb.taktyka && o !== me && o.team === me.team && !me.tied) L.push({ x: o.p.x, y: o.p.y + 2.6, z: o.p.z, t: 'Uwolnij', c: 'pomoc' });
  [...$('znaczniki').children].forEach((el, i) => {
    const k = L[i]; el.hidden = !k; if (!k) return; tmp.set(k.x, k.y, k.z); const d = Math.round(tmp.distanceTo(ogladany().p)); tmp.applyMatrix4(cam.matrixWorldInverse); const back = tmp.z > -.1; tmp.applyMatrix4(cam.projectionMatrix); let x = tmp.x, y = tmp.y; if (back) { x = -x; y = -.8; if (Math.abs(x) < 1) x = Math.sign(x || 1); }
    const kr = Math.min(.88, 1 - 150 / innerWidth), bok = x < -kr ? ' lewo' : x > kr ? ' prawo' : ''; x = clamp(x, -kr, kr); y = clamp(y, -.36, Tryb.cechy.bron ? .66 : .5); el.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; if (el.className !== k.c + bok) el.className = k.c + bok; put(el.firstElementChild, k.t); put(el.children[1], d + ' m');
  });
}
// ile motyli, ile gatunków i najrzadszy złapany
function tabelaMotyli(el) {
  const R = Object.keys(RZADKOSCI), naj = s => s.lista.map(motyl).sort((a, b) => R.indexOf(b.rz) - R.indexOf(a.rz) || b.mm - a.mm)[0];
  el.innerHTML = [0, 1].map(t => `<table class="t${t}"><thead><tr><th>${TEAMS[t].name}</th><th>Motyle</th><th>Gatunki</th><th>Najrzadszy</th></tr></thead><tbody></tbody></table>`).join('');
  el.querySelectorAll('tbody').forEach((b, t) => { for (const s of soldiers.filter(s => s.team === t).sort((a, c) => c.pts - a.pts)) { const r = b.insertRow(), n = naj(s); if (s === me) r.className = 'ja'; for (const v of [bezStopnia(s.name), s.lista.length, new Set(s.lista).size, n ? n.nazwa.replace(/^(Rusałka|Ornitoptera|Czerwończyk|Latolistek|Bielinek|Modraszek|Zorzynek|Danaid) (?=\S)/, '').replace(/^./, c => c.toUpperCase()) : '–']) r.insertCell().textContent = v; } });
}
// wyróżnienia na koniec; w.s: kto je dostał, a bez niego w.kto mówi, czyje jest (żartobliwa odznaka porządku)
function wyroznienia(L = Farbka.wyroznienia()) {
  $('wyroz').replaceChildren(...L.map(w => { const d = document.createElement('div'), n = (t, v) => { const e = document.createElement(t); e.textContent = v; d.append(e); }; d.className = w.s ? 't' + w.s.team + (w.s === me ? ' ja' : '') : 'zart'; n('span', w.nazwa); n('b', !w.s ? w.kto : w.s === me ? 'Ty!' : bezStopnia(w.s.name)); n('small', w.ile); return d; }));
}
function tabelaFarbki(el) {
  el.innerHTML = [0, 1].map(t => `<table class="t${t}"><thead><tr><th>${TEAMS[t].name}</th><th>Podłoga</th><th>Ściany</th><th>Rozpryski</th></tr></thead><tbody></tbody></table>`).join('');
  el.querySelectorAll('tbody').forEach((b, t) => { for (const s of soldiers.filter(s => s.team === t).sort((a, c) => c.m2 + c.m2s - a.m2 - a.m2s)) { const r = b.insertRow(); if (s === me) r.className = 'ja'; for (const v of [bezStopnia(s.name), Math.round(s.m2) + ' m²', Math.round(s.m2s) + ' m²', s.rozpryski]) r.insertCell().textContent = v; } });
}
function tabelaPorzadku(el) {
  el.innerHTML = [0, 1].map(t => `<table class="t${t}"><thead><tr><th>${TEAMS[t].name}</th><th>Punkty</th><th>Czystość</th><th>Ulubiony</th></tr></thead><tbody></tbody></table>`).join('');
  el.querySelectorAll('tbody').forEach((b, t) => { for (const s of soldiers.filter(s => s.team === t).sort((a, c) => c.pts - a.pts)) { const r = b.insertRow(); if (s === me) r.className = 'ja'; for (const v of [bezStopnia(s.name), ...Porzadek.tabela(s)]) r.insertCell().textContent = v; } });
}
function tabelaPoczty(el) {
  el.innerHTML = [0, 1].map(t => `<table class="t${t}"><thead><tr><th>${TEAMS[t].name}</th><th>Doręczone</th><th>Podania</th><th>Zatrzymani</th></tr></thead><tbody></tbody></table>`).join('');
  el.querySelectorAll('tbody').forEach((b, t) => { for (const s of soldiers.filter(s => s.team === t).sort((a, c) => c.pts - a.pts || c.podania - a.podania)) { const r = b.insertRow(); if (s === me) r.className = 'ja'; for (const v of [bezStopnia(s.name), ...Listonosz.tabela(s)]) r.insertCell().textContent = v; } });
}
function table(el) {
  if (Tryb.id === 'motyle') return tabelaMotyli(el); if (Tryb.id === 'farbka') return tabelaFarbki(el);
  if (Tryb.id === 'listonosz') return tabelaPoczty(el); if (Tryb.id === 'porzadek') return tabelaPorzadku(el); const net = BRONIE[0].net, rat = Tryb.id === 'ratunek', cia = Tryb.id === 'ciasto', more = Tryb.id !== 'lapanie' && !rat;
  el.innerHTML = [0, 1].map(t => `<table class="t${t}"><thead><tr><th>${TEAMS[t].name}</th><th>${net ? 'Złapani' : 'Nokauty'}</th>${more ? `<th>${TRYBY[Tryb.id].kolumna || 'Punkty'}</th>` : ''}<th>${cia ? 'Odpadnięcia' : rat ? 'Uratowani' : net ? 'Uwolnieni' : 'Loty dronem'}</th></tr></thead><tbody></tbody></table>`).join('');
  el.querySelectorAll('tbody').forEach((b, t) => { for (const s of soldiers.filter(s => s.team === t).sort((a, c) => c.tags - a.tags)) { const r = b.insertRow(); if (s === me) r.className = 'ja'; for (const v of [s.name, s.tags, ...(more ? [s.pts] : []), !cia && (net || rat) ? s.helps : s.outs]) r.insertCell().textContent = v; } });
}

// ---------- przebieg meczu ----------
function show(id) { $('podsum').hidden = id !== 'widok'; for (const k of ['menu', 'pauza', 'koniec', 'segreg']) $(k).hidden = k !== id; $('hud').hidden = !!id && id !== 'pauza'; document.body.dataset.stan = id || 'gra'; }
let pora = 0;      // wysokość słońca w tym meczu: 0 - południe, 1 - późne popołudnie
function begin() {
  widokZ = null; Akcje.stop(); Snd.init(); resetWorld(); nightOn = TRYBY[Tryb.id].cechy.noc && Math.random() < .5; night = +nightOn; pora = Math.random(); if (switchKnob) switchKnob.rotation.x = nightOn ? -.2 : .2; applyNight(night); score[0] = score[1] = 0; Slady.reset(); Siec.clear(); Sprzet.clear(); Tryb.stop(); clock = TRYBY[Tryb.id].czas; state = 'play'; for (const s of soldiers) { s.tags = s.outs = s.pts = s.helps = 0; setGun(s, s === me ? startGun : s.baseW); spawn(s, true); } $('wpisy').replaceChildren(); me.killer = null; camDist = 4.6; clearInput(); hudGuns(); show(null); lock(); kartaT = procT = 0; $('kartaM').hidden = true; $('zegar').classList.remove('final'); toast(Tryb.id === 'motyle' ? 'Miłej wyprawy!' : Tryb.id === 'farbka' ? 'Malujcie!' : Tryb.id === 'porzadek' ? 'Sprzątamy!' : styl === 'siec' ? 'Zieloni, do zabawy!' : 'Zieloni, do boju!', Tryb.id === 'farbka' ? 3 : 1.6); Tryb.start(); if (Tryb.cechy.akcje) Akcje.start();
}
// Menu ma ekran startowy z trybami, a każdy tryb własne podmenu. ekran: 'start', 'laser', 'siec', 'listonosz', 'motyle', 'farbka' albo 'porzadek'.
// Broń i zasady wybrane na laserach i na sieciach pamiętane są osobno. Listonosz korzysta z podmenu laserów i sieci: zamiast zasad wybiera się, czym gramy.
const EKRANY = { start: ['Mini Troops: Laser Tag'], laser: ['Lasery', 'start'], siec: ['Sieci', 'start'], listonosz: ['Listonosz', 'start'], motyle: ['Łapanie motyli', 'startM'], farbka: ['Bieg z kolorową farbką', 'startF'], porzadek: ['Porządek w pokoju', 'startP'] };
let ton = 'spokojny';      // jak mówią kosze w porządku w pokoju: 'spokojny' albo 'zart'
let narzF = 'pedzel';      // narzędzie do ścian wybrane w biegu z farbką
let ekran = 'start', trybW = 'lapanie', mapaW = -1;      // mapaW: mapa innych trybów, gdy farbka jeszcze na niej nie działa
 const wybor = { laser: { gun: startGun, tryb: trybW }, siec: { gun: startGun, tryb: trybW }, listonosz: { gun: startGun, tryb: 'listonosz', styl: 'laser' } };
function otworz(id, cicho) {
  const skad = ekran; ekran = id; if (id === 'farbka' && !Farbka.mozna) id = ekran = 'start'; przelacz(wlasny(id) ? id : null, true); if (!wlasny(id) && id !== 'start') { const st = id === 'listonosz' ? wybor.listonosz.styl : id; trybW = Tryb.id = wybor[id].tryb; startGun = wybor[id].gun; if (id === 'listonosz') $('stylL-' + st).checked = true; else document.querySelector(`[name=tryb][value=${trybW}]`).checked = true; if (st === styl) labels(); else chooseStyl(st); if ($('bronie').children[startGun]) $('bron-' + BRONIE[startGun].id).checked = true; }
  ekranMenu(); if (!cicho) { save(); wejdzNa(EKRANY[id][1] || 'do-' + skad); }
}
// w tle menu podróżnicy łapią motyle
const wyprawa = (on, cicho) => przelacz(on ? 'motyle' : null, cicho);
// id: tryb z własnym podmenu albo null, czyli powrót do laserów i sieci
function przelacz(id, cicho) {
  if (id ? Tryb.id === id : !wlasny(Tryb.id)) return; Akcje.stop(); Tryb.stop(); if (!wlasny(Tryb.id)) trybW = Tryb.id; Tryb.id = trybW;
  const dozw = id === 'farbka' ? FARBKA.mapy : id === 'porzadek' ? PORZADEK.mapy : null; if (dozw) { if (!dozw.includes(cur.id)) { mapaW = MAPY.indexOf(cur); chooseMap(MAPY.findIndex(m => m.id === dozw[0]), true); } } else if (mapaW >= 0) { chooseMap(mapaW, true); mapaW = -1; }
  if (id) Tryb.id = id; for (const s of soldiers) { spawn(s, !!id); s.safe = 0; } star = null; if (id) Tryb.start(); labels(); if (!cicho) { ekran = id || 'start'; ekranMenu(); save(); }
}
function ekranMenu() { document.body.dataset.tryb = wlasny(Tryb.id) ? Tryb.id : ''; document.body.dataset.ekran = ekran; $('panelS').hidden = ekran !== 'start'; $('wroc').hidden = ekran === 'start'; $('panel').hidden = !['laser', 'siec', 'listonosz'].includes(ekran); $('tryby').hidden = ekran === 'listonosz'; $('stylL').hidden = ekran !== 'listonosz'; $('panelM').hidden = ekran !== 'motyle'; $('panelF').hidden = ekran !== 'farbka'; $('panelP').hidden = ekran !== 'porzadek'; put($('naglowek'), EKRANY[ekran][0]); $('mapa-' + cur.id).checked = $('mapaM-' + cur.id).checked = true; for (const k of ['mapaF-', 'mapaP-']) if ($(k + cur.id)) $(k + cur.id).checked = true; $('menu').scrollTop = 0; Atlas.menu(); }
const wejdzNa = id => $(id).focus({ preventScroll: true });
// nowa runda: wszyscy wracają do swoich baz
function regroup() { Siec.clear(); Sprzet.clear(); widz = null; for (const s of soldiers) { setGun(s, s === me ? startGun : s.baseW); spawn(s, true); s.star = 0; } me.killer = null; $('przerwa').hidden = true; camDist = 4.6; hudGuns(); }
function pause() { if (state !== 'play') return; state = 'pause'; clearInput(); show('pauza'); if (document.pointerLockElement) document.exitPointerLock(); }
function resume() { if (state !== 'pause') return; Snd.init(); state = 'play'; show(null); lock(); }
// Koniec biegu z farbką: przez 4 s mapa widziana z góry i paski rosnące do wyniku, potem tabela. Dowolny przycisk to pomija.
let widokZ = null, fGral = false;      // fGral: gracz ma za sobą cały mecz z farbką, więc podpowiedzi są niepotrzebne
function zGory() {
  Akcje.stop(); clearInput(); state = 'widok'; clock = 0; $('luneta').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); nightOn = false; night = 0; applyNight(0); Snd.koniecFarbki();
  const [x, z, w, d] = Farbka.obszar(); widokZ = { x, z, w, d, t: 0, tik: 0 }; for (const s of soldiers) { s.m.g.visible = true; if (s.mgla) s.mgla.visible = false; } for (const o of Farbka.obrysy) o.visible = false; show('widok'); podsumowanie(0);
}
function podsumowanie(dt) {
  const v = widokZ; v.t += dt; stepFx(dt); const k = spokojnie ? 1 : clamp((v.t - .7) / 2.2, 0, 1), e = k * k * (3 - 2 * k), P = [Farbka.procent(0), Farbka.procent(1)], naj = Math.max(...P, 1);
  for (const t of [0, 1]) { put($('pw' + t), (P[t] * e).toFixed(1).replace('.', ',') + '%'); $('pb' + t).style.width = P[t] * e / naj * 100 + '%'; } if (k > 0 && k < 1 && v.t > v.tik) { v.tik = v.t + .11; Snd.pasek(e); } $('podsum').classList.toggle('gotowe', k >= 1);
  if (v.t >= 4) finish();
}
// cała mapa w kadrze, trochę z ukosa, żeby było widać też ściany; na telefonie trzymanym pionowo mapa stoi dłuższym bokiem
function kameraZGory() {
  const v = widokZ, pion = cam.aspect < 1, e = spokojnie ? 1 : 1 - (1 - clamp(v.t / 1.6, 0, 1)) ** 3, H = Math.min((cur.pulap ?? (cur.wnetrze ? 58 : 90)) - 3, 78), sz = pion ? v.d : v.w, gl = pion ? v.w : v.d;
  // mapa mieści się nad panelem z paskami: kadr jest większy o jego wysokość, a środek przesunięty
  const p = v.panel = v.panel || clamp(($('podsum').offsetHeight + 24) / innerHeight, 0, .5), V = Math.min(Math.max(gl * 2.05 / (1 - p), sz * 2.12 / cam.aspect), 2.6 * H), q = V * p / 2, k = H * .22;
  cam.fov = 114.6 * Math.atan(V / 2 / H) * lerp(.72, 1, e); cam.updateProjectionMatrix(); const X = v.x - (pion ? q : 0), Z = v.z + (pion ? 0 : q);
  cam.up.set(pion ? 1 : 0, 0, pion ? 0 : -1); cam.position.set(X - (pion ? k : 0), H, Z + (pion ? 0 : k)); cam.lookAt(X, 0, Z); cam.up.set(0, 1, 0); camP.copy(cam.position); camD.set(0, 0, 0); fov = 62;
}
function finish() {
  Akcje.stop(); if (Tryb.modul === Laka) Laka.koniec(); state = 'end'; clearInput(); $('luneta').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); const a = score[0], b = score[1]; put($('wynik'), a > b ? 'Wygraliście!' : a < b ? 'Tym razem Pomarańczowi' : 'Remis!'); put($('wynik2'), `${a} : ${b}`); put($('wynikTryb'), Tryb.id === 'listonosz' ? 'Listonosz: ' + (styl === 'siec' ? 'sieci' : 'lasery') : `${EKRANY[styl][0]}: ${Tryb.id === 'lapanie' ? (styl === 'siec' ? 'Łapanie' : 'Laser tag') : TRYBY[Tryb.id].name}`); table($('tabela2')); const mot = Tryb.id === 'motyle'; $('lup').hidden = $('albumK').hidden = !mot; if (mot) { put($('wynikTryb'), 'Łapanie motyli'); put($('wynik'), 'Koniec wyprawy!'); put($('wynik2'), `Zieloni ${a}, Pomarańczowi ${b}`); Atlas.lup($('lup'), me.lista, Laka.nowe); Snd.koniecWyprawy(); } else Snd.end(a >= b); if (Tryb.modul === Farbka) { put($('wynikTryb'), EKRANY.farbka[0]); put($('wynik2'), Farbka.wynik()); wyroznienia(); if (me.m2 >= 30) fGral = true; save(); } const por = Tryb.modul === Porzadek; $('czyst').hidden = !por; if (por) { const c = Porzadek.wynik(), pr = v => v === null ? '–' : v + '%'; put($('wynikTryb'), EKRANY.porzadek[0]); put($('czyst'), (Porzadek.zostalo ? '' : 'Pokój posprzątany! ') + `Czystość segregacji: Zieloni ${pr(c[0])}, Pomarańczowi ${pr(c[1])}`); wyroznienia(Porzadek.odznaki()); } $('wyroz').hidden = Tryb.modul !== Farbka && !por; show('koniec');
}
function toMenu() { widokZ = null; Akcje.stop(); state = 'menu'; Tryb.stop(); Siec.clear(); $('luneta').hidden = true; me.m.g.visible = true; nightOn = false; night = 0; applyNight(0); for (const s of soldiers) spawn(s, true); star = null; if (TRYBY[Tryb.id].cechy.tlo) { Tryb.start(); Atlas.menu(); } show('menu'); }
function clearInput() { for (const k in key) key[k] = false; mouse.fire = mouse.ads = mouse.clicked = false; touch.x = touch.y = 0; Pad.czysc(); }
const coarse = matchMedia('(pointer: coarse)').matches;
function lock() { if (coarse || Pad.aktywny) return; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { freeLook = true; }); } catch (e) { freeLook = true; } }

function lina() { if (state !== 'play' || auto || Tryb.stoi(me)) return; camera(0); if (Lina.strzel(me, camP, camD, toast)) Pad.drgaj(90, .4, .25); }
function smoke() { if (!Tryb.cechy.dym) return; if ((me.alive || me.tied) && !Sprzet.puff(me) && me.smoke < 1) { Snd.empty(); toast(Sprzet.naMecz ? 'Nie masz już dymów w tym meczu' : 'Dym się jeszcze ładuje'); } }
function fire(on) { if (on && Tryb.taktyka && !me.alive) return nastepny(); mouse.fire = on; if (on) { mouse.clicked = true; if (Tryb.cechy.bron && me.ammo[me.w] <= 0) Snd.empty(); } }

// widok z góry po meczu można pominąć, ale nie w pierwszej chwili, bo palce są jeszcze na przyciskach
function pomin() { if (instr) return instrDalej(); if (state === 'widok' && widokZ.t > .8) finish(); }
// plansza „Co gdzie wrzucamy?” przed porządkiem w pokoju; gra: true - potem zaczyna się mecz, false - tylko podgląd z menu
let instr = null, instrT = 0;
function instrukcja(gra) {
  if (!$('segregL').firstChild) { Porzadek.url = Porzadek.url || Porzadek.obrazKosza.map(c => c.toDataURL('image/png')); $('segregL').innerHTML = FRAKCJE.map((f, i) => `<article style="--k:${f.kolor}"><img class="kosz" src="${Porzadek.url[i]}" alt=""><h3>${f.nazwa}</h3><b>${f.kosz} kosz</b><ul>${ODPADY.filter(o => o.f === f.id).map(o => `<li><img src="${Porzadek.obraz[o.id]}" alt=""><span>${o.nazwa}</span></li>`).join('')}</ul><p>${f.opis}</p></article>`).join(''); }
  instr = gra ? 'gra' : 'podglad'; $('segregPas').hidden = !gra; put($('segregK'), gra ? (coarse ? 'Dotknij ekranu, żeby zacząć' : Pad.aktywny ? 'Naciśnij dowolny przycisk, żeby zacząć' : 'Kliknij albo naciśnij dowolny klawisz, żeby zacząć') : coarse ? 'Dotknij ekranu, żeby zamknąć' : 'Kliknij, żeby zamknąć');
  show('segreg'); $('segreg').scrollTop = 0; const p = $('segregPas').firstElementChild; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = gra ? `segregPas ${PORZADEK.instrukcja}s linear forwards` : 'none'; clearTimeout(instrT); if (gra) instrT = setTimeout(() => { if (instr === 'gra') instrDalej(); }, PORZADEK.instrukcja * 1000);
}
function instrDalej() { const g = instr === 'gra'; zamknijInstr(); if (g) begin(); }
function zamknijInstr() { const z = instr; instr = null; clearTimeout(instrT); if (z && state !== 'play') show(state === 'end' ? 'koniec' : 'menu'); }
function bind() {
  addEventListener('pointerdown', pomin);
  const sens = () => +$('czulosc').value / 5 * .0023 * (me.ads ? cam.fov / 62 * .9 : 1);
  const turnBy = (x, y, k = 1) => { look.yaw -= x * sens() * k; look.pitch = clamp(look.pitch - y * sens() * k, -1.4, 1.45); };
  addEventListener('keydown', e => {
    if (e.target.matches('input,select')) return; if (state === 'play' && (e.ctrlKey || ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))) e.preventDefault(); if (state !== 'play') { if (instr && e.code === 'Escape') zamknijInstr(); else if (e.code === 'KeyM' && !instr) mute(); else if (!e.repeat) pomin(); return; }
    key[e.code] = true; if (e.repeat) return; const n = '123456'.indexOf(e.key); if (n >= 0 && e.key) { if (Tryb.cechy.narzedzia) narzedzie(n); else switchTo(n); } if (e.code === 'Escape' || e.code === 'KeyP') pause(); if (e.code === 'KeyM') mute(); if (e.code === 'KeyG') smoke(); if (['ControlLeft', 'ControlRight', 'KeyX'].includes(e.code)) lina(); if (e.code === 'KeyF') klawiszF();
  });
  // Ctrl+W zamyka kartę i strona nie może tego zablokować, ale może kazać przeglądarce zapytać
  addEventListener('beforeunload', e => { if (state === 'play' && (key.ControlLeft || key.ControlRight)) { e.preventDefault(); e.returnValue = ''; } });
  addEventListener('keyup', e => { key[e.code] = false; }); addEventListener('blur', () => { clearInput(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) freeLook = false; else if (state === 'play' && !freeLook) pause(); });
  document.addEventListener('pointerlockerror', () => { freeLook = true; });
  document.addEventListener('mousemove', e => { mouse.x = e.clientX / innerWidth; mouse.y = e.clientY / innerHeight; if (state === 'play' && (document.pointerLockElement || freeLook)) turnBy(e.movementX, e.movementY); });
  canvas.addEventListener('mousedown', e => { if (state !== 'play' || coarse) return; if (!document.pointerLockElement) lock(); if (e.button === 0) fire(true); if (e.button === 2) mouse.ads = true; });
  addEventListener('mouseup', e => { if (e.button === 0) mouse.fire = false; if (e.button === 2) mouse.ads = false; }); addEventListener('contextmenu', e => { if (state === 'play') e.preventDefault(); });
  addEventListener('wheel', e => { if (state === 'play') { if (e.ctrlKey) e.preventDefault(); if (Tryb.cechy.narzedzia) return narzedzie(undefined, true); const n = me.rkm ? 6 : 5; switchTo((me.w + (e.deltaY > 0 ? 1 : n - 1)) % n); } }, { passive: false });
  Pad.start({
    stan: () => state, instr: () => !!instr, strzal: fire, celuj: v => { mouse.ads = v; }, pomin, laduj: () => { if (Tryb.cechy.narzedzia) narzedzie(); else if (!Tryb.cechy.bron) Tryb.modul.odloz(me); else if (!me.tied) reload(me); }, dym: smoke, lina, dron: klawiszF, bron: d => { if (Tryb.cechy.narzedzia) return narzedzie(); const n = me.rkm ? 6 : 5; switchTo((me.w + (d % 5 === 4 || d < 0 ? n - 1 : 1)) % n); }, pauza: pause, wznow: resume,
    naCelu: () => Tryb.cechy.bron && me.alive && $('celownik').className === 'cel' && (!BRONIE[0].net || namierzony > 1 || namierzony < .06), obroc: (x, y) => { const k = me.ads ? cam.fov / 62 * .9 : 1; look.yaw -= x * k; look.pitch = clamp(look.pitch - y * k, -1.4, 1.45); },
  });
  $('start').onclick = $('startM').onclick = $('startF').onclick = begin; $('jeszcze').onclick = () => Tryb.id === 'porzadek' ? instrukcja(true) : begin(); $('startP').onclick = () => instrukcja(true); $('pokazP').onclick = () => instrukcja(false); $('karty').onclick = e => { const b = e.target.closest('button'); if (b) otworz(b.dataset.e); }; $('wroc').onclick = () => otworz('start'); $('wznow').onclick = resume; $('domenu').onclick = $('domenu2').onclick = toMenu; $('cisza').onclick = mute; $('stop').onclick = pause;
  addEventListener('resize', size);
  // dotyk: lewy kciuk chodzi, prawy się rozgląda
  if (coarse) {
    document.body.classList.add('dotyk'); let lt = null, rt = null, lx = 0, ly = 0, rx = 0, ry = 0; const J = $('galka');
    canvas.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) { if (t.clientX < innerWidth * .42 && lt === null) { lt = t.identifier; lx = t.clientX; ly = t.clientY; touch.on = true; J.hidden = false; J.style.left = lx + 'px'; J.style.top = ly + 'px'; } else if (rt === null) { rt = t.identifier; rx = t.clientX; ry = t.clientY; } } }, { passive: false });
    canvas.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier === lt) { let x = (t.clientX - lx) / 55, y = (t.clientY - ly) / 55; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } touch.x = x; touch.y = y; J.firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)`; } if (t.identifier === rt) { turnBy(t.clientX - rx, t.clientY - ry, 2.4); rx = t.clientX; ry = t.clientY; } } }, { passive: false });
    const up = e => { for (const t of e.changedTouches) { if (t.identifier === lt) { lt = null; touch.x = touch.y = 0; touch.on = false; J.hidden = true; } if (t.identifier === rt) rt = null; } }; canvas.addEventListener('touchend', up); canvas.addEventListener('touchcancel', up);
    const hold = (id, a, b) => { $(id).addEventListener('touchstart', e => { e.preventDefault(); a(); }, { passive: false }); $(id).addEventListener('touchend', e => { e.preventDefault(); b(); }); };
    hold('dFire', () => fire(true), () => fire(false)); hold('dJump', () => { key.Space = true; }, () => { key.Space = false; }); hold('dAds', () => { mouse.ads = !mouse.ads; }, () => {}); hold('dSlide', () => { key.KeyC = true; }, () => { key.KeyC = false; }); hold('dRel', () => { if (Tryb.cechy.narzedzia) narzedzie(); else if (!Tryb.cechy.bron) Tryb.modul.odloz(me); else reload(me); }, () => {}); hold('dSmoke', () => { if (Tryb.cechy.dym) Sprzet.puff(me); }, () => {}); hold('dLina', lina, () => {}); hold('dDron', klawiszF, () => {}); hold('dFree', () => { key.KeyQ = key.KeyE = true; }, () => { key.KeyQ = key.KeyE = false; });
  }
}
function mute() { Snd.setMuted(!Snd.muted); $('cisza').textContent = Snd.muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'; save(); }
function size() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
const save = () => { try { localStorage.setItem('mini-troops', JSON.stringify({ gun: startGun, level, map: mapaW >= 0 ? mapaW : MAPY.indexOf(cur), sens: $('czulosc').value, muted: Snd.muted, styl, tryb: wlasny(Tryb.id) ? trybW : Tryb.id, ekran, wybor, narz: narzF, akcje: Akcje.poziom, fGral, ton })); } catch (e) {} };

function chooseMap(i, quiet) { Akcje.stop(); Tryb.stop(); Siec.clear(); Sprzet.clear(); Slady.reset(); useMap(i); cur.say = t => { if (state === 'play') toast(t); }; Sprzet.place(); for (const s of soldiers) { spawn(s); s.safe = 0; } star = null; if (TRYBY[Tryb.id].cechy.tlo && state === 'menu') { Tryb.start(); Atlas.menu(); } if (!quiet) save(); }
// miniatury map to zdjęcia prawdziwych scen
function mapThumbs() {
  const views = { pokoj: [[34, 30, 36], [-14, 6, -12]], sklep: [[-50, 26, 41], [6, 2, -4]], wulkan: [[30, 15, 62], [0, 22, -70]], osiedle: [[-14, 21, 38], [9, 0, -10]], malpi: [[-20, 36, 58], [0, 10, 0]], jezioro: [[-17, 19, 31], [2, 0, -9]], basn: [[-40, 44, 58], [4, 2, -4]], forteca: [[-34, 26, 40], [2, 0, -3]], dywan: [[-46, 34, 42], [-2, 0, 0]], wanna: [[-27, 27, 36], [0, 0, 1]], ogrod: [[-23, 27, 29], [-1, 0, 1]], lozko: [[-34, 34, 30], [3, 0, -3]] }, keep = MAPY.indexOf(cur), W = 360, HH = 190; for (const s of soldiers) s.m.g.visible = false; renderer.setPixelRatio(1); renderer.setSize(W, HH, false); cam.aspect = W / HH; cam.fov = 62; cam.updateProjectionMatrix();
  MAPY.forEach((m, i) => { useMap(i); stepWorld(.016, 1); const [a, b] = views[m.id]; cam.position.set(...a); cam.lookAt(...b); aimSun(tmp.set(b[0], 0, b[2])); Graf.rysuj(scene, cam); document.querySelector(`#mapy canvas[data-m="${i}"]`).getContext('2d').drawImage(canvas, 0, 0, W, HH); });
  for (const s of soldiers) s.m.g.visible = true; Graf.zastosuj(); useMap(keep);
}

const hits = w => { const n = Math.ceil(HP / w.dmg); return n === 1 ? 'od razu' : 'po ' + n; };
// przełącza cały zestaw: sieci albo lasery
function chooseStyl(id) {
  styl = id; setStyl(id); document.body.dataset.styl = id; for (const s of soldiers) { s.rel = 0; s.ammo = BRONIE.map(b => b.mag); s.hp = HP; setGun(s, s.w); } Siec.clear(); if (state === 'menu') for (const s of soldiers) if (!s.alive) spawn(s);
  $('bronie').innerHTML = BRONIE.filter(w => !w.super).map((w, i) => `<label style="--c:${w.color}"><input type="radio" name="bron" id="bron-${w.id}" value="${i}" ${i === startGun ? 'checked' : ''}><canvas data-i="${i}" width="240" height="110"></canvas><b>${w.name}</b><small>${w.opis}</small><dl><dt>Zasięg</dt><dd><i style="width:${w.max / 160 * 100}%"></i><i style="width:${w.eff / 160 * 100}%"></i></dd>${w.net ? `<dt>Złapie</dt><dd class="n">${hits(w)}</dd>` : `<dt>Nokaut</dt><dd class="n">${ttk(w) ? ttk(w).toFixed(2).replace('.', ',') + ' s' : '1 strzał'}</dd>`}</dl></label>`).join('');
  $('pasek').innerHTML = BRONIE.map((w, i) => `<button type="button" style="--c:${w.color}" aria-label="${w.name}" ${w.super ? 'hidden' : ''}><span>${i + 1}</span><canvas data-i="${i}" width="240" height="110"></canvas></button>`).join('');
  // miniatury broni z tych samych modeli 3D
  const sc = new THREE.Scene(), oc = new THREE.PerspectiveCamera(24, 240 / 110, .1, 20); sc.environment = scene.environment; sc.add(new THREE.HemisphereLight('#fff', '#cde', 1.6)); const dl = new THREE.DirectionalLight('#fff', 2); dl.position.set(-2, 4, 3); sc.add(dl);
  const rt = new THREE.WebGLRenderer({ alpha: true, antialias: true }); rt.setSize(240, 110, false); sc.environment = null;
  BRONIE.forEach((w, i) => { const m = gunModel(w.id, TEAMS[0]).mesh; new THREE.Box3().setFromObject(m).getCenter(tmp); m.position.copy(tmp).negate(); const p = new THREE.Group(); p.add(m); p.rotation.set(.12, Math.PI / 2 - .4, 0, 'XYZ'); p.scale.setScalar(w.scope ? 1.25 : i === 0 ? 2.3 : i === 1 ? 2 : 1.75); sc.add(p); oc.position.set(0, .1, 4.1); oc.lookAt(0, 0, 0); rt.render(sc, oc); document.querySelectorAll(`canvas[data-i="${i}"]`).forEach(c => c.getContext('2d').drawImage(rt.domElement, 0, 0)); sc.remove(p); }); rt.dispose(); rt.forceContextLoss();
  labels();
}
function labels() {
  const net = styl === 'siec', o = TRYBY[Tryb.id].opis; put($('opisTrybu'), o[styl] || o); put($('legendaBroni'), net ? 'Wybierz sieć na start' : 'Wybierz broń na start'); put($('co'), net ? 'rzut siecią' : 'laser'); put($('dFire'), net ? 'Sieć' : 'Laser'); put($('etykieta'), net ? 'Swoboda' : 'Bateria'); put($('domenu2'), wlasny(Tryb.id) ? 'Wróć do wyboru mapy' : net ? 'Zmień sieć' : 'Zmień broń'); if (Tryb.id === 'motyle') put($('dFire'), 'Siatka'); if (Tryb.id === 'farbka') put($('dFire'), 'Maluj'); put($('dRel'), Tryb.id === 'motyle' ? 'Wypuść' : 'Ładuj'); $('dRel').hidden = false; if (Tryb.id === 'porzadek') { put($('dFire'), 'Podnieś'); put($('dRel'), 'Odłóż'); }
  put($('przerwaT'), net ? 'Owinięty siecią!' : 'Nokaut!'); put($('przerwaK'), net ? 'Rzut:' : 'Trafienie:'); put(document.querySelector('.napisLap'), net ? 'Łapanie' : 'Laser tag');
}

// dwa ślady farby, które się przecinają, z kroplami i odciskami butów
function kartaFarbki() {
  const g = document.querySelector('#do-farbka canvas').getContext('2d'), P = [[[-20, 175], [130, 150], [250, 50], [440, 30]], [[-20, 30], [150, 20], [260, 170], [440, 165]]]; g.lineCap = 'round';
  P.forEach(([a, b, c, d], t) => {
    const K = FARBA.kolory[1 - t], B = (i, u) => (1 - u) ** 3 * a[i] + 3 * (1 - u) ** 2 * u * b[i] + 3 * (1 - u) * u * u * c[i] + u ** 3 * d[i], linia = (w, k) => { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...b, ...c, ...d); g.stroke(); }; linia(56, '#1d2b53'); linia(48, K); linia(16, 'rgba(255,255,255,.22)');
    for (let i = 0; i < 9; i++) { const u = .08 + i * .105, x = B(0, u), y = B(1, u), s = i % 2 ? 1 : -1, r = 5 + i * 7 % 6; g.fillStyle = '#1d2b53'; g.beginPath(); g.arc(x + s * 9, y + s * 38, r + 3, 0, 7); g.fill(); g.fillStyle = K; g.beginPath(); g.arc(x + s * 9, y + s * 38, r, 0, 7); g.fill(); }
    for (let i = 0; i < 8; i++) { const u = .1 + i * .11, x = B(0, u), y = B(1, u), k = Math.atan2(B(1, u + .02) - y, B(0, u + .02) - x), s = i % 2 ? 1 : -1; g.save(); g.translate(x, y); g.rotate(k); g.fillStyle = t ? '#1f8a2b' : '#b84c06'; g.beginPath(); g.ellipse(4, s * 11, 11, 6, 0, 0, 7); g.ellipse(-11, s * 11, 5, 5, 0, 0, 7); g.fill(); g.restore(); }
  });
}
// obrazki na kartach ekranu startowego: prawdziwe modele broni i skrzydła motyli
function kartyTrybow() {
  kartaFarbki(); const W = 420, H = 200, r = new THREE.WebGLRenderer({ alpha: true, antialias: true }), c = new THREE.PerspectiveCamera(24, W / H, .1, 20); r.setSize(W, H, false); c.position.set(0, 0, 4.4);
  for (const [k, L] of [['laser', [LASERY[1], LASERY[2], LASERY[4]]], ['siec', [SIECI[0], SIECI[2], SIECI[4]]]]) {
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#fff', '#cde', 1.6)); const d = new THREE.DirectionalLight('#fff', 2); d.position.set(-2, 4, 3); sc.add(d);
    L.forEach((w, i) => { const m = gunModel(w.id, TEAMS[0]).mesh, p = new THREE.Group(); new THREE.Box3().setFromObject(m).getCenter(tmp); m.position.copy(tmp).negate(); p.add(m); p.rotation.set(.12, Math.PI / 2 - .4, 0, 'XYZ'); p.position.set([-1.02, 0, 1.02][i], [.24, -.3, .24][i], 0); p.scale.setScalar(1.35); sc.add(p); });
    r.render(sc, c); document.querySelector(`#do-${k} canvas`).getContext('2d').drawImage(r.domElement, 0, 0);
  }
  // karty listonosza i porządku rysują się z własnym, stałym losem, żeby nie zmieniać liczb losowych reszty gry
  const R0 = Math.random; let z = 777; Math.random = () => (z = z * 16807 % 2147483647) / 2147483647; const sceny = [['listonosz', Listonosz.scenaKarty()], ['porzadek', Porzadek.scenaKarty()]];
  for (const [k, g] of sceny) { const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#fff', '#cde', 1.6)); const d = new THREE.DirectionalLight('#fff', 2); d.position.set(-2, 4, 3); sc.add(d, g); r.render(sc, c); document.querySelector(`#do-${k} canvas`).getContext('2d').drawImage(r.domElement, 0, 0); }
  Math.random = R0;
  r.dispose(); r.forceContextLoss(); const g = document.querySelector('#do-motyle canvas').getContext('2d'); for (const [id, x, y, w] of [['pawik', 4, 6, 190], ['machaon', 232, 2, 180], ['monarcha', 108, 78, 210]]) { const m = document.createElement('canvas'); m.width = 420; m.height = 230; Skrzydla.portret(m, id); g.drawImage(m, x, y, w, w * 230 / 420); }
}
function buildMenu() {
  $('mapy').innerHTML = MAPY.map((m, i) => `<label><input type="radio" name="mapa" id="mapa-${m.id}" value="${i}"><canvas data-m="${i}" width="360" height="190"></canvas><b>${m.name}</b><small>${m.opis}</small></label>`).join('');
  $('mapyM').innerHTML = MAPY.map((m, i) => `<label><input type="radio" name="mapaM" id="mapaM-${m.id}" value="${i}"><canvas data-mm="${i}" width="360" height="190"></canvas><b>${m.name}</b><small></small></label>`).join('');
  $('mapyF').innerHTML = MAPY.map((m, i) => FARBKA.mapy.includes(m.id) ? `<label><input type="radio" name="mapaF" id="mapaF-${m.id}" value="${i}"><canvas data-mm="${i}" width="360" height="190"></canvas><b>${m.name}</b></label>` : '').join('') + (FARBKA.mapy.length < MAPY.length ? '<p>Małpiego gaju tu nie ma: tam biega się po gałęziach.</p>' : '');
  $('mapyP').innerHTML = MAPY.map((m, i) => PORZADEK.mapy.includes(m.id) ? `<label><input type="radio" name="mapaP" id="mapaP-${m.id}" value="${i}"><canvas data-mm="${i}" width="360" height="190"></canvas><b>${m.name}</b></label>` : '').join('') + (PORZADEK.mapy.length < MAPY.length ? '<p>Małpiego gaju tu nie ma: tam biega się po gałęziach.</p>' : '');
  if (!Farbka.mozna) { $('do-farbka').disabled = true; put($('do-farbka').lastElementChild, 'Ten tryb wymaga nowszej przeglądarki.'); }
  try { const o = JSON.parse(localStorage.getItem('mini-troops') || '{}'); for (const k in wybor) { const z = o.wybor && o.wybor[k] || o; if (LASERY[z.gun] && !LASERY[z.gun].super) wybor[k].gun = z.gun; if (k !== 'listonosz' && TRYBY[z.tryb] && !wlasny(z.tryb) && z.tryb !== 'listonosz') wybor[k].tryb = z.tryb; } if (o.wybor && o.wybor.listonosz && o.wybor.listonosz.styl === 'siec') wybor.listonosz.styl = 'siec'; if (o.ton === 'zart') ton = 'zart'; if (POZIOMY[o.level]) level = o.level; if (o.styl === 'siec') styl = 'siec'; if (EKRANY[o.ekran]) ekran = o.ekran; if (FARBKA.narz[o.narz]) narzF = o.narz; fGral = !!o.fGral; if (ekran === 'laser' || ekran === 'siec') styl = ekran; else if (ekran === 'listonosz') styl = wybor.listonosz.styl; startGun = wybor[styl].gun; trybW = Tryb.id = wybor[styl].tryb; if (o.akcje) Akcje.ustaw(o.akcje); if (MAPY[o.map] && MAPY[o.map] !== cur) chooseMap(o.map, true); if (o.sens) $('czulosc').value = o.sens; if (o.muted) mute(); } catch (e) {}
  mapThumbs(); for (const c of document.querySelectorAll('#mapyM canvas,#mapyF canvas,#mapyP canvas')) c.getContext('2d').drawImage(document.querySelector(`#mapy canvas[data-m="${c.dataset.mm}"]`), 0, 0); $('mapyM').onchange = $('mapyF').onchange = $('mapyP').onchange = e => chooseMap(+e.target.value); $('mapa-' + cur.id).checked = $('mapaM-' + cur.id).checked = true; $('mapy').onchange = e => chooseMap(+e.target.value);
  $('bronie').onchange = e => { startGun = wybor[ekran === 'listonosz' ? 'listonosz' : styl].gun = +e.target.value; save(); }; $('stylL').onchange = e => { wybor.listonosz.styl = e.target.value; chooseStyl(e.target.value); save(); }; $('ton-' + ton).checked = true; $('tonP').onchange = e => { ton = e.target.value; save(); }; const poz = () => { for (const n of ['poziom', 'poziomF', 'poziomP']) document.querySelector(`[name=${n}][value=${level}]`).checked = true; }; poz(); $('poziomy').onchange = $('poziomyF').onchange = $('poziomyP').onchange = e => { level = e.target.value; poz(); save(); }; $('czulosc').onchange = save; $('narz-' + narzF).checked = true; $('narzedzia').onchange = e => { narzF = e.target.value; Farbka.zmien(me, narzF, true); save(); };
  $('pasek').onclick = e => { const b = e.target.closest('button'); if (b) switchTo([...$('pasek').children].indexOf(b)); };
  document.querySelector(`[name=tryb][value=${Tryb.id}]`).checked = true;
  const los = () => { for (const n of ['akcje', 'akcjeF']) document.querySelector(`[name=${n}][value=${Akcje.poziom}]`).checked = true; }; los(); $('losowe').onchange = $('losoweF').onchange = e => { Akcje.ustaw(e.target.value); los(); save(); };
  $('tryby').onchange = e => { Tryb.id = trybW = wybor[styl].tryb = e.target.value; labels(); save(); }; chooseStyl(styl); kartyTrybow(); Atlas.start(); Laka.zmiana = null; otworz(ekran, true);
}

function boot() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !Graf.q.fx, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.background = new THREE.Color('#8edcf2'); cam = World.cam = new THREE.PerspectiveCamera(60, 1, .1, 460); buildEnv(renderer); buildWorld(); useMap(0); buildFx(); Czastki.start(); Graf.start(renderer);
  Sprzet.build(); Lina.build({ touchCol, trick, spadochron }); Sprzet.place(); Siec.build({ soldiers, damage, hitThing, gracz: isPlayer, dotyk: () => coarse || Pad.aktywny, poziom: () => level });
  for (const s of soldiers) Graf.ruchomy(s.m.g);
  Akcje.build({ soldiers, me: () => me, oglada: ogladany, wGrze: () => state !== 'menu', kamera: () => camDist, gracz: isPlayer, toast: t => { if (t && state === 'play') toast(t); }, dajRkm, zegar: () => clock });
  Ciasto.build({ soldiers, score, me: () => me, gracz: isPlayer, toast: t => { if (t && state === 'play') toast(t); }, trzyma: () => !!(key.KeyE || Pad.wolny), klawisz: g => Pad.aktywny ? Pad.nazwa('wolny') : coarse ? '„' + g + '”' : 'E', widze: (s, e) => { tmp.subVectors(e.p, s.p); const l = tmp.length(); return l < Akcje.widok && (tmp.x * -Math.sin(look.yaw) + tmp.z * -Math.cos(look.yaw)) / (l || 1) > .6 && canSee(eye(s, V3()), V3(e.p.x, e.p.y + 1.3, e.p.z)); }, regroup });
  Ratunek.build({ soldiers, score, me: () => me, gracz: isPlayer, toast: t => { if (t && state === 'play') toast(t); }, gracz2: (s, dt) => player(s, dt), idz: (s, dt) => { const p = Tryb.spots().base[s.team]; follow(s, p[0], p[1], dt, false); }, skrec: (s, y, dt) => turn(s, y, 0, dt, 2.5), rusz: (s, dt) => move(s, dt), wstan: (s, by) => { s.ammo = BRONIE.map(b => b.mag); s.fall = 0; release(s, by); }, czas: () => time, odklada: () => { const v = !!(key.KeyE || Pad.wolny), k = v && !Ratunek.bylE; Ratunek.bylE = v; return k; }, klawisz: () => Pad.aktywny ? Pad.nazwa('wolny') : 'E', klawiszD: () => Pad.aktywny ? Pad.nazwa('dron') : coarse ? '„Dron”' : 'F' }); Farbka.build({ uczy: () => !fGral, drgaj: Pad.drgaj, wybrane: () => narzF, zapisz: id => { narzF = id; $('narz-' + id).checked = true; save(); }, celuj: () => { camera(0); return { o: camP.clone().addScaledVector(camD, Math.max(0, V3().subVectors(eye(me, tmp), camP).dot(camD))), d: camD.clone() }; }, renderer, soldiers, score, me: () => me, gracz: isPlayer, wGrze: () => state === 'play', zegar: () => clock, poziom: () => level, patrz: (s, y) => { s.yaw = y; if (s === me && state !== 'menu') { look.yaw = y; look.pitch = 0; } }, toast: t => { if (t && state === 'play') toast(t); } }); Laka.build({ soldiers, score, me: () => me, gracz: isPlayer, wGrze: () => state === 'play', karta, toast: t => { if (t && state === 'play') toast(t); } }); for (const m of [Posterunek, Diament, Listonosz]) m.build({ poziom: () => level, kamera: () => { camera(0); return { o: camP.clone(), d: camD.clone() }; }, soldiers, score, me: () => me, gracz: isPlayer, zegar: () => clock, toast: (t, ile) => { if (t && state === 'play') toast(t, ile); } }); Porzadek.build({ soldiers, score, me: () => me, gracz: isPlayer, poziom: () => level, zegar: () => clock, wGrze: () => state === 'play', zart: () => ton === 'zart', kamera: () => { camera(0); return { o: camP.clone(), d: camD.clone() }; }, toast: (t, ile) => { if (t && state === 'play') toast(t, ile); } }); Tryb.build({ soldiers, score, me: () => me, toast: t => { if (t && state === 'play') toast(t); }, regroup });
  for (let i = 0; i < 5; i++) for (const t of [0, 1]) addSoldier(t, i); me = soldiers[0]; for (const s of soldiers) { s.p.x *= .45; s.p.z *= .45; s.safe = 0; } buildMenu(); bind(); Ustawienia.start({ pauza: () => state === 'play' && pause(), wycisz: mute, zapisz: save }); size();
  $('laduje').hidden = true; show('menu'); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => Snd.init(), { once: true }); prev = performance.now(); requestAnimationFrame(frame);
  if (window.GRA_TEST) window.Gra = { renderer, podsumowanie, get widok() { return widokZ; }, chooseMap, wyprawa, otworz, get clock() { return clock; }, toMenu, karta, pickSpawn, step, draw, begin, pause, resume, finish, soldiers, look, key, mouse, get me() { return me; }, instrukcja, pomin, get instr() { return instr; }, get state() { return state; }, get score() { return score; }, get cam() { return cam; }, get info() { return renderer.info; }, set clock(v) { clock = v; }, set auto(v) { auto = v; }, set styl(v) { chooseStyl(v); }, shoot, damage, aimPoint, spawn, rayWorld };
}
const fail = t => { $('laduje').hidden = false; $('laduje').textContent = t; };
if (!window.THREE) fail('Nie udało się pobrać biblioteki 3D. Sprawdź internet i odśwież stronę.');
else Promise.race([document.fonts ? Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('40px "Titan One"', 'ęś'), document.fonts.load('600 20px "Baloo 2"')]) : 0, new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(() => setTimeout(() => { try { boot(); } catch (e) { console.error(e); fail('Gra nie wystartowała: ' + e.message); } }, 30));
}
