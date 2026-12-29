// Garde tout le jeu sur l'appareil. Changer VERSION à chaque mise à jour.
const VERSION = 'belle-rive-18';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'three.min.js', 'donnees.js', 'plans.js', 'moteur.js', 'flux.js', 'flux-jeu.js', 'smur.js', 'smur-vue.js', 'smur-jeu.js', 'critique.js', 'critique-jeu.js', 'carriere.js', 'carriere-jeu.js', 'modeles.js', 'vue.js', 'son.js', 'icones.js', 'jeu.js', 'police/figtree.woff2', 'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('belle-rive-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
