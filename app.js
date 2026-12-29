'use strict';
// Family journal. Everything typed by people is added as text, never as markup.
const $ = (s) => document.querySelector(s);
const page = $('#page'), over = $('#over'), sheet = $('#sheet');
const NAME = 'Family Affair';
const PIECE = 5 * 1024 * 1024, MAX_FILE = 600 * 1024 * 1024;

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'disabled' || k === 'multiple') e[k] = v;
    else if (k === 'style') Object.assign(e.style, v);
    else e.setAttribute(k, v === true && !k.startsWith('aria') ? '' : v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false));
  return e;
}
const ICON = {
  book: 'M5.500 4.500h13a1.500 1.500 0 0 1 1.500 1.500v12a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18V6a1.500 1.500 0 0 1 1.500-1.500zM4.300 16.500l4.700-4.700 4 4 2.500-2.500 4.300 4.200M15 9h.01',
  map: 'M12 20.500s6.500-5.800 6.500-11a6.500 6.500 0 0 0-13 0c0 5.200 6.500 11 6.500 11zM9.700 9.500a2.300 2.300 0 1 0 4.600 0a2.300 2.300 0 1 0-4.600 0',
  plus: 'M12 5.500v13M5.500 12h13', x: 'M6.500 6.500l11 11M17.500 6.500l-11 11', back: 'M14.500 5.500L8 12l6.500 6.500', next: 'M9.500 5.500L16 12l-6.500 6.500',
  talk: 'M12 4.500a7.500 7.500 0 0 1 0 15c-1.200 0-2.400-.3-3.400-.8L4.500 19.500l.9-3.900A7.500 7.500 0 0 1 12 4.500z',
  bin: 'M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10.300 11v4.500M13.700 11v4.500',
  invite: 'M6.500 8.200a3.300 3.300 0 1 0 6.600 0a3.300 3.300 0 1 0-6.600 0M3.500 19.500c0-3.400 2.800-5.600 6.300-5.600s6.300 2.200 6.300 5.600M18.500 8.500v5M16 11h5',
  home: 'M4 10.800L12 4l8 6.800V19a1 1 0 0 1-1 1h-4.500v-5.500h-5V20H5a1 1 0 0 1-1-1z',
  add: 'M7.500 3.800h9a3.700 3.700 0 0 1 3.700 3.700v9a3.700 3.700 0 0 1-3.700 3.700h-9a3.700 3.700 0 0 1-3.700-3.700v-9a3.700 3.700 0 0 1 3.700-3.700zM12 8.200v7.600M8.200 12h7.600',
  grid: 'M4 4h16v16H4zM4 9.330h16M4 14.660h16M9.330 4v16M14.660 4v16',
  moon: 'M20 14.300A8.300 8.300 0 0 1 9.700 4a8.300 8.300 0 1 0 10.300 10.300z', tick: 'M5 12.500l4.500 4.500L19 7.500',
  camera: 'M4.500 7.500h3L9 5h6l1.500 2.500h3A1.500 1.500 0 0 1 21 9v8.500a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500V9a1.500 1.500 0 0 1 1.500-1.500zM8.700 13a3.300 3.300 0 1 0 6.600 0a3.300 3.300 0 1 0-6.600 0',
  dots: 'M5.500 12h.01M12 12h.01M18.500 12h.01', stack: 'M8.500 4H18a2 2 0 0 1 2 2v9.500M4 8.500h10.500a1 1 0 0 1 1 1V20H5a1 1 0 0 1-1-1z', pause: 'M8.500 5.500v13M15.500 5.500v13',
  grow: 'M14 4.500h5.500V10M10 19.500H4.500V14M19.500 4.500l-6 6M4.500 19.500l6-6', again: 'M5.500 12a6.500 6.500 0 1 0 2-4.700M7 3.800v3.800h3.800',
  share: 'M12 15V3.800M8 7.500l4-4 4 4M8 10.500H6v9.500h12v-9.500h-2',
  heart: 'M12 19.800l-7.200-7.100a4.600 4.600 0 0 1 6.500-6.500l.7.700.7-.7a4.600 4.600 0 0 1 6.500 6.500z', play: 'M8 5.200v13.600L19 12z'
};
function icon(name, size = 24, fill = 'none', stroke = 'currentColor') {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill, stroke, 'stroke-width': name === 'dots' ? 3 : 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'fill-rule': 'evenodd', 'aria-hidden': true })) s.setAttribute(k, v);
  p.setAttribute('d', ICON[name]); s.append(p); return s;
}

// ---- Remembered on this phone
const mem = {};
const keep = {
  get(k) { try { return localStorage.getItem('journal ' + k) ?? mem[k] ?? ''; } catch { return mem[k] ?? ''; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('journal ' + k, v); } catch { /* private browsing */ } }
};
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

// ---- Talking to the journal
const WHY = {
  link: 'This link no longer works. Ask your family for the new one.', 'not-allowed': 'Your link can look and comment, but not change this.', busy: 'Someone else is adding right now. Try again.',
  gone: 'This post has been removed.', type: 'Only photos and videos can be added.', size: 'That file is too big. Videos can be up to 600 MB.', 'drive-full': 'The Google Drive is full. Free up some space, then try again.',
  login: 'You’ve been logged out. Log in again to carry on.', match: 'That name and PIN don’t match. Check both, then try again.', locked: 'Too many wrong PINs. Wait 15 minutes, then try again.',
  taken: 'Someone already uses that name. Add an initial or surname, or log in if it’s you.', name: 'Enter your name.', pin: 'Your PIN needs 6 digits.', 'pin-easy': 'That PIN is easy to guess. Choose a different one.', 'pin-old': 'Your current PIN isn’t right.', 'no-person': 'That person is no longer in the journal.', crowded: 'The journal has as many people as it can hold.',
  offline: 'No connection. Check your signal, then try again.', full: 'This post has all the comments it can hold.'
};
class Problem extends Error { constructor(code) { super(code); this.code = code; } }
const why = (e) => WHY[e && e.code] || 'That didn’t go through. Try again.';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// The link key only lets someone join. After that a phone holds its own login token.
let key = '', token = '';
const me = () => data.me;
async function ask(what, more = {}, tries = 4) {
  for (let n = 1; ; n++) {
    let out = null;
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 120000);
    try {
      const r = await fetch(window.JOURNAL_API, { method: 'POST', body: JSON.stringify({ k: token || key, do: what, ...more }), signal: stop.signal });
      out = await r.json();
    } catch { out = null; } finally { clearTimeout(t); }
    if (out && !out.error) return out;
    if (out && out.error === 'login' && token) { forget(); loginScreen(WHY.login); throw new Problem('login'); }
    const again = !out || out.error === 'busy' || out.error === 'drive';
    if (!again || n >= tries) throw new Problem(out ? out.error : 'offline');
    await wait(900 * n * n);
  }
}

// ---- Dates (kept as the local time at the place, no time zones)
const D = (s) => new Date(s.slice(0, 10) + 'T12:00:00');
const fmt = (s, o) => new Intl.DateTimeFormat('en-GB', o).format(D(s));
const iso = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const stamp = (d) => iso(d) + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const longDay = (s) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
const count = (n, one) => n + ' ' + one + (n === 1 ? '' : 's');
const clock = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

// ---- State
let data = null, view = { v: 'journal' }, pin = '', add = null, say = '';
const role = () => data && data.role;
function days() {
  const set = new Set(data.moments.map((m) => m.taken.slice(0, 10)));
  for (let d = D(data.trip.start), n = 0; iso(d) <= data.trip.end && n < 60; d.setDate(d.getDate() + 1), n++) set.add(iso(d));
  return [...set].sort();
}
const live = (id) => data.moments.find((m) => m.id === id);
const ofDay = (d) => data.moments.filter((m) => m.taken.startsWith(d));
function dayName(d) {
  const md = d.slice(5);
  return md === '12-31' ? 'New Year’s Eve' : md === '01-01' ? 'New Year’s Day' : fmt(d, { weekday: 'long' });
}


// ---- Pictures: fetched a few at a time, then kept on the phone
const pics = new Map(), waiting = new Map(), missing = new Set();
let store = null, busyPics = 0, picTimer = 0;
const storeReady = (async () => { try { store = await caches.open('journal-pictures'); } catch { /* not available */ } })();
const picUrl = (id) => new URL('picture/' + encodeURIComponent(id), location.origin + location.pathname).href;
function gotPic(id, blob, save) {
  if (!pics.has(id)) pics.set(id, URL.createObjectURL(blob));
  (waiting.get(id) || []).forEach((i) => { i.src = pics.get(id); i.style.opacity = ''; });
  waiting.delete(id);
  if (save && store) store.put(picUrl(id), new Response(blob)).catch(() => {});
}
const near = new IntersectionObserver((list) => list.forEach((x) => { if (x.isIntersecting) { near.unobserve(x.target); wantPic(x.target); } }), { rootMargin: '900px' });
function retryPics() { missing.clear(); document.querySelectorAll('img[data-id]:not([src])').forEach((i) => { near.unobserve(i); near.observe(i); }); }
// Photos keep their own shape, within reason. It is remembered so posts don't jump about.
const shapes = new Map((() => { try { return JSON.parse(keep.get('shapes')) || []; } catch { return []; } })());
function photo(item, alt, onshape) {
  const i = h('img', { alt, 'data-id': item.id });
  if (onshape) { if (shapes.has(item.id)) onshape(shapes.get(item.id)); i.addEventListener('load', () => { const r = +Math.min(1.91, Math.max(3 / 4, i.naturalWidth / i.naturalHeight)).toFixed(3); if (shapes.get(item.id) !== r) { shapes.set(item.id, r); keep.set('shapes', JSON.stringify([...shapes].slice(-400))); onshape(r); } }); }
  if (pics.has(item.id)) i.src = pics.get(item.id); else { i.style.opacity = 0; near.observe(i); }
  return i;
}
async function wantPic(i) {
  const id = i.dataset.id;
  if (pics.has(id)) { i.src = pics.get(id); i.style.opacity = ''; return; }
  const fresh = !waiting.has(id);
  waiting.set(id, [...(waiting.get(id) || []), i]);
  if (!fresh) return;
  await storeReady;
  const hit = store && await store.match(picUrl(id)).catch(() => null);
  if (hit) return gotPic(id, await hit.blob());
  clearTimeout(picTimer); picTimer = setTimeout(fetchPics, 40);
}
const asked = new Set();
async function fetchPics() {
  if (busyPics >= 3) return;
  const ids = [...waiting.keys()].filter((id) => !asked.has(id) && !missing.has(id) && !pics.has(id)).slice(0, 4);
  if (!ids.length) return;
  ids.forEach((id) => asked.add(id)); busyPics++; fetchPics();
  try {
    const out = await ask('pics', { ids });
    for (const id of ids) if (out.pics[id]) gotPic(id, blobOf(out.pics[id]), true); else { missing.add(id); waiting.delete(id); }
  } catch { ids.forEach((id) => { missing.add(id); waiting.delete(id); }); }
  ids.forEach((id) => asked.delete(id)); busyPics--; fetchPics();
}
function blobOf(b64) { const s = atob(b64), a = new Uint8Array(s.length); for (let n = 0; n < s.length; n++) a[n] = s.charCodeAt(n); return new Blob([a], { type: 'image/jpeg' }); }

// ---- Small parts
let toastTimer = 0;
function toast(t) { $('#toast').textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 4500); }
const when = (m) => fmt(m.taken, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '') + ', ' + m.taken.slice(11);
const altFor = (m) => (m.items[0].kind === 'video' ? 'Video' : 'Photo') + ' by ' + m.by + (m.place ? ' at ' + m.place : '');
const span = (trip = data.trip) => [trip.start, trip.end].map((d) => fmt(d, { day: 'numeric', month: 'long' })).join(' to ');
const TINTS = ['#B3415C', '#8A4FA3', '#5B5BC4', '#2F6DB5', '#1F7A7A', '#3B7A46', '#8A6414', '#A8502A'];
function face(name, size = 32) {
  const n = name.trim(), tint = TINTS[([...n.toLowerCase()].reduce((a, c) => (Math.imul(a, 31) + c.codePointAt(0)) >>> 0, 14) >>> 4) % TINTS.length];
  return h('span', { class: 'face', 'aria-hidden': 'true', style: { background: tint, width: size + 'px', height: size + 'px', fontSize: size * 0.44 + 'px' } }, ([...n][0] || '?').toUpperCase());
}
function heart(m) {
  return h('button', { class: 'act', type: 'button', 'data-f': 'heart', 'aria-pressed': String(m.loved), 'aria-label': (m.loved ? 'Remove heart, ' : 'Send a heart, ') + m.hearts + ' so far', onclick: () => love(m.id) }, icon('heart', 26, m.loved ? 'currentColor' : 'none'), m.hearts ? h('span', {}, String(m.hearts)) : null);
}
async function love(id) {
  const m = live(id); if (!m) return;
  const on = !m.loved; m.loved = on; m.hearts += on ? 1 : -1; draw();
  try { take(await ask('heart', { moment: id, on })); } catch (e) { const n = live(id); if (n && n.loved === on) { n.loved = !on; n.hearts += on ? -1 : 1; draw(); } toast(why(e)); }
}
// Replace a small part of the screen without losing the keyboard's place.
function swap(old, fresh) {
  const f = old.contains(document.activeElement) && document.activeElement.dataset.f;
  old.replaceWith(fresh); if (f) fresh.querySelector('[data-f="' + f + '"]')?.focus({ preventScroll: true });
}
const addScreen = () => { add = add || newAdd(); if (view.v !== 'add') go({ v: 'add' }); };
const openAdd = () => { if (handheld() && !(add && add.files.length)) sourceSheet(); else addScreen(); };
function bar() {
  const tab = (v, i, t) => h('button', { class: 'tab', type: 'button', title: t, 'aria-current': under === v ? 'page' : null, onclick: () => { if (view.v !== v) go({ v }); else scrollTo({ top: 0, behavior: 'smooth' }); } }, icon(i, 27, under === v && i !== 'grid' ? 'currentColor' : 'none'), h('span', {}, t));
  return h('nav', { class: 'bar', 'aria-label': 'Main' }, h('p', { class: 'brand' }, NAME), tab('journal', 'home', 'Home'), tab('map', 'map', 'Map'),
    role() === 'trip' && h('button', { class: 'tab', type: 'button', title: 'New post', onclick: openAdd }, icon('add', 27), h('span', {}, 'New post')), tab('album', 'grid', 'Album'),
    // A fifth button keeps New post exactly in the middle.
    role() === 'trip' && h('button', { class: 'tab', type: 'button', title: 'You', 'aria-current': under === 'person' && person === me().name ? 'page' : null, onclick: () => openPerson(me().name) }, face(me().name, 28), h('span', {}, 'You')));
}

// ---- Moving around (the phone's back button works)
let under = 'journal', scrolls = {}, cameFrom = null, person = '', only = '';
const PAGES = { journal: journalPage, map: mapPage, album: albumPage, person: personPage };
const openPerson = (name) => { if (view.v === 'person' && person === name) return scrollTo({ top: 0, behavior: 'smooth' }); delete scrolls['person ' + name]; go({ v: 'person', name }); };
function go(v) { if (PAGES[view.v]) cameFrom = document.activeElement; history.pushState(v, ''); view = v; draw(true); }
addEventListener('popstate', (e) => {
  if (view.v === 'add' && add && add.sending) { history.pushState(view, ''); return toast('Still sending. Keep this open.'); }
  view = e.state && e.state.v ? e.state : { v: 'journal' }; say = ''; closeSheet(); if (data) draw(true);
});
function draw(moved) {
  if (!data) return;
  if (moved) stopVideo();
  if (view.v === 'person') person = view.name;
  const base = PAGES[view.v] ? view.v : under, spot = base === 'person' ? 'person ' + person : base, had = page.firstChild && page.firstChild.dataset && (page.firstChild.dataset.spot || page.firstChild.dataset.base);
  if (had !== spot) {
    if (had) scrolls[had] = scrollY;
    under = base; page.replaceChildren(PAGES[base](), bar()); if (base === 'journal') syncFeed(); scrollTo(0, scrolls[spot] || 0);
  } else if (base === 'journal') syncFeed();
  else if (!moved) {
    const y = scrollY, x = $('.names')?.scrollLeft || 0, f = page.contains(document.activeElement) && document.activeElement.dataset.f;
    page.replaceChildren(PAGES[base](), bar()); scrollTo(0, y); if ($('.names')) $('.names').scrollLeft = x;
    if (f) [...page.querySelectorAll('[data-f]')].find((e) => e.dataset.f === f)?.focus({ preventScroll: true });
  }
  const covered = !PAGES[view.v];
  document.body.classList.toggle('locked', covered); page.inert = covered;
  if (view.v === 'moment') postPage(moved);
  else if (view.v === 'story') storyPage(moved);
  else if (view.v === 'add') addPage();
  else { over.replaceChildren(); if (moved && cameFrom && cameFrom.isConnected) cameFrom.focus({ preventScroll: true }); }
}

// ---- Home: the days along the top, then every post, newest first
function journalPage() {
  return h('main', { 'data-base': 'journal' },
    h('header', { class: 'head' }, h('h1', {}, NAME), h('button', { class: 'icon', type: 'button', 'aria-label': 'Light or dark mode', onclick: lookSheet }, icon('moon', 25)), role() === 'trip' && h('button', { class: 'icon', type: 'button', 'aria-label': 'Invite family', onclick: inviteSheet }, icon('invite', 26)), role() !== 'trip' && h('button', { class: 'icon', type: 'button', 'aria-label': 'Your account', onclick: accountSheet }, face(me().name, 28))),
    h('div', { class: 'column' }, h('div', { class: 'stories', id: 'stories' }), h('div', { id: 'install' }, installCard()), h('div', { id: 'feed' })));
}
function stories() {
  return h('div', { class: 'stories', id: 'stories', role: 'group', 'aria-label': 'Days' }, days().map((d) => {
    const l = ofDay(d), last = l[l.length - 1], fresh = last && keep.get('seen ' + d) !== last.id;
    return h('button', { class: 'story' + (fresh ? ' fresh' : ''), type: 'button', 'data-f': d, 'aria-label': longDay(d) + ', ' + (last ? count(l.length, 'post') + (fresh ? ', new' : '') : 'nothing yet'),
      onclick: () => last ? go({ v: 'story', day: d }) : toast('Nothing from ' + dayName(d) + ' yet') },
      h('span', { class: 'ring' }, last ? photo(last.items[0], '') : h('b', {}, fmt(d, { day: 'numeric' }))), h('span', {}, fmt(d, { weekday: 'short', day: 'numeric' }).replace(',', '')));
  }));
}
// Only what changed is redrawn, so a playing video or a half-swiped post is left alone.
function syncFeed() {
  const feed = $('#feed'), list = [...data.moments].reverse(), ids = new Set(list.map((m) => m.id)), days = $('#stories');
  const mark = JSON.stringify([data.trip.start, data.trip.end, list.map((m) => [m.id, keep.get('seen ' + m.taken.slice(0, 10))])]);
  if (days.dataset.mark !== mark) { const x = days.scrollLeft, n = stories(); n.dataset.mark = mark; swap(days, n); n.scrollLeft = x; }
  [...feed.children].forEach((c) => { if (!ids.has(c.dataset.id)) c.remove(); });
  list.forEach((m, k) => {
    let a = [...feed.children].find((c) => c.dataset.id === m.id);
    if (!a) a = post(m);
    if (feed.children[k] !== a) feed.insertBefore(a, feed.children[k] || null);
    const sig = JSON.stringify([m.loved, m.hearts, m.comments, m.text, opened.has(m.id)]);
    if (a.dataset.sig !== sig) { a.dataset.sig = sig; swap(a.lastChild, below(m, a.dots)); }
  });
  if (!list.length) feed.append(h('div', { class: 'empty' }, h('span', { class: 'disc' }, icon('book', 34)), h('h2', {}, 'No posts yet'), h('p', { class: 'soft' }, role() === 'trip' ? 'Your photos and videos will appear here.' : 'New photos and videos will appear here as they are added.'),
    role() === 'trip' && h('button', { class: 'text', type: 'button', onclick: openAdd }, 'Share the first photo')));
}
const opened = new Set();
function post(m) {
  const r = reel(m), a = h('article', { class: 'post', id: 'm-' + m.id, 'data-id': m.id, 'aria-label': 'Post by ' + m.by }, who(m), r.box, h('div', {}));
  a.dots = r.dots; r.ready(0); return a;
}
// The name and picture lead to everything that person has posted.
const who = (m) => h('header', { class: 'who' }, h('button', { class: 'by', type: 'button', title: 'See all posts by ' + m.by, onclick: () => openPerson(m.by) }, face(m.by), h('span', {}, h('span', { class: 'when' }, h('b', {}, m.by), h('time', { datetime: m.taken }, when(m))), m.place && h('span', { class: 'at' }, m.place))),
  role() === 'trip' && h('button', { class: 'icon', type: 'button', 'aria-label': 'Options for this post by ' + m.by, onclick: () => optionSheet(m.id) }, icon('dots')));
const acts = (m, dots) => h('div', { class: 'acts' }, heart(m), h('button', { class: 'act', type: 'button', 'data-f': 'talk', 'aria-label': m.comments.length ? count(m.comments.length, 'comment') : 'Write a comment', onclick: () => view.v === 'moment' ? $('.write input').focus() : go({ v: 'moment', id: m.id, talk: true }) }, icon('talk', 26), m.comments.length ? h('span', {}, String(m.comments.length)) : null), dots);
function below(m, dots) {
  const all = [...m.text], short = all.length > 140 && !opened.has(m.id), n = m.comments.length, talk = () => go({ v: 'moment', id: m.id, talk: true });
  return h('div', { class: 'below' }, acts(m, dots),
    m.text && h('p', { class: 'cap' }, h('b', {}, m.by), ' ', short ? all.slice(0, 110).join('').trimEnd() + '… ' : m.text, short && h('button', { class: 'more', type: 'button', onclick: () => { opened.add(m.id); draw(); } }, 'more')),
    n > 2 && h('button', { class: 'all', type: 'button', 'data-f': 'all', onclick: talk }, 'View all ' + n + ' comments'),
    m.comments.slice(-2).map((c) => h('p', { class: 'line' }, h('b', {}, c.name), ' ', c.text)));
}
// Photos side by side: swipe, or use the arrows with a mouse. Tap opens, two taps send a heart.
function reel(m, full) {
  const id = m.id, n = m.items.length, many = n > 1, box = h('div', { class: 'reel' });
  let timer = 0, last = 0;
  const tap = (k) => (e) => {
    if (!e.detail && !full) return go({ v: 'moment', id, at: k });
    if (e.timeStamp - last < 300) { clearTimeout(timer); last = 0; const pop = h('span', { class: 'burst' }, icon('heart', 96, 'currentColor', 'none')); pop.addEventListener('animationend', () => pop.remove()); box.append(pop); if (!live(id)?.loved) love(id); return; }
    last = e.timeStamp; if (!full) timer = setTimeout(() => { if (PAGES[view.v]) go({ v: 'moment', id, at: k }); }, 300);
  };
  const slide = (i, k) => {
    const img = photo(i, altFor(m) + (many ? ', ' + (k + 1) + ' of ' + n : ''), k ? null : (r) => { box.style.aspectRatio = r; });
    if (i.kind !== 'video') return full ? h('div', { class: 'slide', onclick: tap(k) }, img) : h('button', { class: 'slide', type: 'button', onclick: tap(k) }, img);
    const s = h('div', { class: 'slide' }, img, playButton(i, () => s, null, full ? null : () => go({ v: 'moment', id, at: k, play: true })), i.secs ? h('span', { class: 'secs' }, clock(i.secs)) : null); return s;
  };
  const slides = h('div', { class: 'slides', tabindex: many && full ? 0 : null }, m.items.map(slide)); box.append(slides);
  if (!many) return { box, ready() {} };
  const at = () => Math.round(slides.scrollLeft / (slides.clientWidth || 1)), turn = (by) => () => slides.scrollTo({ left: (at() + by) * slides.clientWidth, behavior: 'smooth' });
  const dots = n < 9 ? h('div', { class: 'dots', 'aria-hidden': 'true' }, m.items.map(() => h('i', {}))) : null, badge = h('span', { class: 'count' });
  const prev = h('button', { class: 'turn prev', type: 'button', 'aria-label': 'Previous', onclick: turn(-1) }, icon('back', 18)), next = h('button', { class: 'turn next', type: 'button', 'aria-label': 'Next', onclick: turn(1) }, icon('next', 18));
  let now = -1;
  const tell = (k) => {
    if (k === now) return; now = k; badge.textContent = k + 1 + '/' + n; prev.disabled = !k; next.disabled = k === n - 1;
    if (dots) [...dots.children].forEach((d, j) => d.classList.toggle('on', j === k));
    if (box.isConnected) ahead();
  };
  // Fetch the next photo before it is swiped to.
  const ahead = () => { const i = slides.children[now + 1]?.querySelector('img'); if (i && !i.hasAttribute('src')) { near.unobserve(i); wantPic(i); } };
  slides.children[0].querySelector('img').addEventListener('load', () => { if (now === 0) ahead(); });
  slides.addEventListener('scroll', () => tell(at()), { passive: true }); box.append(badge, prev, next);
  return { box, dots, ready(k) { if (k) slides.scrollLeft = k * slides.clientWidth; tell(k); } };
}
function playButton(i, spot, onplay, expand) {
  return h('button', { class: 'play', type: 'button', 'aria-label': 'Play video', onclick: () => {
    if (!i.plays) return toast('This video is safe in Google Drive, but can’t be played here.');
    if (onplay) onplay();
    playVideo(i, spot(), expand);
  } }, icon('play', 30, 'currentColor', 'none'));
}
// Google Drive streams the video, and its player can't be restyled, only placed.
// In the feed it is drawn taller than the picture, so its buttons fall outside the frame: tap stops, and the corner button opens the post.
// Elsewhere, and in browsers that may not start a video by themselves, its buttons stay, drawn small.
let stopVideo = () => {};
const selfStart = () => 'credentialless' in HTMLIFrameElement.prototype && navigator.userActivation?.hasBeenActive !== false;
// In a day's story (started is given) it has no buttons at all, and started tells the story when to run its bar.
function playVideo(i, place, expand, started) {
  stopVideo();
  const img = place.querySelector('img'), shape = img && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0;
  const bare = !!(expand || started) && shape > 0 && selfStart();
  // Without the phone's Google login, so Drive never detours to its sign-in page, which can't open inside the app.
  const frame = h('iframe', { credentialless: true, src: 'https://drive.google.com/file/d/' + encodeURIComponent(i.id) + '/preview?autoplay=1', allow: 'autoplay; fullscreen', allowfullscreen: true, title: 'Video', tabindex: bare ? -1 : null });
  const film = h('div', { class: 'film' }, frame, h('span', { class: 'spin' }),
    bare && expand && h('button', { class: 'tap', type: 'button', 'aria-label': 'Stop video', onclick: () => stopVideo() }),
    bare && expand && h('button', { class: 'icon grow', type: 'button', 'aria-label': 'Open with controls', onclick: expand }, icon('grow', 20)));
  const fit = () => {
    const w = place.clientWidth, t = place.clientHeight; if (!w || !t) return;
    const wide = !bare ? w : expand ? Math.max(w, t * shape) * 1.01 : Math.min(w, t * shape), tall = bare ? Math.max(wide / shape, t) + 240 : t, zoom = Math.max(1, 640 / wide);
    Object.assign(frame.style, { width: wide * zoom + 'px', height: tall * zoom + 'px', left: (w - wide) / 2 + 'px', top: (t - tall) / 2 + 'px', transform: 'scale(' + 1 / zoom + ')' });
  };
  const size = new ResizeObserver(fit), away = new IntersectionObserver((all) => { if (!all[all.length - 1].isIntersecting) stop(); }, { rootMargin: '-25% 0px' });
  let show = 0, end = 0;
  const stop = () => {
    clearTimeout(show); clearTimeout(end); size.disconnect(); away.disconnect(); stopVideo = () => {};
    const back = film.contains(document.activeElement); film.remove(); if (back) place.querySelector('.play')?.focus({ preventScroll: true });
  };
  frame.addEventListener('load', () => {
    show = setTimeout(() => film.classList.add('on'), 1600);
    if (started) end = setTimeout(started, 1200);
    // Drive doesn't say when a video starts or ends: the ring stays a little longer, and the end goes by the video's length.
    if (bare && expand && i.secs) end = setTimeout(() => film.append(h('button', { class: 'play', type: 'button', 'aria-label': 'Watch again', onclick: () => playVideo(i, place, expand) }, icon('again', 30))), (i.secs + 4) * 1000);
  }, { once: true });
  fit(); place.append(film); size.observe(place); if (bare && expand) away.observe(film); stopVideo = stop;
}

// ---- One post with its comments. From the comment button it opens as a sheet on phones.
function postPage(moved) {
  const m = live(view.id);
  if (!m) { over.replaceChildren(); view = { v: under }; history.replaceState(view, ''); document.body.classList.remove('locked'); page.inert = false; return toast(WHY.gone); }
  const line = (name, text, cut) => h('div', {}, face(name), h('div', { class: 'words' }, h('p', {}, h('b', {}, name), ' ', text), cut));
  const talk = () => h('div', { class: 'talk', id: 'talk' }, m.text && line(m.by, m.text), m.comments.map((c) => line(c.name, c.text, c.mine && h('button', { type: 'button', onclick: async () => { try { take(await ask('uncomment', { moment: m.id, id: c.id })); } catch (e) { toast(why(e)); } } }, 'Delete'))),
    !m.comments.length && h('p', { class: 'soft none' }, 'No comments yet. Write the first one.'));
  const open = over.querySelector('[data-id]');
  if (!moved && open && open.dataset.id === m.id) { swap(open.querySelector('.acts'), acts(m, open.dots)); swap($('#talk'), talk()); return; }
  const box = h('input', { type: 'text', 'aria-label': 'Write a comment', placeholder: 'Add a comment', maxlength: 600, enterkeyhint: 'send', value: say, oninput: (e) => { say = e.target.value; send.disabled = !say.trim(); } });
  const send = h('button', { class: 'text', type: 'submit', disabled: !say.trim() }, 'Post'), r = reel(m, true), leave = () => history.back();
  const card = h('div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': view.talk ? 'Comments' : 'Post', 'data-id': m.id, 'data-talk': view.talk, tabindex: -1 },
    h('div', { class: 'top' }, h('button', { class: 'icon', type: 'button', 'aria-label': 'Back', onclick: leave }, icon(view.talk ? 'x' : 'back')), h('h1', {}, view.talk ? 'Comments' : 'Post')),
    h('div', { class: 'scroll' }, who(m), r.box, acts(m, r.dots), talk()),
    h('form', { class: 'write', onsubmit: async (e) => {
      e.preventDefault(); const text = box.value.trim(); if (!text || box.readOnly) return;
      box.readOnly = send.disabled = true; const id = box.dataset.id = box.dataset.id || uid();
      try { const out = await ask('comment', { moment: m.id, id, text }); box.value = say = ''; delete box.dataset.id; take(out); const l = $('#talk'); if (l) l.lastChild.scrollIntoView({ block: 'nearest' }); } catch (err) { toast(why(err)); }
      box.readOnly = false; send.disabled = !box.value.trim();
    } }, face(me().name), box, send));
  card.dots = r.dots;
  over.replaceChildren(h('div', { class: 'veil', onclick: leave }), h('button', { class: 'icon shut', type: 'button', 'aria-label': 'Close', onclick: leave }, icon('x', 28)), card);
  r.ready(view.at || 0); card.focus({ preventScroll: true });
  if (view.play) { view = { ...view, play: false }; history.replaceState(view, ''); r.box.querySelectorAll('.slide')[view.at || 0]?.querySelector('.play')?.click(); }
}

// ---- A day as a story
let held = false;
function storyPage(moved) {
  const all = ofDay(view.day).flatMap((m) => m.items.map((i) => ({ id: m.id, i })));
  if (!all.length) { view = { v: under }; history.replaceState(view, ''); return draw(true); }
  if (!moved && $('.tale')) { const b = $('.tale .act'), m = live(b.dataset.id); if (m) swap(b, storyHeart(m)); return; }
  if (moved) { held = false; stopVideo(); }
  const k = Math.min(view.at || 0, all.length - 1), m = live(all[k].id), i = all[k].i;
  const jump = (v) => { view = v; history.replaceState(view, ''); storyPage(true); };
  const later = days().filter((d) => d > view.day && ofDay(d).length)[0], leave = () => { if (view.v === 'story') { view = { v: 'leaving' }; history.back(); } };
  const next = () => k + 1 < all.length ? jump({ ...view, at: k + 1 }) : later ? jump({ v: 'story', day: later }) : leave();
  const prev = () => { if (k) jump({ ...view, at: k - 1 }); };
  if (k === all.length - 1) keep.set('seen ' + view.day, m.id);
  const stop = (on) => { held = on; tale.classList.toggle('held', on); const n = h('button', { class: 'icon', type: 'button', 'data-f': 'pause', 'aria-label': on ? 'Carry on' : 'Pause', onclick: () => stop(!held) }, icon(on ? 'play' : 'pause', 22, on ? 'currentColor' : 'none')); swap(tale.querySelector('[data-f=pause]'), n); if (film) { if (on) { stopVideo(); tale.classList.remove('auto', 'run'); } else roll(); } };
  let t0 = 0;
  const zone = (cls, label, act) => h('button', { class: 'zone ' + cls, type: 'button', 'aria-label': label, onpointerdown: (e) => { t0 = e.timeStamp; tale.classList.add('press'); }, onpointerup: () => tale.classList.remove('press'), onpointercancel: () => tale.classList.remove('press'), onpointerleave: () => tale.classList.remove('press'), onclick: (e) => { if (e.detail && e.timeStamp - t0 > 350) return; act(); } });
  const img = photo(i, altFor(m)), pane = h('div', { class: 'pane' }, img), run = () => tale.classList.add('run');
  // Videos start by themselves and the bar follows their length. Pausing stops one, and carrying on starts it again.
  const film = i.kind === 'video' && i.plays && selfStart(), roll = () => { if (held || !tale.isConnected || !img.naturalWidth) return; tale.classList.add('auto'); playVideo(i, pane, null, i.secs ? run : () => {}); };
  const tale = h('div', { class: 'tale', role: 'dialog', 'aria-modal': 'true', 'aria-label': dayName(view.day), tabindex: -1 }, pane, zone('prev', 'Previous', prev), zone('next', 'Next', next),
    h('div', { class: 'parts', 'aria-hidden': 'true' }, all.map((x, j) => h('i', { class: j < k ? 'full' : j === k ? 'now' : '' }, h('b', { onanimationend: next })))),
    h('header', {}, h('button', { class: 'by', type: 'button', title: 'See all posts by ' + m.by, onclick: () => openPerson(m.by) }, face(m.by), h('span', {}, h('b', {}, m.by), h('span', {}, dayName(view.day) + ', ' + m.taken.slice(11)), m.place && h('span', { class: 'at' }, m.place))),
      h('button', { class: 'icon', type: 'button', 'data-f': 'pause', 'aria-label': 'Pause', onclick: () => stop(!held) }, icon('pause', 22)), h('button', { class: 'icon', type: 'button', 'aria-label': 'Close', onclick: leave }, icon('x', 28))),
    film ? h('button', { class: 'play', type: 'button', 'aria-label': 'Play video', onclick: () => stop(false) }, icon('play', 30, 'currentColor', 'none')) : i.kind === 'video' && playButton(i, () => pane, () => { stop(true); tale.classList.add('playing'); }),
    h('footer', {}, m.text ? h('p', {}, m.text) : h('span', {}), storyHeart(m), h('button', { class: 'act', type: 'button', 'aria-label': 'Comments', onclick: () => go({ v: 'moment', id: m.id, talk: true }) }, icon('talk', 28))));
  over.replaceChildren(tale); if (held) stop(true);
  if (film && i.secs) tale.querySelector('.now b').style.animationDuration = i.secs + 2 + 's';
  const begin = film ? roll : run; img.addEventListener('load', begin, { once: true }); if (img.complete && img.naturalWidth) { img.removeEventListener('load', begin); begin(); }
  const after = all[k + 1]; if (after && !pics.has(after.i.id)) wantPic(photo(after.i, ''));
  // Drive's player is slow to load the first time, so it is fetched while the item before is on screen.
  if (!film && after && after.i.plays && selfStart()) tale.append(h('iframe', { class: 'warm', credentialless: true, src: 'https://drive.google.com/file/d/' + encodeURIComponent(after.i.id) + '/preview', tabindex: -1, 'aria-hidden': 'true', title: '' }));
  tale.focus({ preventScroll: true });
}
function storyHeart(m) { const b = heart(m); b.dataset.id = m.id; b.querySelector('span')?.remove(); return b; }

// ---- Album: everything at a glance
const from = (name) => data.moments.filter((m) => m.by === name).reverse();
function stats(list) {
  const files = list.flatMap((m) => m.items), clips = files.filter((i) => i.kind === 'video').length, stat = (n, t) => h('p', {}, h('b', {}, String(n)), t);
  return h('div', { class: 'stats' }, stat(list.length, list.length === 1 ? 'post' : 'posts'), stat(files.length - clips, files.length - clips === 1 ? 'photo' : 'photos'), stat(clips, clips === 1 ? 'video' : 'videos'));
}
const tiles = (list) => h('div', { class: 'tiles' }, list.map((m) => h('button', { type: 'button', 'aria-label': 'Open ' + (m.text || altFor(m)), onclick: () => go({ v: 'moment', id: m.id }) }, photo(m.items[0], ''), (m.items.length > 1 || m.items[0].kind === 'video') && icon(m.items.length > 1 ? 'stack' : 'play', 20, m.items.length > 1 ? 'none' : 'currentColor'))));
// Everyone, or one person. Only shown once there is someone to choose between.
function names(all) {
  const pick = (n, t) => h('button', { type: 'button', 'data-f': 'by ' + n, 'aria-pressed': String(only === n), onclick: () => { only = n; draw(); } }, n && face(n, 26), h('span', {}, t));
  return h('div', { class: 'names', role: 'group', 'aria-label': 'Whose posts to show' }, pick('', 'Everyone'), all.map((n) => pick(n, n)));
}
function albumPage() {
  const all = [...new Set(data.moments.map((m) => m.by))]; if (all.length < 2 || !all.includes(only)) only = '';
  const every = [...data.moments].reverse(), list = only ? from(only) : every;
  return h('main', { class: 'album', 'data-base': 'album' }, h('header', { class: 'head' }, h('h1', {}, 'Album')),
    h('div', { class: 'column wide' }, h('div', { class: 'profile' }, h('span', { class: 'ring' }, every.length ? photo(every[0].items[0], '') : h('b', {}, icon('book', 30))), stats(list),
      h('div', { class: 'bio' }, h('b', {}, data.trip.title), h('p', {}, span())), role() === 'trip' && h('button', { class: 'second', type: 'button', onclick: inviteSheet }, 'Invite family')),
    all.length > 1 && names(all), list.length ? tiles(list)
      : h('div', { class: 'empty' }, h('p', { class: 'soft' }, 'Every photo and video will be collected here.'))));
}

// ---- One person: only their posts
function personPage() {
  const list = from(person), mine = person === me().name;
  return h('main', { class: 'album', 'data-base': 'person', 'data-spot': 'person ' + person },
    h('header', { class: 'head' + (mine ? '' : ' sub') }, !mine && h('button', { class: 'icon', type: 'button', 'aria-label': 'Back', onclick: () => history.back() }, icon('back')), h('h1', { title: person }, person)),
    h('div', { class: 'column wide' }, h('div', { class: 'profile' }, face(person, 88), stats(list), mine && h('button', { class: 'second', type: 'button', onclick: accountSheet }, 'Your account')),
      list.length ? tiles(list) : h('div', { class: 'empty' }, h('p', { class: 'soft' }, mine ? 'Photos and videos you share will appear here.' : 'No posts from ' + person + ' right now.'), mine && role() === 'trip' && h('button', { class: 'text', type: 'button', onclick: openAdd }, 'Share a photo'))));
}

// ---- Adding
const newAdd = () => ({ files: [], text: '', place: '', other: false, day: '', sending: false, reading: false, bad: '', ids: {} });
// The phone's own camera and album do the work, so nothing here needs camera permission.
const handheld = () => matchMedia('(pointer:coarse)').matches;
const picker = h('input', { type: 'file', id: 'picker', hidden: true, onchange: () => { const l = [...picker.files]; picker.value = ''; if (!l.length || !data) return; closeSheet(); addScreen(); readFiles(l); } });
document.body.append(picker);
function choose(accept, camera) {
  picker.accept = accept; picker.multiple = !camera;
  if (camera) picker.setAttribute('capture', 'environment'); else picker.removeAttribute('capture');
  picker.click();
}
function sourceSheet() {
  const way = (i, t, accept, camera) => h('button', { class: 'way', type: 'button', onclick: () => { choose(accept, camera); closeSheet(); } }, icon(i, 26), t);
  openSheet(add && add.files.length ? 'Add more' : 'New post', h('div', { class: 'options' }, way('book', 'Choose from album', 'image/*,video/*'), way('camera', 'Take a photo', 'image/*', true)),
    h('p', { class: 'soft' }, 'For videos, record with your phone’s own camera first, then choose them from your album. They look much better that way.'));
}
function closeAdd() { add.files.forEach((f) => f.url && URL.revokeObjectURL(f.url)); add = null; }
function addPage() {
  if (!add) add = newAdd();
  const a = add, names = data.trip.places.map((p) => p.name), used = [...new Set(data.moments.map((m) => m.place).filter(Boolean).reverse())];
  const top = [...new Set([...(a.place && !a.other ? [a.place] : []), ...used, ...names])].slice(0, 5);
  const pick = () => { if (handheld()) sourceSheet(); else choose('image/*,video/*'); };
  const dates = [...new Set(a.files.map((f) => f.taken.slice(0, 10)))], mixed = !a.day && dates.length > 1, shown = a.day || (mixed ? '' : dates[0]) || '';
  const strip = $('#over .picks'), x = strip ? strip.scrollLeft : 0;
  const foot = a.sending ? [h('p', { id: 'progress', role: 'status' }, a.note || 'Starting'), h('div', { class: 'meter' }, h('i', { id: 'meter', style: { width: (a.part || 0) * 100 + '%' } })), h('p', { class: 'soft' }, 'Keep this screen open until it finishes.')]
    : [a.bad && h('p', { class: 'bad', role: 'alert' }, a.bad),
      h('button', { class: 'main', type: 'button', disabled: !a.files.length || a.reading, onclick: sendAll }, a.bad ? 'Try again' : 'Share')];
  const old = $('#over .scroll'), y = old ? old.scrollTop : 0;
  over.replaceChildren(h('div', { class: 'veil' }), h('div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'New post', 'data-add': true },
    h('div', { class: 'top' }, a.sending ? h('span', { class: 'icon' }) : h('button', { class: 'icon', type: 'button', 'aria-label': 'Close', onclick: () => history.back() }, icon('x', 28)), h('h1', {}, 'New post')),
    h('div', { class: 'scroll', inert: a.sending }, a.files.length || a.reading ? [
      h('div', { class: 'picks' }, a.files.map((f) => h('div', {}, f.url ? h('img', { src: f.url, alt: f.file.name }) : icon(f.kind === 'video' ? 'play' : 'book', 28), h('button', { class: 'drop', type: 'button', 'aria-label': 'Leave out ' + f.file.name, onclick: () => { a.files = a.files.filter((g) => g !== f); a.bad = ''; addPage(); } }, h('span', {}, icon('x', 14))))),
        a.reading ? h('div', { class: 'wait', role: 'status', 'aria-label': 'Getting your files ready' }) : a.files.length < 20 && h('button', { class: 'plus', type: 'button', 'aria-label': 'Add more', onclick: pick }, icon('plus', 28))),
      h('label', { class: 'say' }, face(me().name), h('span', {}, h('b', {}, me().name), h('textarea', { 'aria-label': 'Caption', placeholder: 'Write a caption', maxlength: 600, value: a.text, oninput: (e) => { a.text = e.target.value; } }))),
      h('fieldset', {}, h('legend', {}, 'Add a place'), h('div', { class: 'chips' }, top.map((p) => h('button', { type: 'button', 'aria-pressed': String(!a.other && a.place === p), onclick: () => { a.place = !a.other && a.place === p ? '' : p; a.other = false; addPage(); } }, p)),
        h('button', { type: 'button', 'aria-pressed': String(a.other), onclick: () => { a.other = !a.other; a.place = ''; addPage(); if (a.other) $('#other').focus(); } }, 'Somewhere else')),
        a.other && h('input', { type: 'text', id: 'other', 'aria-label': 'Name of the place', placeholder: 'Name of the place', maxlength: 60, value: a.place, oninput: (e) => { a.place = e.target.value; } })),
      a.files.length > 0 && h('label', { class: 'date' }, h('span', {}, 'Day'), h('input', { type: 'date', value: shown, onchange: (e) => { a.day = e.target.value; addPage(); } })),
      mixed && h('p', { class: 'soft note' }, 'These were taken on different days, so each day becomes its own post. Pick a date to keep them together.')]
      : h('div', { class: 'pick' }, icon('book', 72), h('h2', {}, 'Share photos and videos'), h('p', { class: 'soft' }, 'Up to 20 at a time'), h('button', { class: 'main', type: 'button', onclick: pick }, handheld() ? 'Add photos or videos' : 'Choose from this device'))),
    (a.files.length || a.reading || a.bad) && h('div', { class: 'foot' }, foot)));
  $('#over .scroll').scrollTop = y; if ($('#over .picks')) $('#over .picks').scrollLeft = x;
}
async function readFiles(list) {
  const a = add; if (!list.length) return;
  a.bad = ''; a.reading = true; addPage();
  const big = list.filter((f) => f.size > MAX_FILE), odd = list.filter((f) => !/^(image|video)\//.test(f.type));
  for (const file of list) {
    if (add !== a) return;
    if (a.files.length >= 20 || big.includes(file) || odd.includes(file) || !file.size) continue;
    const kind = file.type.startsWith('video/') ? 'video' : 'photo';
    const [look, taken] = await Promise.all([kind === 'video' ? videoLook(file) : photoLook(file), whenTaken(file, kind)]);
    a.files.push({ file, kind, taken, small: look.small, secs: look.secs || 0, url: look.small ? URL.createObjectURL(look.small) : '', sent: 0 });
    if (view.v === 'add') addPage();
  }
  a.reading = false;
  if (add === a && view.v === 'add') addPage();
  if (big.length) toast(WHY.size); else if (odd.length) toast(WHY.type); else if (list.length > 20) toast('You can add 20 at a time.');
}
function shrink(src, w, hgt) {
  const k = Math.min(1, 1600 / Math.max(w, hgt)), c = h('canvas', {}); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(hgt * k));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
}
async function photoLook(file) {
  const u = URL.createObjectURL(file), i = new Image();
  try { i.src = u; await i.decode(); return { small: await shrink(i, i.naturalWidth, i.naturalHeight) }; } catch { return { small: null }; } finally { URL.revokeObjectURL(u); }
}
function videoLook(file) {
  return new Promise((done) => {
    const u = URL.createObjectURL(file), v = document.createElement('video');
    const end = (small) => { clearTimeout(t); const secs = Number.isFinite(v.duration) ? Math.round(v.duration) : 0; v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); done({ small, secs }); };
    const t = setTimeout(() => end(null), 8000);
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.onerror = () => end(null);
    v.onloadeddata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); };
    v.onseeked = async () => { v.onseeked = v.onerror = null; end(v.videoWidth ? await shrink(v, v.videoWidth, v.videoHeight).catch(() => null) : null); };
    v.src = u;
  });
}
// Photos carry the local time they were taken; videos carry it in universal time.
async function whenTaken(file, kind) {
  const ok = (y) => y >= 2000 && y <= new Date().getFullYear() + 1;
  try {
    if (kind === 'photo') {
      const s = new TextDecoder('latin1').decode(await file.slice(0, 1048576).arrayBuffer()), m = [...s.matchAll(/(20\d\d):(\d\d):(\d\d) (\d\d):(\d\d):\d\d/g)].map((x) => `${x[1]}-${x[2]}-${x[3]}T${x[4]}:${x[5]}`).filter((x) => ok(+x.slice(0, 4)) && !isNaN(new Date(x))).sort();
      if (m.length) return m[0];
    } else {
      for (const part of [file.slice(0, 1048576), file.slice(Math.max(0, file.size - 4194304))]) {
        const b = await part.arrayBuffer(), s = new TextDecoder('latin1').decode(b), at = s.indexOf('mvhd');
        if (at < 0 || at + 20 > b.byteLength) continue;
        const v = new DataView(b), secs = v.getUint8(at + 4) === 1 ? Number(v.getBigUint64(at + 8)) : v.getUint32(at + 8), d = new Date((secs - 2082844800) * 1000);
        if (ok(d.getFullYear())) return stamp(d);
      }
    }
  } catch { /* fall through */ }
  return stamp(new Date(file.lastModified || Date.now()));
}
const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(new Problem('unreadable')); r.readAsDataURL(blob); });
async function sendAll() {
  const a = add; if (a.sending || !a.files.length) return;
  a.sending = true; a.bad = ''; addPage();
  const total = a.files.reduce((n, f) => n + f.file.size, 0);
  const show = (n) => { const got = a.files.reduce((s, f) => s + f.sent, 0); a.part = got / total; a.note = `Sending ${n} of ${a.files.length}, ${Math.floor(a.part * 100)}%`; if ($('#progress')) { $('#progress').textContent = a.note; $('#meter').style.width = a.part * 100 + '%'; } };
  let awake = null; const stay = async () => { try { if (document.visibilityState === 'visible') awake = await navigator.wakeLock.request('screen'); } catch { /* optional */ } };
  stay(); document.addEventListener('visibilitychange', stay);
  const leaving = (e) => { e.preventDefault(); }; addEventListener('beforeunload', leaving);
  let sent = '';
  try {
    const when = (f) => a.day ? a.day + f.taken.slice(10) : f.taken;
    let n = 0;
    for (const f of a.files) { n++; for (let turn = 0; ; turn++) { try { await sendOne(f, when(f), () => show(n)); break; } catch (e) { if (e.code !== 'expired' || turn) throw e; f.up = ''; f.sent = 0; f.ready = f.pic = false; } } }
    a.note = 'Adding to the journal'; if ($('#progress')) $('#progress').textContent = a.note;
    const groups = {}; a.files.forEach((f) => (groups[when(f).slice(0, 10)] ||= []).push(f));
    let out = null;
    for (const d of Object.keys(groups).sort()) {
      const g = groups[d].sort((x, y) => when(x) < when(y) ? -1 : 1), id = a.ids[d] ||= uid();
      out = await ask('post', { id, items: g.map((f) => ({ up: f.up, secs: f.secs })), text: a.text, place: a.place.trim(), taken: when(g[0]) });
      const m = out.moments.find((x) => x.id === id); if (m) m.items.forEach((i, k) => { if (g[k] && g[k].small) gotPic(i.id, g[k].small, true); });
    }
    data = out; remember(); sent = Object.keys(groups).sort().pop();
  } catch (e) { a.bad = e.code === 'unreadable' ? 'One of the files can’t be read any more. Leave it out and choose it again.' : why(e); }
  a.sending = false; document.removeEventListener('visibilitychange', stay); removeEventListener('beforeunload', leaving);
  try { await awake?.release(); } catch { /* already released */ }
  if (!sent) return draw();
  closeAdd(); view = { v: 'journal' }; history.replaceState(view, ''); cameFrom = null; draw(true);
  showPost(a.ids[sent]); toast(a.files.some((f) => f.kind === 'video') ? 'Shared. The video can take a few minutes before it plays.' : 'Shared');
}
const showPost = (id) => { const p = document.getElementById('m-' + id); if (p && !p.previousSibling) scrollTo(0, 0); else if (p) p.scrollIntoView({ block: 'center' }); };
async function sendOne(f, taken, show) {
  show();
  if (!f.up) { const s = await ask('start', { size: f.file.size, mime: f.file.type, taken, file: f.file.name }); f.up = s.up; f.sent = 0; }
  while (!f.ready) {
    const r = await ask('chunk', { up: f.up, from: f.sent, data: await b64(f.file.slice(f.sent, f.sent + PIECE)) }, 6);
    if (r.done) { f.ready = true; f.sent = f.file.size; } else f.sent = r.next;
    show();
  }
  if (f.small && !f.pic) { await ask('small', { up: f.up, data: await b64(f.small) }); f.pic = true; }
}

// ---- Map
function mapPage() {
  const by = new Map(); data.moments.forEach((m) => { if (m.place) by.set(m.place, [...(by.get(m.place) || []), m]); });
  const map = data.trip.map, spots = data.trip.places, last = (l) => l[l.length - 1];
  const show = (n) => () => { go({ v: 'journal' }); showPost(last(by.get(n)).id); };
  // Names sit left of the dot on the east side, unless another place is in the way.
  const left = (p) => p.x / map.w * 390 + 24 + p.name.length * 7 > 390 || (p.x > map.w * 0.55 && !spots.some((q) => q.x < p.x && Math.abs(q.y - p.y) < 25));
  let land = null;
  if (map) {
    land = h('div', {}, h('div', { class: 'land' }, coast(map), spots.map((p) => {
      const on = by.has(p.name), at = { class: 'pin' + (on ? '' : ' not') + (left(p) ? ' left' : ''), style: { left: p.x / map.w * 100 + '%', top: p.y / map.h * 100 + '%' } };
      return on ? h('button', { ...at, type: 'button', onclick: show(p.name) }, h('i', {}, photo(last(by.get(p.name)).items[0], '')), p.name) : h('span', at, h('i', {}), p.name);
    })), h('p', { class: 'credit' }, 'Map data from ', h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, 'OpenStreetMap')));
  }
  const list = [...by].map(([n, l]) => h('button', { class: 'row', type: 'button', onclick: show(n) }, h('span', { class: 'thumb' }, photo(last(l).items[0], '')), h('span', {}, h('b', {}, n), h('span', { class: 'soft' }, count(l.length, 'post') + ', ' + [...new Set(l.map((m) => fmt(m.taken, { weekday: 'long' })))].join(' and '))), icon('next', 20)));
  return h('main', { class: 'places', 'data-base': 'map' }, h('header', { class: 'head' }, h('h1', {}, 'Map')), h('div', { class: 'column wide' }, h('div', { class: 'both' }, land, h('div', { class: 'list' }, list.length ? list : h('p', { class: 'soft none' }, 'Places you add to a post are listed here.')))));
}
function coast(map) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${map.w} ${map.h}`); svg.setAttribute('aria-hidden', 'true');
  const put = (o) => { const p = document.createElementNS(ns, 'path'); Object.entries(o).forEach(([k, v]) => p.setAttribute(k, v)); svg.append(p); };
  put({ class: 'island', d: map.shape, transform: `scale(${map.scale})`, 'stroke-width': 1 / map.scale });
  return svg;
}

// ---- Sheets
function closeSheet() { sheet.replaceChildren(); }
function openSheet(title, ...kids) {
  $('#toast').textContent = '';
  sheet.replaceChildren(h('div', { class: 'shade', onclick: (e) => { if (e.target === e.currentTarget) closeSheet(); } }, h('div', { class: 'sheet', role: 'dialog', 'aria-label': title }, h('header', {}, h('h2', {}, title), h('button', { class: 'icon', type: 'button', 'aria-label': 'Close', onclick: closeSheet }, icon('x'))), kids)));
  sheet.querySelector('button').focus({ preventScroll: true });
}
function lookSheet() {
  const row = (v, t) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(look.pick === v), onclick: () => { look.set(v); lookSheet(); sheet.querySelector('[aria-checked=true]').focus({ preventScroll: true }); } }, t, look.pick === v && icon('tick', 22));
  openSheet('Appearance', h('div', { class: 'options', role: 'radiogroup', 'aria-label': 'Appearance' }, row('', 'Same as this device'), row('light', 'Light'), row('dark', 'Dark')));
}
function inviteSheet() {
  const url = (k) => location.origin + location.pathname + '#' + k, share = navigator.share && matchMedia('(pointer:coarse)').matches;
  const row = (who, can, k) => {
    const copy = async () => { try { await navigator.clipboard.writeText(url(k)); b.textContent = 'Copied'; } catch { b.replaceWith(h('input', { type: 'text', readonly: true, 'aria-label': who + ' link', value: url(k), onfocus: (e) => e.target.select() })); } };
    const send = async () => { try { await navigator.share({ title: NAME, url: url(k) }); } catch (e) { if (e.name !== 'AbortError') copy(); } };
    const b = h('button', { class: 'second small', type: 'button', onclick: share ? send : copy }, share ? 'Share' : 'Copy link');
    return h('div', { class: 'link' }, h('div', {}, h('b', {}, who), h('p', { class: 'soft' }, can)), b);
  };
  openSheet('Invite family', row('On the trip', 'Can add photos and videos', data.keys.trip), row('At home', 'Can look, heart and comment', data.keys.home), h('p', { class: 'soft' }, 'Each person opens the link once to choose a name and PIN. Only send it to family.'));
}
// ---- Installing: a home screen icon and no browser bars
let offer = null;
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
// Only used to show the right steps: iPhones and iPads have no install button a page can press.
const apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; showInstall(); });
addEventListener('appinstalled', () => { offer = null; showInstall(); toast('Installed. Look for Family Affair with your other apps.'); });
function showInstall() { const box = $('#install'); if (box) box.replaceChildren(...[installCard()].filter(Boolean)); }
function installCard() {
  if (installed() || keep.get('no install') || !(offer || apple())) return null;
  return h('section', { class: 'offer', 'aria-label': 'Install the app' }, h('img', { src: 'icon-192.png', alt: '', width: 44, height: 44 }), h('div', {}, h('b', {}, 'Install ' + NAME), h('p', { class: 'soft' }, 'Open it like any other app')),
    h('button', { class: 'second small', type: 'button', onclick: install }, 'Install'), h('button', { class: 'icon', type: 'button', 'aria-label': 'Not now', onclick: () => { keep.set('no install', 'yes'); showInstall(); toast('You can install it later from your account.'); } }, icon('x', 20)));
}
async function install() {
  if (offer) {
    const o = offer; offer = null; closeSheet();
    try { await o.prompt(); await o.userChoice; } catch { /* closed */ }
    return showInstall();
  }
  const steps = apple() ? [['Tap Share ', h('span', { class: 'mark' }, icon('share', 20)), ' in your browser. If you can’t see it, tap the three dots first.'], ['Choose Add to Home Screen, then tap Add.'], ['Open Family Affair from your home screen and log in once more with your name and PIN.']]
    : handheld() ? [['Open your browser’s menu, the three dots at the top or bottom.'], ['Choose Install app or Add to Home screen.'], ['Open Family Affair from your home screen.']]
    : [['In Chrome or Edge, open the browser’s menu.'], ['Look for Install under Cast, save and share in Chrome, or under Apps in Edge.'], ['In Safari on a Mac, choose File, then Add to Dock.']];
  openSheet('Install the app', h(apple() || handheld() ? 'ol' : 'ul', { class: 'steps' }, steps.map((s) => h('li', {}, s))));
}
function accountSheet() {
  const row = (t, act) => h('button', { type: 'button', onclick: act }, t);
  openSheet('Your account', h('div', { class: 'who-am-i' }, face(me().name, 44), h('div', {}, h('b', {}, me().name), h('p', { class: 'soft' }, role() === 'trip' ? 'Can add photos and videos' : 'Can look, heart and comment'))),
    h('div', { class: 'options' }, row('Change PIN', pinSheet), me().boss && row('People', peopleSheet), !installed() && row('Install the app', install), h('button', { class: 'red', type: 'button', onclick: async (e) => { e.target.disabled = true; try { await ask('logout', {}, 1); } catch { /* this phone still forgets */ } forget(); loginScreen(); } }, 'Log out')));
}
function pinSheet() {
  const old = pinField('Current PIN', 'current-password'), fresh = pinField('New PIN', 'new-password'), bad = h('p', { class: 'bad', role: 'alert' }), b = h('button', { class: 'main', type: 'submit' }, 'Save PIN');
  openSheet('Change PIN', h('form', { class: 'form', onsubmit: async (e) => {
    e.preventDefault(); if (b.disabled) return;
    if (old.input.value.length !== 6) { bad.textContent = WHY.pin; return old.input.focus(); }
    if (fresh.input.value.length !== 6) { bad.textContent = WHY.pin; return fresh.input.focus(); }
    b.disabled = true; bad.textContent = '';
    try { await ask('pin', { old: old.input.value, fresh: fresh.input.value }, 1); closeSheet(); toast('PIN changed. Your other devices are logged out.'); } catch (err) { bad.textContent = why(err); b.disabled = false; }
  } }, h('input', { type: 'text', autocomplete: 'username', value: me().name, hidden: true }), old.box, fresh.box, bad, b));
  old.input.focus({ preventScroll: true });
}
async function peopleSheet() {
  openSheet('People', h('p', { class: 'soft', role: 'status' }, 'Loading'));
  const mark = sheet.firstChild; let list;
  try { list = (await ask('people')).people; } catch (e) { if (sheet.firstChild === mark) { closeSheet(); toast(why(e)); } return; }
  if (sheet.firstChild !== mark) return;
  const body = (x) => [face(x.name, 36), h('span', {}, h('b', {}, x.name), h('span', { class: 'soft' }, x.boss ? 'Organiser, you' : x.role === 'trip' ? 'On the trip' : 'At home'))];
  openSheet('People', h('div', { class: 'people' }, list.map((x) => x.boss ? h('div', { class: 'row' }, body(x)) : h('button', { class: 'row', type: 'button', onclick: () => personSheet(x) }, body(x), icon('next', 20)))), list.length < 2 && h('p', { class: 'soft' }, 'Family appear here once they open their link and join.'));
}
function personSheet(x) {
  const fresh = async (e) => {
    const b = e.target; b.disabled = true;
    try {
      const { pin } = await ask('reset', { to: x.name });
      openSheet('New PIN for ' + x.name, h('p', { class: 'digits' }, pin.slice(0, 3) + ' ' + pin.slice(3)), h('p', { class: 'soft' }, 'Tell them this PIN now, because it isn’t shown again. They log in with it, then can change it in their account.'), h('button', { class: 'second', type: 'button', onclick: closeSheet }, 'Done'));
    } catch (err) { b.disabled = false; toast(why(err)); }
  };
  openSheet(x.name, h('div', { class: 'options' }, h('button', { type: 'button', onclick: fresh }, 'Give a new PIN', h('span', { class: 'soft' }, 'For a forgotten PIN. Logs out their devices.')), h('button', { class: 'red', type: 'button', onclick: () => dropSheet(x) }, 'Remove from the journal')));
}
function dropSheet(x) {
  const b = h('button', { class: 'main stop', type: 'button', onclick: async () => {
    b.disabled = true; b.textContent = 'Removing';
    try { await ask('drop', { to: x.name }); toast('Removed ' + x.name); peopleSheet(); } catch (e) { b.disabled = false; b.textContent = 'Remove'; toast(why(e)); }
  } }, 'Remove');
  openSheet('Remove ' + x.name + '?', h('p', { class: 'soft' }, 'They can no longer open the journal. Their posts and comments stay. They could join again with a family link.'), b);
}
function optionSheet(id) {
  const m = live(id); if (!m) return;
  openSheet('Post by ' + m.by, h('div', { class: 'options' }, view.v !== 'moment' && h('button', { type: 'button', onclick: () => { closeSheet(); go({ v: 'moment', id }); } }, 'View post'), h('button', { class: 'red', type: 'button', onclick: () => removeSheet(m) }, 'Remove post')));
}
function removeSheet(m) {
  const b = h('button', { class: 'main stop', type: 'button', onclick: async () => {
    b.disabled = true; b.textContent = 'Removing';
    try { const out = await ask('remove', { id: m.id }); closeSheet(); data = out; remember(); if (view.v === 'moment') history.back(); else draw(); toast('Removed. The files are in the Drive bin for 30 days.'); } catch (e) { b.disabled = false; b.textContent = 'Remove'; toast(why(e)); }
  } }, 'Remove');
  openSheet('Remove this post?', h('p', { class: 'soft' }, 'It disappears from the journal for everyone. Its files move to the Google Drive bin.'), b);
}

// ---- Getting in: join once with a family link, then log in with name and PIN
function clear() { over.replaceChildren(); closeSheet(); page.inert = false; document.body.classList.remove('locked'); scrollTo(0, 0); }
function screen(title, ...kids) { clear(); page.replaceChildren(h('main', { class: 'hello' }, h('div', { class: 'body' }, h('div', {}, h('img', { class: 'logo', src: 'icon-192.png', alt: '' }), h('h1', {}, title)), kids))); }
function loading() {
  const bone = (width, height, marginTop) => h('div', { class: 'bone', style: { width, height, marginTop } });
  clear(); page.replaceChildren(h('main', { class: 'opening', role: 'status', 'aria-label': 'Opening the journal' }, bone('130px', '24px', '16px'), h('div', { class: 'row4' }, [0, 1, 2, 3].map(() => h('div', { class: 'bone disc' }))), h('div', { class: 'row4' }, h('div', { class: 'bone disc tiny' }), bone('120px', '14px', '9px')), h('div', { class: 'bone big' }), bone('60%', '14px', '16px'), bone('40%', '14px', '10px')));
}
let fields = 0;
function field(label, input, extra) { input.id = 'f' + ++fields; return h('div', { class: 'field' }, h('label', { for: input.id }, label), h('div', { class: 'well' }, input, extra)); }
function pinField(label, fill) {
  const input = h('input', { type: 'password', inputmode: 'numeric', maxlength: 6, autocomplete: fill, enterkeyhint: 'go', placeholder: '6 digits', oninput: () => { const v = input.value.replace(/\D/g, ''); if (v !== input.value) input.value = v; } });
  const b = h('button', { class: 'text', type: 'button', 'aria-label': 'Show ' + label, onclick: () => { const on = input.type === 'password'; input.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; b.setAttribute('aria-label', (on ? 'Hide ' : 'Show ') + label); } }, 'Show');
  return { input, box: field(label, input, b) };
}
// One form for both: 'join' the first time, 'login' after that.
function enterForm(what, note) {
  const join = what === 'join', name = h('input', { type: 'text', maxlength: 40, autocomplete: 'username', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'next', placeholder: join ? 'Like Mum, Dad or Grandma' : '' });
  const pin = pinField(join ? 'Choose a PIN' : 'PIN', join ? 'new-password' : 'current-password'), bad = h('p', { class: 'bad', role: 'alert' }, note || ''), word = join ? 'Join' : 'Log in', b = h('button', { class: 'main', type: 'submit' }, word);
  return h('form', { class: 'form', onsubmit: async (e) => {
    e.preventDefault(); if (b.disabled) return;
    if (!name.value.trim()) { bad.textContent = WHY.name; return name.focus(); }
    if (pin.input.value.length !== 6) { bad.textContent = WHY.pin; return pin.input.focus(); }
    b.disabled = true; b.textContent = join ? 'Joining' : 'Logging in'; bad.textContent = '';
    try { enter(await ask(what, { name: name.value.trim(), pin: pin.input.value })); } catch (err) {
      if (err.code === 'link') return linkScreen(WHY.link);
      bad.textContent = why(err); b.disabled = false; b.textContent = word;
    }
  } }, field('Name', name), pin.box, bad, b);
}
function enter({ token: t, ...out }) {
  token = t; key = ''; data = out; view = { v: 'journal' }; keep.set('token', token); keep.set('key', ''); remember();
  history.replaceState(view, '', location.pathname + location.search); clear(); started();
}
function forget() {
  token = ''; data = null; view = { v: 'journal' }; if (add && !add.sending) closeAdd();
  for (const k of ['token', 'last', 'shapes']) keep.set(k, '');
  try { Object.keys(localStorage).filter((k) => k.startsWith('journal seen ')).forEach((k) => localStorage.removeItem(k)); } catch { /* private browsing */ }
  shapes.clear(); pics.forEach((u) => URL.revokeObjectURL(u)); pics.clear(); waiting.clear(); missing.clear(); scrolls = {}; under = 'journal'; person = only = '';
  if (store) store.keys().then((l) => l.forEach((r) => store.delete(r))).catch(() => {});
  history.replaceState(view, '', location.pathname + location.search);
}
function loginScreen(note) {
  screen(NAME, enterForm('login', note), h('p', { class: 'soft' }, 'Forgot your PIN? Whoever set up the journal can give you a new one.'), h('button', { class: 'text', type: 'button', onclick: () => key ? open() : linkScreen() }, 'First time here?'));
}
function linkScreen(note) {
  const i = h('input', { type: 'text', autocapitalize: 'none', autocomplete: 'off', placeholder: 'Paste the link here' }), bad = h('p', { class: 'bad', role: 'alert' }, note || '');
  screen('Open your family link', h('p', {}, 'Tap the link your family sent you, or paste it here. You only need it once.'), h('form', { class: 'form', onsubmit: (e) => { e.preventDefault(); const k = i.value.trim().split('#').pop(); if (k.length > 19) { if (location.hash === '#' + k) open(); else location.hash = k; } else bad.textContent = 'That doesn’t look like a family link.'; } }, field('Family link', i), bad, h('button', { class: 'main', type: 'submit' }, 'Continue')),
    h('button', { class: 'text', type: 'button', onclick: () => loginScreen() }, 'I already have a PIN'));
}
function joinScreen(out) {
  const { trip } = out; clear(); document.title = NAME;
  page.replaceChildren(h('main', { class: 'hello' }, h('div', { class: 'body' }, trip.map && h('span', { class: 'ring isle' }, coast(trip.map)), h('div', {}, h('h1', {}, NAME), h('p', { class: 'soft' }, trip.title + ', ' + span(trip))),
    h('p', {}, out.role === 'trip' ? 'Share photos and videos with the family.' : 'See the family’s photos and videos from the holiday.'), enterForm('join'),
    h('p', { class: 'soft' }, 'Remember your name and PIN. They log you in on any phone or laptop.' + (out.first ? ' You’re the first to join, so you’ll be the organiser and can help others with forgotten PINs.' : '')),
    h('button', { class: 'text', type: 'button', onclick: () => loginScreen() }, 'I already have a PIN'))));
}
const remember = () => keep.set('last', JSON.stringify({ token, data }));
const started = () => { document.title = NAME; draw(true); };
function take(out) {
  const same = JSON.stringify(out) === JSON.stringify(data); data = out; remember();
  if (!same && !(view.v === 'add')) draw();
}
async function open() {
  key = decodeURIComponent(location.hash.slice(1)) || keep.get('key'); token = keep.get('token'); data = null; view = { v: 'journal' };
  if (!token) {
    if (!key) return loginScreen();
    const link = key; loading();
    try { const out = await ask('peek'); if (key === link && !token) joinScreen(out); } catch (e) {
      if (key !== link || token) return;
      if (e.code === 'link') { key = ''; keep.set('key', ''); history.replaceState(view, '', location.pathname + location.search); return linkScreen(WHY.link); }
      screen(NAME, h('p', {}, why(e)), h('button', { class: 'main', type: 'button', onclick: open }, 'Try again'));
    }
    return;
  }
  // Already logged in: a family link in the address isn't needed any more.
  key = ''; keep.set('key', ''); history.replaceState(view, '', location.pathname + location.search);
  try { const l = JSON.parse(keep.get('last')); if (l.token === token && l.data.me) data = l.data; } catch { /* nothing saved */ }
  if (data) started(); else loading();
  const mine = token;
  try { const out = await ask('load'); if (token !== mine) return; if (data) take(out); else { data = out; remember(); started(); } }
  catch (e) {
    if (e.code === 'login' || token !== mine) return;
    if (data) toast('Showing what was saved on this phone.'); else screen(NAME, h('p', {}, why(e)), h('button', { class: 'main', type: 'button', onclick: open }, 'Try again'));
  }
}
async function refresh() { if (!data || document.visibilityState !== 'visible' || (add && add.sending)) return; const t = token; if (missing.size) retryPics(); try { const out = await ask('load', {}, 1); if (t === token && !(add && add.sending)) take(out); } catch { /* next time */ } }
setInterval(refresh, 60000);
document.addEventListener('visibilitychange', refresh);
addEventListener('hashchange', open);
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* works without it */ }));
addEventListener('keydown', (e) => { if (view.v === 'story' && !sheet.firstChild && /^Arrow(Left|Right)$/.test(e.key)) return $(e.key === 'ArrowLeft' ? '.zone.prev' : '.zone.next').click(); if (e.key !== 'Escape') return; if (sheet.firstChild) closeSheet(); else if (view.v === 'moment' || view.v === 'story' || (view.v === 'add' && !(add && add.sending))) history.back(); });
open();
