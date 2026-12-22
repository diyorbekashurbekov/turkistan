// Ойын файлдарын телефон жадынан береді, сондықтан интернет керек емес
const SHELL = 'shell-2b1250572c', FILES = ['./', 'index.html', 'boot.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'licenses.txt', 'assets/ui/splash.jpg', 'assets/ui/logo.png'];
addEventListener('install', e => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())); });
addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('shell-') && n !== SHELL).map(n => caches.delete(n)))).then(() => clients.claim())); });
addEventListener('fetch', e => { const u = new URL(e.request.url), sc = new URL(registration.scope); if (e.request.method !== 'GET' || u.origin !== sc.origin || !u.pathname.startsWith(sc.pathname)) return; const p = u.pathname.slice(sc.pathname.length); if (p === 'packs.json' || p.startsWith('pack-')) return;
  if (p === 'ander.json') { e.respondWith(new Response('[]', { headers: { 'content-type': 'application/json' } })); return; }
  e.respondWith((async () => { const key = sc.href + (e.request.mode === 'navigate' ? 'index.html' : p); return await (await caches.open(SHELL)).match(key) || await (await caches.open('game')).match(key) || fetch(e.request); })()); });
