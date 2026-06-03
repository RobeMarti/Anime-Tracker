// =============================================
// STORAGE — v3 (liste dinamiche)
// =============================================
const CHIAVE     = 'anime-tracker';
const CHIAVE_NAV = 'anime-tracker-nav';

const LISTA_COMPLETATI_DEF = { id: 'completati', nome: 'Completati', icona: '✅', removibile: false };

const ICONE_DISPONIBILI = [
    '▶','📋','⏳','🌟','❤️','🔥','📚','🎯','🏆','👁',
    '💎','⭐','🌙','💤','🎌','🗂','✨','🎭','📺','🌈'
];

function leggiTutto() {
    const raw = localStorage.getItem(CHIAVE);
    if (!raw) {
        return { settings: { liste: [LISTA_COMPLETATI_DEF] }, anime: { completati: [] } };
    }
    const parsed = JSON.parse(raw);
    if (!parsed.settings) return migraVecchioFormato(parsed);
    return parsed;
}

function migraVecchioFormato(vecchio) {
    const mappaListe = [
        { id: 'in-corso',  nome: 'In corso',  icona: '▶',  removibile: true },
        { id: 'da-vedere', nome: 'Da vedere', icona: '📋', removibile: true },
        LISTA_COMPLETATI_DEF,
    ];
    const listeAttive = mappaListe.filter(l =>
        l.id === 'completati' || (vecchio[l.id] && vecchio[l.id].length > 0)
    );
    const anime = {};
    mappaListe.forEach(l => {
        if (vecchio[l.id]) anime[l.id] = vecchio[l.id].map(a => ({ ...a, episodio: a.episodio || 0 }));
    });
    const nuovo = { settings: { liste: listeAttive }, anime };
    scriviTutto(nuovo);
    return nuovo;
}

function scriviTutto(d)      { localStorage.setItem(CHIAVE, JSON.stringify(d)); }
function getListe()          { return leggiTutto().settings.liste; }
function getListeIds()       { return getListe().map(l => l.id); }
function leggiDati()         { return leggiTutto().anime; }
function scriviDati(anime)   { const t = leggiTutto(); t.anime = anime; scriviTutto(t); }

function trovaLista(id) {
    const dati = leggiDati();
    for (const lid of getListeIds()) {
        if (dati[lid] && dati[lid].some(a => a.id === id)) return lid;
    }
    return null;
}
function trovaDatiAnime(id) {
    const dati = leggiDati();
    for (const lid of getListeIds()) {
        if (!dati[lid]) continue;
        const a = dati[lid].find(a => a.id === id);
        if (a) return a;
    }
    return null;
}


// =============================================
// NAVIGAZIONE
// vistaCorrente: 'home' | listaId
// =============================================
let vistaCorrente = 'home';

function navigaA(vista) {
    vistaCorrente = vista;
    salvaNavState();

    const homePage   = document.getElementById('home-page');
    const listeView  = document.getElementById('liste-view');
    const homeBtn    = document.getElementById('btn-home-sidebar');

    if (vista === 'home') {
        homePage.classList.remove('nascosto');
        listeView.classList.add('nascosto');
        if (homeBtn) homeBtn.classList.add('active');
        // Carica trending se non ancora fatto
        if (trendingAnime.length === 0) caricaTrending();
    } else {
        homePage.classList.add('nascosto');
        listeView.classList.remove('nascosto');
        if (homeBtn) homeBtn.classList.remove('active');

        // Attiva il tab corretto
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(s => s.classList.remove('active'));
        const tab = document.querySelector(`.tab[data-tab="${vista}"]`);
        if (tab) tab.classList.add('active');
        document.getElementById('sezione-' + vista)?.classList.add('active');

        resetFiltri();
        renderizzaTutte();
    }
    aggiornaSidebarListe();
}

function salvaNavState() {
    localStorage.setItem(CHIAVE_NAV, JSON.stringify({ vista: vistaCorrente }));
}
function ripristinaNavState() {
    try {
        const nav = JSON.parse(localStorage.getItem(CHIAVE_NAV) || '{}');
        if (nav.vista && nav.vista !== 'home' && getListeIds().includes(nav.vista)) return nav.vista;
    } catch {}
    return 'home';
}


// =============================================
// CACHE RISULTATI API
// =============================================
let risultatiCache = {};


// =============================================
// SIDEBAR
// =============================================
const sidebar        = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebar-overlay');

function apriSidebar()  { sidebar.classList.add('aperta');    sidebarOverlay.classList.remove('nascosto'); }
function chiudiSidebar(){ sidebar.classList.remove('aperta'); sidebarOverlay.classList.add('nascosto'); }

document.getElementById('btn-menu').addEventListener('click', apriSidebar);
document.getElementById('btn-chiudi-sidebar').addEventListener('click', chiudiSidebar);
sidebarOverlay.addEventListener('click', chiudiSidebar);

// Home dalla sidebar
document.getElementById('btn-home-sidebar').addEventListener('click', function() {
    navigaA('home');
    chiudiSidebar();
});

// Click sul logo/header → torna home
document.getElementById('main-header').addEventListener('click', function(e) {
    if (e.target.closest('#btn-menu')) return; // non intercettare il bottone hamburger
    navigaA('home');
});


// =============================================
// TOGGLE LINGUA
// Preferenza salvata in settings.lingua e inclusa nell'export
// =============================================
document.getElementById('toggle-lingua').addEventListener('click', function() {
    document.body.classList.toggle('lingua-en');
    const tutto = leggiTutto();
    tutto.settings.lingua = document.body.classList.contains('lingua-en') ? 'en' : 'jp';
    scriviTutto(tutto);
});


// =============================================
// GENERAZIONE DINAMICA TABS E SEZIONI
// (non gestisce active — ci pensa navigaA)
// =============================================
function generaTabs() {
    const liste         = getListe();
    const tabsContainer = document.getElementById('tabs-container');
    const mainContenuto = document.getElementById('main-contenuto');

    tabsContainer.innerHTML = liste.map(l =>
        `<button class="tab" data-tab="${l.id}">${l.icona} ${l.nome}</button>`
    ).join('');

    mainContenuto.innerHTML = liste.map(l =>
        `<section id="sezione-${l.id}" class="tab-content"><div class="anime-grid"></div></section>`
    ).join('');
}

function aggiornaSidebarListe() {
    const liste     = getListe();
    const container = document.getElementById('sidebar-liste-gestione');
    container.innerHTML = liste.map(l => `
        <div class="sidebar-lista-item${vistaCorrente === l.id ? ' attiva' : ''}" data-nav-lista="${l.id}">
            <span class="drag-handle" title="Trascina per riordinare">⠿</span>
            <span class="sidebar-lista-icona">${l.icona}</span>
            <span class="sidebar-lista-nome">${l.nome}</span>
            <div class="sidebar-lista-azioni">
                <button class="btn-modifica-lista" data-id="${l.id}" title="Modifica lista">✏️</button>
                ${l.removibile
                    ? `<button class="btn-rimuovi-lista" data-id="${l.id}" title="Rimuovi lista">✕</button>`
                    : ''}
            </div>
        </div>
    `).join('');

    setupListaDragDrop();
}

// =============================================
// DRAG & DROP — RIORDINO LISTE SIDEBAR
// Funziona su desktop (mouse) e mobile (touch).
// Nessuna evidenziazione della destinazione —
// il feedback è solo l'elemento che si trascina.
// =============================================
let dndSrcNavLista   = null; // ID lista in dragging (desktop)
let touchDragSrc     = null; // elemento DOM in dragging (mobile)
let touchDragClone   = null; // clone visivo che segue il dito
let touchDragOffsetY = 0;    // offset touch → bordo superiore item

function setupListaDragDrop() {
    const container = document.getElementById('sidebar-liste-gestione');

    container.querySelectorAll('.sidebar-lista-item').forEach(item => {
        const handle = item.querySelector('.drag-handle');
        if (!handle) return;

        // ── DESKTOP: HTML5 Drag & Drop ────────────────────────────
        // Rende l'item draggable solo quando si afferra l'handle
        handle.addEventListener('mousedown', () => {
            item.setAttribute('draggable', 'true');
        });

        item.addEventListener('dragstart', e => {
            dndSrcNavLista = item.dataset.navLista;
            e.dataTransfer.effectAllowed = 'move';
            // Piccolo delay per far apparire il ghost prima di nascondere l'originale
            setTimeout(() => item.classList.add('dnd-dragging'), 0);
        });

        item.addEventListener('dragend', () => {
            item.removeAttribute('draggable');
            item.classList.remove('dnd-dragging');
            dndSrcNavLista = null;
        });

        item.addEventListener('dragover', e => {
            if (item.dataset.navLista === dndSrcNavLista) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        });

        item.addEventListener('drop', e => {
            e.preventDefault();
            const destId = item.dataset.navLista;
            if (dndSrcNavLista && destId && dndSrcNavLista !== destId) {
                riordinaListe(dndSrcNavLista, destId);
            }
        });

        // ── MOBILE: Touch Drag ────────────────────────────────────
        handle.addEventListener('touchstart', e => {
            const touch  = e.touches[0];
            const rect   = item.getBoundingClientRect();
            touchDragSrc = item;
            touchDragOffsetY = touch.clientY - rect.top;

            // Clone visivo che segue il dito
            touchDragClone = item.cloneNode(true);
            Object.assign(touchDragClone.style, {
                position:     'fixed',
                top:          rect.top + 'px',
                left:         rect.left + 'px',
                width:        rect.width + 'px',
                zIndex:       '500',
                opacity:      '0.88',
                pointerEvents:'none',
                boxShadow:    '0 8px 28px rgba(0,0,0,0.55)',
                borderRadius: '8px',
            });
            document.body.appendChild(touchDragClone);
            item.classList.add('dnd-dragging');
        }, { passive: true });

        handle.addEventListener('touchmove', e => {
            if (!touchDragClone) return;
            e.preventDefault(); // blocca scroll durante drag
            const touch = e.touches[0];
            touchDragClone.style.top = (touch.clientY - touchDragOffsetY) + 'px';
        }, { passive: false });

        handle.addEventListener('touchend', e => {
            if (!touchDragClone || !touchDragSrc) return;
            const touch = e.changedTouches[0];

            // Nascondi il clone per trovare l'elemento sottostante
            touchDragClone.style.display = 'none';
            const el = document.elementFromPoint(touch.clientX, touch.clientY)
                           ?.closest('.sidebar-lista-item');
            touchDragClone.style.display = '';

            touchDragClone.remove();
            touchDragClone = null;
            touchDragSrc.classList.remove('dnd-dragging');

            const srcId  = touchDragSrc.dataset.navLista;
            const destId = el?.dataset.navLista;
            touchDragSrc = null;

            if (destId && srcId && destId !== srcId) {
                riordinaListe(srcId, destId);
            }
        }, { passive: true });
    });
}

function riordinaListe(srcId, destId) {
    const tutto = leggiTutto();
    const liste = tutto.settings.liste;
    const srcIdx  = liste.findIndex(l => l.id === srcId);
    const destIdx = liste.findIndex(l => l.id === destId);
    if (srcIdx === -1 || destIdx === -1 || srcIdx === destIdx) return;

    const [item] = liste.splice(srcIdx, 1);
    liste.splice(destIdx, 0, item);
    tutto.settings.liste = liste;
    scriviTutto(tutto);

    generaTabs();
    aggiornaSidebarListe();
    // se si è in vista lista, ri-renderizza per rispettare il nuovo ordine tabs
    if (vistaCorrente !== 'home') navigaA(vistaCorrente);
}

function aggiornaModalListe() {
    const liste     = getListe();
    const container = document.getElementById('modal-opzioni-lista');
    container.innerHTML = liste.map(l =>
        `<button class="modal-btn" data-lista="${l.id}">${l.icona} ${l.nome}</button>`
    ).join('');
    container.querySelectorAll('.modal-btn').forEach(btn => {
        btn.addEventListener('click', function() { salvaAnime(this.dataset.lista); });
    });
}

// Click sulle liste nella sidebar → naviga / modifica / rimuovi
document.getElementById('sidebar-liste-gestione').addEventListener('click', function(e) {
    // Rimuovi
    const btnRimuovi = e.target.closest('.btn-rimuovi-lista');
    if (btnRimuovi) { rimuoviLista(btnRimuovi.dataset.id); return; }

    // Modifica
    const btnModifica = e.target.closest('.btn-modifica-lista');
    if (btnModifica) { apriModalModificaLista(btnModifica.dataset.id); return; }

    // Drag handle — non naviga
    if (e.target.closest('.drag-handle')) return;
    if (e.target.closest('.sidebar-lista-azioni')) return;

    // Naviga alla lista
    const item = e.target.closest('.sidebar-lista-item');
    if (item && item.dataset.navLista) {
        navigaA(item.dataset.navLista);
        chiudiSidebar();
    }
});


// =============================================
// RENDER
// =============================================
function tabAttivo() {
    const tab = document.querySelector('.tab.active');
    return tab ? tab.dataset.tab : getListe()[0]?.id;
}

function renderizzaTutte() {
    getListe().forEach(l => renderizzaSezione(l.id));
    aggiornachipGeneri();
}

function renderizzaSezione(listaId) {
    const dati  = leggiDati();
    const anime = dati[listaId] || [];
    const grid  = document.querySelector(`#sezione-${listaId} .anime-grid`);
    if (!grid) return;
    if (anime.length === 0) {
        grid.innerHTML = '<p class="lista-vuota">Nessun anime ancora.<br>Cercane uno nella barra di ricerca!</p>';
        return;
    }
    grid.innerHTML = anime.map(a => creaCard(a, listaId)).join('');
}

function creaCard(anime, listaId) {
    const generiHtml = (anime.generi || []).slice(0, 3).map(g =>
        `<span class="card-genere-chip ${g === 'Isekai' ? 'isekai' : ''}">${g}</span>`
    ).join('');

    const isCompletati = listaId === 'completati';

    // Tracker episodio — nascosto nella lista completati
    const totale    = anime.episodiTotali ? `<span class="ep-totale">/ ${anime.episodiTotali}</span>` : '';
    const epTracker = isCompletati ? '' : `
        <div class="episodio-tracker">
            <span class="ep-label">Episodio</span>
            <div class="ep-controlli">
                <button class="ep-btn ep-meno" data-id="${anime.id}">−</button>
                <span class="ep-numero">${anime.episodio || 0}</span>
                ${totale}
                <button class="ep-btn ep-piu" data-id="${anime.id}" data-lista="${listaId}">+</button>
            </div>
        </div>`;

    // Badge stato (✅/❌) — solo nella lista completati
    const statoHtml = isCompletati ? `
        <div class="stato-chips">
            <button class="stato-chip completato${anime.stato === 'completato' ? ' attivo' : ''}"
                    data-id="${anime.id}" data-stato="completato">✅ Completato</button>
            <button class="stato-chip droppato${anime.stato === 'droppato' ? ' attivo' : ''}"
                    data-id="${anime.id}" data-stato="droppato">❌ Droppato</button>
        </div>` : '';

    return `
        <div class="anime-card" data-id="${anime.id}">
            <img src="${anime.immagine}" alt="${anime.titolo}" loading="lazy">
            <div class="anime-info">
                <h3 class="titolo-orig">${anime.titolo}</h3>
                <h3 class="titolo-en">${anime.titolo_en || anime.titolo}</h3>
                <div class="card-generi">${generiHtml}</div>
                ${epTracker}
                ${statoHtml}
                <div class="card-azioni">
                    <button class="btn-sposta"  data-id="${anime.id}" title="Sposta">✏️</button>
                    <button class="btn-rimuovi" data-id="${anime.id}" data-lista="${listaId}" title="Rimuovi">🗑</button>
                </div>
            </div>
        </div>`;
}


// =============================================
// CHIP GENERI — con toggle collassa/espandi
// =============================================
let filtroGenereAttivo  = 'tutti';
let filtriGenereAperti  = false;  // i chip sono collassati di default

function aggiornachipGeneri() {
    const lista       = tabAttivo();
    const dati        = leggiDati();
    const anime       = dati[lista] || [];
    const container   = document.getElementById('filtro-generi');
    const btnToggle   = document.getElementById('btn-toggle-filtri');
    const generiSet   = new Set();
    anime.forEach(a => (a.generi || []).forEach(g => generiSet.add(g)));

    if (generiSet.size === 0) {
        container.innerHTML = '';
        container.classList.add('nascosto');
        if (btnToggle) btnToggle.style.display = 'none';
        return;
    }

    // Mostra il bottone toggle
    if (btnToggle) btnToggle.style.display = '';

    let html = `<button class="chip-genere ${filtroGenereAttivo === 'tutti' ? 'active' : ''}" data-genere="tutti">Tutti</button>`;
    [...generiSet].sort().forEach(g => {
        html += `<button class="chip-genere ${filtroGenereAttivo === g ? 'active' : ''}" data-genere="${g}">${g}</button>`;
    });
    container.innerHTML = html;

    // Rispetta lo stato aperto/chiuso
    container.classList.toggle('nascosto', !filtriGenereAperti);
    if (btnToggle) btnToggle.classList.toggle('active', filtriGenereAperti);
}

document.getElementById('btn-toggle-filtri').addEventListener('click', function() {
    filtriGenereAperti = !filtriGenereAperti;
    const container = document.getElementById('filtro-generi');
    container.classList.toggle('nascosto', !filtriGenereAperti);
    this.classList.toggle('active', filtriGenereAperti);
});

document.getElementById('filtro-generi').addEventListener('click', function(e) {
    if (!e.target.classList.contains('chip-genere')) return;
    filtroGenereAttivo = e.target.dataset.genere;
    applicaFiltri();
    aggiornachipGeneri();
});


// =============================================
// FILTRO TESTO
// =============================================
document.getElementById('filtro-testo').addEventListener('input', applicaFiltri);

function applicaFiltri() {
    const testo = document.getElementById('filtro-testo').value.toLowerCase().trim();
    const lista = tabAttivo();
    const dati  = leggiDati();
    let anime   = dati[lista] || [];
    if (testo) anime = anime.filter(a =>
        a.titolo.toLowerCase().includes(testo) || (a.titolo_en || '').toLowerCase().includes(testo)
    );
    if (filtroGenereAttivo !== 'tutti') anime = anime.filter(a => (a.generi || []).includes(filtroGenereAttivo));
    const grid = document.querySelector(`#sezione-${lista} .anime-grid`);
    if (!grid) return;
    grid.innerHTML = anime.length === 0
        ? '<p class="lista-vuota">Nessun risultato trovato.</p>'
        : anime.map(a => creaCard(a, lista)).join('');
}

function resetFiltri() {
    filtroGenereAttivo = 'tutti';
    filtriGenereAperti = false;
    document.getElementById('filtro-testo').value = '';
}


// =============================================
// TAB NAVIGATION (delegated)
// =============================================
document.getElementById('tabs-container').addEventListener('click', function(e) {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    navigaA(tab.dataset.tab); // navigaA gestisce tutto
});


// =============================================
// EVENT DELEGATION — click sulle card
// =============================================
document.getElementById('main-contenuto').addEventListener('click', function(e) {
    if (e.target.classList.contains('ep-piu')) {
        const id    = parseInt(e.target.dataset.id);
        const lista = e.target.dataset.lista;
        const card  = e.target.closest('.anime-card');
        const el    = card.querySelector('.ep-numero');
        const dati  = leggiDati();
        const anime = dati[lista]?.find(a => a.id === id);
        if (!anime) return;
        if (anime.episodiTotali && anime.episodio >= anime.episodiTotali) return;
        anime.episodio++;
        el.textContent = anime.episodio;
        scriviDati(dati);
        if (anime.episodiTotali && anime.episodio >= anime.episodiTotali) setTimeout(() => completaAnime(id, lista), 600);
        return;
    }
    if (e.target.classList.contains('ep-meno')) {
        const id    = parseInt(e.target.dataset.id);
        const lista = trovaLista(id);
        if (!lista) return;
        const card  = e.target.closest('.anime-card');
        const el    = card.querySelector('.ep-numero');
        const dati  = leggiDati();
        const anime = dati[lista]?.find(a => a.id === id);
        if (!anime || (anime.episodio || 0) <= 0) return;
        anime.episodio--;
        el.textContent = anime.episodio;
        scriviDati(dati);
        return;
    }
    // Chip stato (✅/❌) nella lista completati
    if (e.target.classList.contains('stato-chip')) {
        const id    = parseInt(e.target.dataset.id);
        const nuovo = e.target.dataset.stato;
        const dati  = leggiDati();
        const anime = dati['completati']?.find(a => a.id === id);
        if (!anime) return;
        // Toggle: click sullo stesso stato lo deseleziona
        anime.stato = anime.stato === nuovo ? null : nuovo;
        scriviDati(dati);
        renderizzaSezione('completati');
        return;
    }

    if (e.target.classList.contains('btn-rimuovi')) {
        const id    = parseInt(e.target.dataset.id);
        const lista = e.target.dataset.lista;
        const dati  = leggiDati();
        if (dati[lista]) dati[lista] = dati[lista].filter(a => a.id !== id);
        scriviDati(dati);
        renderizzaSezione(lista);
        aggiornachipGeneri();
        return;
    }
    if (e.target.classList.contains('btn-sposta')) {
        const anime = trovaDatiAnime(parseInt(e.target.dataset.id));
        if (anime) apriModal(anime);
        return;
    }
    const card = e.target.closest('.anime-card');
    if (card && card.dataset.id && !e.target.closest('button')) apriDettaglio(parseInt(card.dataset.id));
});


// =============================================
// AUTO-COMPLETAMENTO EPISODI
// =============================================
function completaAnime(id, listaCorrente) {
    const dati  = leggiDati();
    if (!dati[listaCorrente]) return;
    const anime = dati[listaCorrente].find(a => a.id === id);
    if (!anime) return;
    dati[listaCorrente] = dati[listaCorrente].filter(a => a.id !== id);
    if (!dati['completati']) dati['completati'] = [];
    dati['completati'].push({ ...anime, stato: 'completato' });
    scriviDati(dati);
    renderizzaTutte();
    const nome = document.body.classList.contains('lingua-en') ? (anime.titolo_en || anime.titolo) : anime.titolo;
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
// RICERCA ESTERNA (AniList API)
// =============================================
const searchInput   = document.getElementById('search-input');
const searchBtn     = document.getElementById('search-btn');
const searchResults = document.getElementById('search-results');

const ANILIST_SEARCH = `
query ($search: String, $perPage: Int) {
    Page(perPage: $perPage) {
        media(search: $search, type: ANIME, sort: [SEARCH_MATCH, POPULARITY_DESC]) {
            id title { romaji english }
            coverImage { large extraLarge }
            episodes status season seasonYear
            description(asHtml: false)
            genres averageScore startDate { year }
        }
    }
}`;

const STAGIONI = { WINTER: '❄️ Inverno', SPRING: '🌸 Primavera', SUMMER: '☀️ Estate', FALL: '🍂 Autunno' };
const STATUS_IT = {
    RELEASING: '📡 In onda', FINISHED: '✅ Concluso',
    NOT_YET_RELEASED: '📅 In arrivo', HIATUS: '⏸ In pausa', CANCELLED: '❌ Cancellato'
};

function pulisciDescrizione(testo) {
    if (!testo) return '';
    return testo.replace(/<[^>]*>/g, '')
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
        .replace(/\n+/g, ' ').trim();
}
function formattaStagione(season, year) {
    if (!season) return null;
    return `${STAGIONI[season] || season}${year ? ' ' + year : ''}`;
}

async function cercaAnime() {
    const testo = searchInput.value.trim();
    if (!testo) return;
    searchResults.classList.remove('nascosto');
    searchResults.innerHTML = '<p class="search-messaggio">⏳ Ricerca in corso...</p>';
    searchBtn.disabled = true;
    try {
        const res  = await fetch('https://graphql.anilist.co', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ query: ANILIST_SEARCH, variables: { search: testo, perPage: 30 } })
        });
        const json  = await res.json();
        const lista = json.data?.Page?.media;
        if (!lista || lista.length === 0) { searchResults.innerHTML = '<p class="search-messaggio">Nessun anime trovato.</p>'; return; }
        risultatiCache = {};
        lista.forEach(a => { risultatiCache[a.id] = a; });
        mostraRisultati(lista, testo);
    } catch { searchResults.innerHTML = '<p class="search-messaggio">❌ Errore di rete. Riprova.</p>'; }
    finally   { searchBtn.disabled = false; }
}

function mostraRisultati(lista, query) {
    let html = `
        <div class="search-results-header">
            <p class="search-titolo">Risultati per "${query}" <span class="search-count">(${lista.length})</span></p>
            <button class="search-chiudi-btn" title="Chiudi risultati">✕</button>
        </div>
        <div class="risultati-grid">`;
    lista.forEach(anime => {
        // Null-safety: alcuni anime di AniList possono avere coverImage/title null
        if (!anime || !anime.id) return;
        const titolo    = anime.title?.romaji || 'Titolo sconosciuto';
        const titoloEn  = anime.title?.english || titolo;
        const coverSrc  = anime.coverImage?.extraLarge || anime.coverImage?.large || '';
        const gia       = trovaLista(anime.id);
        html += `
            <div class="anime-card" data-id="${anime.id}" title="Clicca per i dettagli">
                ${coverSrc
                    ? `<img src="${coverSrc}" alt="${titolo}" loading="lazy">`
                    : `<div class="cover-placeholder">🎌</div>`}
                <div class="anime-info">
                    <h3 class="titolo-orig">${titolo}</h3>
                    <h3 class="titolo-en">${titoloEn}</h3>
                </div>
                <button class="btn-aggiungi ${gia ? 'aggiunto' : ''}" data-id="${anime.id}" ${gia ? 'disabled' : ''}>
                    ${gia ? '✓ Aggiunto' : '+ Aggiungi'}
                </button>
            </div>`;
    });
    html += '</div>';
    searchResults.innerHTML = html;
}

searchBtn.addEventListener('click', cercaAnime);
searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') cercaAnime(); });

// =============================================
// HELPER: costruisce oggetto anime da dati raw AniList
// Usato sia dalla ricerca che dal carosello
// =============================================
function buildAnimeObjFromRaw(raw) {
    return {
        id:            raw.id,
        titolo:        raw.title.romaji,
        titolo_en:     raw.title.english || raw.title.romaji,
        immagine:      raw.coverImage?.extraLarge || raw.coverImage?.large,
        episodiTotali: raw.episodes || null,
        generi:        raw.genres || [],
        trama:         pulisciDescrizione(raw.description),
        score:         raw.averageScore ? Math.round(raw.averageScore) / 10 : null,
        anno:          raw.startDate?.year || null,
        statoAniList:  raw.status || null,
        stagione:      formattaStagione(raw.season, raw.seasonYear),
        episodio:      0,
    };
}

searchResults.addEventListener('click', function(e) {
    // Tasto "✕ Chiudi": collassa i risultati
    if (e.target.closest('.search-chiudi-btn')) {
        searchResults.classList.add('nascosto');
        return;
    }
    // Tasto "+ Aggiungi": apre il picker liste
    if (e.target.classList.contains('btn-aggiungi') && !e.target.disabled) {
        const raw = risultatiCache[parseInt(e.target.dataset.id)];
        if (raw) apriModal(buildAnimeObjFromRaw(raw));
        return;
    }
    // Click sulla card (non sul bottone) → apri anteprima
    const card = e.target.closest('.anime-card[data-id]');
    if (card && !e.target.closest('button')) {
        const raw = risultatiCache[parseInt(card.dataset.id)];
        if (raw) apriAnteprima(buildAnimeObjFromRaw(raw));
    }
});


// =============================================
// CAROSELLO — ANIME DEL MOMENTO
// =============================================
let trendingAnime  = [];
let caroselloIndex = 0;
let caroselloTimer = null;

const ANILIST_TRENDING = `
query ($perPage: Int) {
    Page(perPage: $perPage) {
        media(type: ANIME, sort: TRENDING_DESC, status: RELEASING) {
            id title { romaji english }
            coverImage { extraLarge large }
            bannerImage
            episodes status season seasonYear
            description(asHtml: false)
            genres averageScore startDate { year }
        }
    }
}`;

async function caricaTrending() {
    const inner = document.getElementById('carosello-inner');
    inner.innerHTML = '<div class="carosello-loading">⏳ Caricamento...</div>';
    try {
        const res  = await fetch('https://graphql.anilist.co', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ query: ANILIST_TRENDING, variables: { perPage: 10 } })
        });
        const json  = await res.json();
        const lista = json.data?.Page?.media;
        if (!lista || lista.length === 0) { inner.innerHTML = '<div class="carosello-loading">Nessun anime trovato.</div>'; return; }
        trendingAnime = lista;
        mostraSlide(0);
        avviaCaroselloTimer();
    } catch {
        inner.innerHTML = '<div class="carosello-loading">❌ Errore di rete.</div>';
    }
}

function mostraSlide(index) {
    if (trendingAnime.length === 0) return;
    caroselloIndex = ((index % trendingAnime.length) + trendingAnime.length) % trendingAnime.length;
    const a = trendingAnime[caroselloIndex];

    const gia      = trovaLista(a.id);
    const titolo   = a.title.romaji;
    const titoloEn = a.title.english || titolo;
    const bgSrc    = a.bannerImage || a.coverImage.extraLarge || a.coverImage.large;
    const coverSrc = a.coverImage.extraLarge || a.coverImage.large;

    const statsHtml = [
        a.averageScore ? `⭐ ${Math.round(a.averageScore) / 10}` : null,
        a.season ? formattaStagione(a.season, a.seasonYear) : null,
        a.status && STATUS_IT[a.status] ? STATUS_IT[a.status] : null,
    ].filter(Boolean).map(s => `<span class="carosello-stat">${s}</span>`).join('');

    const generiHtml = (a.genres || []).slice(0, 3)
        .map(g => `<span class="carosello-genere-chip">${g}</span>`).join('');

    document.getElementById('carosello-inner').innerHTML = `
        <div class="carosello-slide">
            <img class="carosello-bg" src="${bgSrc}" alt="">
            <div class="carosello-overlay">
                <img class="carosello-cover" src="${coverSrc}" alt="${titolo}">
                <div class="carosello-info">
                    <h2 class="carosello-titolo titolo-orig">${titolo}</h2>
                    <h2 class="carosello-titolo titolo-en">${titoloEn}</h2>
                    <div class="carosello-stats">${statsHtml}</div>
                    <div class="carosello-generi">${generiHtml}</div>
                    <button class="carosello-btn-aggiungi${gia ? ' aggiunto' : ''}"
                        data-id="${a.id}" ${gia ? 'disabled' : ''}>
                        ${gia ? '✓ Nella tua lista' : '+ Aggiungi'}
                    </button>
                </div>
            </div>
        </div>`;

    aggiornaDots();
}

function aggiornaDots() {
    const container = document.getElementById('carosello-dots');
    if (!container || trendingAnime.length === 0) return;
    container.innerHTML = trendingAnime.map((_, i) =>
        `<span class="carosello-dot${i === caroselloIndex ? ' active' : ''}" data-index="${i}"></span>`
    ).join('');
}

function avanzaCarosello(dir) { riavviaCaroselloTimer(); mostraSlide(caroselloIndex + dir); }
function avviaCaroselloTimer()  { caroselloTimer = setInterval(() => mostraSlide(caroselloIndex + 1), 8000); }
function fermaCaroselloTimer()  { clearInterval(caroselloTimer); }
function riavviaCaroselloTimer(){ fermaCaroselloTimer(); avviaCaroselloTimer(); }

const carosello = document.getElementById('carosello');
carosello.addEventListener('mouseenter', fermaCaroselloTimer);
carosello.addEventListener('mouseleave', () => { if (trendingAnime.length > 0) riavviaCaroselloTimer(); });

document.getElementById('carousel-prev').addEventListener('click', () => avanzaCarosello(-1));
document.getElementById('carousel-next').addEventListener('click', () => avanzaCarosello(1));

document.getElementById('carosello-dots').addEventListener('click', e => {
    const dot = e.target.closest('.carosello-dot');
    if (!dot) return;
    mostraSlide(parseInt(dot.dataset.index));
    riavviaCaroselloTimer();
});

// Click sul carosello: "+ Aggiungi" → aggiunge direttamente, click sulla slide → apri anteprima
carosello.addEventListener('click', function(e) {
    // Frecce e dots: ignora
    if (e.target.closest('.carosello-arrow') || e.target.closest('.carosello-dots')) return;

    // Tasto "+ Aggiungi": apre direttamente il picker liste
    const btnAgg = e.target.closest('.carosello-btn-aggiungi');
    if (btnAgg) {
        if (btnAgg.disabled) return;
        const raw = trendingAnime.find(a => a.id === parseInt(btnAgg.dataset.id));
        if (raw) apriModal(buildAnimeObjFromRaw(raw));
        return;
    }

    // Click sul resto della slide → modal anteprima
    if (e.target.closest('.carosello-slide')) {
        const raw = trendingAnime[caroselloIndex];
        if (raw) apriAnteprima(buildAnimeObjFromRaw(raw));
    }
});

// Swipe su mobile
let touchStartX = 0, touchStartY = 0;
carosello.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
}, { passive: true });
carosello.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) avanzaCarosello(dx < 0 ? 1 : -1);
}, { passive: true });


// =============================================
// MODAL AGGIUNTA / SPOSTAMENTO
// =============================================
let animeCorrente = null;

function apriModal(anime) {
    animeCorrente = anime;
    document.getElementById('modal-img').src = anime.immagine;
    document.getElementById('modal-titolo').textContent = anime.titolo;
    document.getElementById('modal-episodi').textContent = anime.episodiTotali ? `${anime.episodiTotali} episodi` : '';
    aggiornaModalListe();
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

function salvaAnime(listaId) {
    if (!animeCorrente) return;
    const dati = leggiDati();
    const listaVecchia    = trovaLista(animeCorrente.id);
    const vecchio         = listaVecchia ? dati[listaVecchia]?.find(a => a.id === animeCorrente.id) : null;
    const episodioSalvato = vecchio ? (vecchio.episodio || 0) : (animeCorrente.episodio || 0);

    getListeIds().forEach(lid => { if (dati[lid]) dati[lid] = dati[lid].filter(a => a.id !== animeCorrente.id); });
    if (!dati[listaId]) dati[listaId] = [];

    const nuovo = {
        id: animeCorrente.id, titolo: animeCorrente.titolo, titolo_en: animeCorrente.titolo_en,
        immagine: animeCorrente.immagine, generi: animeCorrente.generi, trama: animeCorrente.trama,
        score: animeCorrente.score, anno: animeCorrente.anno, episodiTotali: animeCorrente.episodiTotali,
        statoAniList: animeCorrente.statoAniList || null, stagione: animeCorrente.stagione || null,
        episodio: episodioSalvato,
        // Aggiunta a "completati" → flag automatico; altrimenti preserva stato precedente
        stato: listaId === 'completati' ? 'completato' : (vecchio?.stato || null),
    };
    dati[listaId].push(nuovo);
    scriviDati(dati);

    if (vistaCorrente !== 'home') renderizzaTutte();

    // Aggiorna bottone nel carosello se visibile
    if (vistaCorrente === 'home') mostraSlide(caroselloIndex);

    // Aggiorna bottone nei risultati di ricerca (selettore specifico sul .btn-aggiungi)
    const btnRes = searchResults.querySelector(`.btn-aggiungi[data-id="${nuovo.id}"]`);
    if (btnRes) { btnRes.textContent = '✓ Aggiunto'; btnRes.classList.add('aggiunto'); btnRes.disabled = true; }

    chiudiModal();
}


// =============================================
// MODAL DETTAGLIO
// =============================================
let animeDettaglio = null;

function apriDettaglio(id) {
    const anime    = trovaDatiAnime(id);
    if (!anime) return;
    animeDettaglio = anime;
    const lista    = trovaLista(id);
    const listaDef = getListe().find(l => l.id === lista);

    document.getElementById('dettaglio-img').src = anime.immagine;
    document.getElementById('dettaglio-titolo-orig').textContent = anime.titolo;
    document.getElementById('dettaglio-titolo-en').textContent   = anime.titolo_en || anime.titolo;
    document.getElementById('dettaglio-score').textContent = anime.score ? `⭐ ${anime.score}` : '';
    document.getElementById('dettaglio-anno').textContent  = anime.stagione ? anime.stagione : (anime.anno ? `📅 ${anime.anno}` : '');

    const partiStato = [];
    if (anime.episodiTotali) partiStato.push(`📺 ${anime.episodiTotali} ep.`);
    if (anime.statoAniList && STATUS_IT[anime.statoAniList]) partiStato.push(STATUS_IT[anime.statoAniList]);
    document.getElementById('dettaglio-stato-anime').textContent = partiStato.join(' · ');

    const badgeEl = document.getElementById('dettaglio-lista-corrente');
    badgeEl.textContent = listaDef ? `${listaDef.icona} ${listaDef.nome}` : '';
    badgeEl.style.display = listaDef ? '' : 'none';

    document.getElementById('dettaglio-generi-lista').innerHTML =
        (anime.generi || []).map(g => `<span class="dettaglio-genere-chip ${g === 'Isekai' ? 'isekai' : ''}">${g}</span>`).join('');
    document.getElementById('dettaglio-trama').textContent = anime.trama || 'Nessuna trama disponibile.';

    const input = document.getElementById('dettaglio-ep-input');
    input.value = anime.episodio || 0;
    input.max   = anime.episodiTotali || 9999;
    document.getElementById('dettaglio-ep-totale').textContent = anime.episodiTotali ? `/ ${anime.episodiTotali}` : '';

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
document.getElementById('dettaglio-ep-piu').addEventListener('click', () => {
    const input = document.getElementById('dettaglio-ep-input');
    const val = parseInt(input.value) || 0, max = parseInt(input.max) || 9999;
    if (val < max) input.value = val + 1;
});
document.getElementById('dettaglio-ep-meno').addEventListener('click', () => {
    const input = document.getElementById('dettaglio-ep-input');
    const val = parseInt(input.value) || 0;
    if (val > 0) input.value = val - 1;
});
document.getElementById('dettaglio-ep-salva').addEventListener('click', function() {
    if (!animeDettaglio) return;
    const input   = document.getElementById('dettaglio-ep-input');
    const animeId = animeDettaglio.id;
    let nuovoEp   = parseInt(input.value) || 0;
    const maxEp   = animeDettaglio.episodiTotali;
    if (maxEp && nuovoEp > maxEp) nuovoEp = maxEp;
    input.value = nuovoEp;
    const lista = trovaLista(animeId);
    const dati  = leggiDati();
    const anime = dati[lista]?.find(a => a.id === animeId);
    if (!anime) return;
    anime.episodio = nuovoEp;
    scriviDati(dati);
    renderizzaSezione(lista);
    mostraToast('✅ Episodio aggiornato!');
    if (maxEp && nuovoEp >= maxEp) { chiudiDettaglio(); setTimeout(() => completaAnime(animeId, lista), 400); }
});
document.getElementById('dettaglio-sposta').addEventListener('click', function() {
    if (!animeDettaglio) return;
    chiudiDettaglio();
    apriModal(animeDettaglio);
});


// =============================================
// MODAL ANTEPRIMA (da ricerca / carosello)
// Mostra dettagli anime non ancora in lista,
// con pulsanti per aggiungere a qualsiasi lista
// =============================================
let animeAnteprima = null;

function apriAnteprima(anime) {
    animeAnteprima = anime;

    document.getElementById('anteprima-img').src         = anime.immagine || '';
    document.getElementById('anteprima-titolo-orig').textContent = anime.titolo;
    document.getElementById('anteprima-titolo-en').textContent   = anime.titolo_en || anime.titolo;

    // Stats
    document.getElementById('anteprima-score').textContent = anime.score ? `⭐ ${anime.score}` : '';
    document.getElementById('anteprima-anno').textContent  = anime.stagione || (anime.anno ? `📅 ${anime.anno}` : '');
    const partiStato = [];
    if (anime.episodiTotali) partiStato.push(`📺 ${anime.episodiTotali} ep.`);
    if (anime.statoAniList && STATUS_IT[anime.statoAniList]) partiStato.push(STATUS_IT[anime.statoAniList]);
    document.getElementById('anteprima-stato').textContent = partiStato.join(' · ');

    // Generi
    document.getElementById('anteprima-generi').innerHTML =
        (anime.generi || []).map(g =>
            `<span class="dettaglio-genere-chip ${g === 'Isekai' ? 'isekai' : ''}">${g}</span>`
        ).join('');

    // Trama
    document.getElementById('anteprima-trama').textContent = anime.trama || 'Nessuna trama disponibile.';

    // Badge "già in lista"
    const listaAttuale = trovaLista(anime.id);
    const badgeEl      = document.getElementById('anteprima-lista-badge');
    if (listaAttuale) {
        const listaDef = getListe().find(l => l.id === listaAttuale);
        badgeEl.textContent = `${listaDef?.icona || ''} Già in "${listaDef?.nome || listaAttuale}"`;
        badgeEl.classList.remove('nascosto');
    } else {
        badgeEl.textContent = '';
        badgeEl.classList.add('nascosto');
    }

    // Pulsanti liste
    aggiornaAnteprimaListe();

    document.getElementById('modal-anteprima').classList.remove('nascosto');
}

function chiudiAnteprima() {
    document.getElementById('modal-anteprima').classList.add('nascosto');
    animeAnteprima = null;
}

function aggiornaAnteprimaListe() {
    const liste         = getListe();
    const listaAttuale  = animeAnteprima ? trovaLista(animeAnteprima.id) : null;
    const container     = document.getElementById('anteprima-opzioni-lista');

    container.innerHTML = liste.map(l =>
        `<button class="modal-btn${listaAttuale === l.id ? ' in-lista' : ''}" data-lista="${l.id}">
            ${l.icona} ${l.nome}${listaAttuale === l.id ? ' ✓' : ''}
        </button>`
    ).join('');

    container.querySelectorAll('.modal-btn').forEach(btn => {
        btn.addEventListener('click', function() { salvaAnimeDaAnteprima(this.dataset.lista); });
    });
}

function salvaAnimeDaAnteprima(listaId) {
    if (!animeAnteprima) return;
    // Usa il flusso esistente impostando animeCorrente
    animeCorrente = { ...animeAnteprima };
    salvaAnime(listaId); // salva + chiude #modal-overlay (che non è aperto, inoffensivo)

    const listaDef = getListe().find(l => l.id === listaId);
    const nome     = document.body.classList.contains('lingua-en')
        ? (animeAnteprima.titolo_en || animeAnteprima.titolo)
        : animeAnteprima.titolo;
    mostraToast(`✅ "${nome}" → ${listaDef?.icona || ''} ${listaDef?.nome || listaId}!`);
    chiudiAnteprima();
}

document.getElementById('anteprima-chiudi').addEventListener('click', chiudiAnteprima);
document.getElementById('modal-anteprima').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-anteprima')) chiudiAnteprima();
});


// =============================================
// GESTIONE LISTE (sidebar)
// =============================================
document.getElementById('btn-nuova-lista').addEventListener('click', function() {
    chiudiSidebar();
    apriModalNuovaLista();
});

function rimuoviLista(listaId) {
    const lista = getListe().find(l => l.id === listaId);
    if (!lista || !lista.removibile) return;
    const n   = (leggiDati()[listaId] || []).length;
    const msg = n > 0
        ? `La lista "${lista.icona} ${lista.nome}" contiene ${n} anime.\n\nRimuovendo la lista perderai tutti gli anime in essa.\n\nVuoi procedere?`
        : `Vuoi rimuovere la lista "${lista.icona} ${lista.nome}"?`;
    if (!confirm(msg)) return;

    const tutto = leggiTutto();
    tutto.settings.liste = tutto.settings.liste.filter(l => l.id !== listaId);
    delete tutto.anime[listaId];
    scriviTutto(tutto);

    generaTabs();
    // Se era la vista corrente, torna alla prima lista o home
    const nuovaVista = vistaCorrente === listaId
        ? (getListe()[0]?.id || 'home')
        : vistaCorrente;
    navigaA(nuovaVista);
    mostraToast('🗑 Lista rimossa.');
}


// =============================================
// MODAL NUOVA LISTA / MODIFICA LISTA
// Il modale è condiviso: 'modalListaMode' determina il comportamento.
// =============================================
let iconaSelezionata = ICONE_DISPONIBILI[0];
let modalListaMode   = 'crea';    // 'crea' | 'modifica'
let modalListaId     = null;      // ID della lista in modifica

function apriModalNuovaLista() {
    modalListaMode   = 'crea';
    modalListaId     = null;
    iconaSelezionata = ICONE_DISPONIBILI[0];
    document.getElementById('nuova-lista-nome').value = '';
    document.querySelector('.nuova-lista-titolo').textContent = 'Nuova lista';
    document.getElementById('nuova-lista-salva').textContent  = '✓ Crea lista';
    renderizzaIconePicker();
    document.getElementById('modal-nuova-lista').classList.remove('nascosto');
    setTimeout(() => document.getElementById('nuova-lista-nome').focus(), 150);
}

function apriModalModificaLista(listaId) {
    const lista = getListe().find(l => l.id === listaId);
    if (!lista) return;
    modalListaMode   = 'modifica';
    modalListaId     = listaId;
    iconaSelezionata = lista.icona;
    document.getElementById('nuova-lista-nome').value = lista.nome;
    document.querySelector('.nuova-lista-titolo').textContent = 'Modifica lista';
    document.getElementById('nuova-lista-salva').textContent  = '✓ Salva modifiche';
    renderizzaIconePicker();
    chiudiSidebar();
    document.getElementById('modal-nuova-lista').classList.remove('nascosto');
    setTimeout(() => document.getElementById('nuova-lista-nome').focus(), 150);
}

function chiudiModalNuovaLista() { document.getElementById('modal-nuova-lista').classList.add('nascosto'); }

function renderizzaIconePicker() {
    document.getElementById('nuova-lista-icone').innerHTML = ICONE_DISPONIBILI.map(ic =>
        `<button class="icona-btn${ic === iconaSelezionata ? ' selezionata' : ''}" data-icona="${ic}">${ic}</button>`
    ).join('');
}

document.getElementById('nuova-lista-chiudi').addEventListener('click', chiudiModalNuovaLista);
document.getElementById('modal-nuova-lista').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-nuova-lista')) chiudiModalNuovaLista();
});
document.getElementById('nuova-lista-icone').addEventListener('click', function(e) {
    const btn = e.target.closest('.icona-btn');
    if (!btn) return;
    iconaSelezionata = btn.dataset.icona;
    renderizzaIconePicker();
});

document.getElementById('nuova-lista-salva').addEventListener('click', function() {
    const nome = document.getElementById('nuova-lista-nome').value.trim();
    if (!nome) { mostraToast('⚠️ Inserisci un nome per la lista!'); return; }

    if (modalListaMode === 'modifica') {
        // ── Modifica lista esistente ──────────────────────────────
        const tutto = leggiTutto();
        const lista = tutto.settings.liste.find(l => l.id === modalListaId);
        if (!lista) return;
        lista.nome  = nome;
        lista.icona = iconaSelezionata;
        scriviTutto(tutto);
        chiudiModalNuovaLista();
        generaTabs();
        aggiornaSidebarListe();
        if (vistaCorrente !== 'home') renderizzaTutte();
        mostraToast(`✅ Lista aggiornata!`);
    } else {
        // ── Crea nuova lista ──────────────────────────────────────
        const id         = 'lista_' + Date.now();
        const nuovaLista = { id, nome, icona: iconaSelezionata, removibile: true };
        const tutto      = leggiTutto();
        tutto.settings.liste.push(nuovaLista);
        tutto.anime[id] = [];
        scriviTutto(tutto);
        chiudiModalNuovaLista();
        generaTabs();
        navigaA(id);
        mostraToast(`✅ Lista "${iconaSelezionata} ${nome}" creata!`);
    }
});

document.getElementById('nuova-lista-nome').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('nuova-lista-salva').click();
});


// =============================================
// ESPORTA / IMPORTA
// =============================================
async function esportaDati() {
    const tutto  = leggiTutto();
    const totale = Object.values(tutto.anime || {}).reduce((acc, arr) => acc + (arr?.length || 0), 0);
    if (totale === 0) { mostraToast('⚠️ Non hai ancora anime salvati!'); return; }

    const json     = JSON.stringify(tutto, null, 2);
    const oggi     = new Date().toISOString().split('T')[0];
    const nomeFile = `anime-tracker-${oggi}.json`;
    const blob     = new Blob([json], { type: 'application/json' });

    if (window.showSaveFilePicker) {
        try {
            const handle = await window.showSaveFilePicker({ suggestedName: nomeFile, types: [{ description: 'JSON Backup', accept: { 'application/json': ['.json'] } }] });
            const w = await handle.createWritable(); await w.write(blob); await w.close();
            mostraToast(`📦 Esportati ${totale} anime!`); return;
        } catch (err) { if (err.name === 'AbortError') return; }
    }
    if (navigator.canShare) {
        const file = new File([blob], nomeFile, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
            try { await navigator.share({ files: [file], title: 'Anime Tracker Backup' }); mostraToast(`📦 Esportati ${totale} anime!`); return; }
            catch (err) { if (err.name === 'AbortError') return; }
        }
    }
    const url = URL.createObjectURL(blob);
    const a   = document.createElement('a');
    a.href = url; a.download = nomeFile; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
    mostraToast(`📦 Esportati ${totale} anime!`);
}

function importaDati(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const dati = JSON.parse(e.target.result);
            let totale = 0;
            let isNuovo = false;
            if (dati.settings && dati.anime) {
                isNuovo = true;
                totale  = Object.values(dati.anime).reduce((acc, arr) => acc + (arr?.length || 0), 0);
            } else if (Array.isArray(dati['completati'])) {
                totale = (dati['in-corso']?.length || 0) + (dati['da-vedere']?.length || 0) + (dati['completati']?.length || 0);
            } else { mostraToast('❌ File non valido: struttura non riconosciuta.'); return; }
            if (!confirm(`Trovati ${totale} anime nel file.\n\n⚠️ I dati attuali verranno sostituiti.\n\nVuoi procedere?`)) return;
            if (isNuovo) scriviTutto(dati); else migraVecchioFormato(dati);
            // Ripristina lingua dal backup
            const linguaImportata = dati.settings?.lingua;
            if (linguaImportata === 'en') document.body.classList.add('lingua-en');
            else document.body.classList.remove('lingua-en');
            generaTabs(); navigaA('home'); mostraToast(`✅ Importati ${totale} anime!`);
        } catch { mostraToast('❌ Errore: file non leggibile o corrotto.'); }
    };
    reader.readAsText(file);
}

document.getElementById('btn-esporta').addEventListener('click', esportaDati);
document.getElementById('import-input').addEventListener('change', function(e) { importaDati(e.target.files[0]); this.value = ''; });


// =============================================
// AVVIO
// =============================================
leggiTutto();           // migrazione se necessario

// Ripristina preferenza lingua
if (leggiTutto().settings.lingua === 'en') document.body.classList.add('lingua-en');

generaTabs();           // genera DOM tabs e sezioni
navigaA(ripristinaNavState()); // ripristina ultima vista (o home)


// =============================================
// PWA — SERVICE WORKER + RILEVAMENTO AGGIORNAMENTI
// =============================================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('./service-worker.js')
            .then(reg => {
                console.log('✅ SW registrato:', reg.scope);
                // Ascolta nuove versioni
                reg.addEventListener('updatefound', () => {
                    const newWorker = reg.installing;
                    newWorker.addEventListener('statechange', () => {
                        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                            // Nuova versione pronta: mostra toast persistente
                            document.getElementById('toast-aggiornamento').classList.remove('nascosto');
                        }
                    });
                });
            })
            .catch(err => console.warn('⚠️ SW non registrato:', err));
    });
}

document.getElementById('btn-ricarica').addEventListener('click', () => location.reload());
