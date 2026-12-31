// Album motyli: wszystkie gatunki, złapane i te, których jeszcze brakuje. Do tego lista motyli w podmenu i zdobycze po meczu.
const Atlas = (() => {
  const el = id => document.getElementById(id), nazwaMapy = id => MAPY.find(m => m.id === id).name, R = Object.keys(RZADKOSCI);
  const razy = n => n === 1 ? 'raz' : n + ' razy', gat = n => n === 1 ? 'gatunek' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'gatunki' : 'gatunków';
  let wybrany = null, wroc = null;

  // mały guzik z obrazkiem; nieznany gatunek to szary cień
  function karta(m, klasa = '') {
    const b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('span'), ma = Album.ma(m.id); b.type = 'button'; b.className = 'mot ' + klasa + (ma ? '' : ' brak'); b.dataset.id = m.id; b.style.setProperty('--r', RZADKOSCI[m.rz].kolor); c.width = 180; c.height = 98; Skrzydla.portret(c, m.id, !ma); n.textContent = m.nazwa; b.append(c, n); b.title = m.nazwa; b.setAttribute('aria-label', `${m.nazwa}, ${RZADKOSCI[m.rz].nazwa.toLowerCase()}, ${ma ? 'złapany' : 'jeszcze niezłapany'}`); return b;
  }
  function licz() { for (const e of document.querySelectorAll('.ileM')) e.textContent = `${Album.ile} z ${MOTYLE.length}`; }

  // ---------- podmenu ----------
  function menu() {
    licz(); if (Tryb.id !== 'motyle') return; const L = motyleMapy(cur.id), W = L.filter(m => m.mapa).sort((a, b) => R.indexOf(b.rz) - R.indexOf(a.rz)), O = L.filter(m => !m.mapa);
    MAPY.forEach((m, i) => { const K = motyleMapy(m.id); el('mapyM').children[i].querySelector('small').textContent = `Masz ${K.filter(q => Album.ma(q.id)).length} z ${K.length}`; });
    el('latajaT').textContent = `${nazwaMapy(cur.id)}: tylko tutaj ${W.length} ${gat(W.length)}, na każdej mapie ${O.length}. Szare jeszcze czekają na złapanie.`; el('latajaL').replaceChildren(...W.map(m => karta(m, 'tylko')), ...O.map(m => karta(m)));
  }

  // ---------- album ----------
  function lista() {
    const f = document.querySelector('[name=atlasF]:checked').value, n = Album.ile, z = MOTYLE.length - n; el('atlasP').textContent = `Złapane gatunki: ${n} z ${MOTYLE.length}. ` + (z ? `Do znalezienia: ${z}.` : 'Masz wszystkie!'); el('atlasPas').style.width = n / MOTYLE.length * 100 + '%';
    const G = []; for (const r of R) { const L = MOTYLE.filter(m => m.rz === r), K = L.filter(m => !f || (f === 'mam') === Album.ma(m.id)); if (!K.length) continue; const h = document.createElement('h3'), d = document.createElement('div'); h.textContent = `${RZADKOSCI[r].mnoga}: ${L.filter(m => Album.ma(m.id)).length} z ${L.length}`; h.style.setProperty('--r', RZADKOSCI[r].kolor); d.append(...K.map(m => karta(m))); G.push(h, d); }
    if (!G.length) { const p = document.createElement('p'); p.textContent = f === 'mam' ? 'Album jest jeszcze pusty. Rusz na wyprawę i złap pierwszego motyla!' : 'Niczego już nie brakuje. Album jest pełny!'; G.push(p); } el('atlasL').replaceChildren(...G); zaznacz();
  }
  const zaznacz = () => { for (const b of el('atlasL').querySelectorAll('.mot')) b.setAttribute('aria-pressed', b.dataset.id === wybrany); };
  function pokaz(id) {
    if (wybrany === id && el('atlasO').childElementCount) return; wybrany = id; const m = motyl(id), q = Album.d[id], A = el('atlasO'), T = (t, x, k) => { const e = document.createElement(t); e.textContent = x; if (k) e.className = k; return e; }, c = document.createElement('canvas'); c.width = 520; c.height = 280; Skrzydla.portret(c, id, !q); c.style.setProperty('--s', (.5 + Math.min(1, m.mm / 200) * .5).toFixed(2));
    const dl = document.createElement('dl'), w = (a, b) => dl.append(T('dt', a), T('dd', b)); w('W grze', m.mapa ? 'Tylko mapa ' + nazwaMapy(m.mapa) : 'Każda mapa');
    if (q) { w('Gdzie żyje', m.gdzie); w('Jak długo żyje', m.zycie); w('Rozpiętość skrzydeł', 'Do około ' + String(m.mm / 10).replace('.', ',') + ' cm'); w('W twoim albumie', 'Złapany ' + razy(q.n) + (q.kiedy ? ', pierwszy raz ' + new Date(q.kiedy).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) : '')); }
    const r = T('span', RZADKOSCI[m.rz].nazwa, 'rz'); r.style.setProperty('--r', RZADKOSCI[m.rz].kolor); A.replaceChildren(c, r, T('h3', m.nazwa), T('i', m.lac), T('p', q ? m.opis : 'Tego motyla jeszcze nie masz. Złap go, a poznasz jego opis.'), dl); zaznacz();
  }
  function otworz(id) {
    wroc = document.activeElement; document.querySelector('[name=atlasF][value=""]').checked = true; const w = typeof id === 'string' ? id : (Object.entries(Album.d).sort((a, b) => b[1].kiedy - a[1].kiedy)[0] || ['pawik'])[0]; wybrany = null; lista(); pokaz(w); el('atlas').hidden = false; el('atlasS').scrollTop = 0; el('atlasZ').focus({ preventScroll: true });
    const b = el('atlasL').querySelector(`[data-id=${w}]`); if (b && typeof id === 'string') b.scrollIntoView({ block: 'nearest' });
  }
  function zamknij() { el('atlas').hidden = true; if (wroc && wroc.isConnected) wroc.focus({ preventScroll: true }); }

  // ---------- zdobycze gracza po meczu ----------
  function lup(gdzie, L, nowe) {
    licz(); const p = document.createElement('p'), d = document.createElement('div'), n = new Set(L); p.textContent = L.length ? `Twoje motyle: ${L.length}, w tym ${n.size} ${gat(n.size)}.` + (nowe.size ? ` Nowe w albumie: ${nowe.size}!` : '') + ' Teraz wszystkie wracają na wolność.' : 'Tym razem słoik czeka na twojego pierwszego motyla. Podejdź do niego powoli i machnij siatką.';
    d.append(...[...n].map(motyl).sort((a, b) => nowe.has(b.id) - nowe.has(a.id) || R.indexOf(b.rz) - R.indexOf(a.rz)).map(m => { const b = karta(m, nowe.has(m.id) ? 'nowy' : ''), k = L.filter(i => i === m.id).length; if (k > 1) b.lastChild.textContent += ' ×' + k; if (nowe.has(m.id)) { const e = document.createElement('em'); e.textContent = 'Nowy'; b.append(e); } return b; })); gdzie.replaceChildren(p, d);
  }

  function start() {
    el('albumM').onclick = el('albumK').onclick = () => otworz(); el('atlasZ').onclick = zamknij; el('atlasF').onchange = lista;
    const wyb = e => { const b = e.target.closest('.mot'); if (b) pokaz(b.dataset.id); }; el('atlasL').onclick = e => { wyb(e); if (e.target.closest('.mot') && matchMedia('(max-width:700px)').matches) el('atlasS').scrollTop = 0; }; el('atlasL').addEventListener('focusin', wyb);
    for (const id of ['latajaL', 'lup']) el(id).onclick = e => { const b = e.target.closest('.mot'); if (b) otworz(b.dataset.id); };
    addEventListener('keydown', e => { if (e.key === 'Escape' && !el('atlas').hidden) { e.stopImmediatePropagation(); zamknij(); } }, true); licz();
  }
  return { start, menu, lup, otworz, zamknij };
})();
