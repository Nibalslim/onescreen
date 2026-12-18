import { useEffect, useMemo, useRef, useState } from 'react'
import type { Availability, Provider, Title } from './types'
import { SERVICES, isOnMyServices, serviceForProvider } from './services'
import { availabilityFor, loadCatalog, searchCatalog } from './catalog'
import { CATALOG_COUNTRIES, COUNTRIES, countryName, detectCountry, flagEmoji } from './countries'
import { livePopular, liveSearch, liveSuggest, rankSuggestions, type Suggestion } from './live'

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
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <rect x="1.5" y="9" width="12" height="12" rx="2.4" fill="#40bcf4" />
      <rect x="6" y="6" width="12" height="12" rx="2.4" fill="#00e054" stroke="#14181c" strokeWidth="1.5" />
      <rect x="10.5" y="3" width="12" height="12" rx="2.4" fill="#ff8000" stroke="#14181c" strokeWidth="1.5" />
    </svg>
  ),
  play: (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M10 8.5v7l6-3.5z" fill="currentColor" stroke="none" />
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
  const [showAllServices, setShowAllServices] = useState(false)
  const [serviceFilter, setServiceFilter] = useState('')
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

  const heroPosters = useMemo(
    () => trending.filter((t) => t.posterUrl).slice(0, 14),
    [trending],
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

  const pickSuggestion = (sug: Suggestion) => {
    // Open the title directly: fetch full live result (with offers) by name
    // and match the id; fall back to catalog copy, then to a plain search.
    liveSearch(sug.name, country)
      .then((titles) => {
        const match = titles.find((t) => t.id === sug.id) ?? titles[0]
        if (match) {
          setSelected(match)
          setDataSource('live')
        } else setQuery(sug.name)
      })
      .catch(() => {
        const local = catalog.find((t) => t.id === sug.id)
        if (local) setSelected(local)
        else setQuery(sug.name)
      })
  }

  const shown = useMemo(() => {
    const list = results ?? trending
    if (!onlyMine) return list
    return list.filter((t) => isOnMyServices(availabilityFor(t, country).stream, myServices))
  }, [results, trending, onlyMine, country, myServices])

  const searching = results !== null

  const PREVIEW_SERVICES = 14
  const visibleServices = useMemo(() => {
    const selectedIds = new Set(myServices)
    const base = showAllServices
      ? SERVICES
      : SERVICES.filter((s, i) => i < PREVIEW_SERVICES || selectedIds.has(s.id))
    const f = serviceFilter.trim().toLowerCase()
    if (!showAllServices || !f) return base
    return base.filter((s) => s.name.toLowerCase().includes(f))
  }, [showAllServices, myServices, serviceFilter])

  return (
    <div className="app">
      <header className="nav">
        <div className="nav-inner">
          <a className="brand" href="#" onClick={(e) => { e.preventDefault(); setQuery('') }}>
            <span className="brand-mark">{Icon.logo}</span>
            <span className="brand-name">OneScreen</span>
          </a>
          <SearchBox
            query={query}
            setQuery={setQuery}
            country={country}
            catalog={catalog}
            ensureCatalog={ensureCatalog}
            onPick={pickSuggestion}
          />
          <CountryPicker country={country} setCountry={setCountry} />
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
        <section className="hero" aria-label="Introduction">
          <div className="hero-wall" aria-hidden="true">
            {heroPosters.map((t) => (
              <img key={keyOf(t)} src={t.posterUrl!} alt="" />
            ))}
          </div>
          <div className="hero-shade" aria-hidden="true" />
          <div className="hero-inner">
            <span className="hero-kicker">Streaming guide · {countryName(country)}</span>
            <h1>Find where everything streams.</h1>
            <p>
              Search once to see where a movie or show is available across your services — with the ones you already
              pay for highlighted.
            </p>
          </div>
        </section>

        <section className="services" aria-label="My services">
          <div className="services-head">
            <div className="services-title">
              <h2>Your services</h2>
              <span className="services-count">
                {myServices.length} of {SERVICES.length}
              </span>
            </div>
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
          {showAllServices && (
            <div className="services-filter">
              <span className="services-filter-icon">{Icon.search}</span>
              <input
                type="search"
                placeholder="Find a service…"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                aria-label="Filter services"
                autoComplete="off"
              />
              {serviceFilter && (
                <button className="services-filter-clear" onClick={() => setServiceFilter('')} aria-label="Clear service filter">
                  {Icon.close}
                </button>
              )}
            </div>
          )}
          <div className="chips">
            {visibleServices.map((s) => {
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
            {visibleServices.length === 0 && (
              <span className="chips-empty">No services match “{serviceFilter.trim()}”.</span>
            )}
            <button
              className="services-toggle"
              onClick={() => {
                setShowAllServices(!showAllServices)
                if (showAllServices) setServiceFilter('')
              }}
              aria-expanded={showAllServices}
            >
              {showAllServices ? 'Show fewer' : `Show all ${SERVICES.length} services`}
            </button>
          </div>
        </section>

        {error && (
          <div className="notice error" role="alert">
            {error}
          </div>
        )}

        {dataSource === 'catalog' && (
          <div className="notice" role="status">
            Live search unavailable here — showing catalog results (a snapshot of popular titles).
            {!CATALOG_COUNTRIES.has(country) &&
              ` The catalog has no availability data for ${countryName(country)}, so titles will show as not streaming there — live search covers all ${COUNTRIES.length} countries.`}
          </div>
        )}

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
              <span className="picked-text">
                <span className="picked-label">Tonight</span>
                <strong>{picked.name}</strong>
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
                {Icon.play} Watch trailer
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

/** Highlight the part of a suggestion matching what was typed. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim().toLowerCase()
  const i = q ? text.toLowerCase().indexOf(q) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="suggest-mark">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  )
}

/**
 * Search box with YouTube-style autocomplete: as you type, a dropdown of
 * matching titles (poster, year, rating). Live suggestions from
 * /api/search?suggest=1; on GitHub Pages they come from the baked catalog.
 * Keyboard: up/down to move, Enter to open, Escape to close.
 */
function SearchBox({
  query,
  setQuery,
  country,
  catalog,
  ensureCatalog,
  onPick,
}: {
  query: string
  setQuery: (q: string) => void
  country: string
  catalog: Title[]
  ensureCatalog: () => void
  onPick: (s: Suggestion) => void
}) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const boxRef = useRef<HTMLDivElement>(null)
  const requestId = useRef(0)

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setSuggestions([])
      setOpen(false)
      return
    }
    const id = ++requestId.current
    const timer = setTimeout(() => {
      liveSuggest(q, country)
        .then((list) => {
          if (requestId.current !== id) return
          setSuggestions(list.slice(0, 8))
          setActive(-1)
          setOpen(true)
        })
        .catch(() => {
          if (requestId.current !== id) return
          ensureCatalog()
          const local = searchCatalog(catalog, q, 8).map((t) => ({
            id: t.id,
            name: t.name,
            year: t.year,
            type: t.mediaType,
            posterUrl: t.posterUrl,
            rating: t.rating,
          }))
          setSuggestions(rankSuggestions(local, q))
          setActive(-1)
          setOpen(true)
        })
    }, 180)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, country, catalog])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const choose = (s: Suggestion) => {
    setOpen(false)
    setQuery(s.name)
    onPick(s)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open || suggestions.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a - 1 + suggestions.length) % suggestions.length)
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      choose(suggestions[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="nav-search" ref={boxRef}>
      <span className="nav-search-icon">{Icon.search}</span>
      <input
        type="search"
        placeholder="Search movies & shows"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        onKeyDown={onKeyDown}
        aria-label="Search titles"
        role="combobox"
        aria-expanded={open}
        aria-controls="search-suggestions"
        aria-activedescendant={active >= 0 ? `suggestion-${active}` : undefined}
        autoComplete="off"
      />
      {query && (
        <button className="nav-search-clear" onClick={() => setQuery('')} aria-label="Clear search">
          {Icon.close}
        </button>
      )}
      {open && suggestions.length > 0 && (
        <ul className="suggest" id="search-suggestions" role="listbox" aria-label="Search suggestions">
          {suggestions.map((s, i) => (
            <li key={s.id} id={`suggestion-${i}`} role="option" aria-selected={i === active}>
              <button
                className={i === active ? 'suggest-item active' : 'suggest-item'}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(s)}
              >
                {s.posterUrl ? (
                  <img className="suggest-poster" src={s.posterUrl} alt="" loading="lazy" />
                ) : (
                  <span className="suggest-poster suggest-poster-empty" aria-hidden="true" />
                )}
                <span className="suggest-text">
                  <span className="suggest-name">
                    <Highlight text={s.name} query={query} />
                  </span>
                  <span className="suggest-meta">
                    {s.year}
                    {s.year && <span className="meta-dot" />}
                    {s.type === 'movie' ? 'Movie' : 'TV series'}
                    {s.rating && (
                      <>
                        <span className="meta-dot" />
                        <span className="suggest-rating">
                          {Icon.star} {s.rating.toFixed(1)}
                        </span>
                      </>
                    )}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * Country picker for all 139 JustWatch countries: searchable dropdown,
 * flag + name, alphabetical, detected country pinned at the top.
 */
function CountryPicker({
  country,
  setCountry,
}: {
  country: string
  setCountry: (c: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const detected = useMemo(() => detectCountry(), [])
  const boxRef = useRef<HTMLDivElement>(null)
  const filterRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  useEffect(() => {
    if (open) filterRef.current?.focus()
    else setFilter('')
  }, [open])

  const f = filter.trim().toLowerCase()
  const matches = COUNTRIES.filter(
    (c) => !f || c.name.toLowerCase().includes(f) || c.code.toLowerCase() === f,
  )
  const pinned = COUNTRIES.find((c) => c.code === detected)

  const choose = (code: string) => {
    setCountry(code)
    setOpen(false)
  }

  const row = (c: { code: string; name: string }, note?: string) => (
    <li key={c.code + (note ?? '')}>
      <button
        className={c.code === country ? 'country-item selected' : 'country-item'}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => choose(c.code)}
      >
        <span className="country-flag" aria-hidden="true">{flagEmoji(c.code)}</span>
        <span className="country-name">{c.name}</span>
        {note && <span className="country-note">{note}</span>}
        {c.code === country && <span className="country-check">{Icon.check}</span>}
      </button>
    </li>
  )

  return (
    <div className="nav-country" ref={boxRef}>
      <button
        className="country-btn"
        onClick={() => setOpen(!open)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Country for availability: ${countryName(country)}`}
      >
        <span className="country-flag" aria-hidden="true">{flagEmoji(country)}</span>
        <span className="country-btn-name">{countryName(country)}</span>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="country-menu">
          <div className="country-filter">
            <span className="nav-search-icon">{Icon.search}</span>
            <input
              ref={filterRef}
              type="search"
              placeholder="Search countries"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
              aria-label="Search countries"
              autoComplete="off"
            />
          </div>
          <ul className="country-list" role="listbox" aria-label="Countries">
            {!f && pinned && row(pinned, 'Detected')}
            {matches.map((c) => row(c))}
            {matches.length === 0 && <li className="country-empty">No country matches “{filter}”</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
