// Pad: granie, chodzenie po menu i okno ustawień przycisków.
// Numery przycisków są takie jak w przeglądarkach: 0 dolny, 1 prawy, 2 lewy, 3 górny, 4-5 górne spusty, 6-7 dolne spusty,
// 8-9 środkowe, 10-11 wciśnięte gałki, 12-15 krzyżak, 16-17 dodatkowe.
const Pad = (() => {
  const el = id => document.getElementById(id), KLUCZ = 'mini-troops-pad';
  // akcje: nazwa w ustawieniach i przycisk na start
  const AKCJE = {
    strzal: ['Strzał', 7], celuj: ['Celowanie', 6], skok: ['Skok, wspinanie, spadochron', 0], wslizg: ['Wślizg i nurkowanie', 1], laduj: ['Ładowanie', 2], wolny: ['Uwolnij, podnieś paczkę', 3],
    dym: ['Zasłona dymna', 4], lina: ['Lina z hakiem', 11], dron: ['Wezwanie drona, podanie paczki', 13], bronP: ['Następna broń', 5], bronM: ['Poprzednia broń', 14], bieg: ['Bieg', 10], wyniki: ['Tabela wyników', 8], pauza: ['Pauza', 9],
  };
  const XBOX = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'Lewa gałka', 'Prawa gałka', 'Krzyżak ↑', 'Krzyżak ↓', 'Krzyżak ←', 'Krzyżak →', 'Xbox', 'Share'];
  const NAZWY = {
    xbox: XBOX,
    ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', ...XBOX.slice(12, 16), 'PS', 'Panel'],
    nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', ...XBOX.slice(10, 16), 'Home', 'Zdjęcie'],
    inny: [],
  };
  const MARTWA = .16, PROG = .4, fabryczne = () => Object.fromEntries(Object.entries(AKCJE).map(([k, a]) => [k, a[1]]));
  const U = { mapa: fabryczne(), czulosc: 5, odwroc: false, zamien: false, autobieg: true, pomoc: true, wibracje: true };
  try {
    const o = JSON.parse(localStorage.getItem(KLUCZ) || '{}'), m = o.mapa || {}; if (o.mapa) for (const k in AKCJE) if (m[k] === undefined) { let n = AKCJE[k][1]; for (const z of [n, 12, 13, 15, 11, 14, 16, 17]) if (!Object.values(m).includes(z)) { n = z; break; } m[k] = n; }      // nowa czynność w starych ustawieniach dostaje wolny przycisk
    const v = Object.keys(AKCJE).map(k => m[k]);
    if (v.every(n => Number.isInteger(n) && n >= 0 && n < 32) && new Set(v).size === v.length) for (const k in AKCJE) U.mapa[k] = m[k];
    if (o.czulosc >= 1 && o.czulosc <= 10) U.czulosc = +o.czulosc; for (const k of ['odwroc', 'zamien', 'autobieg', 'pomoc', 'wibracje']) if (typeof o[k] === 'boolean') U[k] = o[k];
  } catch (e) {}
  const zapisz = () => { try { localStorage.setItem(KLUCZ, JSON.stringify(U)); } catch (e) {} };

  let gra = null, nr = -1, id = '', rodzaj = 'xbox', aktywny = false, wcis = new Set(), blok = new Set(), biegnie = false, lapie = null, lapieT = 0, kier = '', kierT = 0, wroc = null, jasny = null;
  const api = { U, AKCJE, x: 0, y: 0, sprint: false, get aktywny() { return aktywny; }, nazwa: k => nazwaP(U.mapa[k]), start, krok: dt => { krok(dt); podswietl(); }, czysc, drgaj };
  const nazwaP = n => NAZWY[rodzaj][n] || 'Przycisk ' + (n + 1);
  const rodzajPada = p => /054c|dualsense|dualshock|playstation|^wireless controller/i.test(p.id) ? 'ps' : /057e|nintendo|joy-con/i.test(p.id) ? 'nintendo' : p.mapping === 'standard' || /xbox|xinput|045e/i.test(p.id) ? 'xbox' : 'inny';
  // gra osadzona na cudzej stronie może nie mieć dostępu do padów
  let zakaz = false; const pady = () => { try { zakaz = false; return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected); } catch (e) { zakaz = true; return []; } };
  // Sterowniki w rodzaju vJoy dodają sztuczne pady, które stoją z wciśniętym krzyżakiem albo wychyloną gałką.
  // Dlatego liczy się dopiero to, co się na padzie zmieni, a nie to, co jest na nim od początku.
  const znane = new Map(), znany = p => { let z = znane.get(p.index); if (!z || z.id !== p.id) znane.set(p.index, z = { id: p.id, osie: [...p.axes], zywe: new Set(), wcis: null }); return z; };
  const ozywa = (p, i) => { const z = znany(p); if (i < p.axes.length && Math.abs(p.axes[i] - (z.osie[i] || 0)) > .12) z.zywe.add(i); return z.zywe.has(i); };
  function uzywany(p) {
    const z = znany(p), t = przyciski(p), stare = z.wcis || (p.mapping === 'standard' ? new Set() : t); z.nowe = [...t].filter(n => !stare.has(n)); z.wcis = t;      // przeglądarka pokazuje pada dopiero po naciśnięciu, więc to już jest naciśnięcie
    return z.nowe.length > 0 || p.axes.some((v, i) => ozywa(p, i) && Math.abs(v - z.osie[i]) > .4 && Math.abs(v) <= 1.01);
  }
  const przyciski = p => {
    const s = new Set(); p.buttons.forEach((b, i) => { if (b.pressed || b.value > PROG) s.add(i); });
    // nietypowe pady podają krzyżak jako jedną oś z ośmioma położeniami
    if (p.mapping !== 'standard' && ozywa(p, 9) && Math.abs(p.axes[9]) <= 1.01) { const k = Math.round((p.axes[9] + 1) * 3.5); if (k === 7 || k < 2) s.add(12); if (k > 0 && k < 4) s.add(15); if (k > 2 && k < 6) s.add(13); if (k > 4 && k < 8) s.add(14); }
    return s;
  };
  const os = (p, i) => p.mapping === 'standard' || ozywa(p, i) ? p.axes[i] || 0 : 0;
  const galka = (p, a, b) => { const x = os(p, a), y = os(p, b), l = Math.hypot(x, y); if (l < MARTWA) return [0, 0, 0]; const k = Math.min(1, (l - MARTWA) / (.95 - MARTWA)); return [x / l * k, y / l * k, k]; };

  // ---------- kto teraz steruje: pad czy klawiatura ----------
  function ustawAktywny(v) {
    if (v === aktywny) return; aktywny = v; document.body.classList.toggle('pad', v); if (!v) { api.x = api.y = 0; api.sprint = biegnie = false; } podpisy();
  }
  function podpisy() {
    for (const e of document.querySelectorAll('kbd[data-p]')) { if (!e.dataset.k) e.dataset.k = e.textContent; e.textContent = aktywny ? api.nazwa(e.dataset.p) : e.dataset.k; }
    for (const [k, v] of [['.klawPad', !aktywny], ['.klawKlaw', aktywny]]) for (const e of document.querySelectorAll(k)) e.hidden = v;
  }
  function czysc() { for (const n of wcis) blok.add(n); api.x = api.y = 0; api.sprint = biegnie = false; for (const k in AKCJE) api[k] = false; }
  function drgaj(ms, slabe, mocne) {
    if (!aktywny || !U.wibracje) return; const p = pady().find(p => p.index === nr), v = p && p.vibrationActuator;
    if (v && v.playEffect) try { v.playEffect('dual-rumble', { duration: ms, weakMagnitude: slabe, strongMagnitude: mocne }).catch(() => {}); } catch (e) {}
  }

  // ---------- co klatkę ----------
  function krok(dt) {
    const L = pady(), bylZakaz = krok.zakaz, byl = nr; krok.zakaz = zakaz; let p = L.find(p => p.index === nr);
    for (const i of znane.keys()) if (!L.some(p => p.index === i)) znane.delete(i);
    if (!p) {
      if (byl >= 0) { nr = -1; wcis.clear(); blok.clear(); lapie = null; const gral = aktywny; ustawAktywny(false); if (gral) { gra.strzal(false); gra.celuj(false); czysc(); gra.pauza(); } stan(); }
      else if (zakaz !== bylZakaz) stan();
    }
    // steruje pad, którego ktoś używa; zwykły pad ma pierwszeństwo przed nietypowym
    const zwykly = p => p.mapping === 'standard', U1 = L.filter(uzywany);
    if (!p) p = U1.find(zwykly) || U1[0] || L.find(zwykly) || L[0]; else if (U1.length && !(U1.includes(p) && zwykly(p))) p = U1.find(zwykly) || (U1.includes(p) ? p : U1[0]);
    if (!p) return;
    if (p.index !== nr || p.id !== id) { nr = p.index; id = p.id; rodzaj = rodzajPada(p); wcis = new Set(); const z = znany(p); blok = new Set([...przyciski(p)].filter(n => !z.nowe.includes(n))); if (aktywny) { gra.strzal(false); gra.celuj(false); czysc(); } stan(); podpisy(); }
    const teraz = przyciski(p), std = p.mapping === 'standard' || p.axes.length < 6, lewa = galka(p, 0, 1), prawa = galka(p, 2, std ? 3 : 5);
    for (const n of blok) if (!teraz.has(n)) blok.delete(n);
    const nowe = [...teraz].filter(n => !wcis.has(n) && !blok.has(n)); wcis = teraz;
    if (nowe.length || lewa[2] > .3 || prawa[2] > .3) { if (nowe.length) Snd.init(); if (!aktywny) { ustawAktywny(true); if (gra.stan() !== 'play' && !lapie) { for (const n of nowe) blok.add(n); fokus(); return; } } }
    if (!el('padUst').hidden) for (const b of el('padLista').querySelectorAll('button')) b.classList.toggle('wcis', teraz.has(U.mapa[b.dataset.a]));
    if (lapie) { lapieT -= dt; if (nowe.length) przypisz(lapie, nowe[0]); else if (lapieT <= 0) koniecLapania('Nic nie zmieniono.'); return; }
    if (gra.stan() === 'widok' || gra.instr()) { if (nowe.length) gra.pomin(); return; }
    if (gra.stan() !== 'play') { menu(nowe, teraz, lewa, dt); return; }
    if (!aktywny) return;
    const [ruch, wzrok] = U.zamien ? [prawa, lewa] : [lewa, prawa], jest = k => teraz.has(U.mapa[k]) && !blok.has(U.mapa[k]), nowy = k => nowe.includes(U.mapa[k]);
    api.x = ruch[0]; api.y = ruch[1]; if (nowy('bieg')) biegnie = !biegnie; if (ruch[2] < .5) biegnie = false; api.sprint = biegnie || U.autobieg && ruch[2] > .92;
    // wychylenie do kwadratu: małe ruchy są dokładne, pełne szybkie; na celu widok trochę zwalnia
    if (wzrok[2]) { const k = wzrok[2] * U.czulosc / 5 * (U.pomoc && gra.naCelu() ? .5 : 1) * dt; gra.obroc(wzrok[0] * k * 3.4, wzrok[1] * k * 2.1 * (U.odwroc ? -1 : 1)); }
    for (const k of ['strzal', 'celuj']) { const v = jest(k); if (v !== !!api[k]) { api[k] = v; gra[k](v); } }
    for (const k of ['skok', 'wslizg', 'wolny', 'wyniki']) api[k] = jest(k);
    if (nowy('laduj')) gra.laduj(); if (nowy('dym')) gra.dym(); if (nowy('lina')) gra.lina(); if (nowy('dron')) gra.dron(); if (nowy('bronP')) gra.bron(1); if (nowy('bronM')) gra.bron(4); if (nowy('pauza')) gra.pauza();
  }

  // ---------- chodzenie po menu ----------
  const okno = () => ['atlas', 'padUst', 'ustawienia', 'pauza', 'koniec', 'menu'].map(el).find(e => !e.hidden);
  const DOMYSLNE = { padUst: 'padGotowe', ustawienia: 'uGotowe', pauza: 'wznow', koniec: 'jeszcze', atlas: 'atlasZ' }, glowny = o => el(o.id !== 'menu' ? DOMYSLNE[o.id] : !el('panelM').hidden ? 'startM' : !el('panelF').hidden ? 'startF' : !el('panelP').hidden ? 'startP' : !el('panelS').hidden ? 'do-laser' : 'start');
  const pole = e => (e.type === 'radio' ? e.closest('label') : e).getBoundingClientRect();
  const elementy = o => [...o.querySelectorAll('button,input,select,summary')].filter(e => !e.disabled && (e.type === 'radio' ? e.closest('label') : e).getClientRects().length);
  function wejdz(e) { e.focus({ preventScroll: true }); (e.type === 'radio' ? e.closest('label') : e).scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  function fokus() { const o = okno(); if (o && !o.contains(document.activeElement)) wejdz(glowny(o)); }
  // własne podświetlenie, bo przeglądarka nie zawsze pokazuje je przy padzie
  function podswietl() { const a = aktywny && gra.stan() !== 'play' ? document.activeElement : null; if (a === jasny) return; if (jasny) jasny.classList.remove('padF'); if (a && a !== document.body) a.classList.add('padF'); jasny = a; }
  function idz(o, k) {
    const a = document.activeElement, b = pole(a), pion = k === 'g' || k === 'd', zn = k === 'g' || k === 'l' ? -1 : 1; let naj = null, w = 1e9;
    for (const e of elementy(o)) {
      if (e === a) continue; const q = pole(e), dx = (q.left + q.right - b.left - b.right) / 2, dy = (q.top + q.bottom - b.top - b.bottom) / 2, wzdl = (pion ? dy : dx) * zn; if (wzdl < 6) continue;
      const luka = pion ? Math.max(0, q.left - b.right, b.left - q.right) : Math.max(0, q.top - b.bottom, b.top - q.bottom); if (!pion && luka > 0) continue;
      const s = wzdl + luka * 2 + Math.abs(pion ? dx : dy) * .3; if (s < w) { w = s; naj = e; }
    }
    if (naj) wejdz(naj);
  }
  const zmien = (e, d) => {
    if (e.type === 'range') { const s = +e.step || 1, v = Math.max(+e.min, Math.min(+e.max, +e.value + d * s)); if (v === +e.value) return; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }
    else { const n = e.options.length; e.selectedIndex = (e.selectedIndex + d + n) % n; }
    e.dispatchEvent(new Event('change', { bubbles: true }));
  };
  function menu(nowe, teraz, lewa, dt) {
    if (!aktywny) return; const o = okno(); if (!o) return; fokus(); const a = document.activeElement;
    const wolne = n => teraz.has(n) && !blok.has(n), k = wolne(12) || lewa[1] < -.55 ? 'g' : wolne(13) || lewa[1] > .55 ? 'd' : wolne(14) || lewa[0] < -.55 ? 'l' : wolne(15) || lewa[0] > .55 ? 'p' : '';
    kierT -= dt; if (k && (k !== kier || kierT <= 0)) { kierT = k !== kier ? .4 : .13; if ((k === 'l' || k === 'p') && (a.type === 'range' || a.tagName === 'SELECT')) zmien(a, k === 'l' ? -1 : 1); else idz(o, k); } kier = k;
    if (nowe.includes(0)) { if (a.tagName === 'SELECT') zmien(a, 1); else if (a.type !== 'range') a.click(); }
    else if (nowe.includes(1)) { if (o.id === 'atlas') el('atlasZ').click(); else if (o.id === 'menu') { if (!el('wroc').hidden) el('wroc').click(); } else if (o.id === 'padUst') zamknij(); else if (o.id === 'ustawienia') el('uGotowe').click(); else if (o.id === 'pauza') gra.wznow(); else if (o.id === 'koniec') el('domenu2').click(); }
    else if (nowe.includes(9) || nowe.includes(U.mapa.pauza)) { if (o.id === 'pauza') gra.wznow(); else if (o.id === 'menu') glowny(o).click(); }
  }

  // ---------- okno ustawień pada ----------
  function stan(t) {
    el('padStan').textContent = zakaz ? 'Ta strona nie wpuszcza pada do gry. Otwórz grę pod adresem dawidkubica.github.io/mini-troops.' : nr < 0 ? 'Nie widzę pada. Podłącz go i naciśnij na nim dowolny przycisk.' : { xbox: 'Pad podłączony.', ps: 'Podłączony pad PlayStation.', nintendo: 'Podłączony pad Nintendo.', inny: 'Podłączony nietypowy pad. Ustaw przyciski po swojemu.' }[rodzaj] + (rodzaj === 'inny' && !aktywny ? ' Jeśli to nie Twój pad, naciśnij przycisk na swoim.' : '');
    el('padLista').title = pady().map(p => p.id).join(', ');
    if (t !== undefined) el('padInfo').textContent = t; lista();
  }
  function lista() { for (const b of el('padLista').querySelectorAll('button')) { const k = b.dataset.a; b.textContent = lapie === k ? 'Naciśnij…' : nazwaP(U.mapa[k]); b.classList.toggle('lapie', lapie === k); b.setAttribute('aria-label', AKCJE[k][0] + ': ' + b.textContent); } }
  function pokaz() { el('padCzulosc').value = U.czulosc; el('padCzuloscW').textContent = U.czulosc; for (const k of ['odwroc', 'zamien', 'autobieg', 'pomoc', 'wibracje']) el('pad_' + k).checked = U[k]; stan('Wybierz czynność, a potem naciśnij przycisk na padzie.'); }
  function lap(k) { if (nr < 0) { stan('Najpierw podłącz pada.'); return; } if (lapie === k) { koniecLapania('Nic nie zmieniono.'); return; } lapie = k; lapieT = 6; for (const n of wcis) blok.add(n); stan(`${AKCJE[k][0]}: naciśnij wybrany przycisk na padzie.`); }
  function koniecLapania(t) { lapie = null; for (const n of wcis) blok.add(n); stan(t); podpisy(); }
  function przypisz(k, n) {
    const stary = U.mapa[k], inna = Object.keys(AKCJE).find(q => q !== k && U.mapa[q] === n); U.mapa[k] = n; if (inna) U.mapa[inna] = stary; zapisz();
    koniecLapania(`${AKCJE[k][0]}: ${nazwaP(n)}.` + (inna ? ` ${AKCJE[inna][0]} ma teraz ${nazwaP(stary)}.` : ''));
  }
  const otworz = e => { wroc = e.currentTarget; pokaz(); el('padUst').hidden = false; el('padGotowe').focus(); };
  const zamknij = () => { lapie = null; el('padUst').hidden = true; if (wroc) wroc.focus(); };

  function start(g) {
    gra = g;
    el('padLista').innerHTML = Object.entries(AKCJE).map(([k, a]) => `<div><span>${a[0]}</span><button class="lite" type="button" data-a="${k}"></button></div>`).join('');
    el('padLista').onclick = e => { const b = e.target.closest('button'); if (b) lap(b.dataset.a); };
    el('uPad').onclick = otworz; el('padGotowe').onclick = zamknij; el('padReset').onclick = () => { lapie = null; U.mapa = fabryczne(); zapisz(); podpisy(); stan('Przyciski są znowu takie jak na początku.'); };
    el('padCzulosc').oninput = e => { U.czulosc = +e.target.value; el('padCzuloscW').textContent = U.czulosc; zapisz(); };
    for (const k of ['odwroc', 'zamien', 'autobieg', 'pomoc', 'wibracje']) el('pad_' + k).onchange = e => { U[k] = e.target.checked; zapisz(); if (k === 'wibracje' && U[k]) drgaj(200, .5, .5); };
    addEventListener('keydown', e => { if (e.key === 'Escape' && !el('padUst').hidden) { e.stopImmediatePropagation(); if (lapie) koniecLapania('Nic nie zmieniono.'); else zamknij(); return; } ustawAktywny(false); }, true);
    addEventListener('mousemove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 4) ustawAktywny(false); }); for (const t of ['mousedown', 'touchstart']) addEventListener(t, () => ustawAktywny(false), { capture: true, passive: true });
    pokaz(); podpisy();
  }
  return api;
})();
