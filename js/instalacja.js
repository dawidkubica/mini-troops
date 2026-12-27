'use strict';
// Instalacja gry jako aplikacji i aktualizacje z GitHuba.
// Numer wersji wpisuje sam GitHub przy każdym wysłaniu zmian (.github/workflows/strona.yml).
(() => {
  const WERSJA = '__WERSJA__';
  const el = id => document.getElementById(id);
  const pudlo = el('apka'), instaluj = el('instaluj'), aktualizuj = el('aktualizuj');
  const pokaz = () => { pudlo.hidden = instaluj.hidden && aktualizuj.hidden; };
  if (/^\d/.test(WERSJA)) { el('wersja').textContent = 'Wersja ' + WERSJA; el('wersja').hidden = false; }

  // Na własnym komputerze (localhost) pliki mają się wczytywać zawsze świeże, więc bez pamięci podręcznej.
  const test = new URLSearchParams(location.search).has('pwa');
  const lokalnie = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!('serviceWorker' in navigator) || !/^http/.test(location.protocol)) return;
  if (!(test && lokalnie) && !location.hostname.endsWith('.github.io')) return;

  let zdarzenie = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); zdarzenie = e; instaluj.hidden = false; pokaz(); });
  addEventListener('appinstalled', () => { zdarzenie = null; instaluj.hidden = true; pokaz(); });
  instaluj.onclick = async () => {
    if (!zdarzenie) return;
    zdarzenie.prompt(); await zdarzenie.userChoice;
    zdarzenie = null; instaluj.hidden = true; pokaz();
  };

  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const gotowa = () => { if (reg.waiting && navigator.serviceWorker.controller) { aktualizuj.hidden = false; pokaz(); } };
    const pilnuj = sw => sw && sw.addEventListener('statechange', gotowa);
    gotowa(); pilnuj(reg.installing);
    reg.addEventListener('updatefound', () => pilnuj(reg.installing));
    let ostatnio = Date.now();
    const sprawdz = () => { if (Date.now() - ostatnio > 60e3) { ostatnio = Date.now(); reg.update().catch(() => {}); } };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sprawdz(); });
    setInterval(sprawdz, 15 * 60e3);
    aktualizuj.onclick = () => {
      aktualizuj.disabled = true; aktualizuj.textContent = 'Aktualizuję…';
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
      if (reg.waiting) reg.waiting.postMessage('aktualizuj'); else location.reload();
    };
  }).catch(e => console.warn('Instalacja niedostępna:', e));
})();
