// Sovellusrunko välimuistiin; kuunneltu musiikki tallentuu erikseen ja palvellaan Range-pyyntöihin.
// VERSION on sovellustiedostojen tiiviste: päivitä komennolla node tests/stamp-sw.mjs
const VERSION = '4a912fa23031';
const SHELL = 'assistentti-shell-' + VERSION, MUSIC = 'assistentti-music-v1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'chemistry.js', 'data.js', 'questions.js', 'art.js', 'state.js', 'audio.js', 'manifest.webmanifest', 'icon.svg', 'apple-touch-icon.png'];
// cache: 'reload' ohittaa selaimen HTTP-välimuistin, ettei vanhoja ja uusia moduuleja sekoitu.
// Ei skipWaiting-kutsua: päivitys otetaan käyttöön vasta, kun peli avataan seuraavan kerran.
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(k => k.startsWith('assistentti-shell') && k !== SHELL).map(k => caches.delete(k))))));

const downloading = new Set();
async function music(event) {
  const req = event.request, cache = await caches.open(MUSIC);
  const hit = await cache.match(req.url);
  if (!hit) {
    // vain yksi kokonainen lataus kappaletta kohti kerrallaan
    if (!downloading.has(req.url)) {
      downloading.add(req.url);
      event.waitUntil(fetch(req.url).then(r => r.status === 200 ? cache.put(req.url, r) : null).catch(() => {})
        .finally(() => downloading.delete(req.url)));
    }
    return fetch(req);
  }
  const range = req.headers.get('range');
  if (!range) return hit;
  const buf = await hit.arrayBuffer();
  const [, a, b] = range.match(/bytes=(\d*)-(\d*)/) || [];
  const start = a ? +a : 0, end = b ? Math.min(+b, buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  if (url.pathname.endsWith('.mp3')) return e.respondWith(music(e));
  e.respondWith(caches.open(SHELL).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
