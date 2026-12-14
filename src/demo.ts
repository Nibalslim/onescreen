import type { Availability, Title } from './types'

/**
 * Sample data shown when no TMDB API key is configured, so the app never
 * looks broken. Provider ids match real TMDB ids so service matching,
 * filtering and badges all behave exactly like live data.
 */
export const DEMO_TITLES: Title[] = [
  { id: -1, mediaType: 'movie', name: 'Dune: Part Two', year: '2024', overview: 'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.', posterPath: '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg', rating: 8.2 },
  { id: -2, mediaType: 'tv', name: 'The Last of Us', year: '2023', overview: 'Twenty years after a fungal outbreak destroys civilization, a hardened survivor is hired to smuggle a 14-year-old girl out of an oppressive quarantine zone.', posterPath: '/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg', rating: 8.6 },
  { id: -3, mediaType: 'movie', name: 'Spider-Man: Across the Spider-Verse', year: '2023', overview: 'Miles Morales catapults across the Multiverse, where he encounters a team of Spider-People charged with protecting its very existence.', posterPath: '/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg', rating: 8.4 },
  { id: -4, mediaType: 'tv', name: 'Wednesday', year: '2022', overview: 'Wednesday Addams investigates a monstrous mystery at Nevermore Academy while mastering her emerging psychic ability.', posterPath: '/9PFonBhy4cQy7Jz20NpMygczOkv.jpg', rating: 8.5 },
  { id: -5, mediaType: 'movie', name: 'Oppenheimer', year: '2023', overview: 'The story of J. Robert Oppenheimer and the creation of the atomic bomb.', posterPath: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg', rating: 8.1 },
  { id: -6, mediaType: 'tv', name: 'The Boys', year: '2019', overview: 'A group of vigilantes set out to take down corrupt superheroes who abuse their superpowers.', posterPath: '/2zmTngn1tYC1AvfnrFLhxeD82hz.jpg', rating: 8.5 },
  { id: -7, mediaType: 'movie', name: 'Inside Out 2', year: '2024', overview: 'Riley enters puberty and brand-new emotions move into Headquarters, turning Joy\'s world upside down.', posterPath: '/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg', rating: 7.6 },
  { id: -8, mediaType: 'tv', name: 'Severance', year: '2022', overview: 'Employees at Lumon Industries undergo a procedure that surgically divides their memories between work and personal lives.', posterPath: '/lFf6LLrQjYldcZItzOkGmMMigP7.jpg', rating: 8.4 },
]

const p = (providerId: number, providerName: string) => ({ providerId, providerName, logoPath: null })

export const DEMO_AVAILABILITY: Record<number, Availability> = {
  [-1]: { stream: [p(1899, 'Max'), p(8, 'Netflix')], rent: [p(2, 'Apple TV')], buy: [p(2, 'Apple TV'), p(9, 'Amazon Prime Video')], link: null },
  [-2]: { stream: [p(1899, 'Max'), p(1715, 'Shahid VIP')], rent: [], buy: [p(2, 'Apple TV')], link: null },
  [-3]: { stream: [p(8, 'Netflix')], rent: [p(2, 'Apple TV')], buy: [p(2, 'Apple TV')], link: null },
  [-4]: { stream: [p(8, 'Netflix')], rent: [], buy: [], link: null },
  [-5]: { stream: [p(531, 'Paramount Plus'), p(9, 'Amazon Prime Video')], rent: [p(2, 'Apple TV')], buy: [p(2, 'Apple TV')], link: null },
  [-6]: { stream: [p(9, 'Amazon Prime Video')], rent: [], buy: [], link: null },
  [-7]: { stream: [p(337, 'Disney Plus')], rent: [p(2, 'Apple TV')], buy: [p(2, 'Apple TV')], link: null },
  [-8]: { stream: [p(350, 'Apple TV Plus')], rent: [], buy: [], link: null },
}
