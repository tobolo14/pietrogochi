// Tiene in memoria tutto il gioco. VERSIONE la scrive tools/versione.mjs.
const VERSIONE = 'pietrogochi-8879eec359';
const FILES = ["./","app.js","game.js","icons/icona-180.png","icons/icona-192.png","icons/icona-512.png","icons/icona-maskable-512.png","index.html","manifest.webmanifest","pietro.glb","pietro3d.js","pwa.js","vendor/fonts/fonts.css","vendor/fonts/lilita-one-latin-400-normal.woff2","vendor/fonts/nunito-latin-600-normal.woff2","vendor/fonts/nunito-latin-800-normal.woff2","vendor/fonts/nunito-latin-900-normal.woff2","vendor/three/build/three.module.js","vendor/three/examples/jsm/controls/OrbitControls.js","vendor/three/examples/jsm/environments/RoomEnvironment.js","vendor/three/examples/jsm/loaders/GLTFLoader.js","vendor/three/examples/jsm/utils/BufferGeometryUtils.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('pietrogochi-') && n !== VERSIONE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSIONE).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
