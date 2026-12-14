# 🎬 OneScreen

**Search once. See where it streams across *your* services.**

Live site: **https://nibalslim.github.io/onescreen/** — just open it, no
download, no account, no API key.

OneScreen is a unified streaming finder: tell it which services you pay for
(Netflix, Disney+, Prime Video, Max, Apple TV+, Hulu, Paramount+, Peacock,
Shahid, OSN+), search a movie or show once, and instantly see where it
streams, rents, or buys in your country — with the services you already have
highlighted. Keep one watchlist for everything, and let "Pick for me" end
the nightly scroll.

No passwords, ever: streaming services don't let third-party apps log in or
play their content, so OneScreen is the smart layer on top — discovery,
availability, and one watchlist — and playback deep-links into each
service's own app.

## Features

- **Real data, zero setup** — a catalog of ~1,650 popular movies and shows
  with real posters, IMDb ratings, and stream/rent/buy offers, baked into
  the site. Search just works.
- **Country detection + picker** — availability differs by country, so
  OneScreen detects yours (timezone/language) and lets you switch between
  Lebanon, US, UK, UAE, Saudi Arabia, Egypt, Qatar, Kuwait, France,
  Germany, Canada, and Australia. Offers shown are that country's real offers.
- **My services picker** — tap the services you subscribe to; saved in your browser
- **Universal search** — movies and TV in one search, ranked by match
- **Where to watch** — stream / rent / buy with deep links, your services
  highlighted with a ✓; honest "Not streaming in <country>" when it isn't
- **"Only my services" filter** — hide anything you can't already watch
- **Trending wall** — what's popular right now
- **One watchlist** — saved locally, no account needed
- **Pick for me** — random choice from your watchlist when you can't decide

## How the data works

Availability data comes from [JustWatch](https://www.justwatch.com). Their
API doesn't allow browser calls, so the catalog is fetched ahead of time and
shipped with the site as compressed chunks in `public/catalog/`:

```bash
node scripts/fetch-catalog.mjs        # refresh catalog (popular + famous titles, 12 countries)
npm run build                         # rebuild the site
```

Run the fetch script whenever you want fresher availability, then redeploy.

## Getting started (development)

You need [Node.js](https://nodejs.org) 18+.

```bash
git clone https://github.com/Nibalslim/onescreen.git
cd onescreen
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173). No API key needed.

## Build for production

```bash
npm run build     # outputs dist/
npm run preview   # serve the production build locally
```

The `dist/` folder is a static site — deploy it anywhere (GitHub Pages,
Netlify, Vercel, Cloudflare Pages). The live site is hosted free on
GitHub Pages.

## Stack

- Vite + React + TypeScript, no backend, no accounts
- Catalog: JustWatch data, gzip-compressed, searched client-side
- State: your services, watchlist, and country live in `localStorage`

## Roadmap

- [ ] "Leaving soon" alerts for watchlist titles
- [ ] New-episode notifications for followed shows
- [ ] More countries and a bigger catalog
- [ ] Price comparison for rent/buy
- [ ] Shareable watchlists
- [ ] PWA / installable app

## License

[MIT](LICENSE)
