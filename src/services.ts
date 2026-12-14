import type { Provider, Service } from './types'

/**
 * The services OneScreen highlights. Provider names come from JustWatch and
 * vary by country ("Disney Plus", "HBO Max", "Shahid VIP", ...), so matching
 * is by name pattern.
 */
export const SERVICES: Service[] = [
  { id: 'netflix', name: 'Netflix', namePatterns: ['netflix'], color: '#e50914', homeUrl: 'https://www.netflix.com' },
  { id: 'disney', name: 'Disney+', namePatterns: ['disney'], color: '#113ccf', homeUrl: 'https://www.disneyplus.com' },
  { id: 'prime', name: 'Prime Video', namePatterns: ['prime video', 'amazon video'], color: '#00a8e1', homeUrl: 'https://www.primevideo.com' },
  { id: 'max', name: 'Max', namePatterns: ['hbo max', 'max'], color: '#5822b4', homeUrl: 'https://www.max.com' },
  { id: 'apple', name: 'Apple TV+', namePatterns: ['apple tv'], color: '#555555', homeUrl: 'https://tv.apple.com' },
  { id: 'hulu', name: 'Hulu', namePatterns: ['hulu'], color: '#1ce783', homeUrl: 'https://www.hulu.com' },
  { id: 'paramount', name: 'Paramount+', namePatterns: ['paramount'], color: '#0064ff', homeUrl: 'https://www.paramountplus.com' },
  { id: 'peacock', name: 'Peacock', namePatterns: ['peacock'], color: '#000000', homeUrl: 'https://www.peacocktv.com' },
  { id: 'shahid', name: 'Shahid', namePatterns: ['shahid'], color: '#00c2a8', homeUrl: 'https://shahid.mbc.net' },
  { id: 'osn', name: 'OSN+', namePatterns: ['osn'], color: '#7b2ff7', homeUrl: 'https://www.osnplus.com' },
]

export function serviceForProvider(provider: Provider): Service | undefined {
  const name = provider.providerName.toLowerCase()
  // "Max" is a substring of too many things; match it carefully.
  return SERVICES.find((s) =>
    s.namePatterns.some((p) => (p === 'max' ? name === 'max' : name.includes(p))),
  )
}

export function isOnMyServices(providers: Provider[], myServiceIds: string[]): boolean {
  return providers.some((p) => {
    const svc = serviceForProvider(p)
    return svc !== undefined && myServiceIds.includes(svc.id)
  })
}
