import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError, publicApi } from '../../lib/api'
import { useAsync } from '../../lib/hooks'
import { branchLabel, footLabel, isPosition, positionLabel, positionLine, squadLabel, tournamentStatusLabel } from '../../lib/labels'
import type { PlayerCard, PublicPlayerDetail } from '../../lib/types'
import { PositionPitch } from '../../components/Pitch'
import { Booking, Stat } from '../../components/PlayerReport'
import { Alert } from '../../components/ui'
import { EmptyState, Loading, PlayerTile, TrophyIcon } from '../../components/football'

const SQUAD_FILTERS = [
  { key: 'all', label: 'Everyone' },
  { key: 'MNNIT_SQUAD', label: 'Club squad' },
  { key: 'TOURNAMENT_PLAYER', label: 'Tournament players' },
  { key: 'ALUMNI', label: 'Alumni' },
]
const LINE_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'GK', label: 'Goalkeepers' },
  { key: 'DEF', label: 'Defenders' },
  { key: 'MID', label: 'Midfielders' },
  { key: 'FWD', label: 'Forwards' },
]

export function Players() {
  const { data, error, loading } = useAsync(() => publicApi.players(), [])
  const [query, setQuery] = useState('')
  const [squad, setSquad] = useState('all')
  const [line, setLine] = useState('all')

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (data ?? []).filter(
      (p: PlayerCard) =>
        (squad === 'all' || p.squadStatus === squad) &&
        (line === 'all' || positionLine(p.position) === line) &&
        (!q || p.name.toLowerCase().includes(q) || String(p.jerseyNumber ?? '') === q),
    )
  }, [data, query, squad, line])

  return (
    <div className="container">
      <header className="page-intro">
        <p className="eyebrow">The squad, past and present</p>
        <h1 className="page-intro__title">Players</h1>
        <p className="page-intro__lede">Everyone who has played for or in MNNIT FC competitions, with their record.</p>
      </header>

      <div className="filters">
        <div className="search search--wide">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="6.5" />
            <path d="M20 20l-4.2-4.2" />
          </svg>
          <input className="search__input" type="search" placeholder="Search by name or shirt number" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search players" />
        </div>
        <div className="chips" role="group" aria-label="Squad">
          {SQUAD_FILTERS.map((f) => (
            <button key={f.key} className={`chip${squad === f.key ? ' is-on' : ''}`} aria-pressed={squad === f.key} onClick={() => setSquad(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="Position">
          {LINE_FILTERS.map((f) => (
            <button key={f.key} className={`chip chip--quiet${line === f.key ? ' is-on' : ''}`} aria-pressed={line === f.key} onClick={() => setLine(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <Loading />}
      {error && <Alert title="Couldn't load players">{error.message}</Alert>}
      {data && list.length === 0 && <EmptyState title={data.length ? 'No players match those filters' : 'No players yet'} />}
      {list.length > 0 && (
        <>
          <p className="result-count">{list.length} of {data?.length} players</p>
          <div className="ptile-grid">{list.map((p) => <PlayerTile key={p.id} p={p} />)}</div>
        </>
      )}
    </div>
  )
}

/** Public player page. Also used, with `embedded`, inside a signed-in player's own page. */
export function PlayerProfileView({ d, embedded = false }: { d: PublicPlayerDetail; embedded?: boolean }) {
  const p = d.player
  const perMatch = p.appearances > 0 ? (p.goals + p.assists) / p.appearances : null
  return (
    <div className="report">
      {!embedded && (
        <section className="report__hero rise">
          <div className="report__number">{p.jerseyNumber ?? '—'}</div>
          <div className="report__identity">
            <span className={`tag tag--${(p.squadStatus ?? '').toLowerCase()}`}>{squadLabel(p.squadStatus)}</span>
            <h1 className="report__name">{p.name}</h1>
            <dl className="report__facts">
              <div><dt>Position</dt><dd>{positionLabel(p.position)}</dd></div>
              <div><dt>Foot</dt><dd>{footLabel(p.preferredFoot)}</dd></div>
              {p.academicBranch && <div><dt>Branch</dt><dd>{branchLabel(p.academicBranch)}</dd></div>}
              {p.graduationYear && <div><dt>Class of</dt><dd>{p.graduationYear}</dd></div>}
            </dl>
          </div>
          <div className="report__pitch">
            <PositionPitch value={isPosition(p.position) ? p.position : null} size="sm" />
          </div>
        </section>
      )}

      {!embedded && (
        <section className="report__block rise" style={{ animationDelay: '80ms' }}>
          <div className="block-head"><h3>Career record</h3><span className="block-head__meta">All tournaments</span></div>
          <div className="stats">
            <Stat label="Appearances" value={p.appearances} />
            <Stat label="Goals" value={p.goals} />
            <Stat label="Assists" value={p.assists} />
            <Stat label="G+A per match" value={perMatch} decimals={2} note={perMatch === null ? 'Needs an appearance' : undefined} />
          </div>
          <div className="bookings bookings--inline">
            <Booking tone="yellow" count={d.yellowCards} />
            <Booking tone="red" count={d.redCards} />
          </div>
        </section>
      )}

      <div className="report__split">
        <section className="report__block rise" style={{ animationDelay: '160ms' }}>
          <div className="block-head"><h3>Tournaments</h3></div>
          {d.tournaments.length ? (
            <ul className="career">
              {d.tournaments.map((t) => (
                <li key={t.tournamentId}>
                  <Link to={`/tournaments/${t.tournamentId}`} className="career__item">
                    <span className="career__name">{t.tournamentName}</span>
                    <span className="career__team">
                      {t.teamName}
                      {t.champion && <span className="champ-badge"><TrophyIcon size={13} /> Won</span>}
                    </span>
                    <span className="muted small">{tournamentStatusLabel(t.status)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">Not part of a tournament squad yet.</p>
          )}
        </section>
        <section className="report__block rise" style={{ animationDelay: '220ms' }}>
          <div className="block-head"><h3>Awards</h3></div>
          {d.awards.length ? (
            <ul className="award-list">
              {d.awards.map((a) => (
                <li key={a.id}>
                  <Link to={`/tournaments/${a.tournamentId}?tab=stats`} className="award">
                    <span className="award__medal" aria-hidden><TrophyIcon size={18} /></span>
                    <span className="award__body">
                      <span className="award__name">{a.awardName}</span>
                      <span className="award__who muted">{a.tournamentName}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">No individual awards yet.</p>
          )}
        </section>
      </div>
    </div>
  )
}

export function PlayerPage() {
  const { id = '' } = useParams()
  const { data, error, loading } = useAsync(() => publicApi.player(id), [id])
  return (
    <div className="container container--narrow">
      <Link to="/players" className="back-link back-link--dark">← Players</Link>
      {loading && <Loading />}
      {error && (
        <Alert title={error instanceof ApiError && error.status === 404 ? 'Player not found' : "Couldn't load this player"}>
          {error instanceof ApiError && error.status === 404 ? 'This player may not be listed publicly yet.' : error.message}
        </Alert>
      )}
      {data && <PlayerProfileView d={data} />}
    </div>
  )
}
