# 🎬 OneScreen

**Search once. See where it streams across *your* services.**

OneScreen is a unified streaming finder: tell it which services you pay for
from a lineup of 70+ platforms (Netflix, Disney+, Prime Video, Max, Apple TV+,
Hulu, Paramount+, Peacock, Shahid, OSN+, Crunchyroll, MUBI, STARZPLAY, TOD,
JioHotstar, ZEE5, Stan, BINGE, Sky/NOW, BBC iPlayer, Canal+, WOW, Showmax and
more — filterable in the picker), search a movie or show once, and instantly see where it
streams, rents, or buys in your country — with the services you already have
highlighted. Keep one watchlist for everything, and let "Pick for me" end
the nightly scroll.

No passwords, ever: streaming services don't let third-party apps log in or
play their content, so OneScreen is the smart layer on top — discovery,
availability, and one watchlist — and playback deep-links into each
service's own app.

## How search works (exactly)

Availability data comes from [JustWatch](https://www.justwatch.com). Their
API needs no key but blocks direct browser calls (no CORS headers), so there
are two modes:

- **Live search (Vercel deployment)** — `api/search.js` is a serverless
  function that proxies JustWatch server-side. Every search and the trending
  wall query JustWatch in real time: any title, not a fixed list.
- **Catalog fallback (GitHub Pages)** — GitHub Pages can't run server code,
  so that copy searches a baked-in snapshot of ~1,650 popular titles
  (`public/catalog/`, fetched by `scripts/fetch-catalog.mjs`). The site
  detects when live search is unavailable and shows a note saying it is
  showing catalog results.

Current live site: **https://onescreen-inky.vercel.app/** (live search).
Catalog fallback: https://ns-research-me.github.io/onescreen/

## Deploy live search on Vercel (free)

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. **Add New → Project**, import the `onescreen` repository.
3. Framework preset **Vite** (auto-detected; `vercel.json` already sets the
   build command and output). Click **Deploy**.

That's it — the `/api/search` function deploys automatically with the site,
no keys or environment variables needed. Search on the Vercel URL is live.

Optionally, point the GitHub Pages copy at the Vercel function by building
with `VITE_API_BASE=https://<your-vercel-domain>`; the function sends CORS
headers so cross-origin calls work.

## Features

- **Live search with autocomplete** — any movie/show, queried in real time (Vercel mode); YouTube-style suggestions with posters as you type, keyboard navigation included
- **Country detection + picker** — availability differs by country, so
  OneScreen detects yours (timezone/language) and lets you switch between
  all 139 countries JustWatch supports (searchable picker, flag + name,
  detected country pinned). Offers shown are that country's real offers.
  The GitHub Pages catalog snapshot only carries offers for 12 countries
  and says so when you pick another one.
- **My services picker** — tap the services you subscribe to; saved in your browser
- **Where to watch** — stream / rent / buy with deep links, your services
  highlighted with a ✓; honest "Not streaming in <country>" when it isn't
- **Trailers** — Watch trailer button on every title (YouTube)
- **"Only my services" filter** — hide anything you can't already watch
- **Trending wall** — what's popular right now, per country
- **One watchlist** — saved locally, no account needed
- **Pick for me** — random choice from your watchlist when you can't decide

## Refreshing the catalog fallback

```bash
node scripts/fetch-catalog.mjs        # re-fetch snapshot (popular + famous titles, 12 countries)
npm run build                         # rebuild the site
```

## Getting started (development)

You need [Node.js](https://nodejs.org) 18+.

```bash
git clone https://github.com/Nibalslim/onescreen.git
cd onescreen
npm install
npm run dev
```

Note: plain `vite dev` has no `/api/search`, so local dev uses the catalog
fallback. To test live search locally, run `npx vercel dev` instead, or call
the handler in `api/search.js` directly from Node.

## Stack

- Vite + React + TypeScript frontend
- `api/search.js` — Vercel serverless proxy to JustWatch GraphQL (no key)
- Catalog fallback: JustWatch snapshot, gzip-compressed, searched client-side
- State: your services, watchlist, and country live in `localStorage`

## Roadmap

- [ ] "Leaving soon" alerts for watchlist titles
- [ ] New-episode notifications for followed shows
- [ ] Price comparison for rent/buy
- [ ] Shareable watchlists
- [ ] PWA / installable app

## License

[MIT](LICENSE)
