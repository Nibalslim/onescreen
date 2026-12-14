#!/usr/bin/env node
/**
 * Fetches a Lebanon streaming catalog from JustWatch's public GraphQL API
 * (no API key needed) and writes it as compressed chunks under
 * public/catalog/ so the static site can search real data client-side.
 *
 * Usage: node scripts/fetch-catalog.mjs [popularCount]
 * Refresh anytime to update availability; then rebuild/redeploy.
 */
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(ROOT, 'public', 'catalog')
const COUNTRY = 'LB'
const POPULAR_TARGET = Number(process.argv[2] ?? 1600)
const COUNTRIES = ['LB', 'US', 'GB', 'AE', 'SA', 'EG', 'QA', 'KW', 'FR', 'DE', 'CA', 'AU']
const PAGE = 100
const CHUNK_B64 = 90_000 // keep each deployed file comfortably small

const FIELDS = `
  id objectType
  content(country: ${COUNTRY}, language: en) {
    title originalReleaseYear shortDescription posterUrl
    scoring { imdbScore tmdbScore }
  }
  ${COUNTRIES.map((c) => `${c.toLowerCase()}: offers(country: ${c}, platform: WEB) {
    monetizationType standardWebURL
    package { packageId clearName shortName }
  }`).join('\n  ')}`

async function gql(query, variables = {}) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch('https://apis.justwatch.com/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
      body: JSON.stringify({ query, variables }),
    })
    if (res.status === 429 || res.status >= 500) {
      await sleep(2000 * (attempt + 1))
      continue
    }
    const json = await res.json()
    if (json.errors) throw new Error(JSON.stringify(json.errors).slice(0, 400))
    return json.data
  }
  throw new Error('JustWatch request failed after retries')
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function fetchPopular(target) {
  const nodes = []
  let after = null
  while (nodes.length < target) {
    const data = await gql(
      `query($after: String) {
        popularTitles(country: ${COUNTRY}, first: ${PAGE}, after: $after) {
          edges { node { ${FIELDS} } }
          pageInfo { hasNextPage endCursor }
        }
      }`,
      { after },
    )
    const { edges, pageInfo } = data.popularTitles
    nodes.push(...edges.map((e) => e.node))
    console.log(`popular: ${nodes.length}`)
    if (!pageInfo.hasNextPage || pageInfo.endCursor === after) break
    after = pageInfo.endCursor
    await sleep(350)
  }
  return nodes
}

// Famous titles people search for even if they are not trending in LB right now.
const SEED = [
  'Interstellar', 'Inception', 'The Dark Knight', 'Pulp Fiction', 'The Shawshank Redemption',
  'Forrest Gump', 'The Matrix', 'Titanic', 'Avatar', 'Avengers: Endgame', 'Iron Man',
  'Spider-Man: No Way Home', 'Joker', 'Parasite', 'Coco', 'Toy Story', 'Finding Nemo',
  'The Lion King', 'Frozen', 'Shrek', 'Harry Potter and the Philosopher\'s Stone',
  'The Lord of the Rings: The Fellowship of the Ring', 'Star Wars: Episode IV - A New Hope',
  'Dune', 'Dune: Part Two', 'Oppenheimer', 'Barbie', 'John Wick', 'John Wick: Chapter 4',
  'Top Gun: Maverick', 'The Batman', 'Deadpool', 'Guardians of the Galaxy', 'Thor: Ragnarok',
  'Black Panther', 'Doctor Strange', 'The Hunger Games', 'Twilight', 'The Notebook',
  'La La Land', 'Whiplash', 'Spirited Away', 'Your Name', 'Chernobyl', 'Breaking Bad',
  'Game of Thrones', 'Stranger Things', 'Wednesday', 'Money Heist', 'The Witcher',
  'The Mandalorian', 'Loki', 'WandaVision', 'The Last of Us', 'House of the Dragon',
  'The Boys', 'Fallout', 'Severance', 'Ted Lasso', 'The Office', 'Friends', 'Sherlock',
  'True Detective', 'Fargo', 'Peaky Blinders', 'Narcos', 'Dark', 'Squid Game', 'The Crown',
  'Black Mirror', 'Rick and Morty', 'Arcane', 'Attack on Titan', 'Death Note', 'One Piece',
  'The Simpsons', 'South Park', 'Better Call Saul', 'The Sopranos', 'Mad Men', 'Succession',
  'Fleabag', 'The Bear', 'Shogun', 'True Blood', 'Dexter', 'Prison Break', 'Lost', 'Vikings',
  'The Walking Dead', 'Grey\'s Anatomy', 'How I Met Your Mother', 'Brooklyn Nine-Nine',
  'Modern Family', 'The Big Bang Theory', 'Young Sheldon', 'Cobra Kai', 'Emily in Paris',
  'Bridgerton', 'You', 'Outer Banks', 'Never Have I Ever', 'Heartstopper', 'Lupin',
  'The Queen\'s Gambit', 'Godless', 'Mindhunter', 'Ozark', 'Homeland', 'Billions',
  'The Marvelous Mrs. Maisel', 'Fargo', 'Westworld', 'His Dark Materials', 'Andor',
  'Obi-Wan Kenobi', 'Ahsoka', 'The Penguin', 'True Detective: Night Country', 'Slow Horses',
  'The Pitt', 'Adolescence', 'Silo', 'Foundation', 'For All Mankind', 'Shrinking',
  'Gladiator', 'Gladiator II', 'The Godfather', 'Goodfellas', 'Fight Club', 'Se7en',
  'The Silence of the Lambs', 'Saving Private Ryan', 'Schindler\'s List', 'Braveheart',
  'The Green Mile', 'Cast Away', 'The Terminal', 'Catch Me If You Can', 'Shutter Island',
  'Gone Girl', 'The Social Network', 'The Wolf of Wall Street', 'Django Unchained',
  'Inglourious Basterds', 'Kill Bill: Vol. 1', 'Mad Max: Fury Road', 'Blade Runner 2049',
  'Arrival', 'Ex Machina', 'Her', 'Eternal Sunshine of the Spotless Mind', 'Amélie',
  'Oldboy', 'Memories of Murder', 'Your Name', 'Princess Mononoke', 'Howl\'s Moving Castle',
  'Spider-Man: Into the Spider-Verse', 'Spider-Man: Across the Spider-Verse', 'Inside Out',
  'Inside Out 2', 'Up', 'WALL·E', 'Ratatouille', 'The Incredibles', 'Monsters, Inc.',
  'Kung Fu Panda', 'How to Train Your Dragon', 'Despicable Me', 'Minions', 'The Super Mario Bros. Movie',
  'Wonka', 'Paddington 2', 'Knives Out', 'Glass Onion', 'Everything Everywhere All at Once',
  'The Whale', 'Past Lives', 'Poor Things', 'The Holdovers', 'Killers of the Flower Moon',
  'Anora', 'The Brutalist', 'Conclave', 'Wicked', 'Moana 2', 'The Wild Robot',
]

async function fetchSeed(titles) {
  const found = []
  for (const title of titles) {
    try {
      const data = await gql(
        `query($q: String) {
          popularTitles(country: ${COUNTRY}, first: 6, filter: { searchQuery: $q }) {
            edges { node { ${FIELDS} } }
          }
        }`,
        { q: title },
      )
      const nodes = data.popularTitles.edges.map((e) => e.node)
      const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
      const exact = nodes.find((n) => norm(n.content?.title ?? '') === norm(title))
      if (exact) found.push(exact)
      else if (nodes[0]) found.push(nodes[0])
    } catch (e) {
      console.warn(`seed "${title}" failed: ${e.message}`)
    }
    await sleep(220)
  }
  console.log(`seed: ${found.length}/${titles.length}`)
  return found
}

const MONET = { FLATRATE: 's', FREE: 's', ADS: 's', RENT: 'r', BUY: 'b' }

function cleanUrl(u) {
  if (!u) return ''
  try {
    const url = new URL(u)
    for (const k of [...url.searchParams.keys()]) {
      if (k.startsWith('utm_') || k === 'ref') url.searchParams.delete(k)
    }
    return url.toString()
  } catch {
    return u
  }
}

function buildCatalog(nodes) {
  const providers = []
  const providerIdx = new Map()
  const seen = new Set()
  const titles = []
  for (const n of nodes) {
    const c = n.content
    if (!c?.title || seen.has(n.id)) continue
    seen.add(n.id)
    const offers = {}
    for (const c of COUNTRIES) {
      const list = []
      const offerSeen = new Set()
      const counts = { s: 0, r: 0, b: 0 }
      const caps = { s: 5, r: 3, b: 3 }
      for (const o of n[c.toLowerCase()] ?? []) {
        const kind = MONET[o.monetizationType]
        if (!kind || !o.package) continue
        if (/dvd|blu-ray|amazon channel|apple tv channel|roku premium channel/i.test(o.package.clearName)) continue
        const key = `${o.package.packageId}:${kind}`
        if (offerSeen.has(key) || counts[kind] >= caps[kind]) continue
        offerSeen.add(key)
        counts[kind]++
        let idx = providerIdx.get(o.package.packageId)
        if (idx === undefined) {
          idx = providers.length
          providerIdx.set(o.package.packageId, idx)
          providers.push({ id: o.package.packageId, name: o.package.clearName, short: o.package.shortName })
        }
        list.push(kind === 's' ? [idx, kind, cleanUrl(o.standardWebURL)] : [idx, kind])
      }
      if (list.length) offers[c] = list
    }
    const poster = c.posterUrl?.match(/\/poster\/(\d+)\//)?.[1] ?? null
    const rating = c.scoring?.imdbScore ?? c.scoring?.tmdbScore ?? null
    titles.push({
      id: n.id,
      t: c.title,
      y: c.originalReleaseYear ?? null,
      k: n.objectType === 'SHOW' ? 'tv' : 'movie',
      r: rating ? Math.round(rating * 10) / 10 : null,
      p: poster,
      d: (c.shortDescription ?? '').slice(0, 150),
      o: offers,
    })
  }
  return { generatedAt: new Date().toISOString(), countries: COUNTRIES, providers, titles }
}

const popular = await fetchPopular(POPULAR_TARGET)
const seed = await fetchSeed([...new Set(SEED)])
const catalog = buildCatalog([...popular, ...seed])
console.log(`catalog: ${catalog.titles.length} titles, ${catalog.providers.length} providers`)
console.log('providers:', catalog.providers.map((p) => p.name).join(', '))

const json = JSON.stringify(catalog)
const b64 = gzipSync(Buffer.from(json), { level: 9 }).toString('base64')
console.log(`json ${(json.length / 1024).toFixed(0)}KB -> gzip+b64 ${(b64.length / 1024).toFixed(0)}KB`)

rmSync(OUT_DIR, { recursive: true, force: true })
mkdirSync(OUT_DIR, { recursive: true })
const parts = []
for (let i = 0; i < b64.length; i += CHUNK_B64) parts.push(b64.slice(i, i + CHUNK_B64))
parts.forEach((part, i) => {
  writeFileSync(join(OUT_DIR, `part-${i}.js`), `window.__CATALOG_PARTS=window.__CATALOG_PARTS||[];window.__CATALOG_PARTS[${i}]="${part}";\n`)
})
writeFileSync(
  join(OUT_DIR, 'manifest.js'),
  `window.__CATALOG_MANIFEST=${JSON.stringify({ parts: parts.length, titles: catalog.titles.length, generatedAt: catalog.generatedAt })};\n`,
)
console.log(`wrote ${parts.length} chunks to public/catalog/`)
