// Model żołnierzyka, broń w rękach, animacja oraz efekty laserów.

// ---------- broń: lufa skierowana w -Z ----------
function gunModel(id, t) {
  if (SIECI.some(w => w.id === id)) return netGun(id, t);
  const g = new Merge(), D = '#39405a', L = '#e9edf7', C = LASERY.find(w => w.id === id).color, B = (w, h, d, c, x, y, z, r = .03) => g.add(rbox(w, h, d, r), c, xf(x, y, z)), T = (r, l, c, y, z) => g.add(G.cyl, c, xf(0, y, z, Math.PI / 2, 0, 0, r, l, r));
  let tip;
  if (id === 'pistolet') { B(.12, .15, .46, C, 0, .05, -.1); B(.1, .24, .13, D, 0, -.1, .06); T(.045, .12, L, .06, -.38); tip = -.46; }
  else if (id === 'pm') { B(.14, .18, .5, C, 0, .04, -.1); B(.09, .34, .11, L, 0, -.17, -.14); B(.1, .22, .11, D, 0, -.1, .12); B(.07, .1, .2, D, 0, .03, .24); T(.05, .22, D, .05, -.44); tip = -.56; }
  else if (id === 'ar') { B(.14, .19, .62, C, 0, .04, -.12); B(.09, .28, .14, L, 0, -.15, -.2); B(.1, .22, .11, D, 0, -.1, .1); B(.1, .17, .3, D, 0, 0, .32); T(.045, .4, D, .06, -.6); B(.06, .08, .26, L, 0, .18, -.1); tip = -.82; }
  else if (id === 'sniperka') { B(.12, .17, .72, C, 0, .03, -.1); B(.1, .2, .34, D, 0, -.03, .38); B(.09, .2, .11, D, 0, -.1, .1); T(.035, .9, L, .06, -.88); T(.06, .14, D, .06, -1.34); T(.075, .4, D, .22, -.1); T(.09, .07, C, .22, -.32); tip = -1.43; }
  else if (id === 'rkm') { B(.2, .24, .66, C, 0, .04, -.1); B(.1, .22, .12, D, 0, -.12, .12); B(.14, .2, .34, D, 0, .01, .38); g.add(G.cyl, '#ff5a5f', xf(0, -.18, -.22, 0, 0, Math.PI / 2, .2, .26, .2)); g.add(G.cyl, L, xf(0, -.18, -.22, 0, 0, Math.PI / 2, .1, .28, .1)); for (const q of [-.05, .05]) for (const y of [.02, .11]) g.add(G.cyl, L, xf(q, y, -.72, Math.PI / 2, 0, 0, .035, .7, .035)); T(.12, .06, C, .065, -.62); T(.12, .06, D, .065, -1.02); tip = -1.1; }
  else { B(.15, .18, .5, D, 0, .04, -.04); B(.12, .2, .34, C, 0, -.02, .32); for (const q of [-.05, .05]) g.add(G.cyl, L, xf(q, .07, -.52, Math.PI / 2, 0, 0, .05, .6, .05)); B(.17, .12, .28, C, 0, -.02, -.46); tip = -.84; }
  return { mesh: g.mesh(M.plastic), tip };
}

// ---------- siatka na motyle: kij, obręcz i woreczek ----------
let tiul = null;
function siatkaMotyla(c) {
  tiul = tiul || mat({ color: '#ffffff', transparent: true, opacity: .62, side: THREE.DoubleSide, roughness: .9, depthWrite: false, map: (() => { const t = tex(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 9; g.strokeRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, 0, 64, 64); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 9); return t; })() }, .6);
  const g = new THREE.Group(), q = new Merge(), R = .4, S = V3(.78, .65, -1.53), n = V3(0, .8, .6);      // środek i oś obręczy
  q.add(limb([.06, -.4, -.2], [.62, .42, -1.24], .032, .026), '#c98f52'); q.add(limb([.06, -.4, -.2], [.17, -.24, -.4], .042), c); const r = new THREE.TorusGeometry(R, .028, 8, 30), kw = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), n);
  q.add(r, '#ffd23f', new THREE.Matrix4().compose(S, kw, V3(1, 1, 1))); g.add(q.mesh(M.plastic));
  const w = new THREE.Mesh(new THREE.LatheGeometry([[.02, -.95], [.13, -.92], [.24, -.72], [.34, -.38], [.39, -.1], [.4, 0]].map(p => new THREE.Vector2(...p)), 24), tiul); w.position.copy(S); w.quaternion.setFromUnitVectors(V3(0, 1, 0), n); w.renderOrder = 3; g.add(w);
  const kosz = new THREE.Object3D(); kosz.position.copy(S).addScaledVector(n, -.38); g.add(kosz); return { g, kosz };
}

// ---------- pędzel malarza ----------
function pedzel(t) {
  const q = new Merge(); q.add(limb([0, 0, .42], [0, .02, -.3], .045, .055), '#c98f52'); q.add(rbox(.34, .12, .16, .03), '#cfd6e4', xf(0, .02, -.36)); q.add(rbox(.32, .1, .26, .03), '#f0dcae', xf(0, .02, -.54)); q.add(rbox(.34, .13, .2, .05), FARBA.kolory[t], xf(0, .02, -.72));
  const m = q.mesh(M.plastic); m.position.set(.1, -.08, -.3); m.visible = false; return m;
}

// spray: puszka z dyszą
function puszka(t) {
  const q = new Merge(), c = FARBA.kolory[t]; q.add(G.cyl, c, xf(0, 0, -.12, Math.PI / 2, 0, 0, .15, .42, .15)); q.add(G.cyl, '#cfd6e4', xf(0, 0, -.35, Math.PI / 2, 0, 0, .11, .07, .11)); q.add(G.cyl, '#cfd6e4', xf(0, 0, .11, Math.PI / 2, 0, 0, .155, .05, .155)); q.add(rbox(.09, .09, .13, .03), '#ffffff', xf(0, 0, -.44)); q.add(limb([0, -.1, -.05], [0, -.34, .06], .06, .05), '#39405a');
  const m = q.mesh(M.plastic), dysza = new THREE.Object3D(); dysza.position.z = -.52; m.add(dysza); m.position.set(.1, .02, -.42); m.visible = false; return { m, dysza };
}
// duże narzędzia ze zrzutu: szeroki wałek i wielka dysza ze zbiornikiem
function walek(t) {
  const q = new Merge(), c = FARBA.kolory[t]; q.add(limb([0, -.1, .5], [0, 0, -.5], .05, .055), '#c98f52'); q.add(limb([0, 0, -.5], [.72, 0, -.62], .035), '#59627a'); q.add(limb([.72, 0, -.62], [.72, 0, -.86], .035), '#59627a'); q.add(G.cyl, c, xf(0, 0, -.88, 0, 0, Math.PI / 2, .2, 1.3, .2)); for (const s of [-1, 1]) q.add(G.cyl, '#fffaf0', xf(s * .67, 0, -.88, 0, 0, Math.PI / 2, .13, .08, .13));
  const m = q.mesh(M.plastic); m.position.set(.1, -.06, -.3); m.visible = false; return m;
}
function wielkaDysza(t) {
  const q = new Merge(), c = FARBA.kolory[t]; q.add(G.cyl, '#ffd23f', xf(0, 0, -.1, Math.PI / 2, 0, 0, .16, .6, .16)); q.add(new THREE.CylinderGeometry(.13, .27, .34, 18), '#59627a', xf(0, 0, -.55, Math.PI / 2, 0, 0)); q.add(G.cyl, c, xf(0, 0, -.71, Math.PI / 2, 0, 0, .25, .05, .25)); q.add(G.cyl, c, xf(0, .3, .02, 0, 0, 0, .19, .36, .19)); q.add(G.cyl, '#cfd6e4', xf(0, .5, .02, 0, 0, 0, .2, .06, .2)); q.add(limb([0, -.1, 0], [0, -.36, .1], .06, .05), '#39405a');
  const m = q.mesh(M.plastic), dysza = new THREE.Object3D(); dysza.position.z = -.75; m.add(dysza); m.position.set(.1, .02, -.42); m.visible = false; return { m, dysza };
}
// plamy farby rywala na mundurze
function kropki(t) { const q = new Merge(); for (const [x, y, z, r] of [[-.12, .42, -.27, .11], [.14, .22, -.28, .08], [.02, .05, -.27, .07], [.2, .5, .22, .1], [-.18, .3, .26, .09], [-.3, .5, 0, .09], [.32, .3, .02, .08]]) q.add(G.sph, FARBA.kolory[1 - t], xf(x, y, z, 0, 0, 0, r, r, r * .7)); const m = q.mesh(M.plastic); m.visible = false; return m; }

const bezStopnia = n => n.replace(/^(Kapral|Szeregow[ay]|Sierżant|Zwiadowca|Zwiadowczyni|Major) /, '');
function makeSoldier(team, name) {
  const t = TEAMS[team], g = new THREE.Group();
  const body = mat({ vertexColors: true, roughness: .3, emissive: '#ffffff', emissiveIntensity: 0 }, .75);
  const lamp = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: t.light, emissiveIntensity: .8, roughness: .3 });
  const mk = (parent, fn, m = body) => { const q = new Merge(); fn(q); const s = q.mesh(m); parent.add(s); return s; };
  const c = t.body, d = t.dark, l = t.light;

  const leg = side => {
    const hip = new THREE.Group(); hip.rotation.order = 'YXZ'; hip.position.set(side * .16, .86, 0); g.add(hip); const knee = new THREE.Group(); knee.position.y = -.42; hip.add(knee);
    mk(hip, q => { q.add(limb([0, .04, 0], [0, -.42, 0], .16, .125), c); q.add(G.sphL, c, xf(0, -.42, 0, 0, 0, 0, .13)); q.add(rbox(.1, .2, .22, .04), d, xf(side * .13, -.18, 0)); });
    mk(knee, q => { q.add(limb([0, 0, 0], [0, -.32, 0], .125, .115), c); q.add(rbox(.24, .2, .4, .08), d, xf(0, -.34, -.06)); q.add(rbox(.2, .13, .08, .04), l, xf(0, .0, -.12)); });
    return { hip, knee };
  };
  const L = leg(-1), R = leg(1), up = new THREE.Group(); up.position.y = .86; g.add(up);
  mk(up, q => {
    q.add(rbox(.56, .24, .36, .1), d, xf(0, .02, 0)); q.add(rbox(.6, .58, .4, .15), c, xf(0, .34, 0)); q.add(G.sph, c, xf(-.34, .55, 0, 0, 0, 0, .15)); q.add(G.sph, c, xf(.34, .55, 0, 0, 0, 0, .15)); q.add(G.cyl, c, xf(0, .68, 0, 0, 0, 0, .1, .14, .1));
  });
  // rzeczy tylko żołnierzyka (wojsko) i tylko podróżnika (wyprawa); przełącza je ubierz()
  const wojsko = [], wyprawa = [], woj = (...a) => { const m = mk(...a); wojsko.push(m); return m; }, wyp = (...a) => { const m = mk(...a); m.visible = false; wyprawa.push(m); return m; };
  woj(up, q => { q.add(rbox(.64, .34, .46, .1), d, xf(0, .42, 0)); q.add(rbox(.42, .44, .2, .08), d, xf(0, .36, .3)); q.add(G.cyl, l, xf(0, .62, .31, 0, 0, Math.PI / 2, .1, .46, .1)); for (const s of [-1, 0, 1]) q.add(rbox(.13, .13, .1, .03), l, xf(s * .17, .03, -.2)); });
  const KH = '#d9bd82', KD = '#a98650', SK = '#8a5a34';      // kamizelka z kieszeniami, plecak z kocem i chusta w barwach drużyny
  wyp(up, q => {
    for (const s of [-1, 1]) { q.add(rbox(.27, .5, .47, .09), KH, xf(s * .19, .36, 0)); q.add(rbox(.16, .15, .06, .03), KD, xf(s * .19, .24, -.24)); q.add(rbox(.17, .04, .07, .02), SK, xf(s * .19, .31, -.245)); q.add(rbox(.07, .52, .5, .03), SK, xf(s * .2, .37, 0)); } q.add(rbox(.6, .09, .4, .04), SK, xf(0, .08, 0)); q.add(rbox(.11, .1, .06, .02), '#ffd23f', xf(0, .08, -.2));
    q.add(rbox(.44, .46, .24, .1), SK, xf(0, .34, .34)); q.add(rbox(.3, .2, .1, .05), KD, xf(0, .24, .48)); q.add(G.cyl, l, xf(0, .64, .34, 0, 0, Math.PI / 2, .11, .52, .11)); for (const s of [-1, 1]) q.add(G.cyl, SK, xf(s * .15, .64, .34, 0, 0, Math.PI / 2, .118, .05, .118));
    q.add(new THREE.TorusGeometry(.15, .055, 8, 18), l, xf(0, .63, -.01, Math.PI / 2, 0, 0)); q.add(G.cone, l, xf(0, .5, -.235, Math.PI + .15, 0, 0, .11, .22, .04)); q.add(G.sphL, d, xf(0, .61, -.19, 0, 0, 0, .05));
  });
  // czujniki laserowe na piersi, plecach i hełmie
  woj(up, q => { q.add(G.cyl, '#fff', xf(0, .44, -.235, Math.PI / 2, 0, 0, .12, .05, .12)); q.add(G.cyl, '#fff', xf(0, .38, .405, Math.PI / 2, 0, 0, .12, .05, .12)); for (const s of [-1, 1]) q.add(rbox(.05, .05, .3, .02), '#fff', xf(s * .335, .42, 0)); }, lamp);
  const head = new THREE.Group(); head.position.y = .74; up.add(head);
  mk(head, q => {
    q.add(G.sph, c, xf(0, .12, 0, 0, 0, 0, .215, .23, .215)); q.add(G.sphL, l, xf(0, .1, -.215, 0, 0, 0, .05)); for (const s of [-1, 1]) q.add(G.sphL, '#20242f', xf(s * .085, .15, -.186, 0, 0, 0, .032, .042, .03));
  });
  woj(head, q => {
    q.add(new THREE.SphereGeometry(.3, 24, 12, 0, 6.2832, 0, 1.65), d, xf(0, .15, .015, .06, 0, 0, 1, .98, 1.06)); q.add(new THREE.TorusGeometry(.3, .035, 8, 28), d, xf(0, .135, .012, Math.PI / 2 + .06, 0, 0, 1, 1.07, 1));
  });
  // kapelusz odkrywcy ze wstążką w barwach drużyny
  wyp(head, q => { q.add(new THREE.CylinderGeometry(.47, .5, .035, 30), KH, xf(0, .235, .01, .05, 0, 0)); q.add(new THREE.TorusGeometry(.485, .022, 6, 30), KD, xf(0, .23, .01, Math.PI / 2 + .05, 0, 0)); q.add(new THREE.SphereGeometry(.275, 22, 10, 0, 6.2832, 0, 1.5708), KH, xf(0, .24, .01, .05, 0, 0, 1, .92, 1.08)); q.add(new THREE.CylinderGeometry(.272, .285, .075, 24), l, xf(0, .285, .012, .05, 0, 0, 1, 1, 1.08)); q.add(G.sphL, KD, xf(0, .495, .02, 0, 0, 0, .04)); q.add(rbox(.12, .02, .05, .01), '#ffffff', xf(.27, .36, .02, .5, 0, 1.1)); });
  woj(head, q => q.add(new THREE.TorusGeometry(.297, .024, 6, 28), '#fff', xf(0, .215, .015, Math.PI / 2 + .06, 0, 0, 1, 1.05, 1)), lamp);
  const aim = new THREE.Group(); aim.position.y = .54; up.add(aim);
  const rece = K => q => {
    for (const [a, b, h] of K) { q.add(limb(a, b, .125, .1), c); q.add(G.sphL, c, xf(...b, 0, 0, 0, .105)); q.add(limb(b, h, .1, .085), c); q.add(G.sphL, l, xf(...h, 0, 0, 0, .105)); }
  };
  const arms = mk(aim, rece([[[.35, 0, 0], [.43, -.27, -.12], [.15, -.2, -.36]], [[-.35, 0, 0], [-.35, -.26, -.28], [-.02, -.17, -.62]]])), armsW = mk(aim, rece([[[.35, 0, 0], [.5, -.2, -.27], [.32, -.02, -.68]], [[-.35, 0, 0], [-.28, -.3, -.22], [.16, -.24, -.4]]])); armsW.visible = false;
  const siatka = siatkaMotyla(l); siatka.g.visible = false; aim.add(siatka.g);
  // osobne ręce do czołgania
  const czolg = [-1, 1].map(s => { const r = new THREE.Group(); r.position.set(s * .36, .52, 0); up.add(r); mk(r, q => { q.add(limb([0, 0, 0], [s * .06, .3, -.06], .125, .1), c); q.add(G.sphL, c, xf(s * .06, .3, -.06, 0, 0, 0, .105)); q.add(limb([s * .06, .3, -.06], [s * .02, .6, -.12], .1, .085), c); q.add(G.sphL, l, xf(s * .02, .62, -.12, 0, 0, 0, .11)); }); r.visible = false; return r; });
  const guns = {}; for (const w of [...LASERY, ...SIECI]) { const m = gunModel(w.id, t); m.mesh.position.set(.1, -.08, -.42); m.mesh.visible = false; aim.add(m.mesh); guns[w.id] = m; }
  const pedz = pedzel(team), spr = puszka(team), kro = kropki(team); aim.add(pedz); aim.add(spr.m); up.add(kro); const muzzle = new THREE.Object3D(); aim.add(muzzle);
  const flash = new THREE.Mesh(G.sph, new THREE.MeshBasicMaterial({ color: t.laser, transparent: true, opacity: .85 })); flash.visible = false; muzzle.add(flash);

  // lampka na plecach: po nokaucie mruga na czerwono
  const sirenM = new THREE.MeshStandardMaterial({ color: '#7d2630', emissive: '#ff1a2a', emissiveIntensity: 0, roughness: .25 }), siren = woj(up, q => { q.add(G.sph, '#fff', xf(0, .5, .43, 0, 0, 0, .13)); }, sirenM); siren.castShadow = false;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: Dron.glow = Dron.glow || tex(64, 64, x => { const q = x.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,60,70,1)'); q.addColorStop(.35, 'rgba(255,15,35,.7)'); q.addColorStop(1, 'rgba(255,0,20,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false })); glow.position.set(0, .5, .62); glow.scale.setScalar(1.7); glow.visible = false; up.add(glow);

  // znaczek nad kolegą z drużyny
  const znak = name => { const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(256, 96, x => { x.font = '34px "Baloo 2", sans-serif'; x.textAlign = 'center'; x.lineWidth = 8; x.strokeStyle = 'rgba(20,50,20,.85)'; x.strokeText(name, 128, 40); x.fillStyle = '#fff'; x.fillText(name, 128, 40); x.fillStyle = l; x.beginPath(); x.moveTo(108, 58); x.lineTo(148, 58); x.lineTo(128, 82); x.fill(); x.stroke(); }), transparent: true, depthWrite: false }));
  tag.scale.set(2.5, .94, 1); tag.position.y = 2.55; g.add(tag); tag.visible = false; return tag; }, tag = znak(name), tagW = bezStopnia(name) === name ? tag : znak(bezStopnia(name)); tagW.position.y = 2.6;

  // uprząż z rolką do zjazdu na linie
  const hook = mk(g, q => { q.add(limb([0, 1.5, .2], [0, 2.3, 0], .05), '#ffd23f'); q.add(G.cyl, '#39405a', xf(0, 2.36, 0, 0, 0, Math.PI / 2, .16, .14, .16)); }, M.plastic); hook.visible = false;

  // spadochron: osiem klinów w barwach drużyny i linki do ramion
  const chute = mk(g, q => {
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; q.add(new THREE.SphereGeometry(1.75, 5, 7, a, Math.PI / 4, 0, 1.25), i % 2 ? '#ffffff' : c, xf(0, 2.35, 0, 0, 0, 0, 1, .8, 1)); q.add(limb([Math.cos(a) * 1.65, 2.8, Math.sin(a) * 1.65], [Math.cos(a) * .22, 1.45, Math.sin(a) * .1], .014), '#fff6d8'); }
  }, makeSoldier.czasza = makeSoldier.czasza || mat({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }, .5)); chute.visible = false;

  const bubble = new THREE.Mesh(G.sph, new THREE.MeshBasicMaterial({ color: '#7fd4ff', transparent: true, opacity: .3, depthWrite: false })); bubble.position.y = .95; bubble.scale.set(1, 1.2, 1); bubble.visible = false; g.add(bubble);
  const wraps = Siec.wraps(g, 1 - team);
  scene.add(g);
  return { g, wojsko, wyprawa, armsZ: arms, armsW, siatka: siatka.g, pedzel: pedz, spray: spr.m, dysza: spr.dysza, kropki: kro, farba: false, kosz: siatka.kosz, tagZ: tag, tagW, wraps, bubble, hook, chute, up, head, aim, arms, czolg, guns, muzzle, flash, siren: sirenM, glow, tag, body, lamp, L, R, ph: Math.random() * 6, lean: 0, ry: 0 };
}

// przebiera żołnierzyka w podróżnika z siatką i z powrotem
function ubierz(s, wyp) {
  const m = s.m; if (!!m.wyp === wyp) return; m.wyp = wyp; for (const o of m.wojsko) o.visible = !wyp; for (const o of m.wyprawa) o.visible = wyp; m.siatka.visible = wyp; m.armsZ.visible = !wyp; m.armsW.visible = wyp; m.arms = wyp ? m.armsW : m.armsZ; m.tag.visible = false; m.tag = wyp ? m.tagW : m.tagZ; m.aim.rotation.y = m.aim.rotation.z = 0; setGun(s, s.w);
}
function malarz(s, id) {
  const m = s.m; m.farba = !!id; m.pedzel.visible = id === 'pedzel'; m.spray.visible = id === 'spray'; m.dysza = m.dysza0 = m.dysza0 || m.dysza;
  if (id === 'walek' && !m.walek) m.aim.add(m.walek = walek(s.team)); if (id === 'dysza' && !m.wielka) { m.wielka = wielkaDysza(s.team); m.aim.add(m.wielka.m); }
  if (m.walek) m.walek.visible = id === 'walek'; if (m.wielka) { m.wielka.m.visible = id === 'dysza'; if (id === 'dysza') m.dysza = m.wielka.dysza; } setGun(s, s.w);
}      // pędzel albo spray zamiast broni, null oddaje broń
function setGun(s, i) {
  s.w = i; const id = BRONIE[i].id; for (const k in s.m.guns) s.m.guns[k].mesh.visible = k === id && !s.m.wyp && !s.m.farba;
  s.m.muzzle.position.set(.1, -.02, -.42 + s.m.guns[id].tip);
}

const angleOf = a => Math.atan2(Math.sin(a), Math.cos(a));
function animate(s, dt, time) {
  const m = s.m; m.g.position.copy(s.p); { const cz = !!s.czolga && !s.alive; if (m.czolg[0].visible !== cz) { m.czolg[0].visible = m.czolg[1].visible = cz; m.arms.visible = !cz; m.guns[BRONIE[s.w].id].visible = !cz; } } m.hook.visible = !!s.zip && s.alive;
  const ck = m.ck = clamp((m.ck || 0) + (s.chute && s.alive ? 4.5 : -7) * dt, 0, 1); m.chute.visible = ck > 0 && s.alive; if (ck) { const w = ck * (2 - ck) * (1 + Math.sin(ck * Math.PI) * .12); m.chute.scale.set(w, .4 + .6 * ck, w); m.chute.rotation.set(Math.sin(time * 1.7 + s.i) * .07, 0, Math.sin(time * 2.1 + s.i * 2) * .07); }
  m.tag.material.opacity = s.flip || s.roll > 0 ? 0 : 1;
  m.flash.visible = s.flashT > 0; if (s.flashT > 0) { s.flashT -= dt; m.flash.scale.setScalar(.1 + Math.random() * .12); }
  // błysk po trafieniu: czujniki i całe ciało
  if (s.hitT > 0) { s.hitT -= dt; const on = Math.cos((s.hitT - .42) * 19) > -.2; m.lamp.emissive.set(on ? s.hitColor : '#ffffff'); m.lamp.emissiveIntensity = on ? 4 : .5; m.body.emissive.set(s.hitColor); m.body.emissiveIntensity = on ? .75 : .1; }
  else { m.lamp.emissive.set(s.star > 0 ? '#ffd23f' : TEAMS[s.team].light); m.lamp.emissiveIntensity = .7 + Math.sin(time * 3 + m.ph) * .25 + (s.star > 0 ? 1.5 : 0); const pr = s.alive && s.safe > 0; m.body.emissive.set(TEAMS[s.team].light); m.body.emissiveIntensity = pr ? .3 + .3 * Math.sin(time * 14) : 0; }

  m.bubble.visible = s.alive && (s.shield > 0 || s.safe > 0); if (m.bubble.visible && !(s.shield > 0)) { m.bubble.material.color.set('#8dff9a'); m.bubble.material.opacity = s.safe < 1 && time * 5 % 1 < .5 ? .06 : .26 + Math.sin(time * 6) * .06; m.bubble.scale.set(1.12, 1.3, 1.12); } else if (m.bubble.visible) { m.bubble.material.color.set('#7fd4ff'); s.shT = Math.max(0, (s.shT || 0) - dt); m.bubble.material.opacity = .1 + .16 * s.shield / SPRZET.tarcza.sila + s.shT * 1.6; m.bubble.scale.setScalar(1.08 + Math.sin(time * 3 + m.ph) * .02 + s.shT * .4); m.bubble.scale.y *= 1.15; }
  { const k = BRONIE[0].net && s.alive ? 1 - s.hp / HP : 0; m.wraps.visible = k > .02; if (m.wraps.visible) { m.wraps.geometry.setDrawRange(0, Math.ceil(m.wraps.userData.n / 3 * Math.min(1, .15 + k)) * 3); m.wraps.scale.y = s.crouch ? .72 : 1; } }
  if (!s.alive) {    // nokaut: leży na brzuchu z mrugającą lampką, potem wisi pod dronem
    s.fall = Math.min(1, s.fall + dt * 1.9); const on = (time * 2.2 + m.ph) % 1 < .5, c = s.carried || 0, L = -s.lie / (Math.PI / 2), sw = Math.sin(time * 5 + m.ph) * .16 * c, e = Math.min(1, dt * 9);
    m.siren.emissiveIntensity = on ? 5 : .1; m.glow.visible = on; if (s.hitT <= 0) { m.lamp.emissiveIntensity = .04; m.body.emissiveIntensity = 0; }
    m.g.rotation.set(0, m.ry, 0); m.g.rotateX(s.lie); m.g.position.y += .27 * Math.max(0, L) * (1 - c);
    s.czS = s.niosacy || !s.lezy ? 0 : s.czolga ? Math.min(1, (s.czS || 0) + dt * 3) : s.czS || 0; if (s.czS) { m.g.position.x += Math.sin(m.ry) * .95 * s.czS; m.g.position.z += Math.cos(m.ry) * .95 * s.czS; }      // przy czołganiu punkt postaci jest pod głową, więc głowa nie wchodzi w ściany
    const pose = (o, x) => { o.rotation.x += (x - o.rotation.x) * e; }; pose(m.L.hip, .12 + c * .25 + sw); pose(m.R.hip, -.1 + c * .1 - sw); pose(m.L.knee, -.2 - c * .5); pose(m.R.knee, -.45 - c * .2); m.L.hip.rotation.y = m.R.hip.rotation.y = 0;
    if (s.niosacy) { m.g.position.y -= .27; const w = Math.sin(time * 6 + m.ph) * .1; m.up.position.y = m.L.hip.position.y = m.R.hip.position.y = .86; pose(m.up, -.95 + w); pose(m.L.hip, 1 + w); pose(m.R.hip, .85 - w); pose(m.L.knee, -.3); pose(m.R.knee, -.45); pose(m.aim, -.9); pose(m.head, -.2); s.crouchK = s.slideK = 0; return; }
    if (s.czolga) {      // zasilanie awaryjne: ciągnie się na samych rękach, nogi suną bezwładnie
      const f = s.czolgF || 0, R = k => { const u = ((f + k) % 1 + 1) % 1; return u < .55 ? lerp(-.15, -1.75, u / .55) : lerp(-1.75, -.15, (u - .55) / .45); }; m.czolg[0].rotation.x = R(0); m.czolg[1].rotation.x = R(.5); m.czolg[0].position.z = .1 * Math.max(0, Math.sin(f * 6.283 + 3.6)); m.czolg[1].position.z = .1 * Math.max(0, Math.sin(f * 6.283 + .5));
      const w = Math.sin(f * 6.283); m.g.rotateZ(w * .07); m.up.rotation.y = w * .12; m.up.position.y = m.L.hip.position.y = m.R.hip.position.y = .86; pose(m.up, .12); pose(m.head, .55); pose(m.L.hip, w * .06); pose(m.R.hip, -w * .06); pose(m.L.knee, -.08); pose(m.R.knee, -.12); s.crouchK = s.slideK = 0; return;
    }
    m.up.rotation.y = 0; m.up.position.y = m.L.hip.position.y = m.R.hip.position.y = .86; pose(m.up, 0); pose(m.aim, c * -.9 + sw); pose(m.head, -.25 * L); s.crouchK = s.slideK = 0; return;
  }
  m.siren.emissiveIntensity = 0; m.glow.visible = false;
  m.ry = s.yaw; m.g.rotation.set(0, s.yaw, 0);
  const sp = Math.hypot(s.v.x, s.v.z), fw = -(Math.sin(s.yaw) * s.v.x + Math.cos(s.yaw) * s.v.z), dir = fw < -.5 ? -1 : 1;
  const cr = s.crouchK += ((s.crouch && !(s.slide > 0) ? 1 : 0) - s.crouchK) * Math.min(1, dt * 12), sl = s.slideK = (s.slideK || 0) + ((s.slide > 0 ? 1 : 0) - (s.slideK || 0)) * Math.min(1, dt * 15);
  let a = 0, b = 0, ka = 0, kb = 0;
  if (s.climbing) { m.ph += dt * 13; a = .9 + Math.sin(m.ph) * .55; b = .9 - Math.sin(m.ph) * .55; ka = kb = -1.2; m.arms.position.y = Math.sin(m.ph) * .08; }
  else if (s.swim) { m.ph += dt * (5 + sp); a = Math.sin(m.ph) * .6 - .3; b = -Math.sin(m.ph) * .6 - .3; ka = -.5 - Math.sin(m.ph) * .4; kb = -.5 + Math.sin(m.ph) * .4; m.arms.position.y = Math.sin(m.ph * .5) * .03; }
  else if (s.zip || s.swing || s.lina && s.lina.ciag) { a = .5 + Math.sin(time * 4 + m.ph) * .25; b = .3 - Math.sin(time * 4 + m.ph) * .25; ka = kb = -.7; }
  else if (s.chute) { a = .3 + Math.sin(time * 2.2 + m.ph) * .16; b = .05 - Math.sin(time * 2.2 + m.ph) * .16; ka = -.5; kb = -.35; }
  else if (!s.ground) { a = .7; b = -.2; ka = -1.1; kb = -.7; }
  else if (sp > .6) { m.ph += dt * (5 + sp * 1.1) * dir; a = Math.sin(m.ph) * .85; b = -a; ka = -Math.max(0, Math.cos(m.ph)) * 1.1; kb = -Math.max(0, -Math.cos(m.ph)) * 1.1; }
  // salto w powietrzu i przewrót po lądowaniu: obrót całej postaci wokół środka ciała
  let ang = 0, tw = 0, tuck = 0, dx = 0, dz = -1, mid = .95;
  if (s.flip) { const f = s.flip; f.t += dt; const k = Math.min(1, f.t / f.T); ang = f.turns * 6.2832 * k * k * (3 - 2 * k) * f.dir; tuck = Math.sin(k * Math.PI); dx = f.dx; dz = f.dz; if (f.twist) tw = 6.2832 * k; s.lastAng = ang; if (k >= 1) s.flip = null; }
  else if (s.roll > 0) { s.roll -= dt; const k = 1 - Math.max(0, s.roll) / .55; ang = 6.2832 * k * (2 - k); tuck = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 1.05; dx = s.rdx; dz = s.rdz; mid = .95 - .33 * tuck; }
  else if (s.unA) { s.unA *= Math.exp(-dt * 16); if (Math.abs(s.unA) < .03) s.unA = 0; ang = s.unA; dx = s.udx; dz = s.udz; }
  if (ang || tw) { _q.setFromAxisAngle(_v.set(dz, 0, -dx), ang); m.g.rotation.y += tw; m.g.quaternion.premultiply(_q); _v.set(0, mid, 0).applyQuaternion(_q); m.g.position.x -= _v.x; m.g.position.y += mid - _v.y; m.g.position.z -= _v.z; }
  if (s.swing) { const o = s.swing; _q.setFromAxisAngle(_v.set(o.uz, 0, -o.ux), -o.th * .8); m.g.quaternion.premultiply(_q); }
  if (tuck) { a += (1.7 - a) * tuck; b += (1.6 - b) * tuck; ka += (-2.1 - ka) * tuck; kb += (-2.1 - kb) * tuck; }
  const drop = cr * .34 + (s.roll > 0 ? tuck * .3 : 0); a += cr * 1.05; b += cr * .75; ka -= cr * 1.75; kb -= cr * 1.6;
  // wślizg: jedna noga wyprostowana w przód, druga podkulona, tułów odchylony
  let back = 0; if (sl > .01) { const r = s.slide > 0 ? s.slA = angleOf(Math.atan2(-s.sx, -s.sz) - s.yaw) : s.slA || 0; back = Math.cos(r); a += (1.5 - a) * sl; b += (1.05 - b) * sl; ka += (-.08 - ka) * sl; kb += (-1.95 - kb) * sl; m.L.hip.rotation.y = m.R.hip.rotation.y = r * sl; } else m.L.hip.rotation.y = m.R.hip.rotation.y = 0;
  const e = Math.min(1, dt * 18); m.L.hip.rotation.x += (a - m.L.hip.rotation.x) * e; m.R.hip.rotation.x += (b - m.R.hip.rotation.x) * e; m.L.knee.rotation.x += (ka - m.L.knee.rotation.x) * e; m.R.knee.rotation.x += (kb - m.R.knee.rotation.x) * e;
  const bob = sl > .01 ? -.56 * sl : s.ground && sp > .6 ? Math.abs(Math.cos(m.ph)) * .06 : Math.sin(time * 2 + m.ph) * .008;
  m.up.position.y = .86 - drop + bob; m.L.hip.position.y = m.R.hip.position.y = .86 - drop + bob;
  m.up.rotation.x = -clamp(sp * .012, 0, .14) * dir - cr * .12 - (s.swim ? clamp(sp * .05, 0, .32) : 0) - tuck * .6 + sl * (.5 * back + .12);
  s.kick = Math.max(0, s.kick - dt * 6); const rl = s.rel > 0 ? Math.sin(Math.min(1, s.rel * 2) * Math.PI / 2) : 0;
  if (m.wyp) {      // siatka: spokojnie trzymana, a przy machnięciu zamach w górę i szeroki łuk w dół
    const k = s.mach > 0 ? 1 - s.mach / LAKA.macha : 1, z = k < .28 ? k / .28 : 1 - (k - .28) / .72, u = z * z * (3 - 2 * z), luk = s.mach > 0 && k > .28 ? Math.sin((k - .28) / .72 * Math.PI) : 0;
    m.aim.rotation.x = s.pitch * .7 - m.up.rotation.x + u * .75 - luk * .75 + Math.sin(time * 1.6 + m.ph * .1) * .02; m.aim.rotation.y = u * -.5 + luk * .55; m.aim.position.z = 0;
  } else { m.aim.rotation.x = s.pitch + s.kick * .16 - rl * .6 - m.up.rotation.x; if (m.farba) { const k = s.pracuje && s.narz === 'pedzel' ? 1 : 0; m.aim.rotation.x += Math.sin(time * 11) * .16 * k; m.aim.rotation.y = Math.sin(time * 11 + 1.2) * .28 * k; } else if (m.aim.rotation.y) m.aim.rotation.y = 0; } m.aim.position.z = s.kick * .08; m.head.rotation.x = s.pitch * .6 - m.up.rotation.x;
}

// ---------- efekty ----------
// płaskie kręgi na karmelu
const ripples = []; let rpi = 0;
function ripple(x, z) { const q = ripples[rpi = (rpi + 1) % ripples.length]; q.t = 1.1; q.m.position.set(x, (World.level ?? -.12) + przybor, z); q.m.material.color.set(World.liquid ? World.liquid[2] : '#ffe0a0'); q.m.visible = true; }
const beams = [], rings = [], flashes = [];
let bits, bitN = 0; const BITS = 420, bitS = [];
function buildFx() {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 7, 1, true); geo.rotateX(Math.PI / 2);
  for (let i = 0; i < 90; i++) { const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })), k = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); o.visible = k.visible = false; o.frustumCulled = k.frustumCulled = false; scene.add(o, k); beams.push({ o, k, t: 0 }); }
  const rt = tex(128, 128, g => { const q = g.createRadialGradient(64, 64, 20, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.7, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  for (let i = 0; i < 30; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: rt, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); rings.push({ s, t: 0 }); }
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 28), new THREE.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); ripples.push({ m, t: 0 }); }
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight('#fff', 0, 16, 1.4); scene.add(l); flashes.push({ l, t: 0 }); }
  bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, .35), mat({ roughness: .4 }, .8), BITS); bits.frustumCulled = false; const z = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < BITS; i++) { bits.setMatrixAt(i, z); bits.setColorAt(i, _c.set('#fff')); bitS.push({ t: 0, p: V3(), v: V3(), r: V3(), w: V3(), s: 0, f: 0 }); } scene.add(bits);
}
let bi = 0, ri = 0, fi = 0;
function beam(a, b, color, w = .045) {
  const q = beams[bi = (bi + 1) % beams.length], L = a.distanceTo(b); q.t = q.T = .13; q.w = w;
  for (const m of [q.o, q.k]) { m.position.copy(a).add(b).multiplyScalar(.5); m.lookAt(b); m.scale.set(w, w, L); m.visible = true; } q.o.material.color.set(color).multiplyScalar(Graf.hdr(3.2)); q.k.material.color.setScalar(Graf.hdr(2.4));
}
function ring(p, color, size, dur = .3) { const q = rings[ri = (ri + 1) % rings.length]; q.t = q.T = dur; q.size = size; q.s.material.color.set(color).multiplyScalar(Graf.hdr(1.7)); q.s.position.copy(p); q.s.visible = true; }
function flash(p, color, power = 60) { const q = flashes[fi = (fi + 1) % flashes.length]; q.t = q.T = .22; q.pow = power; q.l.color.set(color); q.l.position.copy(p); }
function burst(p, colors, n, speed, size, life = 1.1, spread = .2) {
  for (let i = 0; i < n; i++) { const k = bitN = (bitN + 1) % BITS, b = bitS[k]; b.t = life * rnd(.6, 1.2); b.p.set(p.x + rnd(-spread, spread), p.y + rnd(-spread, spread), p.z + rnd(-spread, spread)); b.v.set(rnd(-1, 1), rnd(-.4, 1.3), rnd(-1, 1)).multiplyScalar(speed); b.r.set(rnd(6), rnd(6), rnd(6)); b.w.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)); b.s = size * rnd(.5, 1.2); bits.setColorAt(k, _c.set(pick(colors))); } bits.instanceColor.needsUpdate = true;
}
const _mx = new THREE.Matrix4(), _s = new THREE.Vector3();
function stepFx(dt) {
  for (const q of beams) if (q.t > 0) { q.t -= dt; const k = Math.max(0, q.t / q.T); q.o.scale.x = q.o.scale.y = q.w * (.5 + k); q.k.scale.x = q.k.scale.y = q.w * .42 * k; q.o.material.opacity = .8 * k; q.k.material.opacity = k; if (q.t <= 0) q.o.visible = q.k.visible = false; }
  for (const q of rings) if (q.t > 0) { q.t -= dt; const k = 1 - Math.max(0, q.t / q.T); q.s.scale.setScalar(q.size * (.25 + k)); q.s.material.opacity = 1 - k; if (q.t <= 0) q.s.visible = false; }
  for (const q of ripples) if (q.t > 0) { q.t -= dt; const k = 1 - Math.max(0, q.t) / 1.1; q.m.scale.setScalar(.6 + k * 2); q.m.material.opacity = (1 - k) * .7; if (q.t <= 0) q.m.visible = false; }
  for (const q of flashes) { q.t -= dt; q.l.intensity = q.t > 0 ? q.pow * (1 - night * .25) * q.t / q.T : 0; }
  let any = false; for (let i = 0; i < BITS; i++) { const b = bitS[i]; if (b.t <= 0) continue; any = true; b.t -= dt; b.v.y -= 16 * dt; b.p.addScaledVector(b.v, dt); const fl = World.terrain ? groundY(b.p.x, b.p.z) + .08 : .08; if (b.p.y < fl && b.v.y < 0) { b.p.y = fl; b.v.y *= -.35; b.v.x *= .6; b.v.z *= .6; b.w.multiplyScalar(.5); } b.r.addScaledVector(b.w, dt); _s.setScalar(b.t > 0 ? b.s * Math.min(1, b.t * 3) : 0); _mx.compose(b.p, _q.setFromEuler(_e.set(b.r.x, b.r.y, b.r.z)), _s); bits.setMatrixAt(i, _mx); } if (any) bits.instanceMatrix.needsUpdate = true;
}
