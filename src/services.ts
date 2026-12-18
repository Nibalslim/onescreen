import type { Provider, Service } from './types'

/**
 * The services OneScreen highlights. Provider names come from JustWatch and
 * vary by country ("Disney Plus", "HBO Max", "Shahid VIP", ...), so matching
 * is by name pattern.
 *
 * Patterns are case-insensitive substrings, or exact matches when prefixed
 * with "=". More specific services should come before broader ones.
 */
export const SERVICES: Service[] = [
  // --- the original core lineup ---
  { id: 'netflix', name: 'Netflix', namePatterns: ['netflix'], color: '#ff2d3f', homeUrl: 'https://www.netflix.com' },
  { id: 'disney', name: 'Disney+', namePatterns: ['disney'], color: '#3b82f6', homeUrl: 'https://www.disneyplus.com' },
  { id: 'prime', name: 'Prime Video', namePatterns: ['prime video', 'amazon video'], color: '#00a8e1', homeUrl: 'https://www.primevideo.com' },
  { id: 'max', name: 'Max', namePatterns: ['=max', 'hbo max'], color: '#8b5cf6', homeUrl: 'https://www.max.com' },
  { id: 'apple', name: 'Apple TV+', namePatterns: ['apple tv'], color: '#e5e7eb', homeUrl: 'https://tv.apple.com' },
  { id: 'hulu', name: 'Hulu', namePatterns: ['hulu'], color: '#1ce783', homeUrl: 'https://www.hulu.com' },
  { id: 'paramount', name: 'Paramount+', namePatterns: ['paramount'], color: '#2f7bff', homeUrl: 'https://www.paramountplus.com' },
  { id: 'peacock', name: 'Peacock', namePatterns: ['peacock'], color: '#f8fafc', homeUrl: 'https://www.peacocktv.com' },
  { id: 'shahid', name: 'Shahid', namePatterns: ['shahid'], color: '#00d4b8', homeUrl: 'https://shahid.mbc.net' },
  { id: 'osn', name: 'OSN+', namePatterns: ['osn'], color: '#9b6bff', homeUrl: 'https://www.osnplus.com' },

  // --- global & specialty ---
  { id: 'crunchyroll', name: 'Crunchyroll', namePatterns: ['crunchyroll'], color: '#f47521', homeUrl: 'https://www.crunchyroll.com' },
  { id: 'mubi', name: 'MUBI', namePatterns: ['mubi'], color: '#5b8cff', homeUrl: 'https://mubi.com' },
  { id: 'discovery', name: 'Discovery+', namePatterns: ['discovery'], color: '#00b4d8', homeUrl: 'https://www.discoveryplus.com' },
  { id: 'starz', name: 'Starz', namePatterns: ['=starz'], color: '#d4a72c', homeUrl: 'https://www.starz.com' },
  { id: 'starzplay', name: 'STARZPLAY', namePatterns: ['starzplay', 'starz play'], color: '#1da1f2', homeUrl: 'https://www.starzplay.com' },
  { id: 'tubi', name: 'Tubi', namePatterns: ['tubi'], color: '#a855f7', homeUrl: 'https://tubitv.com' },
  { id: 'pluto', name: 'Pluto TV', namePatterns: ['pluto'], color: '#ffe14d', homeUrl: 'https://pluto.tv' },
  { id: 'roku', name: 'The Roku Channel', namePatterns: ['roku'], color: '#7b4dff', homeUrl: 'https://therokuchannel.roku.com' },
  { id: 'plex', name: 'Plex', namePatterns: ['plex'], color: '#e5a00d', homeUrl: 'https://watch.plex.tv' },
  { id: 'youtube', name: 'YouTube', namePatterns: ['youtube'], color: '#ff3b30', homeUrl: 'https://www.youtube.com' },
  { id: 'googletv', name: 'Google TV', namePatterns: ['google tv', 'google play'], color: '#4285f4', homeUrl: 'https://tv.google' },
  { id: 'fandango', name: 'Fandango at Home', namePatterns: ['fandango', 'vudu'], color: '#ff6a00', homeUrl: 'https://www.fandangoathome.com' },
  { id: 'rakutentv', name: 'Rakuten TV', namePatterns: ['rakuten tv'], color: '#e60033', homeUrl: 'https://rakutentv.com' },
  { id: 'viki', name: 'Rakuten Viki', namePatterns: ['viki'], color: '#f43f7a', homeUrl: 'https://www.viki.com' },

  // --- UK, Ireland & Australia ---
  { id: 'sky', name: 'Sky / NOW', namePatterns: ['now tv', 'sky go', 'sky store'], color: '#2f8fff', homeUrl: 'https://www.nowtv.com' },
  { id: 'bbc', name: 'BBC iPlayer', namePatterns: ['bbc iplayer'], color: '#ff4c97', homeUrl: 'https://www.bbc.co.uk/iplayer' },
  { id: 'itvx', name: 'ITVX', namePatterns: ['itvx'], color: '#00e5a0', homeUrl: 'https://www.itv.com' },
  { id: 'channel4', name: 'Channel 4', namePatterns: ['channel 4'], color: '#a3e635', homeUrl: 'https://www.channel4.com' },
  { id: 'stan', name: 'Stan', namePatterns: ['=stan'], color: '#1f8fff', homeUrl: 'https://www.stan.com.au' },
  { id: 'binge', name: 'BINGE', namePatterns: ['binge'], color: '#ff2e63', homeUrl: 'https://www.binge.com.au' },
  { id: 'foxtel', name: 'Foxtel Now', namePatterns: ['foxtel'], color: '#ff4b2b', homeUrl: 'https://www.foxtel.com.au' },

  // --- North America ---
  { id: 'crave', name: 'Crave', namePatterns: ['crave'], color: '#38bdf8', homeUrl: 'https://www.crave.ca' },
  { id: 'britbox', name: 'BritBox', namePatterns: ['britbox'], color: '#e91e63', homeUrl: 'https://www.britbox.com' },
  { id: 'hayu', name: 'Hayu', namePatterns: ['hayu'], color: '#60a5fa', homeUrl: 'https://www.hayu.com' },
  { id: 'philo', name: 'Philo', namePatterns: ['philo'], color: '#6366f1', homeUrl: 'https://www.philo.com' },
  { id: 'amc', name: 'AMC+', namePatterns: ['amc+'], color: '#e5b80b', homeUrl: 'https://www.amcplus.com' },
  { id: 'shudder', name: 'Shudder', namePatterns: ['shudder'], color: '#d90429', homeUrl: 'https://www.shudder.com' },
  { id: 'criterion', name: 'Criterion Channel', namePatterns: ['criterion'], color: '#a5b4fc', homeUrl: 'https://www.criterionchannel.com' },
  { id: 'mgm', name: 'MGM+', namePatterns: ['mgm'], color: '#f0b429', homeUrl: 'https://www.mgmplus.com' },
  { id: 'kanopy', name: 'Kanopy', namePatterns: ['kanopy'], color: '#22d3ee', homeUrl: 'https://www.kanopy.com' },
  { id: 'hoopla', name: 'Hoopla', namePatterns: ['hoopla'], color: '#ff6900', homeUrl: 'https://www.hoopladigital.com' },
  { id: 'curiosity', name: 'Curiosity Stream', namePatterns: ['curiosity'], color: '#ffcc00', homeUrl: 'https://curiositystream.com' },
  { id: 'fubo', name: 'Fubo', namePatterns: ['fubo'], color: '#00d1b2', homeUrl: 'https://www.fubo.tv' },
  { id: 'dazn', name: 'DAZN', namePatterns: ['dazn'], color: '#00ff87', homeUrl: 'https://www.dazn.com' },

  // --- South Asia & Southeast Asia ---
  { id: 'zee5', name: 'ZEE5', namePatterns: ['zee5', 'zee 5'], color: '#c026d3', homeUrl: 'https://www.zee5.com' },
  { id: 'sonyliv', name: 'SonyLIV', namePatterns: ['sonyliv', 'sony liv'], color: '#f4b400', homeUrl: 'https://www.sonyliv.com' },
  { id: 'jiohotstar', name: 'JioHotstar', namePatterns: ['hotstar', 'jiohotstar', 'jiocinema'], color: '#1f80e0', homeUrl: 'https://www.hotstar.com' },
  { id: 'sunnxt', name: 'Sun NXT', namePatterns: ['sun nxt', 'sunnxt'], color: '#ff9f1c', homeUrl: 'https://www.sunnxt.com' },
  { id: 'aha', name: 'aha', namePatterns: ['=aha'], color: '#ec4899', homeUrl: 'https://www.aha.video' },
  { id: 'viu', name: 'Viu', namePatterns: ['=viu', 'viu '], color: '#ffc400', homeUrl: 'https://www.viu.com' },
  { id: 'iqiyi', name: 'iQIYI', namePatterns: ['iqiyi'], color: '#00be06', homeUrl: 'https://www.iq.com' },
  { id: 'wetv', name: 'WeTV', namePatterns: ['wetv'], color: '#ff8a00', homeUrl: 'https://wetv.vip' },

  // --- East Asia ---
  { id: 'wavve', name: 'Wavve', namePatterns: ['wavve'], color: '#4f7cff', homeUrl: 'https://www.wavve.com' },
  { id: 'tving', name: 'TVING', namePatterns: ['tving'], color: '#ff153c', homeUrl: 'https://www.tving.com' },
  { id: 'unext', name: 'U-NEXT', namePatterns: ['u-next', 'unext'], color: '#f2b705', homeUrl: 'https://video.unext.jp' },

  // --- Europe ---
  { id: 'wow', name: 'WOW', namePatterns: ['=wow'], color: '#d946ef', homeUrl: 'https://www.wowtv.de' },
  { id: 'rtl', name: 'RTL+', namePatterns: ['rtl+', 'rtl plus'], color: '#e2001a', homeUrl: 'https://plus.rtl.de' },
  { id: 'joyn', name: 'Joyn', namePatterns: ['joyn'], color: '#00c853', homeUrl: 'https://www.joyn.de' },
  { id: 'canal', name: 'Canal+', namePatterns: ['canal+', 'canal plus'], color: '#cbd5e1', homeUrl: 'https://www.canalplus.com' },
  { id: 'tf1', name: 'TF1+', namePatterns: ['tf1+'], color: '#3b6cff', homeUrl: 'https://www.tf1.fr' },
  { id: 'movistar', name: 'Movistar Plus+', namePatterns: ['movistar'], color: '#019df4', homeUrl: 'https://www.movistarplus.es' },
  { id: 'atres', name: 'Atresplayer', namePatterns: ['atresplayer'], color: '#e6007e', homeUrl: 'https://www.atresplayer.com' },
  { id: 'viaplay', name: 'Viaplay', namePatterns: ['viaplay'], color: '#f43f5e', homeUrl: 'https://viaplay.com' },
  { id: 'blutv', name: 'BluTV', namePatterns: ['blutv'], color: '#3fa9ff', homeUrl: 'https://www.blutv.com' },
  { id: 'exxen', name: 'Exxen', namePatterns: ['exxen'], color: '#10b981', homeUrl: 'https://www.exxen.com' },

  // --- Latin America & Africa ---
  { id: 'globoplay', name: 'Globoplay', namePatterns: ['globoplay'], color: '#ff3d2e', homeUrl: 'https://globoplay.globo.com' },
  { id: 'vix', name: 'ViX', namePatterns: ['=vix'], color: '#ff5a36', homeUrl: 'https://www.vix.com' },
  { id: 'claro', name: 'Claro video', namePatterns: ['claro video'], color: '#da291c', homeUrl: 'https://www.clarovideo.com' },
  { id: 'showmax', name: 'Showmax', namePatterns: ['showmax'], color: '#ff5a1f', homeUrl: 'https://www.showmax.com' },

  // --- Middle East & North Africa ---
  { id: 'tod', name: 'TOD', namePatterns: ['=tod', 'tod tv'], color: '#00b8d9', homeUrl: 'https://www.tod.tv' },
  { id: 'jawwy', name: 'Jawwy TV', namePatterns: ['jawwy'], color: '#00d4ff', homeUrl: 'https://www.jawwy.tv' },
  { id: 'weyyak', name: 'Weyyak', namePatterns: ['weyyak'], color: '#ff7a00', homeUrl: 'https://weyyak.com' },
]

export function serviceForProvider(provider: Provider): Service | undefined {
  const name = provider.providerName.toLowerCase().trim()
  return SERVICES.find((s) =>
    s.namePatterns.some((raw) => {
      const pattern = raw.toLowerCase()
      if (pattern.startsWith('=')) return name === pattern.slice(1)
      return name.includes(pattern)
    }),
  )
}

export function isOnMyServices(providers: Provider[], myServiceIds: string[]): boolean {
  return providers.some((p) => {
    const svc = serviceForProvider(p)
    return svc !== undefined && myServiceIds.includes(svc.id)
  })
}
