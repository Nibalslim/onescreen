export type MediaType = 'movie' | 'tv'

export interface Title {
  id: number
  mediaType: MediaType
  name: string
  year: string
  overview: string
  posterPath: string | null
  rating: number | null
}

export interface Provider {
  providerId: number
  providerName: string
  logoPath: string | null
}

export interface Availability {
  stream: Provider[]
  rent: Provider[]
  buy: Provider[]
  /** TMDB/JustWatch link with deep links to each service */
  link: string | null
}

export interface Service {
  /** Stable local id used for persistence */
  id: string
  name: string
  /** TMDB watch-provider ids that count as this service */
  providerIds: number[]
  /** Fallback name matching against TMDB provider names */
  namePatterns: string[]
  color: string
  /** Where "watch" sends the user (the service's own site/app) */
  homeUrl: string
}
