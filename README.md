# Anime Tracker

Tieni traccia di tutto quello che guardi, hai guardato, o hai abbandonato a metà con senso di colpa.

---

## Cos'è

Anime Tracker è una piccola app web pensata per chi segue più serie contemporaneamente e vuole smettere di rispondere "aspetta, a che episodio ero?" ogni volta che riapre Crunchyroll.

Funziona direttamente nel browser, non richiede account, non raccoglie dati, non manda notifiche indesiderate. Salva tutto in locale sul tuo dispositivo — e basta.

---

## Cosa puoi fare

**Organizzare per liste.** Crei le liste che vuoi — "Sto guardando", "Completati", "Lista dei rimorsi" — con il nome e l'icona che preferisci. Puoi trascinare le liste per riordinarle e spostare gli anime da una all'altra in qualsiasi momento.

**Cercare qualsiasi anime.** La ricerca funziona anche se non ricordi il titolo esatto. "Frier" trova Frieren, "narut" trova Naruto. I dati arrivano da AniList, con un fallback su MyAnimeList per i titoli più difficili da trovare.

**Seguire gli episodi.** Per ogni anime puoi aggiornare l'episodio che stai guardando, con il contatore che mostra quanti te ne mancano alla fine. Quando arrivi all'ultimo episodio, l'app lo segna automaticamente come completato.

**Scoprire cosa è in tendenza.** La home mostra un carosello degli anime più popolari del momento, aggiornato in tempo reale da AniList. Ottimo per trovare la prossima serie con cui perdere un weekend.

**Esportare e importare.** Tutti i tuoi dati — anime, liste, impostazioni — si possono esportare in un file JSON e reimportare su un altro dispositivo. Nessun dato va perso se cambi browser o telefono.

---

## Come si installa

Anime Tracker è una **PWA** (Progressive Web App): significa che puoi installarla sul telefono o sul desktop come se fosse un'app normale, senza passare da nessuno store.

Su mobile, apri la pagina nel browser e cerca l'opzione "Aggiungi alla schermata home" — su iOS è nell'icona di condivisione, su Android compare direttamente come banner o nel menu del browser. Su desktop, Chrome e Edge mostrano un'icona di installazione nella barra degli indirizzi.

Una volta installata, funziona anche offline.

---

## Lingua

L'app supporta italiano e inglese, sia per l'interfaccia che per i titoli degli anime (giapponese originale o inglese). Le preferenze si cambiano dalla sidebar in qualsiasi momento e vengono salvate automaticamente.

---

## Una nota sui dati

Niente server, niente database, niente abbonamenti. Tutto quello che salvi rimane nel localStorage del tuo browser. Se cancelli i dati del browser, perdi anche i tuoi anime — quindi ogni tanto esporta un backup, ci vuole un secondo.

---

*Costruito con HTML, CSS e JavaScript puro. Nessuna dipendenza, nessun framework, nessun node_modules da 400MB.*
