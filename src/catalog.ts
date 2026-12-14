import type { Availability, Provider, Title } from './types'

/**
 * Real catalog data, fetched from JustWatch (Lebanon + 11 more countries)
 * by scripts/fetch-catalog.mjs and shipped as compressed chunks in
 * public/catalog/. No API key, no account — search just works.
 */

export const COUNTRIES: { code: string; name: string }[] = [
  { code: 'LB', name: 'Lebanon' },
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'AE', name: 'UAE' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'EG', name: 'Egypt' },
  { code: 'QA', name: 'Qatar' },
  { code: 'KW', name: 'Kuwait' },
  { code: 'FR', name: 'France' },
  { code: 'DE', name: 'Germany' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
]

export const countryName = (code: string) =>
  COUNTRIES.find((c) => c.code === code)?.name ?? code

const TZ_COUNTRY: Record<string, string> = {
  'Asia/Beirut': 'LB',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Africa/Cairo': 'EG',
  'Asia/Qatar': 'QA',
  'Asia/Kuwait': 'KW',
  'Europe/London': 'GB',
  'Europe/Paris': 'FR',
  'Europe/Berlin': 'DE',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Perth': 'AU',
  'Australia/Brisbane': 'AU',
}

/** Best-effort country detection: timezone first, then browser language. */
export function detectCountry(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz && TZ_COUNTRY[tz]) return TZ_COUNTRY[tz]
    if (tz?.startsWith('America/')) return 'US'
    if (tz?.startsWith('Australia/')) return 'AU'
  } catch {
    /* ignore */
  }
  const region = navigator.language?.split('-')[1]?.toUpperCase()
  if (region && COUNTRIES.some((c) => c.code === region)) return region
  return 'LB'
}

interface RawCatalog {
  generatedAt: string
  providers: { id: number; name: string; short: string }[]
  titles: {
    id: string
    t: string
    y: number | null
    k: 'movie' | 'tv'
    r: number | null
    p: string | null
    d: string
    o: Record<string, [number, 's' | 'r' | 'b', string?][]>
  }[]
}

declare global {
  interface Window {
    __CATALOG_MANIFEST?: { parts: number; titles: number; generatedAt: string }
    __CATALOG_PARTS?: string[]
  }
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = src
    el.onload = () => resolve()
    el.onerror = () => reject(new Error(`Failed to load ${src}`))
    document.head.appendChild(el)
  })
}

let catalogPromise: Promise<Title[]> | null = null

export function loadCatalog(): Promise<Title[]> {
  catalogPromise ??= (async () => {
    const base = `${import.meta.env.BASE_URL}catalog/`
    await loadScript(`${base}manifest.js`)
    const parts = window.__CATALOG_MANIFEST?.parts ?? 0
    await Promise.all(
      Array.from({ length: parts }, (_, i) => loadScript(`${base}part-${i}.js`)),
    )
    const b64 = (window.__CATALOG_PARTS ?? []).join('')
    const bin = atob(b64)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    const raw = JSON.parse(await new Response(stream).text()) as RawCatalog
    return raw.titles.map((t) => ({
      id: t.id,
      mediaType: t.k,
      name: t.t,
      year: t.y ? String(t.y) : '',
      overview: t.d,
      posterUrl: t.p ? `https://images.justwatch.com/poster/${t.p}/s592/poster.jpg` : null,
      rating: t.r,
      offers: Object.fromEntries(
        Object.entries(t.o).map(([country, offers]) => [
          country,
          offers.map(([idx, kind, url]) => ({
            providerName: raw.providers[idx]?.name ?? 'Unknown',
            kind: kind === 's' ? 'stream' : kind === 'r' ? 'rent' : ('buy' as const),
            url: url ?? null,
          })),
        ]),
      ),
    }))
  })()
  return catalogPromise
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Ranked client-side search: exact > starts-with > word match > substring. */
export function searchCatalog(catalog: Title[], query: string, limit = 60): Title[] {
  const q = normalize(query)
  if (!q) return []
  const words = q.split(' ')
  const scored: { t: Title; score: number }[] = []
  for (const t of catalog) {
    const name = normalize(t.name)
    let score = -1
    if (name === q) score = 100
    else if (name.startsWith(q)) score = 80
    else if (words.every((w) => name.split(' ').some((nw) => nw.startsWith(w)))) score = 60
    else if (name.includes(q)) score = 40
    else if (words.every((w) => name.includes(w))) score = 20
    if (score >= 0) scored.push({ t, score: score + (t.rating ?? 0) / 100 })
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.t)
}

export function availabilityFor(title: Title, country: string): Availability {
  const offers = title.offers[country] ?? []
  const pick = (kind: 'stream' | 'rent' | 'buy'): Provider[] =>
    offers
      .filter((o) => o.kind === kind)
      .map((o) => ({ providerName: o.providerName, url: o.url }))
  return { stream: pick('stream'), rent: pick('rent'), buy: pick('buy') }
}
