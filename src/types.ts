export type MediaType = 'movie' | 'tv'

export interface Title {
  /** JustWatch node id, e.g. "tm157099" / "ts22413" */
  id: string
  mediaType: MediaType
  name: string
  year: string
  overview: string
  posterUrl: string | null
  rating: number | null
  /** Offers by country code, as stored in the catalog */
  offers: Record<string, CatalogOffer[]>
}

export interface CatalogOffer {
  providerName: string
  kind: 'stream' | 'rent' | 'buy'
  url: string | null
}

export interface Provider {
  providerName: string
  url: string | null
}

export interface Availability {
  stream: Provider[]
  rent: Provider[]
  buy: Provider[]
}

export interface Service {
  /** Stable local id used for persistence */
  id: string
  name: string
  /** Name matching against JustWatch provider names */
  namePatterns: string[]
  color: string
  /** Where "watch" sends the user when no deep link is stored */
  homeUrl: string
}
