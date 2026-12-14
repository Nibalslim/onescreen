/**
 * OneScreen live search — Vercel serverless function.
 *
 * Why this exists: JustWatch's GraphQL API (https://apis.justwatch.com/graphql)
 * needs no API key, but it sends no CORS headers, so a browser cannot call it
 * directly. This function is the middleman: the browser calls /api/search on
 * the same origin, and this function calls JustWatch server-side, live, on
 * every request. No catalog, no snapshot — results are whatever JustWatch
 * returns right now.
 *
 * Usage:
 *   GET /api/search?q=Interstellar&country=LB   -> live title search
 *   GET /api/search?popular=1&country=LB        -> live trending titles
 *   GET /api/search?suggest=1&q=inter&country=LB -> autocomplete suggestions
 *
 * Response: { source: "justwatch-live", country, query, results: [...] }
 * Each result: { id, name, year, type: "movie"|"tv", posterUrl, rating,
 *                overview, offers: [{ provider, kind, monetization, url }] }
 * kind is "stream" | "rent" | "buy"; monetization is JustWatch's raw value
 * (FLATRATE / FREE / ADS / RENT / BUY).
 */

// Countries the UI offers. Anything else is rejected rather than interpolated
// into the GraphQL query.
// Every country JustWatch supports (from its GraphQL `locales` field).
const COUNTRIES = new Set([
  'AD', 'AE', 'AG', 'AL', 'AO', 'AR', 'AT', 'AU', 'AZ', 'BA',
  'BB', 'BE', 'BF', 'BG', 'BH', 'BM', 'BO', 'BR', 'BS', 'BY',
  'BZ', 'CA', 'CD', 'CH', 'CI', 'CL', 'CM', 'CO', 'CR', 'CU',
  'CV', 'CY', 'CZ', 'DE', 'DK', 'DO', 'DZ', 'EC', 'EE', 'EG',
  'ES', 'FI', 'FJ', 'FR', 'GB', 'GF', 'GG', 'GH', 'GI', 'GQ',
  'GR', 'GT', 'GY', 'HK', 'HN', 'HR', 'HU', 'ID', 'IE', 'IL',
  'IN', 'IQ', 'IS', 'IT', 'JM', 'JO', 'JP', 'KE', 'KR', 'KW',
  'LB', 'LC', 'LI', 'LT', 'LU', 'LV', 'LY', 'MA', 'MC', 'MD',
  'ME', 'MG', 'MK', 'ML', 'MT', 'MU', 'MW', 'MX', 'MY', 'MZ',
  'NE', 'NG', 'NI', 'NL', 'NO', 'NZ', 'OM', 'PA', 'PE', 'PF',
  'PG', 'PH', 'PK', 'PL', 'PS', 'PT', 'PY', 'QA', 'RO', 'RS',
  'RU', 'SA', 'SC', 'SE', 'SG', 'SI', 'SK', 'SM', 'SN', 'SV',
  'TC', 'TD', 'TH', 'TN', 'TR', 'TT', 'TW', 'TZ', 'UA', 'UG',
  'US', 'UY', 'VA', 'VE', 'XK', 'YE', 'ZA', 'ZM', 'ZW',
])

const MAX_QUERY_LENGTH = 100
const SEARCH_LIMIT = 30
const POPULAR_LIMIT = 48
const SUGGEST_LIMIT = 8

const MONETIZATION_KIND = {
  FLATRATE: 'stream',
  FREE: 'stream',
  ADS: 'stream',
  RENT: 'rent',
  BUY: 'buy',
}

function fields(country) {
  return `
    id objectType
    content(country: ${country}, language: en) {
      title originalReleaseYear shortDescription posterUrl
      scoring { imdbScore tmdbScore }
    }
    offers(country: ${country}, platform: WEB) {
      monetizationType standardWebURL
      package { packageId clearName shortName }
    }`
}

async function justWatch(query, variables = {}) {
  const res = await fetch('https://apis.justwatch.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error(`JustWatch responded ${res.status}`)
  const json = await res.json()
  if (json.errors) throw new Error(`JustWatch error: ${JSON.stringify(json.errors).slice(0, 300)}`)
  return json.data
}

function cleanUrl(u) {
  if (!u) return null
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

function normalizeOffers(rawOffers) {
  const offers = []
  const seen = new Set()
  const counts = { stream: 0, rent: 0, buy: 0 }
  const caps = { stream: 8, rent: 5, buy: 5 }
  for (const o of rawOffers ?? []) {
    const kind = MONETIZATION_KIND[o.monetizationType]
    if (!kind || !o.package) continue
    // Skip physical media and channel add-ons; they aren't the service itself.
    if (/dvd|blu-ray|amazon channel|apple tv channel|roku premium channel/i.test(o.package.clearName)) continue
    const key = `${o.package.packageId}:${kind}`
    if (seen.has(key) || counts[kind] >= caps[kind]) continue
    seen.add(key)
    counts[kind]++
    offers.push({
      provider: o.package.clearName,
      kind,
      monetization: o.monetizationType,
      url: cleanUrl(o.standardWebURL),
    })
  }
  return offers
}

// JustWatch returns a template like "/poster/120178591/{profile}/.{format}".
function posterUrl(raw) {
  if (!raw) return null
  const id = raw.match(/\/poster\/(\d+)\//)?.[1]
  if (id) return `https://images.justwatch.com/poster/${id}/s592/poster.jpg`
  return raw.startsWith('http') ? raw : null
}

function normalizeNode(node) {
  const c = node.content
  if (!c?.title) return null
  const rating = c.scoring?.imdbScore ?? c.scoring?.tmdbScore ?? null
  return {
    id: node.id,
    name: c.title,
    year: c.originalReleaseYear ? String(c.originalReleaseYear) : '',
    type: node.objectType === 'SHOW' ? 'tv' : 'movie',
    posterUrl: posterUrl(c.posterUrl),
    rating: rating ? Math.round(rating * 10) / 10 : null,
    overview: c.shortDescription ?? '',
    offers: normalizeOffers(node.offers),
  }
}

export async function searchTitles(q, country) {
  const data = await justWatch(
    `query($q: String) {
      popularTitles(country: ${country}, first: ${SEARCH_LIMIT}, filter: { searchQuery: $q }) {
        edges { node { ${fields(country)} } }
      }
    }`,
    { q },
  )
  return data.popularTitles.edges.map((e) => normalizeNode(e.node)).filter(Boolean)
}

/**
 * Lightweight autocomplete suggestions: title/year/type/poster/rating only,
 * no offers — small and fast enough to call as the user types.
 */
export async function suggestTitles(q, country) {
  const data = await justWatch(
    `query($q: String) {
      popularTitles(country: ${country}, first: ${SUGGEST_LIMIT}, filter: { searchQuery: $q }) {
        edges { node {
          id objectType
          content(country: ${country}, language: en) {
            title originalReleaseYear posterUrl
            scoring { imdbScore tmdbScore }
          }
        } }
      }
    }`,
    { q },
  )
  return data.popularTitles.edges
    .map((e) => {
      const n = e.node
      const c = n.content
      if (!c?.title) return null
      const rating = c.scoring?.imdbScore ?? c.scoring?.tmdbScore ?? null
      return {
        id: n.id,
        name: c.title,
        year: c.originalReleaseYear ? String(c.originalReleaseYear) : '',
        type: n.objectType === 'SHOW' ? 'tv' : 'movie',
        posterUrl: posterUrl(c.posterUrl),
        rating: rating ? Math.round(rating * 10) / 10 : null,
      }
    })
    .filter(Boolean)
}

export async function popularTitles(country) {
  const data = await justWatch(
    `query {
      popularTitles(country: ${country}, first: ${POPULAR_LIMIT}) {
        edges { node { ${fields(country)} } }
      }
    }`,
  )
  return data.popularTitles.edges.map((e) => normalizeNode(e.node)).filter(Boolean)
}

export default async function handler(req, res) {
  // CORS: allow the GitHub Pages copy of the site to call this function too,
  // if it is ever pointed at the Vercel deployment.
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const params = new URL(req.url, 'http://localhost').searchParams
  const country = (params.get('country') ?? 'LB').toUpperCase()
  if (!COUNTRIES.has(country)) {
    res.status(400).json({ error: `Unsupported country: ${country}` })
    return
  }

  const popular = params.get('popular') === '1'
  const suggest = params.get('suggest') === '1'
  const q = (params.get('q') ?? '').trim().slice(0, MAX_QUERY_LENGTH)
  if (!popular && !q) {
    res.status(400).json({ error: 'Missing q (or pass popular=1)' })
    return
  }

  try {
    const results = popular
      ? await popularTitles(country)
      : suggest
        ? await suggestTitles(q, country)
        : await searchTitles(q, country)
    // Let Vercel's edge cache identical searches briefly; availability does
    // not change minute to minute, and this keeps JustWatch traffic sane.
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
    res.status(200).json({
      source: 'justwatch-live',
      country,
      query: popular ? null : q,
      popular,
      suggest,
      results,
    })
  } catch (err) {
    res.status(502).json({ error: 'Live search upstream failed', detail: String(err?.message ?? err) })
  }
}
