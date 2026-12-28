'use strict';
// Light or dark. Loaded first, so the page never flashes the wrong colour.
const look = (() => {
  const night = matchMedia('(prefers-color-scheme: dark)');
  let pick = ''; try { pick = localStorage.getItem('journal look') || ''; } catch { /* private browsing */ }
  const show = () => {
    const dark = pick === 'dark' || (pick !== 'light' && night.matches);
    document.documentElement.dataset.look = dark ? 'dark' : 'light';
    document.querySelector('meta[name=theme-color]').content = dark ? '#000000' : '#ffffff';
  };
  night.addEventListener('change', show); show();
  return { get pick() { return pick; }, set(v) { pick = v; try { localStorage.setItem('journal look', v); } catch { /* private browsing */ } show(); } };
})();
