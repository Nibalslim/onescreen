import type { Title } from './types'

/**
 * Live search via the /api/search serverless function (api/search.js), which
 * proxies JustWatch server-side because JustWatch blocks browser calls.
 *
 * On the Vercel deployment /api/search exists on the same origin, so search
 * is truly live: any title, queried in real time. On GitHub Pages there is
 * no /api, these calls fail, and the app falls back to the baked-in catalog
 * (and says so in the UI). VITE_API_BASE can point the static site at a
 * Vercel deployment later, e.g. VITE_API_BASE=https://onescreen.vercel.app
 */

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? ''

interface LiveOffer {
  provider: string
  kind: 'stream' | 'rent' | 'buy'
  monetization: string
  url: string | null
}

interface LiveResult {
  id: string
  name: string
  year: string
  type: 'movie' | 'tv'
  posterUrl: string | null
  rating: number | null
  overview: string
  offers: LiveOffer[]
}

async function fetchLive(params: Record<string, string>): Promise<LiveResult[]> {
  const qs = new URLSearchParams(params)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 12000)
  try {
    const res = await fetch(`${API_BASE}/api/search?${qs}`, { signal: controller.signal })
    if (!res.ok) throw new Error(`Live search responded ${res.status}`)
    const json = (await res.json()) as { source?: string; results?: LiveResult[] }
    if (json.source !== 'justwatch-live' || !Array.isArray(json.results)) {
      throw new Error('Unexpected live search response')
    }
    return json.results
  } finally {
    clearTimeout(timeout)
  }
}

function toTitle(r: LiveResult, country: string): Title {
  return {
    id: r.id,
    mediaType: r.type,
    name: r.name,
    year: r.year,
    overview: r.overview,
    posterUrl: r.posterUrl,
    rating: r.rating,
    offers: {
      [country]: r.offers.map((o) => ({
        providerName: o.provider,
        kind: o.kind,
        url: o.url,
      })),
    },
  }
}

export async function liveSearch(query: string, country: string): Promise<Title[]> {
  const results = await fetchLive({ q: query, country })
  return results.map((r) => toTitle(r, country))
}

export async function livePopular(country: string): Promise<Title[]> {
  const results = await fetchLive({ popular: '1', country })
  return results.map((r) => toTitle(r, country))
}

export interface Suggestion {
  id: string
  name: string
  year: string
  type: 'movie' | 'tv'
  posterUrl: string | null
  rating: number | null
}

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

/** Re-rank suggestions so exact/prefix matches beat merely-popular ones. */
export function rankSuggestions(list: Suggestion[], query: string): Suggestion[] {
  const q = norm(query)
  const score = (s: Suggestion) => {
    const name = norm(s.name)
    let base = 0
    if (name === q) base = 100
    else if (name.startsWith(q)) base = 80
    else if (name.split(' ').some((w) => w.startsWith(q))) base = 60
    else if (name.includes(q)) base = 40
    return base + (s.rating ?? 0)
  }
  return [...list].sort((a, b) => score(b) - score(a))
}

/** Live autocomplete suggestions (lightweight: no offers). */
export async function liveSuggest(query: string, country: string): Promise<Suggestion[]> {
  const qs = new URLSearchParams({ suggest: '1', q: query, country })
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)
  try {
    const res = await fetch(`${API_BASE}/api/search?${qs}`, { signal: controller.signal })
    if (!res.ok) throw new Error(`Suggest responded ${res.status}`)
    const json = (await res.json()) as { source?: string; results?: Suggestion[] }
    if (json.source !== 'justwatch-live' || !Array.isArray(json.results)) {
      throw new Error('Unexpected suggest response')
    }
    return rankSuggestions(json.results, query)
  } finally {
    clearTimeout(timeout)
  }
}
