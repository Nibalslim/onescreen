import type { Provider, Service } from './types'

/**
 * The services OneScreen knows about. Provider ids are TMDB watch-provider
 * ids; name patterns are a fallback because TMDB sometimes lists the same
 * service under slightly different names/ids per region.
 */
export const SERVICES: Service[] = [
  { id: 'netflix', name: 'Netflix', providerIds: [8, 1796], namePatterns: ['netflix'], color: '#e50914', homeUrl: 'https://www.netflix.com' },
  { id: 'disney', name: 'Disney+', providerIds: [337, 390], namePatterns: ['disney'], color: '#113ccf', homeUrl: 'https://www.disneyplus.com' },
  { id: 'prime', name: 'Prime Video', providerIds: [9, 119, 2100], namePatterns: ['prime video', 'amazon'], color: '#00a8e1', homeUrl: 'https://www.primevideo.com' },
  { id: 'max', name: 'Max', providerIds: [1899, 384], namePatterns: ['max', 'hbo'], color: '#5822b4', homeUrl: 'https://www.max.com' },
  { id: 'apple', name: 'Apple TV+', providerIds: [350, 2], namePatterns: ['apple tv'], color: '#555555', homeUrl: 'https://tv.apple.com' },
  { id: 'hulu', name: 'Hulu', providerIds: [15], namePatterns: ['hulu'], color: '#1ce783', homeUrl: 'https://www.hulu.com' },
  { id: 'paramount', name: 'Paramount+', providerIds: [531, 1853], namePatterns: ['paramount'], color: '#0064ff', homeUrl: 'https://www.paramountplus.com' },
  { id: 'peacock', name: 'Peacock', providerIds: [386, 387], namePatterns: ['peacock'], color: '#000000', homeUrl: 'https://www.peacocktv.com' },
  { id: 'shahid', name: 'Shahid', providerIds: [1715], namePatterns: ['shahid'], color: '#00c2a8', homeUrl: 'https://shahid.mbc.net' },
  { id: 'osn', name: 'OSN+', providerIds: [], namePatterns: ['osn'], color: '#7b2ff7', homeUrl: 'https://www.osnplus.com' },
]

export function serviceForProvider(provider: Provider): Service | undefined {
  return SERVICES.find(
    (s) =>
      s.providerIds.includes(provider.providerId) ||
      s.namePatterns.some((p) => provider.providerName.toLowerCase().includes(p)),
  )
}

export function isOnMyServices(providers: Provider[], myServiceIds: string[]): boolean {
  return providers.some((p) => {
    const svc = serviceForProvider(p)
    return svc !== undefined && myServiceIds.includes(svc.id)
  })
}
