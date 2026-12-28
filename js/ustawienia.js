// Okno ustawień: jakość grafiki, głośność muzyki i efektów.
const Ustawienia = (() => {
  const el = id => document.getElementById(id), KLUCZ = 'mini-troops-dzwiek', NAZWY = { niska: 'Niska', srednia: 'Średnia', wysoka: 'Wysoka', ultra: 'Ultra' };
  const OPIS = { niska: 'Najszybsza. Dobra na starszy komputer albo telefon.', srednia: 'Faktury, poświata i rzadka trawa.', wysoka: 'Pełny wygląd gry. Wymaga osobnej karty graficznej albo nowszego komputera.', ultra: 'Najgęstsza trawa i najdokładniejsze cienie. Dla mocnych kart graficznych.', wlasne: 'Własne ustawienia.' };
  let wroc = null;
  function pokaz() {
    const u = Graf.U, q = Graf.q; for (const r of document.querySelectorAll('[name=jakosc]')) r.checked = r.value === u.poziom;
    el('uOpis').textContent = u.poziom === 'auto' ? `Gra sama dobiera jakość. Teraz: ${NAZWY[Graf.autoP]}.` : OPIS[u.poziom];
    el('uOstrosc').value = u.ostrosc; el('uOstroscW').textContent = u.ostrosc + '%'; el('uCienie').value = q.cienie; el('uTrawa').value = q.trawa; el('uAo').value = q.ao; el('uDetal').checked = !!q.detal; el('uBlask').checked = !!q.blask; el('uFps').checked = u.fps; el('uPbr').checked = !!q.pbr; el('uNiebo').checked = !!q.niebo; el('uAces').checked = !!q.aces; el('uOdbicia').value = q.odbicia; el('uSmugi').value = q.smugi; el('uRuch').checked = u.ruch; el('fps').hidden = !u.fps;
    el('uNapr').value = Siec.pomoc; el('uMuzyka').value = Math.round(Muz.glos * 100); el('uMuzykaW').textContent = Math.round(Muz.glos * 100) + '%'; el('uEfekty').value = Math.round(Snd.glos * 100); el('uEfektyW').textContent = Math.round(Snd.glos * 100) + '%';
  }
  const zapisz = () => { try { localStorage.setItem(KLUCZ, JSON.stringify({ muzyka: Muz.glos, efekty: Snd.glos, napr: Siec.pomoc })); } catch (e) {} };
  const otworz = e => { wroc = e.currentTarget; pokaz(); el('ustawienia').hidden = false; el('uGotowe').focus(); };
  const zamknij = () => { el('ustawienia').hidden = true; if (wroc) wroc.focus(); };
  return {
    start(gra) {
      try { const o = JSON.parse(localStorage.getItem(KLUCZ) || '{}'); if (o.muzyka >= 0 && o.muzyka <= 1) Muz.setGlos(o.muzyka); if (o.efekty >= 0 && o.efekty <= 1) Snd.setGlos(o.efekty); if (o.napr in NAPROWADZANIE && o.napr !== 'poziom') Siec.pomoc = o.napr; } catch (e) {}
      Graf.zmiana = pokaz; el('ustMenu').onclick = el('ustPauza').onclick = otworz; el('uGotowe').onclick = zamknij;
      addEventListener('keydown', e => { if (e.key === 'Escape' && !el('ustawienia').hidden) { e.stopPropagation(); zamknij(); } }, true);
      el('uPoziom').onchange = e => Graf.ustaw('poziom', e.target.value); el('uOstrosc').onchange = e => Graf.ustaw('ostrosc', +e.target.value); el('uOstrosc').oninput = e => { el('uOstroscW').textContent = e.target.value + '%'; };
      for (const [id, k] of [['uCienie', 'cienie'], ['uTrawa', 'trawa'], ['uAo', 'ao'], ['uOdbicia', 'odbicia'], ['uSmugi', 'smugi']]) el(id).onchange = e => Graf.ustaw(k, +e.target.value);
      for (const [id, k] of [['uDetal', 'detal'], ['uBlask', 'blask'], ['uPbr', 'pbr'], ['uNiebo', 'niebo'], ['uAces', 'aces']]) el(id).onchange = e => Graf.ustaw(k, e.target.checked ? 1 : 0); el('uFps').onchange = e => Graf.ustaw('fps', e.target.checked); el('uRuch').onchange = e => Graf.ustaw('ruch', e.target.checked);
      const glos = (id, f) => { el(id).oninput = e => { if (Snd.muted) gra.wycisz(); Snd.init(); f(e.target.value / 100); zapisz(); el(id + 'W').textContent = e.target.value + '%'; }; }; glos('uMuzyka', v => Muz.setGlos(v)); glos('uEfekty', v => Snd.setGlos(v)); el('uEfekty').onchange = () => Snd.hit(null, true);
      el('uNapr').onchange = e => { Siec.pomoc = e.target.value; zapisz(); }; pokaz();
    },
  };
})();
