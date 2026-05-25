// =============================================
// SERVICE WORKER — Anime Tracker
//
// Il service worker è uno script che gira in background,
// separato dalla pagina. Ha due compiti principali:
//
// 1. INSTALL: scarica e mette in cache i file dell'app
//    la prima volta che viene installata
//
// 2. FETCH: intercetta ogni richiesta di rete e decide
//    se rispondere dalla cache o da internet
//
// Questo permette all'app di funzionare OFFLINE
// (o con connessione lenta) una volta installata.
// =============================================

const CACHE_NAME = 'anime-tracker-v2';

// File dell'app da mettere in cache al primo avvio
const FILE_DA_CACHARE = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './manifest.json',
    './icon-192.png',
    './icon-512.png'
];

// =============================================
// EVENTO INSTALL
// Scatta quando il service worker viene installato per la prima volta.
// Apriamo la cache e scarichiamo tutti i file statici.
// =============================================
self.addEventListener('install', function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function(cache) {
            return cache.addAll(FILE_DA_CACHARE);
        })
    );
    // Forza l'attivazione immediata senza aspettare che le vecchie tab vengano chiuse
    self.skipWaiting();
});

// =============================================
// EVENTO ACTIVATE
// Scatta quando il service worker diventa attivo.
// Approfittiamo per eliminare le cache vecchie (versioni precedenti).
// =============================================
self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches.keys().then(function(chiavi) {
            return Promise.all(
                chiavi
                    .filter(function(chiave) { return chiave !== CACHE_NAME; })
                    .map(function(chiave) { return caches.delete(chiave); })
            );
        })
    );
    // Prende il controllo di tutte le tab aperte subito
    self.clients.claim();
});

// =============================================
// EVENTO FETCH
// Intercetta OGNI richiesta HTTP fatta dalla pagina.
//
// Strategia usata:
// - File dell'app (HTML/CSS/JS/icone): CACHE FIRST
//   → risponde dalla cache, velocissimo, funziona offline
//
// - API Jikan e immagini MyAnimeList: NETWORK FIRST
//   → prova internet, se fallisce usa la cache come fallback
//   → così i dati delle ricerche sono sempre aggiornati
// =============================================
self.addEventListener('fetch', function(event) {
    const url = event.request.url;

    // Per le chiamate API e immagini esterne: network first
    if (url.includes('jikan.moe') || url.includes('myanimelist.net')) {
        event.respondWith(
            fetch(event.request)
                .catch(function() {
                    // Se la rete non è disponibile, prova dalla cache
                    return caches.match(event.request);
                })
        );
        return;
    }

    // Per tutto il resto (file locali dell'app): cache first
    event.respondWith(
        caches.match(event.request).then(function(cached) {
            if (cached) return cached; // risposta dalla cache ⚡
            // Non in cache? Scarica dalla rete e metti in cache per dopo
            return fetch(event.request).then(function(response) {
                // Cloniamo la risposta perché può essere "letta" solo una volta
                const copia = response.clone();
                caches.open(CACHE_NAME).then(function(cache) {
                    cache.put(event.request, copia);
                });
                return response;
            });
        })
    );
});
