# 🎌 Anime Tracker

> *Track what you watch. Never lose your place again.*

A clean, fast, installable Progressive Web App to manage your anime watchlist — built from scratch with vanilla HTML, CSS and JavaScript, powered by the [Jikan API](https://jikan.moe/) (MyAnimeList data).

Works on **desktop and Android** as a native-feeling app, with full offline support once installed.

---

## ✨ Features

### 📋 Three-List System
Organize every anime into exactly the right bucket:
- **▶ In corso** — currently watching, with per-episode progress tracking
- **📋 Da vedere** — backlog, with three priority levels (alta / media / bassa)
- **✅ Completati** — finished, dropped, or on hold

### 🔍 Real Search via API
Search the entire MyAnimeList database in real time. Every result comes with cover art, episode count, and a one-tap **+ Aggiungi** button.

### 📖 Anime Detail Panel
Tap any cover to open a full detail sheet:
- Cover image, original & English title
- Synopsis, score, year, total episodes
- Full genre & theme tags (including **Isekai** 🔴)
- Direct episode jump input — no more tapping the counter 26 times

### 🌐 Dual Language Toggle
Switch all titles between **Japanese (romanized)** and **English** instantly with the JP/EN button in the header. The preference applies everywhere — search results, lists, detail panel.

### 🏷️ Genre Filtering
Every saved anime carries its genre and theme tags from MyAnimeList (Action, Isekai, Shounen, Slice of Life…).
Filter the active list by genre with one tap on the chip bar above the grid.

### 🔎 Search Within Your Lists
The filter bar lets you search across your saved anime by title in real time — works in both JP and EN.

### 🔄 Move Between Lists
The ✏️ button on every card re-opens the add modal so you can move an anime to any list in two taps. Episode progress is preserved when moving back to *In corso*.

### ⏱️ Episode Cap & Auto-Complete
The episode counter never goes past the total. When you watch the last episode, the anime **automatically moves to Completati** with a celebratory toast notification. 🎉

### 💾 Persistent Storage
All data is saved in `localStorage` — your lists survive browser restarts, tab closures, and phone reboots. No account, no server, no cloud required.

### 📱 Progressive Web App (PWA)
- Installable on Android via Chrome ("Add to Home Screen")
- Installable on desktop via Chrome/Edge
- Full offline support after first load (service worker caches all app files)
- Standalone display — no browser UI, feels like a native app
- Themed status bar on Android (`#e94560`)

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Structure | HTML5 |
| Styling | CSS3 (custom properties, grid, flexbox, responsive) |
| Logic | Vanilla JavaScript (ES6+, async/await, event delegation) |
| Data | `localStorage` (JSON) |
| Anime data | [Jikan API v4](https://docs.api.jikan.moe/) — free, no key required |
| Offline | Service Worker (cache-first for app files, network-first for API) |
| Install | Web App Manifest |

No frameworks. No build tools. No dependencies. Just three files and a browser.

---

## 📁 Project Structure

```
anime-tracker/
├── index.html          # App shell, modals, toast, PWA meta tags
├── style.css           # All styles — dark theme, responsive grid, animations
├── script.js           # All logic — API, localStorage, render, events, SW registration
├── manifest.json       # PWA manifest (name, icons, theme color, display mode)
├── service-worker.js   # Offline cache strategy
├── icon-192.png        # App icon (Android home screen, PWA install)
└── icon-512.png        # App icon (splash screen, high-DPI)
```

---

## 🚀 Run Locally

No installation needed.

1. Clone or download this repository
2. Open the folder in [VS Code](https://code.visualstudio.com/)
3. Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension
4. Right-click `index.html` → **Open with Live Server**
5. The app opens at `http://127.0.0.1:5500`

> The Service Worker requires the page to be served via HTTP/HTTPS — opening `index.html` directly as a `file://` URL will skip offline caching.

---

## 🌍 Deploy to GitHub Pages

This app is designed to be hosted as a static site. GitHub Pages is free and takes under 5 minutes.

1. Fork or push this repository to your GitHub account
2. Go to **Settings → Pages**
3. Under **Source**, select **Deploy from a branch**
4. Choose **main** branch, **/ (root)** folder → **Save**
5. Wait ~2 minutes, then visit:

```
https://YOUR-USERNAME.github.io/anime-tracker
```

That's your permanent, HTTPS-secured, installable PWA URL. Share it with anyone.

---

## 📲 Install on Android

1. Open the GitHub Pages URL in **Chrome** on your Android device
2. Wait for the page to finish loading
3. Chrome shows a bottom banner: **"Add Anime Tracker to Home Screen"**
   - Or: tap **⋮ → Install app**
4. The app icon appears on your home screen
5. Opening it launches in standalone mode — no browser chrome, full screen

> On iOS/Safari: tap the **Share** button → **Add to Home Screen**

---

## 📸 Screenshots

| In corso | Da vedere | Dettaglio |
|---|---|---|
| Episode tracker with progress | Priority badges (alta/media/bassa) | Synopsis, genres, score, episode input |

---

## 🗺️ How It Works

### Data Flow

```
User searches → fetch() → Jikan API → results cached in memory
User taps "+ Aggiungi" → modal → choose list → saved to localStorage
Page renders → reads localStorage → builds HTML cards via template literals
```

### Key Concepts Used

- **`async/await` + `fetch()`** — non-blocking API calls
- **Event delegation** — one listener on `<main>` handles all dynamic card buttons
- **CSS custom properties** — one variable change recolors the entire app
- **Service Worker** — intercepts network requests, serves from cache when offline
- **Web App Manifest** — tells the browser how to install and display the app

---

## 🔮 Possible Future Features

- [ ] Star/rating system for completed anime
- [ ] Sort cards by title, score, or date added
- [ ] Import/export list as JSON (backup & restore)
- [ ] Light theme toggle
- [ ] Sync across devices via a free backend (e.g. Supabase, Firebase)
- [ ] Notifications for new episode releases

---

## 🧑‍💻 About This Project

This app was built as a **learning project** — starting from zero with a blank HTML file and building up feature by feature:

1. Static layout with hardcoded placeholder cards
2. Real API search with Jikan
3. `localStorage` persistence
4. Dynamic rendering and event delegation
5. Genres, title toggle, filter system
6. Detail modal with full anime info
7. Episode cap and auto-completion
8. PWA with service worker and manifest

Every step introduced one new concept. By the end: a fully functional, installable app — built with nothing but the browser's native platform.

---

## 📄 License

MIT — do whatever you want with it.

---

<p align="center">Made with ❤️ and too many late-night anime sessions</p>
