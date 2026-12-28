'use strict';
// Family journal. Everything typed by people is added as text, never as markup.
const $ = (s) => document.querySelector(s);
const page = $('#page'), over = $('#over'), sheet = $('#sheet');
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
  book: 'M12 6c-2-1.600-5-2-9-2v14c4 0 7 .4 9 2 2-1.600 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14', map: 'M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM9.500 9.500a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0',
  plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7 7 7', talk: 'M4 5h16v11H10l-5 4v-4H4z', bin: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  invite: 'M6.500 8a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0M3.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M19 8v6M16 11h6',
  heart: 'M12 20.500S3.500 15.500 3.500 9.300A4.600 4.600 0 0 1 12 6.900a4.600 4.600 0 0 1 8.500 2.400C20.500 15.500 12 20.500 12 20.500z', play: 'M7 4v16l13-8z'
};
function icon(name, size = 24, fill = 'none', stroke = 'currentColor') {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill, stroke, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': true })) s.setAttribute(k, v);
  p.setAttribute('d', ICON[name]); s.append(p); return s;
}

// ---- Remembered on this phone
const mem = {};
const keep = {
  get(k) { try { return localStorage.getItem('journal ' + k) ?? mem[k] ?? ''; } catch { return mem[k] ?? ''; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('journal ' + k, v); } catch { /* private browsing */ } }
};
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
if (!keep.get('who')) keep.set('who', uid());

// ---- Talking to the journal
const WHY = {
  link: 'This link no longer works. Ask your family for the new one.', 'not-allowed': 'Your link can look and comment, but not change this.', busy: 'Someone else is adding right now. Try again.',
  gone: 'This moment has been removed.', type: 'Only photos and videos can be added.', size: 'That file is too big. Videos can be up to 600 MB.', 'drive-full': 'The Google Drive is full. Free up some space, then try again.',
  offline: 'No connection. Check your signal, then try again.', full: 'This moment has all the comments it can hold.'
};
class Problem extends Error { constructor(code) { super(code); this.code = code; } }
const why = (e) => WHY[e && e.code] || 'That didn’t go through. Try again.';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let key = '';
async function ask(what, more = {}, tries = 4) {
  for (let n = 1; ; n++) {
    let out = null;
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 120000);
    try {
      const r = await fetch(window.JOURNAL_API, { method: 'POST', body: JSON.stringify({ k: key, do: what, who: keep.get('who'), name: keep.get('name'), ...more }), signal: stop.signal });
      out = await r.json();
    } catch { out = null; } finally { clearTimeout(t); }
    if (out && !out.error) return out;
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
let data = null, day = '', view = { v: 'journal' }, pin = '', add = null, say = '';
const role = () => data && data.role;
function days() {
  const set = new Set(data.moments.map((m) => m.taken.slice(0, 10)));
  for (let d = D(data.trip.start), n = 0; iso(d) <= data.trip.end && n < 60; d.setDate(d.getDate() + 1), n++) set.add(iso(d));
  return [...set].sort();
}
function firstDay() {
  const all = days(), now = iso(new Date()), used = data.moments.map((m) => m.taken.slice(0, 10)).sort();
  return all.includes(now) ? now : used.length ? used[used.length - 1] : all[0];
}
function dayName(d) {
  const md = d.slice(5);
  return md === '12-31' ? 'New Year’s Eve' : md === '01-01' ? 'New Year’s Day' : fmt(d, { weekday: 'long' });
}
const dayNumber = (d) => Math.round((D(d) - D(data.trip.start)) / 864e5) + 1;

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
function photo(item, alt) {
  const i = h('img', { alt, 'data-id': item.id });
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
const label = (m) => [m.by, m.place, m.taken.slice(11)].filter(Boolean).join(', ');
const altFor = (m) => (m.items[0].kind === 'video' ? 'Video' : 'Photo') + ' by ' + m.by + (m.place ? ' at ' + m.place : '');
function heart(m) {
  return h('button', { class: 'act heart', type: 'button', 'aria-pressed': String(m.loved), 'aria-label': (m.loved ? 'Remove heart, ' : 'Send a heart, ') + m.hearts + ' so far', onclick: () => love(m) }, icon('heart', 24, m.loved ? '#D92B57' : 'none', '#D92B57'), m.hearts ? String(m.hearts) : null);
}
async function love(m) {
  const on = !m.loved; m.loved = on; m.hearts += on ? 1 : -1; draw();
  try { take(await ask('heart', { moment: m.id, on })); } catch (e) { m.loved = !on; m.hearts += on ? -1 : 1; draw(); toast(why(e)); }
}
function bar() {
  const tab = (v, i, t) => h('button', { class: 'tab', type: 'button', 'aria-current': view.v === v ? 'page' : null, onclick: () => view.v !== v && go({ v }) }, icon(i), t);
  return h('nav', { class: 'bar', 'aria-label': 'Main' }, h('div', { class: 'wrap' }, tab('journal', 'book', 'Journal'), tab('map', 'map', 'Map'),
    role() === 'trip' && h('button', { class: 'plus', type: 'button', 'aria-label': 'Add a moment', onclick: () => { add = add || newAdd(); go({ v: 'add' }); } }, icon('plus', 28))));
}

// ---- Moving around (the phone's back button works)
function go(v) { history.pushState(v, ''); view = v; draw(true); }
addEventListener('popstate', (e) => {
  if (view.v === 'add' && add && add.sending) { history.pushState(view, ''); return toast('Still sending. Keep this open.'); }
  view = e.state && e.state.v ? e.state : { v: 'journal' }; say = ''; closeSheet(); if (data) draw(true);
});
let under = 'journal', scrolls = {};
function draw(moved) {
  if (!data) return;
  const base = view.v === 'map' ? 'map' : view.v === 'journal' ? 'journal' : under;
  if (moved && base !== under) scrolls[under] = scrollY;
  const y = moved && base !== under ? scrolls[base] || 0 : scrollY;
  under = base;
  page.replaceChildren(base === 'map' ? mapPage() : journalPage(), bar());
  document.body.classList.toggle('locked', view.v === 'moment' || view.v === 'add');
  scrollTo(0, y);
  if (view.v === 'moment') momentPage(moved);
  else if (view.v === 'add') addPage();
  else over.replaceChildren();
}

// ---- Journal
function journalPage() {
  const all = days(); if (!all.includes(day)) day = firstDay();
  const list = data.moments.filter((m) => m.taken.startsWith(day)), n = dayNumber(day), inTrip = day >= data.trip.start && day <= data.trip.end;
  const span = [data.trip.start, data.trip.end].map((d) => fmt(d, { day: 'numeric', month: 'short' })).join(' to ');
  return h('main', {},
    h('header', { class: 'head' }, h('img', { src: 'panorama.svg', alt: '' }), h('div', { class: 'wrap' }, h('div', {}, h('h1', {}, data.trip.title), h('p', {}, span)),
      role() === 'trip' && h('button', { class: 'round', type: 'button', 'aria-label': 'Invite family', onclick: inviteSheet }, icon('invite')))),
    h('div', { class: 'days' }, h('div', { class: 'wrap', role: 'group', 'aria-label': 'Days' }, all.map((d) => h('button', { type: 'button', 'aria-pressed': String(d === day), 'aria-label': longDay(d), onclick: () => { day = d; const top = $('.head').offsetHeight; draw(); if (scrollY > top) scrollTo(0, top); } }, fmt(d, { weekday: 'short' }), h('b', {}, String(D(d).getDate())))))),
    h('div', { class: 'feed wrap' },
      h('div', { class: 'title' }, h('h2', {}, dayName(day)), h('p', { class: 'soft' }, [inTrip ? 'Day ' + n : longDay(day), list.length ? count(list.length, 'moment') : ''].filter(Boolean).join(', '))),
      list.map(momentCard),
      !list.length && h('div', { class: 'empty' }, h('h3', {}, 'Nothing here yet'), h('p', {}, role() === 'trip' ? 'Tap the plus button to add a photo or video from this day.' : 'New photos and videos will appear here.'))));
}
function badge(m) {
  const v = m.items.filter((i) => i.kind === 'video').length, p = m.items.length - v;
  if (m.items.length === 1) return v ? h('span', { class: 'tag' }, icon('play', 16, '#FFC845', '#FFC845'), m.items[0].secs ? clock(m.items[0].secs) : 'Video') : null;
  return h('span', { class: 'tag' }, [p && count(p, 'photo'), v && count(v, 'video')].filter(Boolean).join(', '));
}
function momentCard(m) {
  const open = () => go({ v: 'moment', id: m.id });
  return h('article', { class: 'moment', id: 'm-' + m.id },
    h('button', { class: 'shot', type: 'button', 'aria-label': 'Open ' + (m.text || altFor(m)), onclick: open }, photo(m.items[0], altFor(m)), badge(m)),
    h('div', { class: 'under' }, h('div', {}, m.text && h('p', { class: 'say' }, m.text), h('p', { class: 'by' }, label(m))), heart(m),
      h('button', { class: 'act', type: 'button', 'aria-label': count(m.comments.length, 'comment'), onclick: open }, icon('talk'), m.comments.length ? String(m.comments.length) : null)));
}

// ---- One moment
function momentPage(moved) {
  const m = data.moments.find((x) => x.id === view.id);
  if (!m) { over.replaceChildren(); view = { v: under }; history.replaceState(view, ''); document.body.classList.remove('locked'); return toast(WHY.gone); }
  const info = () => h('div', { class: 'info', id: 'info' }, h('div', {}, h('h2', {}, m.text || altFor(m)), h('p', { class: 'soft' }, label(m))), heart(m), role() === 'trip' && h('button', { class: 'act', type: 'button', 'aria-label': 'Remove this moment', onclick: () => removeSheet(m) }, icon('bin')));
  const talk = () => h('div', { class: 'talk', id: 'talk' }, m.comments.map((c) => h('div', {}, h('span', { class: 'face', 'aria-hidden': 'true' }, [...c.name][0].toUpperCase()), h('div', { class: 'words' }, h('b', {}, c.name), h('p', {}, c.text)),
    c.mine && h('button', { type: 'button', onclick: async () => { try { take(await ask('uncomment', { moment: m.id, id: c.id })); } catch (e) { toast(why(e)); } } }, 'Delete'))));
  if (!moved && $('#info') && over.firstChild.dataset.id === m.id) { $('#info').replaceWith(info()); $('#talk').replaceWith(talk()); return; }
  const slide = (i) => {
    const s = h('div', { class: 'slide' }, photo(i, altFor(m)));
    if (i.kind === 'video') s.append(h('button', { class: 'play', type: 'button', 'aria-label': 'Play video', onclick: () => {
      if (!i.plays) return toast('This video is safe in Google Drive, but can’t be played here.');
      s.replaceChildren(h('iframe', { src: 'https://drive.google.com/file/d/' + encodeURIComponent(i.id) + '/preview', allow: 'autoplay; fullscreen', allowfullscreen: true, title: 'Video' }));
      toast('New videos can take a few minutes before they play.');
    } }, icon('play', 32, '#FFC845', '#FFC845')));
    return s;
  };
  const box = h('input', { type: 'text', 'aria-label': 'Write a comment', placeholder: 'Write a comment', maxlength: 600, enterkeyhint: 'send', value: say, oninput: (e) => { say = e.target.value; } });
  const send = h('button', { type: 'submit' }, 'Send');
  const many = m.items.length > 1;
  over.replaceChildren(h('div', { role: 'dialog', 'aria-label': 'Moment', 'data-id': m.id },
    h('div', { class: 'scroll' }, h('div', { class: 'strip' }, h('button', { class: 'round back', type: 'button', 'aria-label': 'Back to the journal', onclick: () => history.back() }, icon('back')), h('div', { class: 'slides', tabindex: many ? 0 : null }, m.items.map(slide)), many && h('span', { class: 'tag', id: 'place' }, '1 of ' + m.items.length)), h('div', { class: 'wrap' }, info(), talk())),
    h('form', { class: 'write', onsubmit: async (e) => {
      e.preventDefault(); const text = box.value.trim(); if (!text || send.disabled) return;
      send.disabled = true; const id = box.dataset.id = box.dataset.id || uid();
      try { const out = await ask('comment', { moment: m.id, id, text }); box.value = say = ''; delete box.dataset.id; take(out); } catch (err) { toast(why(err)); }
      send.disabled = false;
    } }, box, send)));
  if (many) $('.slides').addEventListener('scroll', (e) => { const el = e.target; $('#place').textContent = Math.round(el.scrollLeft / el.clientWidth) + 1 + ' of ' + m.items.length; }, { passive: true });
}

// ---- Adding
const newAdd = () => ({ files: [], text: '', place: '', other: false, day: '', sending: false, reading: false, bad: '', done: '', ids: {} });
function closeAdd() { add.files.forEach((f) => f.url && URL.revokeObjectURL(f.url)); add = null; }
function addPage() {
  if (!add) add = newAdd();
  const a = add, names = data.trip.places.map((p) => p.name), used = [...new Set(data.moments.map((m) => m.place).filter(Boolean).reverse())];
  const top = [...new Set([...(a.place && !a.other ? [a.place] : []), ...used, ...names])].slice(0, 4);
  if (a.done) return over.replaceChildren(h('div', { class: 'full', role: 'dialog', 'aria-label': 'Added' }, h('div', { class: 'art' }, h('img', { src: 'panorama.svg', alt: '' })), h('div', { class: 'body wrap' }, h('h2', {}, a.many ? 'Added to the journal' : 'Added to ' + dayName(a.done)), h('p', {}, 'Your family can see it now, and the originals are in Google Drive.'),
    h('button', { class: 'main', type: 'button', onclick: () => { day = a.done; closeAdd(); under = 'journal'; view = { v: 'journal' }; history.replaceState(view, ''); draw(true); const first = $('.moment:last-of-type'); if (first) first.scrollIntoView({ block: 'center' }); } }, 'See it in the journal'),
    h('button', { class: 'plain', type: 'button', onclick: () => { closeAdd(); addPage(); } }, 'Add another'))));
  const pickFiles = h('input', { type: 'file', accept: 'image/*,video/*', multiple: true, hidden: true, onchange: (e) => readFiles([...e.target.files]) });
  const pick = () => pickFiles.click();
  const dates = [...new Set(a.files.map((f) => f.taken.slice(0, 10)))], mixed = !a.day && dates.length > 1, shown = a.day || (mixed ? '' : dates[0]) || '';
  const foot = a.sending ? [h('p', { id: 'progress', role: 'status' }, a.note || 'Starting'), h('div', { class: 'meter' }, h('i', { id: 'meter', style: { width: (a.part || 0) * 100 + '%' } })), h('p', { class: 'soft' }, 'Keep this screen open until it finishes.')]
    : [a.bad && h('p', { class: 'bad', role: 'alert' }, a.bad), !a.bad && a.files.length > 0 && h('p', { class: 'soft' }, mixed ? 'Each one goes to the day it was taken' : 'Goes to ' + longDay(shown)),
      h('button', { class: 'main', type: 'button', disabled: !a.files.length || a.reading, onclick: sendAll }, a.bad ? 'Try again' : a.files.length > 1 ? 'Add ' + a.files.length + ' to the journal' : 'Add to the journal')];
  const old = $('#over .scroll'), y = old ? old.scrollTop : 0;
  over.replaceChildren(h('div', { role: 'dialog', 'aria-label': 'Add a moment' }, pickFiles,
    h('div', { class: 'top' }, h('h1', {}, 'Add a moment'), !a.sending && h('button', { class: 'round', type: 'button', 'aria-label': 'Close', onclick: () => history.back() }, icon('x'))),
    h('div', { class: 'scroll', inert: a.sending }, h('div', { class: 'wrap' },
      a.files.length || a.reading ? h('div', { class: 'picks' }, a.files.map((f) => h('div', {}, f.url ? h('img', { src: f.url, alt: f.file.name }) : icon(f.kind === 'video' ? 'play' : 'book', 28), h('button', { class: 'drop', type: 'button', 'aria-label': 'Leave out ' + f.file.name, onclick: () => { a.files = a.files.filter((x) => x !== f); a.bad = ''; addPage(); } }, h('span', {}, icon('x', 16))))),
        a.reading ? h('div', { role: 'status' }, 'Wait') : a.files.length < 20 && h('button', { class: 'more', type: 'button', 'aria-label': 'Choose more', onclick: pick }, icon('plus', 28)))
        : h('button', { class: 'pick', type: 'button', onclick: pick }, icon('plus', 40), 'Choose photos or videos'),
      h('div', { class: 'form' },
        h('label', {}, 'What happened?', h('textarea', { placeholder: 'A few words, if you like', maxlength: 600, value: a.text, oninput: (e) => { a.text = e.target.value; } })),
        h('fieldset', {}, h('legend', {}, 'Where?'), h('div', { class: 'chips' }, top.map((p) => h('button', { type: 'button', 'aria-pressed': String(!a.other && a.place === p), onclick: () => { a.place = !a.other && a.place === p ? '' : p; a.other = false; addPage(); } }, p)),
          h('button', { type: 'button', 'aria-pressed': String(a.other), onclick: () => { a.other = !a.other; a.place = ''; addPage(); if (a.other) $('#other').focus(); } }, 'Somewhere else')),
          a.other && h('input', { type: 'text', id: 'other', 'aria-label': 'Name of the place', placeholder: 'Name of the place', maxlength: 60, value: a.place, oninput: (e) => { a.place = e.target.value; } })),
        a.files.length > 0 && h('label', {}, mixed ? 'Or put them all on one day' : 'Day', h('input', { type: 'date', value: shown, onchange: (e) => { a.day = e.target.value; addPage(); } }))))),
    h('div', { class: 'foot' }, h('div', { class: 'wrap', style: { width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' } }, foot))));
  $('#over .scroll').scrollTop = y;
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
    data = out; remember(); a.many = Object.keys(groups).length > 1; a.done = Object.keys(groups).sort().pop();
  } catch (e) { a.bad = e.code === 'unreadable' ? 'One of the files can’t be read any more. Leave it out and choose it again.' : why(e); }
  a.sending = false; document.removeEventListener('visibilitychange', stay); removeEventListener('beforeunload', leaving);
  try { await awake?.release(); } catch { /* already released */ }
  draw();
}
async function sendOne(f, taken, show) {
  show();
  if (!f.up) { const s = await ask('start', { size: f.file.size, mime: f.file.type, taken, name: f.file.name, by: keep.get('name') }); f.up = s.up; f.sent = 0; }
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
  const known = data.trip.places.filter((p) => by.has(p.name)), others = [...by.keys()].filter((n) => !known.some((p) => p.name === n));
  if (!by.has(pin)) pin = data.moments.filter((m) => m.place).map((m) => m.place).pop() || '';
  const path = data.moments.map((m) => known.find((p) => p.name === m.place)).filter(Boolean).filter((p, i, a) => p !== a[i - 1]);
  const line = path.map((p, i) => { if (!i) return `M${p.x} ${p.y}`; const q = path[i - 1]; return `Q${(p.x + q.x) / 2 - (p.y - q.y) * 0.18} ${(p.y + q.y) / 2 + (p.x - q.x) * 0.18} ${p.x} ${p.y}`; }).join('');
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 390 430'); svg.setAttribute('aria-hidden', 'true');
  const draw1 = (o) => { const p = document.createElementNS(ns, 'path'); Object.entries(o).forEach(([k, v]) => p.setAttribute(k, v)); svg.append(p); };
  draw1({ fill: '#6FB9A8', d: 'M55 145C48 100 105 72 150 86C178 62 222 50 248 72C290 78 338 96 348 145C358 192 346 232 326 266C296 296 258 268 234 288C206 308 192 340 162 366C134 380 104 354 110 312C114 274 90 258 80 226C70 200 60 178 55 145ZM232 348C246 324 280 332 290 356C298 390 272 416 250 404C228 392 222 370 232 348ZM316 316C334 306 354 320 350 340C342 356 318 352 312 338Z' });
  draw1({ fill: '#2E7F73', d: 'M88 150C120 110 160 118 176 150C196 128 226 136 232 168C200 196 120 198 88 150Z' });
  if (line) draw1({ fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': '2 11', d: line });
  const here = by.get(pin), choose = (n) => () => { pin = n; draw(); };
  const last = (l) => l[l.length - 1];
  return h('main', { class: 'map' }, h('div', { class: 'wrap' }, h('h1', {}, 'Where we’ve been'),
    h('div', { class: 'land' }, svg, known.map((p) => h('button', { class: 'pin', type: 'button', 'aria-pressed': String(p.name === pin), style: { left: p.x / 3.9 + '%', top: p.y / 4.3 + '%' }, onclick: choose(p.name) }, h('span', { class: 'dot' }, photo(last(by.get(p.name)).items[0], '')), h('b', {}, p.name)))),
    here ? h('section', { class: 'card', 'aria-live': 'polite' }, h('span', { class: 'shot' }, photo(last(here).items[0], '')), h('div', {}, h('h2', {}, pin), h('p', { class: 'soft' }, count(here.length, 'moment') + ', ' + [...new Set(here.map((m) => fmt(m.taken, { weekday: 'long' })))].join(' and ')),
      h('button', { class: 'plain', type: 'button', onclick: () => { day = here[0].taken.slice(0, 10); go({ v: 'journal' }); const el = document.getElementById('m-' + here[0].id); if (el) el.scrollIntoView({ block: 'center' }); } }, 'Open in the journal')))
      : h('section', { class: 'card' }, h('p', {}, 'Places appear here once a moment has one.')),
    others.length > 0 && h('div', { class: 'others' }, h('p', {}, 'Other places'), h('div', { class: 'chips' }, others.map((n) => h('button', { type: 'button', 'aria-pressed': String(n === pin), onclick: choose(n) }, n))))));
}

// ---- Sheets
function closeSheet() { sheet.replaceChildren(); }
function openSheet(title, ...kids) {
  $('#toast').textContent = '';
  sheet.replaceChildren(h('div', { class: 'shade', onclick: (e) => { if (e.target === e.currentTarget) closeSheet(); } }, h('div', { class: 'sheet', role: 'dialog', 'aria-label': title }, h('header', {}, h('h2', {}, title), h('button', { class: 'round', type: 'button', 'aria-label': 'Close', onclick: closeSheet }, icon('x'))), kids)));
  sheet.querySelector('button').focus({ preventScroll: true });
}
function inviteSheet() {
  const url = (k) => location.origin + location.pathname + '#' + k;
  const row = (who, can, k) => { const b = h('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(url(k)); b.textContent = 'Copied'; } catch { b.replaceWith(h('input', { type: 'text', readonly: true, 'aria-label': who + ' link', value: url(k), onfocus: (e) => e.target.select() })); } } }, 'Copy link'); return h('div', { class: 'link' }, h('div', {}, h('b', {}, who), h('p', { class: 'soft' }, can)), b); };
  openSheet('Invite family', row('On the trip', 'Can add photos and videos', data.keys.trip), row('At home', 'Can look, heart and comment', data.keys.home), h('p', { class: 'soft' }, 'Anyone who has a link can open the journal, so only send it to family.'));
}
function removeSheet(m) {
  const b = h('button', { class: 'main', type: 'button', onclick: async () => {
    b.disabled = true; b.textContent = 'Removing';
    try { const out = await ask('remove', { id: m.id }); closeSheet(); data = out; remember(); history.back(); toast('Removed. The files are in the Drive bin for 30 days.'); } catch (e) { b.disabled = false; b.textContent = 'Remove'; toast(why(e)); }
  } }, 'Remove');
  openSheet('Remove this moment?', h('p', {}, 'It disappears from the journal for everyone. Its files move to the Google Drive bin.'), b);
}

// ---- Opening the journal
function screen(title, ...kids) { over.replaceChildren(); page.replaceChildren(h('main', { class: 'full' }, h('div', { class: 'art' }, h('img', { src: 'panorama.svg', alt: '' }), h('div', { class: 'wrap' }, h('h1', {}, title))), h('div', { class: 'body wrap' }, kids))); }
function linkScreen(note) {
  const i = h('input', { type: 'text', autocapitalize: 'none', autocomplete: 'off', placeholder: 'Paste the link here' });
  screen('Open your family link', h('p', {}, note || 'Tap the link your family sent you, or paste it here.'), h('label', {}, 'Family link', i), h('button', { class: 'main', type: 'button', onclick: () => { const k = i.value.trim().split('#').pop(); if (k.length > 19) { location.hash = k; } else toast('That doesn’t look like a family link.'); } }, 'Open the journal'));
}
function joinScreen() {
  const i = h('input', { type: 'text', maxlength: 40, autocomplete: 'nickname', enterkeyhint: 'go', placeholder: role() === 'trip' ? 'Mum, Dad, Sis' : 'Grandma, Uncle, Auntie' });
  const ok = () => { if (!i.value.trim()) return i.focus(); keep.set('name', i.value.trim()); scrollTo(0, 0); draw(true); };
  i.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
  screen('Come along to ' + data.trip.title, h('p', {}, role() === 'trip' ? 'Add photos and videos each day, and your family at home can follow along.' : 'See each day of our holiday as it happens. Send a heart or leave a comment any time.'), h('label', {}, 'What should we call you?', i), h('button', { class: 'main', type: 'button', onclick: ok }, 'Open the journal'), h('p', { class: 'small' }, 'No account or password. Please keep the link within the family.'));
}
const remember = () => keep.set('last', JSON.stringify({ key, data }));
function take(out) {
  const same = JSON.stringify(out) === JSON.stringify(data); data = out; remember();
  if (!same && keep.get('name') && !(view.v === 'add')) draw();
}
async function open() {
  key = decodeURIComponent(location.hash.slice(1)) || keep.get('key'); data = null; view = { v: 'journal' };
  if (!key) return linkScreen();
  if (!location.hash) history.replaceState(view, '', '#' + key); else history.replaceState(view, '');
  try { const l = JSON.parse(keep.get('last')); if (l.key === key) data = l.data; } catch { /* first visit */ }
  const mine = key, start = () => { document.title = data.trip.title + ' journal'; if (keep.get('name')) draw(true); else joinScreen(); };
  if (data) start(); else screen('Family journal', h('p', { role: 'status' }, 'Opening'));
  try { const out = await ask('load'); if (key !== mine) return; keep.set('key', key); if (data) take(out); else { data = out; remember(); start(); } }
  catch (e) {
    if (e.code === 'link') { keep.set('key', ''); keep.set('last', ''); data = null; return linkScreen(WHY.link); }
    if (data) toast('Showing what was saved on this phone.'); else screen('Family journal', h('p', {}, why(e)), h('button', { class: 'main', type: 'button', onclick: open }, 'Try again'));
  }
}
async function refresh() { if (!data || !keep.get('name') || document.visibilityState !== 'visible' || (add && add.sending)) return; const k = key; if (missing.size) { missing.clear(); if (view.v !== 'add') draw(); } try { const out = await ask('load', {}, 1); if (k === key && !(add && add.sending)) take(out); } catch { /* next time */ } }
setInterval(refresh, 60000);
document.addEventListener('visibilitychange', refresh);
addEventListener('hashchange', open);
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (sheet.firstChild) closeSheet(); else if (view.v === 'moment' || (view.v === 'add' && !(add && add.sending))) history.back(); });
open();
