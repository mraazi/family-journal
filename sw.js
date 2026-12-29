'use strict';
// Keeps a copy of the app's own files, so it opens quickly and without signal.
// It never touches the journal: posts, pictures and logins don't pass through here.
// Change V together with every ?v= in index.html.
const V = '11', BOX = 'journal-app-' + V;
const FILES = ['./', 'theme.js?v=' + V, 'style.css?v=' + V, 'config.js?v=' + V, 'app.js?v=' + V, 'icon-192.png'].map((f) => new URL(f, self.registration.scope).href);
const HOME = FILES[0];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(BOX).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('journal-app-') && k !== BOX).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
const saved = async (f) => (await caches.open(BOX)).match(f);
// The page itself: the newest one, or the saved copy when there is no signal or it takes over 4 seconds.
async function home(request) {
  const live = fetch(request), slow = new Promise((r) => setTimeout(r, 4000));
  live.catch(() => {});
  try { const r = await Promise.race([live, slow]); if (r && r.ok) return r; } catch { /* no signal */ }
  return (await saved(HOME)) || live;
}
self.addEventListener('fetch', (e) => {
  const q = e.request, url = new URL(q.url); url.hash = '';
  if (q.method !== 'GET' || url.origin !== self.location.origin) return;
  if (q.mode === 'navigate') { url.search = ''; if (url.href === HOME || url.href === HOME + 'index.html') e.respondWith(home(q)); return; }
  if (FILES.includes(url.href)) e.respondWith(saved(url.href).then((r) => r || fetch(q)));
});
