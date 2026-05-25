// =============================================
// LOCALSTORAGE
// =============================================
const CHIAVE = 'anime-tracker';

function leggiDati() {
    const raw = localStorage.getItem(CHIAVE);
    if (raw) return JSON.parse(raw);
    return { 'in-corso': [], 'da-vedere': [], 'completati': [] };
}
function scriviDati(dati) {
    localStorage.setItem(CHIAVE, JSON.stringify(dati));
}
function trovaLista(id) {
    const dati = leggiDati();
    for (const l of ['in-corso', 'da-vedere', 'completati']) {
        if (dati[l].some(a => a.id === id)) return l;
    }
    return null;
}
function trovaDatiAnime(id) {
    const dati = leggiDati();
    for (const l of ['in-corso', 'da-vedere', 'completati']) {
        const a = dati[l].find(a => a.id === id);
        if (a) return a;
    }
    return null;
}


// =============================================
// CACHE RISULTATI API
// Salviamo i dati completi degli anime trovati in memoria,
// così non dobbiamo usare attributi HTML per la trama (che è lunga)
// =============================================
let risultatiCache = {};


// =============================================
// TOGGLE LINGUA
// =============================================
document.getElementById('toggle-lingua').addEventListener('click', function() {
    document.body.classList.toggle('lingua-en');
});


// =============================================
// RENDER
// =============================================
function renderizzaTutte() {
    renderizzaSezione('in-corso');
    renderizzaSezione('da-vedere');
    renderizzaSezione('completati');
    aggiornachipGeneri(); // aggiorna i chip del tab attivo
}

function renderizzaSezione(lista) {
    const dati  = leggiDati();
    const anime = dati[lista];
    const grid  = document.querySelector('#' + lista + ' .anime-grid');

    if (anime.length === 0) {
        grid.innerHTML = '<p class="lista-vuota">Nessun anime ancora.<br>Cercane uno nella barra qui sopra!</p>';
        return;
    }
    grid.innerHTML = anime.map(a => creaCard(a, lista)).join('');
}

function creaCard(anime, lista) {
    // Generi: max 3 chip piccoli. "Isekai" ottiene colore speciale.
    const generiHtml = (anime.generi || []).slice(0, 3).map(g =>
        `<span class="card-genere-chip ${g === 'Isekai' ? 'isekai' : ''}">${g}</span>`
    ).join('');

    const azioni = `
        <div class="card-azioni">
            <button class="btn-sposta"  data-id="${anime.id}" title="Sposta">✏️</button>
            <button class="btn-rimuovi" data-id="${anime.id}" data-lista="${lista}" title="Rimuovi">🗑</button>
        </div>`;

    // Entrambi i titoli sempre presenti: CSS decide quale mostrare
    const titoliHtml = `
        <h3 class="titolo-orig">${anime.titolo}</h3>
        <h3 class="titolo-en">${anime.titolo_en || anime.titolo}</h3>`;

    if (lista === 'in-corso') {
        const totale = anime.episodiTotali
            ? `<span class="ep-totale">/ ${anime.episodiTotali}</span>` : '';
        return `
            <div class="anime-card" data-id="${anime.id}">
                <img src="${anime.immagine}" alt="${anime.titolo}">
                <div class="anime-info">
                    ${titoliHtml}
                    <div class="card-generi">${generiHtml}</div>
                    <div class="episodio-tracker">
                        <span class="ep-label">Episodio</span>
                        <div class="ep-controlli">
                            <button class="ep-btn ep-meno" data-id="${anime.id}">−</button>
                            <span class="ep-numero">${anime.episodio}</span>
                            ${totale}
                            <button class="ep-btn ep-piu" data-id="${anime.id}">+</button>
                        </div>
                    </div>
                    ${azioni}
                </div>
            </div>`;
    }
    if (lista === 'da-vedere') {
        const labels = { alta: '⭐ Alta priorità', media: '★ Media priorità', bassa: '☆ Bassa priorità' };
        return `
            <div class="anime-card" data-id="${anime.id}">
                <img src="${anime.immagine}" alt="${anime.titolo}">
                <div class="anime-info">
                    ${titoliHtml}
                    <div class="card-generi">${generiHtml}</div>
                    <span class="priorita ${anime.priorita}">${labels[anime.priorita]}</span>
                    ${azioni}
                </div>
            </div>`;
    }
    if (lista === 'completati') {
        const labels = { completato: '✅ Completato', droppato: '❌ Droppato', 'in-attesa': '⏸ In attesa' };
        return `
            <div class="anime-card" data-id="${anime.id}">
                <img src="${anime.immagine}" alt="${anime.titolo}">
                <div class="anime-info">
                    ${titoliHtml}
                    <div class="card-generi">${generiHtml}</div>
                    <span class="stato ${anime.stato}">${labels[anime.stato]}</span>
                    ${azioni}
                </div>
            </div>`;
    }
}


// =============================================
// CHIP GENERI (filtro per tab attivo)
// =============================================
let filtroGenereAttivo = 'tutti';

function tabAttivo() {
    const tab = document.querySelector('.tab.active');
    return tab ? tab.dataset.tab : 'in-corso';
}

function aggiornachipGeneri() {
    const lista  = tabAttivo();
    const dati   = leggiDati();
    const anime  = dati[lista];
    const container = document.getElementById('filtro-generi');

    // Raccogli tutti i generi unici presenti in questa lista
    const generiSet = new Set();
    anime.forEach(a => (a.generi || []).forEach(g => generiSet.add(g)));

    if (generiSet.size === 0) { container.innerHTML = ''; return; }

    let html = `<button class="chip-genere ${filtroGenereAttivo === 'tutti' ? 'active' : ''}" data-genere="tutti">Tutti</button>`;
    [...generiSet].sort().forEach(g => {
        html += `<button class="chip-genere ${filtroGenereAttivo === g ? 'active' : ''}" data-genere="${g}">${g}</button>`;
    });
    container.innerHTML = html;
}

document.getElementById('filtro-generi').addEventListener('click', function(e) {
    if (!e.target.classList.contains('chip-genere')) return;
    filtroGenereAttivo = e.target.dataset.genere;
    applicaFiltri();
    aggiornachipGeneri();
});


// =============================================
// RICERCA NEI SALVATI
// =============================================
document.getElementById('filtro-testo').addEventListener('input', applicaFiltri);

function applicaFiltri() {
    const testo  = document.getElementById('filtro-testo').value.toLowerCase().trim();
    const lista  = tabAttivo();
    const dati   = leggiDati();
    let anime    = dati[lista];

    // Filtro per testo (cerca in titolo orig e EN)
    if (testo) {
        anime = anime.filter(a =>
            a.titolo.toLowerCase().includes(testo) ||
            (a.titolo_en || '').toLowerCase().includes(testo)
        );
    }

    // Filtro per genere
    if (filtroGenereAttivo !== 'tutti') {
        anime = anime.filter(a => (a.generi || []).includes(filtroGenereAttivo));
    }

    const grid = document.querySelector('#' + lista + ' .anime-grid');
    if (anime.length === 0) {
        grid.innerHTML = '<p class="lista-vuota">Nessun risultato trovato.</p>';
        return;
    }
    grid.innerHTML = anime.map(a => creaCard(a, lista)).join('');
}

// Reset filtri al cambio tab
function resetFiltri() {
    filtroGenereAttivo = 'tutti';
    document.getElementById('filtro-testo').value = '';
}


// =============================================
// TAB NAVIGATION
// =============================================
const tabs    = document.querySelectorAll('.tab');
const sezioni = document.querySelectorAll('.tab-content');

tabs.forEach(tab => {
    tab.addEventListener('click', function() {
        tabs.forEach(t    => t.classList.remove('active'));
        sezioni.forEach(s => s.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab).classList.add('active');
        resetFiltri();
        renderizzaTutte();
    });
});


// =============================================
// EVENT DELEGATION — click sulle card
// =============================================
document.querySelector('main').addEventListener('click', function(e) {

    // Episodio +
    if (e.target.classList.contains('ep-piu')) {
        const id   = parseInt(e.target.dataset.id);
        const card = e.target.closest('.anime-card');
        const el   = card.querySelector('.ep-numero');
        const dati = leggiDati();
        const anime = dati['in-corso'].find(a => a.id === id);
        if (!anime) return;

        // Cap: non andare oltre il totale
        if (anime.episodiTotali && anime.episodio >= anime.episodiTotali) return;

        anime.episodio++;
        el.textContent = anime.episodio;
        scriviDati(dati);

        // Auto-completamento quando si raggiunge l'ultimo episodio
        if (anime.episodiTotali && anime.episodio >= anime.episodiTotali) {
            setTimeout(() => completaAnime(id), 600);
        }
        return;
    }

    // Episodio −
    if (e.target.classList.contains('ep-meno')) {
        const id   = parseInt(e.target.dataset.id);
        const card = e.target.closest('.anime-card');
        const el   = card.querySelector('.ep-numero');
        const dati = leggiDati();
        const anime = dati['in-corso'].find(a => a.id === id);
        if (!anime || anime.episodio <= 0) return;
        anime.episodio--;
        el.textContent = anime.episodio;
        scriviDati(dati);
        return;
    }

    // Rimuovi
    if (e.target.classList.contains('btn-rimuovi')) {
        const id    = parseInt(e.target.dataset.id);
        const lista = e.target.dataset.lista;
        const dati  = leggiDati();
        dati[lista] = dati[lista].filter(a => a.id !== id);
        scriviDati(dati);
        renderizzaSezione(lista);
        aggiornachipGeneri();
        return;
    }

    // Sposta
    if (e.target.classList.contains('btn-sposta')) {
        const anime = trovaDatiAnime(parseInt(e.target.dataset.id));
        if (anime) apriModal(anime);
        return;
    }

    // Click sulla card (non su un bottone) → apri dettaglio
    const card = e.target.closest('.anime-card');
    if (card && card.dataset.id && !e.target.closest('button')) {
        apriDettaglio(parseInt(card.dataset.id));
    }
});


// =============================================
// AUTO-COMPLETAMENTO EPISODI
// =============================================
function completaAnime(id) {
    const dati  = leggiDati();
    const anime = dati['in-corso'].find(a => a.id === id);
    if (!anime) return;

    dati['in-corso']  = dati['in-corso'].filter(a => a.id !== id);
    dati['completati'].push({
        id:        anime.id,
        titolo:    anime.titolo,
        titolo_en: anime.titolo_en,
        immagine:  anime.immagine,
        generi:    anime.generi,
        trama:     anime.trama,
        score:     anime.score,
        anno:      anime.anno,
        episodiTotali: anime.episodiTotali,
        stato:     'completato'
    });
    scriviDati(dati);
    renderizzaTutte();

    const nome = document.body.classList.contains('lingua-en')
        ? (anime.titolo_en || anime.titolo)
        : anime.titolo;
    mostraToast(`🎉 "${nome}" completato!`);
}


// =============================================
// TOAST
// =============================================
function mostraToast(messaggio) {
    const toast = document.getElementById('toast');
    toast.textContent = messaggio;
    toast.classList.remove('nascosto');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.add('nascosto'), 3500);
}


// =============================================
// RICERCA ESTERNA (Jikan API)
// =============================================
const searchInput   = document.getElementById('search-input');
const searchBtn     = document.getElementById('search-btn');
const searchResults = document.getElementById('search-results');

async function cercaAnime() {
    const testo = searchInput.value.trim();
    if (!testo) return;

    searchResults.classList.remove('nascosto');
    searchResults.innerHTML = '<p class="search-messaggio">⏳ Ricerca in corso...</p>';
    searchBtn.disabled = true;

    try {
        const url = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(testo)}&limit=12`;
        const res = await fetch(url);
        const json = await res.json();

        if (!json.data || json.data.length === 0) {
            searchResults.innerHTML = '<p class="search-messaggio">Nessun anime trovato.</p>';
            return;
        }

        // Salva nella cache e mostra i risultati
        risultatiCache = {};
        json.data.forEach(a => { risultatiCache[a.mal_id] = a; });
        mostraRisultati(json.data, testo);

    } catch {
        searchResults.innerHTML = '<p class="search-messaggio">❌ Errore di rete. Riprova.</p>';
    } finally {
        searchBtn.disabled = false;
    }
}

function mostraRisultati(lista, query) {
    let html = `<p class="search-titolo">Risultati per "${query}"</p><div class="risultati-grid">`;

    lista.forEach(anime => {
        const id  = anime.mal_id;
        const gia = trovaLista(id);
        html += `
            <div class="anime-card">
                <img src="${anime.images.jpg.image_url}" alt="${anime.title}">
                <div class="anime-info">
                    <h3 class="titolo-orig">${anime.title}</h3>
                    <h3 class="titolo-en">${anime.title_english || anime.title}</h3>
                </div>
                <button class="btn-aggiungi ${gia ? 'aggiunto' : ''}"
                    data-id="${id}" ${gia ? 'disabled' : ''}
                >${gia ? '✓ Aggiunto' : '+ Aggiungi'}</button>
            </div>`;
    });

    html += '</div>';
    searchResults.innerHTML = html;
}

searchBtn.addEventListener('click', cercaAnime);
searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') cercaAnime(); });

searchResults.addEventListener('click', function(e) {
    if (!e.target.classList.contains('btn-aggiungi') || e.target.disabled) return;
    const id    = parseInt(e.target.dataset.id);
    const raw   = risultatiCache[id];
    if (!raw) return;

    // Costruiamo l'oggetto con tutti i campi da salvare
    const anime = {
        id:            id,
        titolo:        raw.title,
        titolo_en:     raw.title_english || raw.title,
        immagine:      raw.images.jpg.image_url,
        episodiTotali: raw.episodes || null,
        generi: [
            ...(raw.genres       || []),
            ...(raw.themes       || []),
            ...(raw.demographics || [])
        ].map(g => g.name),
        trama:  raw.synopsis || '',
        score:  raw.score    || null,
        anno:   raw.year     || null,
    };
    apriModal(anime);
});


// =============================================
// MODAL AGGIUNTA / SPOSTAMENTO
// =============================================
let animeCorrente = null;

function apriModal(anime) {
    animeCorrente = anime;
    document.getElementById('modal-img').src   = anime.immagine;
    document.getElementById('modal-titolo').textContent = anime.titolo;
    document.getElementById('modal-episodi').textContent =
        anime.episodiTotali ? `${anime.episodiTotali} episodi` : '';
    document.getElementById('modal-priorita').classList.add('nascosto');
    document.getElementById('modal-overlay').classList.remove('nascosto');
}

function chiudiModal() {
    document.getElementById('modal-overlay').classList.add('nascosto');
    animeCorrente = null;
}

document.getElementById('modal-chiudi').addEventListener('click', chiudiModal);
document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-overlay')) chiudiModal();
});

document.querySelectorAll('.modal-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        const scelta = this.dataset.lista;
        if (scelta === 'da-vedere') {
            document.getElementById('modal-priorita').classList.remove('nascosto');
            return;
        }
        salvaAnime(scelta, null);
    });
});

document.querySelectorAll('.priorita-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        salvaAnime('da-vedere', this.dataset.priorita);
    });
});

function salvaAnime(scelta, priorita) {
    if (!animeCorrente) return;
    const dati = leggiDati();

    // Salva episodio corrente se stava guardando
    const vecchio = dati['in-corso'].find(a => a.id === animeCorrente.id);
    const episodioSalvato = vecchio ? vecchio.episodio : (animeCorrente.episodio || 1);

    // Rimuovi da tutte le liste
    ['in-corso', 'da-vedere', 'completati'].forEach(l => {
        dati[l] = dati[l].filter(a => a.id !== animeCorrente.id);
    });

    // Campi base comuni a tutte le liste
    const base = {
        id:            animeCorrente.id,
        titolo:        animeCorrente.titolo,
        titolo_en:     animeCorrente.titolo_en,
        immagine:      animeCorrente.immagine,
        generi:        animeCorrente.generi,
        trama:         animeCorrente.trama,
        score:         animeCorrente.score,
        anno:          animeCorrente.anno,
        episodiTotali: animeCorrente.episodiTotali,
    };

    let nuovo;
    let listaTarget;

    if (scelta === 'in-corso') {
        listaTarget = 'in-corso';
        nuovo = { ...base, episodio: episodioSalvato };
    } else if (scelta === 'da-vedere') {
        listaTarget = 'da-vedere';
        nuovo = { ...base, priorita };
    } else {
        listaTarget = 'completati';
        nuovo = { ...base, stato: scelta };
    }

    dati[listaTarget].push(nuovo);
    scriviDati(dati);
    renderizzaTutte();
    chiudiModal();

    // Aggiorna bottone nei risultati se visibile
    const btnRes = searchResults.querySelector(`[data-id="${nuovo.id}"]`);
    if (btnRes) { btnRes.textContent = '✓ Aggiunto'; btnRes.classList.add('aggiunto'); btnRes.disabled = true; }
}


// =============================================
// MODAL DETTAGLIO
// =============================================
let animeDettaglio = null; // anime aperto nel pannello dettaglio

function apriDettaglio(id) {
    const anime = trovaDatiAnime(id);
    if (!anime) return;
    animeDettaglio = anime;

    const lista = trovaLista(id);

    document.getElementById('dettaglio-img').src = anime.immagine;
    document.getElementById('dettaglio-titolo-orig').textContent = anime.titolo;
    document.getElementById('dettaglio-titolo-en').textContent   = anime.titolo_en || anime.titolo;

    // Stats
    document.getElementById('dettaglio-score').textContent =
        anime.score ? `⭐ ${anime.score}` : '';
    document.getElementById('dettaglio-anno').textContent =
        anime.anno  ? `📅 ${anime.anno}` : '';
    document.getElementById('dettaglio-stato-anime').textContent =
        anime.episodiTotali ? `📺 ${anime.episodiTotali} ep.` : '';

    // Generi
    const generiEl = document.getElementById('dettaglio-generi-lista');
    generiEl.innerHTML = (anime.generi || []).map(g =>
        `<span class="dettaglio-genere-chip ${g === 'Isekai' ? 'isekai' : ''}">${g}</span>`
    ).join('');

    // Trama
    document.getElementById('dettaglio-trama').textContent =
        anime.trama || 'Nessuna trama disponibile.';

    // Sezione episodio: solo se "in corso"
    const epSection = document.getElementById('dettaglio-ep-section');
    if (lista === 'in-corso') {
        epSection.classList.remove('nascosto');
        const input = document.getElementById('dettaglio-ep-input');
        input.value = anime.episodio || 1;
        input.max   = anime.episodiTotali || 9999;
        document.getElementById('dettaglio-ep-totale').textContent =
            anime.episodiTotali ? `/ ${anime.episodiTotali}` : '';
    } else {
        epSection.classList.add('nascosto');
    }

    document.getElementById('modal-dettaglio').classList.remove('nascosto');
}

function chiudiDettaglio() {
    document.getElementById('modal-dettaglio').classList.add('nascosto');
    animeDettaglio = null;
}

document.getElementById('dettaglio-chiudi').addEventListener('click', chiudiDettaglio);
document.getElementById('modal-dettaglio').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-dettaglio')) chiudiDettaglio();
});

// +/- nel dettaglio
document.getElementById('dettaglio-ep-piu').addEventListener('click', function() {
    const input = document.getElementById('dettaglio-ep-input');
    const max   = parseInt(input.max) || 9999;
    const val   = parseInt(input.value) || 0;
    if (val < max) input.value = val + 1;
});
document.getElementById('dettaglio-ep-meno').addEventListener('click', function() {
    const input = document.getElementById('dettaglio-ep-input');
    const val   = parseInt(input.value) || 0;
    if (val > 0) input.value = val - 1;
});

// Salva episodio dal dettaglio
document.getElementById('dettaglio-ep-salva').addEventListener('click', function() {
    if (!animeDettaglio) return;
    const input    = document.getElementById('dettaglio-ep-input');
    let nuovoEp    = parseInt(input.value) || 0;
    const maxEp    = animeDettaglio.episodiTotali;

    // Cap
    if (maxEp && nuovoEp > maxEp) nuovoEp = maxEp;
    input.value = nuovoEp;

    const dati  = leggiDati();
    const anime = dati['in-corso'].find(a => a.id === animeDettaglio.id);
    if (!anime) return;

    anime.episodio = nuovoEp;
    scriviDati(dati);
    renderizzaSezione('in-corso');
    mostraToast('✅ Episodio aggiornato!');

    // Auto-completamento se si arriva all'ultimo
    if (maxEp && nuovoEp >= maxEp) {
        chiudiDettaglio();
        setTimeout(() => completaAnime(animeDettaglio.id), 400);
    }
});

// Sposta dal dettaglio: riusa il modal di aggiunta
document.getElementById('dettaglio-sposta').addEventListener('click', function() {
    if (!animeDettaglio) return;
    chiudiDettaglio();
    apriModal(animeDettaglio);
});


// =============================================
// AVVIO
// =============================================
renderizzaTutte();


// =============================================
// PWA — REGISTRAZIONE SERVICE WORKER
//
// Il service worker funziona solo se:
// 1. Il browser lo supporta (tutti i moderni sì)
// 2. La pagina è servita via HTTPS oppure da localhost
//    (Live Server su localhost va bene per il test)
//
// Una volta registrato, il browser lo installa in background.
// Da quel momento l'app funziona anche offline!
// =============================================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('./service-worker.js')
            .then(function(reg) {
                console.log('✅ Service Worker registrato:', reg.scope);
            })
            .catch(function(err) {
                console.warn('⚠️ Service Worker non registrato:', err);
            });
    });
}
