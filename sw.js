/* Letter Bug offline support. Everything is saved on the device the first
   time it opens, so it keeps working with no internet. Change the version
   name whenever files change so devices pick up the new copy. */
const CACHE = 'letterbug-v1';
const FILES = [
  './',
  'index.html',
  'css/app.css',
  'js/glyphs.js',
  'js/data.js',
  'js/lines.js',
  'js/audio.js',
  'js/tracer.js',
  'js/app.js',
  'voice/index.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

// The voice recordings. Their file names change whenever they are re-recorded.
try { importScripts('voice/index.js'); } catch (e) { /* no recordings: the device's voice is used */ }
const V = self.VoiceLines || {};
const VOICE = V.normal ? V.normal.packs : [];
const VOICE_ALL = VOICE.concat(V.slow ? V.slow.packs : []).map(f => new URL(f, self.location).href);
const isVoice = url => /\/voice\/[^/]+\.bin$/.test(url);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES)
        // The recordings are big, so one that fails must not stop the rest.
        .then(() => Promise.all(VOICE.map(f => c.match(f).then(hit => hit || c.add(f)).catch(() => {})))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(names.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => caches.open(CACHE))
      .then(c => c.keys().then(saved => Promise.all(                 // drop recordings that were replaced
        saved.filter(r => isVoice(r.url) && !VOICE_ALL.includes(r.url)).map(r => c.delete(r)))))
      .then(() => self.clients.claim())
  );
});

// Answer from the saved copy straight away, and refresh it in the background.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async cache => {
      const saved = await cache.match(req, { ignoreSearch: true });
      if (saved && isVoice(req.url)) return saved;                   // a recording never changes
      const fresh = fetch(req)
        .then(res => { if (res.ok) cache.put(req, res.clone()); return res; })
        .catch(() => saved);
      return saved || fresh;
    })
  );
});
