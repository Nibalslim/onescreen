import type { Availability, MediaType, Provider, Title } from './types'
import { DEMO_AVAILABILITY, DEMO_TITLES } from './demo'

const API_KEY = import.meta.env.VITE_TMDB_API_KEY as string | undefined
const BASE = 'https://api.themoviedb.org/3'
export const REGION = 'LB'

export const hasApiKey = Boolean(API_KEY && API_KEY.trim().length > 0)

async function get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(BASE + path)
  url.searchParams.set('api_key', API_KEY ?? '')
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`TMDB request failed (${res.status})`)
  return (await res.json()) as T
}

interface TmdbResult {
  id: number
  media_type?: string
  title?: string
  name?: string
  release_date?: string
  first_air_date?: string
  overview?: string
  poster_path?: string | null
  vote_average?: number
}

function toTitle(r: TmdbResult, fallbackType: MediaType): Title {
  const date = r.release_date ?? r.first_air_date ?? ''
  return {
    id: r.id,
    mediaType: r.media_type === 'tv' || r.media_type === 'movie' ? r.media_type : fallbackType,
    name: r.title ?? r.name ?? 'Untitled',
    year: date.slice(0, 4),
    overview: r.overview ?? '',
    posterPath: r.poster_path ?? null,
    rating: r.vote_average ? Math.round(r.vote_average * 10) / 10 : null,
  }
}

export async function searchTitles(query: string): Promise<Title[]> {
  if (!hasApiKey) {
    const q = query.trim().toLowerCase()
    return DEMO_TITLES.filter((t) => t.name.toLowerCase().includes(q))
  }
  const data = await get<{ results: TmdbResult[] }>('/search/multi', { query, include_adult: 'false' })
  return data.results
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .map((r) => toTitle(r, 'movie'))
}

export async function trendingTitles(): Promise<Title[]> {
  if (!hasApiKey) return DEMO_TITLES
  const data = await get<{ results: TmdbResult[] }>('/trending/all/week')
  return data.results
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .map((r) => toTitle(r, 'movie'))
}

interface TmdbProvider {
  provider_id: number
  provider_name: string
  logo_path: string | null
}

function toProviders(list: TmdbProvider[] | undefined): Provider[] {
  return (list ?? []).map((x) => ({
    providerId: x.provider_id,
    providerName: x.provider_name,
    logoPath: x.logo_path,
  }))
}

export async function availability(title: Title): Promise<Availability> {
  if (!hasApiKey) {
    return DEMO_AVAILABILITY[title.id] ?? { stream: [], rent: [], buy: [], link: null }
  }
  const data = await get<{
    results: Record<
      string,
      { link?: string; flatrate?: TmdbProvider[]; rent?: TmdbProvider[]; buy?: TmdbProvider[] }
    >
  }>(`/${title.mediaType}/${title.id}/watch/providers`)
  const region = data.results[REGION]
  if (!region) return { stream: [], rent: [], buy: [], link: null }
  return {
    stream: toProviders(region.flatrate),
    rent: toProviders(region.rent),
    buy: toProviders(region.buy),
    link: region.link ?? null,
  }
}

export function posterUrl(path: string | null, size: 'w342' | 'w500' = 'w342'): string | null {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null
}

export function logoUrl(path: string | null): string | null {
  return path ? `https://image.tmdb.org/t/p/w92${path}` : null
}
