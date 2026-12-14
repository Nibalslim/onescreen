# 🎬 OneScreen

**Search once. See where it streams across *your* services.**

OneScreen is a unified streaming finder: tell it which services you pay for
(Netflix, Disney+, Prime Video, Max, Apple TV+, Hulu, Paramount+, Peacock,
Shahid, OSN+), search any movie or show once, and instantly see where it
streams, rents, or buys in Lebanon — with the services you already have
highlighted. Keep one watchlist for everything, and let "Pick for me" end
the nightly scroll.

No passwords, ever: streaming services don't let third-party apps log in or
play their content, so OneScreen is the smart layer on top — discovery,
availability, and one watchlist — and playback deep-links into each
service's own app.

## Features

- **My services picker** — tap the services you subscribe to; saved in your browser
- **Universal search** — movies and TV in one search, with posters and ratings
- **Where to watch** — stream / rent / buy availability for Lebanon (via TMDB / JustWatch), your services highlighted with a ✓
- **"Only my services" filter** — hide anything you can't already watch
- **Trending wall** — what's hot this week across everything
- **One watchlist** — saved locally, no account needed
- **🎲 Pick for me** — random choice from your watchlist when you can't decide
- **Demo mode** — with no API key the app still loads with sample data and setup instructions

## Getting started

You need [Node.js](https://nodejs.org) 18+.

```bash
git clone https://github.com/<your-username>/onescreen.git
cd onescreen
npm install
cp .env.example .env   # then paste your TMDB API key into .env
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

### TMDB API key (free)

1. Create a free account at [themoviedb.org](https://www.themoviedb.org)
2. Go to **Settings → API** and request an API key (choose "Developer")
3. Copy the **API Key (v3 auth)** into `.env`:

```
VITE_TMDB_API_KEY=your_key_here
```

Restart `npm run dev` after editing `.env`. Without a key, OneScreen runs in
demo mode with sample titles so you can still explore the UI.

> ⚠️ A `VITE_` key is embedded in the built frontend, so treat it as public:
> fine for personal use and demos, but for a public deployment put the TMDB
> calls behind a small backend/proxy so the key stays secret.

## Build for production

```bash
npm run build     # outputs dist/
npm run preview   # serve the production build locally
```

The `dist/` folder is a static site — deploy it anywhere (GitHub Pages,
Netlify, Vercel, Cloudflare Pages).

## How it works

- **Stack:** Vite + React + TypeScript, no backend, no accounts
- **Data:** [TMDB API](https://developer.themoviedb.org) — `/search/multi`,
  `/trending/all/week`, and `/watch/providers` (region `LB`)
- **State:** your services and watchlist live in `localStorage`
- **Availability** comes from TMDB's JustWatch-powered provider data;
  tapping a service opens that service's own site to play

## Roadmap

- [ ] "Leaving soon" alerts for watchlist titles
- [ ] New-episode notifications for followed shows
- [ ] Region picker (not just Lebanon)
- [ ] Price comparison for rent/buy
- [ ] Shareable watchlists
- [ ] Backend proxy so the API key never ships to the browser
- [ ] PWA / installable app

## License

[MIT](LICENSE)
