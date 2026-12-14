import { useEffect, useMemo, useRef, useState } from 'react'
import type { Availability, Provider, Title } from './types'
import { SERVICES, isOnMyServices, serviceForProvider } from './services'
import { COUNTRIES, availabilityFor, countryName, detectCountry, loadCatalog, searchCatalog } from './catalog'
import { livePopular, liveSearch } from './live'

const LS_SERVICES = 'onescreen.services'
const LS_WATCHLIST = 'onescreen.watchlist.v2'
const LS_COUNTRY = 'onescreen.country'

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable */
  }
}

const keyOf = (t: Title) => t.id

const Icon = {
  logo: (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M8.5 5.5v13l10.5-6.5z" fill="currentColor" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  ),
  bookmark: (filled: boolean) => (
    <svg viewBox="0 0 24 24" width="15" height="15" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 3.5h12V21l-6-4.2L6 21z" />
    </svg>
  ),
  star: (
    <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true">
      <path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.4l-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  ),
  shuffle: (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
    </svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  ),
  external: (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 4h6v6M20 4 11 13M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" />
    </svg>
  ),
}

export default function App() {
  const [myServices, setMyServices] = useState<string[]>(() => load(LS_SERVICES, ['netflix', 'disney', 'prime']))
  const [watchlist, setWatchlist] = useState<Title[]>(() => load(LS_WATCHLIST, []))
  const [query, setQuery] = useState('')
  const [catalog, setCatalog] = useState<Title[]>([])
  const [country, setCountry] = useState<string>(() => load(LS_COUNTRY, detectCountry()))
  const [onlyMine, setOnlyMine] = useState(false)
  const [selected, setSelected] = useState<Title | null>(null)
  const [picked, setPicked] = useState<Title | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  // 'live' = /api/search answered; 'catalog' = live API unreachable here
  // (e.g. GitHub Pages) so results come from the baked-in catalog.
  const [dataSource, setDataSource] = useState<'live' | 'catalog' | null>(null)
  const [liveResults, setLiveResults] = useState<Title[] | null>(null)
  const [liveTrending, setLiveTrending] = useState<Title[] | null>(null)
  const watchlistRef = useRef<HTMLElement>(null)
  const catalogRequested = useRef(false)

  useEffect(() => save(LS_SERVICES, myServices), [myServices])
  useEffect(() => save(LS_WATCHLIST, watchlist), [watchlist])
  useEffect(() => save(LS_COUNTRY, country), [country])

  const ensureCatalog = () => {
    if (catalogRequested.current) return
    catalogRequested.current = true
    loadCatalog()
      .then(setCatalog)
      .catch(() => setError('Could not load the catalog. Check your connection and refresh.'))
  }

  // Trending: live first, catalog fallback.
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    livePopular(country)
      .then((titles) => {
        if (cancelled) return
        setLiveTrending(titles)
        setDataSource('live')
      })
      .catch(() => {
        if (cancelled) return
        setLiveTrending(null)
        setDataSource('catalog')
        ensureCatalog()
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country])

  // Search: live first (debounced), catalog fallback.
  useEffect(() => {
    const q = query.trim()
    if (!q) {
      setLiveResults(null)
      return
    }
    let cancelled = false
    setLoading(true)
    const timer = setTimeout(() => {
      liveSearch(q, country)
        .then((titles) => {
          if (cancelled) return
          setLiveResults(titles)
          setDataSource('live')
        })
        .catch(() => {
          if (cancelled) return
          setLiveResults(null)
          setDataSource('catalog')
          ensureCatalog()
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, country])

  const results = useMemo(() => {
    const q = query.trim()
    if (!q) return null
    if (liveResults !== null) return liveResults
    if (catalog.length === 0) return null
    return searchCatalog(catalog, q)
  }, [query, liveResults, catalog])

  const trending = useMemo(
    () => liveTrending ?? catalog.slice(0, 48),
    [liveTrending, catalog],
  )

  const toggleService = (id: string) =>
    setMyServices((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]))

  const inWatchlist = (t: Title) => watchlist.some((w) => keyOf(w) === keyOf(t))
  const toggleWatchlist = (t: Title) =>
    setWatchlist((prev) => (inWatchlist(t) ? prev.filter((w) => keyOf(w) !== keyOf(t)) : [...prev, t]))

  const pickForMe = () => {
    if (watchlist.length === 0) return
    let next = watchlist[Math.floor(Math.random() * watchlist.length)]
    if (watchlist.length > 1 && picked && keyOf(next) === keyOf(picked)) {
      next = watchlist[(watchlist.indexOf(next) + 1) % watchlist.length]
    }
    setPicked(next)
  }

  const shown = useMemo(() => {
    const list = results ?? trending
    if (!onlyMine) return list
    return list.filter((t) => isOnMyServices(availabilityFor(t, country).stream, myServices))
  }, [results, trending, onlyMine, country, myServices])

  const searching = results !== null

  return (
    <div className="app">
      <header className="nav">
        <div className="nav-inner">
          <a className="brand" href="#" onClick={(e) => { e.preventDefault(); setQuery('') }}>
            <span className="brand-mark">{Icon.logo}</span>
            <span className="brand-name">OneScreen</span>
          </a>
          <div className="nav-search">
            <span className="nav-search-icon">{Icon.search}</span>
            <input
              type="search"
              placeholder="Search movies & shows"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search titles"
            />
            {query && (
              <button className="nav-search-clear" onClick={() => setQuery('')} aria-label="Clear search">
                {Icon.close}
              </button>
            )}
          </div>
          <label className="nav-country">
            <span className="nav-country-label">Country</span>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              aria-label="Country for availability"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="nav-watchlist"
            onClick={() => watchlistRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            {Icon.bookmark(false)}
            <span>Watchlist</span>
            {watchlist.length > 0 && <span className="count-badge">{watchlist.length}</span>}
          </button>
        </div>
      </header>

      <main className="page">
        <div className="intro">
          <h1>Everything you subscribe to, one search.</h1>
          <p>
            Find where a movie or show is streaming in {countryName(country)} across your services — no passwords, playback
            opens in each service's own app.
          </p>
        </div>

        {error && (
          <div className="notice error" role="alert">
            {error}
          </div>
        )}

        {dataSource === 'catalog' && (
          <div className="notice" role="status">
            Live search unavailable here — showing catalog results (a snapshot of popular titles).
          </div>
        )}

        <section className="services" aria-label="My services">
          <div className="services-head">
            <h2>Your services</h2>
            <div className="switch-row">
              <span>Only what's on mine</span>
              <button
                role="switch"
                aria-checked={onlyMine}
                aria-label="Only show what's streaming on my services"
                className={onlyMine ? 'switch on' : 'switch'}
                onClick={() => setOnlyMine(!onlyMine)}
              >
                <span className="switch-knob" />
              </button>
            </div>
          </div>
          <div className="chips">
            {SERVICES.map((s) => {
              const on = myServices.includes(s.id)
              return (
                <button
                  key={s.id}
                  className={on ? 'chip on' : 'chip'}
                  onClick={() => toggleService(s.id)}
                  aria-pressed={on}
                >
                  <span className="chip-dot" style={{ background: s.color }} />
                  {s.name}
                  {on && <span className="chip-check">{Icon.check}</span>}
                </button>
              )
            })}
          </div>
        </section>

        <section aria-label="Titles">
          <div className="section-head">
            <h2>{searching ? `Results for “${query.trim()}”` : 'Trending this week'}</h2>
            <span className="section-sub">
              {searching
                ? `${shown.length} found${dataSource === 'live' ? ' · live results' : ''}`
                : `Availability for ${countryName(country)}`}
            </span>
          </div>
          {loading ? (
            <div className="grid" aria-busy="true">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton-poster" />
                  <div className="skeleton-line" />
                  <div className="skeleton-line short" />
                </div>
              ))}
            </div>
          ) : shown.length === 0 ? (
            <div className="empty">
              <p>
                {onlyMine
                  ? `Nothing here streams on your selected services in ${countryName(country)}. Add more services or turn the filter off.`
                  : searching
                    ? dataSource === 'live'
                      ? `No results for “${query.trim()}”. Check the spelling or try another title.`
                      : 'Not in the catalog yet. Try another title — the catalog covers the most popular movies and shows.'
                    : 'Loading…'}
              </p>
            </div>
          ) : (
            <div className="grid">
              {shown.map((t) => (
                <TitleCard
                  key={keyOf(t)}
                  title={t}
                  availability={availabilityFor(t, country)}
                  myServices={myServices}
                  country={country}
                  inWatchlist={inWatchlist(t)}
                  onOpen={() => setSelected(t)}
                  onToggleWatchlist={() => toggleWatchlist(t)}
                />
              ))}
            </div>
          )}
        </section>

        <section className="watchlist" aria-label="Watchlist" ref={watchlistRef}>
          <div className="section-head">
            <h2>My watchlist</h2>
            <button className="btn-secondary" onClick={pickForMe} disabled={watchlist.length === 0}>
              {Icon.shuffle} Pick for me
            </button>
          </div>
          {picked && watchlist.some((w) => keyOf(w) === keyOf(picked)) && (
            <div className="picked">
              <span>
                Tonight: <strong>{picked.name}</strong>
              </span>
              <button className="btn-text" onClick={() => setSelected(picked)}>
                See where to watch
              </button>
            </div>
          )}
          {watchlist.length === 0 ? (
            <div className="empty">
              <p>Nothing saved yet. Use the bookmark on any title to build your list.</p>
            </div>
          ) : (
            <div className="grid">
              {watchlist.map((t) => (
                <TitleCard
                  key={keyOf(t)}
                  title={t}
                  availability={availabilityFor(t, country)}
                  myServices={myServices}
                  country={country}
                  inWatchlist
                  onOpen={() => setSelected(t)}
                  onToggleWatchlist={() => toggleWatchlist(t)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span className="brand brand-small">
            <span className="brand-mark">{Icon.logo}</span> OneScreen
          </span>
          <p>
            Availability data via JustWatch, shown for {countryName(country)}
            {dataSource === 'live'
              ? ', searched live on every query.'
              : ' from a catalog snapshot (live search needs the Vercel deployment).'}{' '}
            OneScreen never asks for your streaming passwords — watching always happens in the
            service's own app.
          </p>
        </div>
      </footer>

      {selected && (
        <Detail
          title={selected}
          availability={availabilityFor(selected, country)}
          myServices={myServices}
          country={country}
          inWatchlist={inWatchlist(selected)}
          onToggleWatchlist={() => toggleWatchlist(selected)}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

function Poster({ title }: { title: Title }) {
  const url = title.posterUrl
  if (url) return <img className="poster" src={url} alt={`${title.name} poster`} loading="lazy" />
  return (
    <div className="poster poster-empty" aria-hidden="true">
      <span>{title.name}</span>
    </div>
  )
}

function ProviderBadges({ providers, myServices }: { providers: Provider[]; myServices: string[] }) {
  if (providers.length === 0) return null
  const sorted = [...providers].sort((a, b) => {
    const am = myServices.includes(serviceForProvider(a)?.id ?? '') ? 0 : 1
    const bm = myServices.includes(serviceForProvider(b)?.id ?? '') ? 0 : 1
    return am - bm
  })
  return (
    <div className="badges">
      {sorted.slice(0, 3).map((p) => {
        const svc = serviceForProvider(p)
        const mine = svc !== undefined && myServices.includes(svc.id)
        return (
          <span key={p.providerName} className={mine ? 'badge mine' : 'badge'} title={p.providerName}>
            <span className="badge-dot" style={{ background: svc?.color ?? '#666' }} />
            {svc?.name ?? p.providerName}
            {mine && Icon.check}
          </span>
        )
      })}
      {sorted.length > 3 && <span className="badge badge-more">+{sorted.length - 3}</span>}
    </div>
  )
}

function TitleCard({
  title,
  availability: avail,
  myServices,
  country,
  inWatchlist,
  onOpen,
  onToggleWatchlist,
}: {
  title: Title
  availability: Availability
  myServices: string[]
  country: string
  inWatchlist: boolean
  onOpen: () => void
  onToggleWatchlist: () => void
}) {
  return (
    <article className="card">
      <div className="card-poster-wrap">
        <button className="card-poster-btn" onClick={onOpen} aria-label={`Where to watch ${title.name}`}>
          <Poster title={title} />
          <span className="card-shade" />
        </button>
        {title.rating && (
          <span className="rating-badge" aria-label={`Rated ${title.rating.toFixed(1)} out of 10`}>
            {Icon.star}
            {title.rating.toFixed(1)}
          </span>
        )}
        <button
          className={inWatchlist ? 'bookmark-btn on' : 'bookmark-btn'}
          onClick={onToggleWatchlist}
          aria-label={inWatchlist ? `Remove ${title.name} from watchlist` : `Add ${title.name} to watchlist`}
          aria-pressed={inWatchlist}
        >
          {Icon.bookmark(inWatchlist)}
        </button>
      </div>
      <button className="card-body" onClick={onOpen}>
        <h3>{title.name}</h3>
        <p className="meta">
          {title.year}
          <span className="meta-dot" />
          {title.mediaType === 'movie' ? 'Movie' : 'TV series'}
        </p>
        {avail.stream.length > 0 ? (
          <ProviderBadges providers={avail.stream} myServices={myServices} />
        ) : (
          <p className="meta meta-dim">Not streaming in {countryName(country)}</p>
        )}
      </button>
    </article>
  )
}

function ProviderRow({ label, providers, myServices }: { label: string; providers: Provider[]; myServices: string[] }) {
  if (providers.length === 0) return null
  return (
    <div className="provider-row">
      <span className="provider-label">{label}</span>
      <div className="badges">
        {providers.map((p) => {
          const svc = serviceForProvider(p)
          const mine = svc !== undefined && myServices.includes(svc.id)
          const href = p.url ?? svc?.homeUrl
          const inner = (
            <>
              <span className="badge-dot" style={{ background: svc?.color ?? '#666' }} />
              {svc?.name ?? p.providerName}
              {mine && Icon.check}
            </>
          )
          return href ? (
            <a
              key={p.providerName}
              className={mine ? 'badge badge-lg mine' : 'badge badge-lg'}
              href={href}
              target="_blank"
              rel="noreferrer"
            >
              {inner}
            </a>
          ) : (
            <span key={p.providerName} className="badge badge-lg">
              {inner}
            </span>
          )
        })}
      </div>
    </div>
  )
}

function Detail({
  title,
  availability: avail,
  myServices,
  country,
  inWatchlist,
  onToggleWatchlist,
  onClose,
}: {
  title: Title
  availability: Availability
  myServices: string[]
  country: string
  inWatchlist: boolean
  onToggleWatchlist: () => void
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div className="overlay" onClick={onClose}>
      <div className="detail" role="dialog" aria-modal="true" aria-label={title.name} onClick={(e) => e.stopPropagation()}>
        <button className="detail-close" onClick={onClose} aria-label="Close">
          {Icon.close}
        </button>
        <div className="detail-head">
          <div className="detail-poster">
            <Poster title={title} />
          </div>
          <div className="detail-info">
            <h2>{title.name}</h2>
            <p className="meta meta-lg">
              {title.year}
              <span className="meta-dot" />
              {title.mediaType === 'movie' ? 'Movie' : 'TV series'}
              {title.rating && (
                <>
                  <span className="meta-dot" />
                  <span className="meta-rating">
                    {Icon.star} {title.rating.toFixed(1)}
                  </span>
                </>
              )}
            </p>
            <p className="overview">{title.overview || 'No overview available.'}</p>
            <div className="detail-actions">
              <a
                className="btn-trailer"
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                  `${title.name} ${title.year} official trailer`,
                )}`}
                target="_blank"
                rel="noreferrer"
              >
                {Icon.logo} Watch trailer
              </a>
              <button className={inWatchlist ? 'btn-primary on' : 'btn-primary'} onClick={onToggleWatchlist}>
                {Icon.bookmark(inWatchlist)}
                {inWatchlist ? 'In your watchlist' : 'Add to watchlist'}
              </button>
            </div>
          </div>
        </div>
        <div className="detail-avail">
          <h3>Where to watch in {countryName(country)}</h3>
          {avail.stream.length === 0 && avail.rent.length === 0 && avail.buy.length === 0 && (
            <p className="meta meta-dim">
              Not available to stream, rent or buy in {countryName(country)} right now. Try another
              country above — availability differs by region.
            </p>
          )}
          {(
            <>
              <ProviderRow label="Stream" providers={avail.stream} myServices={myServices} />
              <ProviderRow label="Rent" providers={avail.rent} myServices={myServices} />
              <ProviderRow label="Buy" providers={avail.buy} myServices={myServices} />
              <p className="avail-note">
                Checked services are ones you already pay for. Selecting a service opens its own site to play.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
