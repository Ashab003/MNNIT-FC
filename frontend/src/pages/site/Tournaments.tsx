import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ApiError, publicApi } from '../../lib/api'
import { fmtKickoff, fmtRange, plural } from '../../lib/format'
import { useAsync } from '../../lib/hooks'
import { positionLabel, stageLabel } from '../../lib/labels'
import type { MatchView, TournamentDetail as Detail } from '../../lib/types'
import { Alert } from '../../components/ui'
import { EmptyState, Loading, MatchCard, SectionHead, StandingsTable, StatusPill, TournamentCard, TrophyIcon } from '../../components/football'

export function Tournaments() {
  const { data, error, loading } = useAsync(() => publicApi.tournaments(), [])

  const groups = [
    { key: 'ongoing', title: 'Ongoing', list: (data ?? []).filter((t) => t.status === 'ONGOING' || t.status === 'ACTIVE') },
    { key: 'upcoming', title: 'Upcoming', list: (data ?? []).filter((t) => t.status === 'UPCOMING') },
    { key: 'completed', title: 'Completed', list: (data ?? []).filter((t) => t.status === 'COMPLETED') },
  ]

  return (
    <div className="container">
      <header className="page-intro">
        <p className="eyebrow">Competitions</p>
        <h1 className="page-intro__title">Tournaments</h1>
        <p className="page-intro__lede">Every tournament the club has run: what's on now, what's next, and who won before.</p>
      </header>
      {loading && <Loading />}
      {error && <Alert title="Couldn't load tournaments">{error.message}</Alert>}
      {data && data.length === 0 && <EmptyState title="No tournaments yet">Tournaments appear here once an admin creates them.</EmptyState>}
      {data &&
        groups.map(
          (g) =>
            g.list.length > 0 && (
              <section key={g.key} className="section section--tight">
                <SectionHead title={g.title} kicker={plural(g.list.length, 'tournament')} />
                <div className="card-grid">{g.list.map((t) => <TournamentCard key={t.id} t={t} />)}</div>
              </section>
            ),
        )}
    </div>
  )
}

type Tab = 'overview' | 'fixtures' | 'teams' | 'stats'
const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'fixtures', label: 'Fixtures & results' },
  { key: 'teams', label: 'Teams' },
  { key: 'stats', label: 'Stats & awards' },
]

/** Matches bucketed by stage, in order: groups first, then knockout rounds. */
function byStage(matches: MatchView[]) {
  const map = new Map<string, MatchView[]>()
  for (const m of matches) {
    const key = stageLabel(m)
    map.set(key, [...(map.get(key) ?? []), m])
  }
  return [...map.entries()]
}

function Overview({ d }: { d: Detail }) {
  const knockout = d.matches.filter((m) => m.stage === 'KNOCKOUT')
  const live = d.matches.filter((m) => m.status === 'LIVE')
  const next = d.matches.filter((m) => m.status === 'SCHEDULED').slice(0, 3)
  const recent = d.matches.filter((m) => m.status === 'COMPLETED').slice(-3).reverse()

  return (
    <div className="tab-body">
      {(live.length > 0 || next.length > 0 || recent.length > 0) && (
        <div className="two-col">
          <div>
            <h3 className="col-title">{live.length ? 'Live & next' : 'Next up'}</h3>
            {[...live, ...next].length ? (
              <div className="match-list">{[...live, ...next].map((m) => <MatchCard key={m.id} match={m} showTournament={false} />)}</div>
            ) : (
              <p className="muted small">No fixtures left.</p>
            )}
          </div>
          <div>
            <h3 className="col-title">Latest results</h3>
            {recent.length ? (
              <div className="match-list">{recent.map((m) => <MatchCard key={m.id} match={m} showTournament={false} />)}</div>
            ) : (
              <p className="muted small">No results yet.</p>
            )}
          </div>
        </div>
      )}

      {d.groups.length > 0 && (
        <section className="section section--tight">
          <h3 className="col-title">Group tables</h3>
          <div className="groups">
            {d.groups.map((g) => (
              <div key={g.id} className="group-card">
                <h4 className="group-card__title">{g.name}</h4>
                <StandingsTable rows={g.standings} />
              </div>
            ))}
          </div>
        </section>
      )}

      {knockout.length > 0 && (
        <section className="section section--tight">
          <h3 className="col-title">Knockouts</h3>
          <div className="rounds">
            {byStage(knockout).map(([round, list]) => (
              <div key={round} className="round">
                <h4 className="round__title">{round}</h4>
                {list.map((m) => <MatchCard key={m.id} match={m} showTournament={false} />)}
              </div>
            ))}
          </div>
        </section>
      )}

      {d.matches.length === 0 && d.groups.length === 0 && (
        <EmptyState title="The draw hasn't been made">Groups and fixtures appear here once they're set.</EmptyState>
      )}
    </div>
  )
}

function Fixtures({ d }: { d: Detail }) {
  if (d.matches.length === 0) return <EmptyState title="No fixtures yet" />
  return (
    <div className="tab-body">
      {byStage(d.matches).map(([stage, list]) => (
        <section key={stage} className="section section--tight">
          <h3 className="col-title">{stage}</h3>
          <div className="fixture-table">
            {list.map((m) => (
              <div key={m.id} className={`fixture fixture--${m.status.toLowerCase()}`}>
                <span className="fixture__when">{m.status === 'LIVE' ? <StatusPill status="LIVE" kind="match" /> : fmtKickoff(m.matchDate)}</span>
                <span className="fixture__team fixture__team--home">{m.home.name}</span>
                <span className="fixture__score">
                  {m.homeScore != null && m.awayScore != null && m.status !== 'SCHEDULED' ? `${m.homeScore} – ${m.awayScore}` : 'vs'}
                </span>
                <span className="fixture__team">{m.away.name}</span>
                <span className="fixture__status">{m.status === 'COMPLETED' ? 'FT' : ''}</span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function Teams({ d }: { d: Detail }) {
  if (d.teams.length === 0) return <EmptyState title="No teams yet" />
  return (
    <div className="tab-body team-grid">
      {d.teams.map((t) => (
        <section key={t.id} className="team-card">
          <header className="team-card__head">
            <h3>
              {t.name}
              {d.summary.champion?.id === t.id && (
                <span className="champ-badge">
                  <TrophyIcon size={14} /> Champions
                </span>
              )}
            </h3>
            {t.groupName && <span className="muted small">{t.groupName}</span>}
          </header>
          {t.players.length ? (
            <ul className="roster">
              {t.players.map((p) => (
                <li key={p.id}>
                  <Link to={`/players/${p.id}`}>
                    <span className="roster__num">{p.jerseyNumber ?? '—'}</span>
                    <span className="roster__name">{p.name}</span>
                    <span className="roster__pos">{p.position ?? ''}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">Squad not announced.</p>
          )}
        </section>
      ))}
    </div>
  )
}

function Stats({ d }: { d: Detail }) {
  return (
    <div className="tab-body two-col">
      <section>
        <h3 className="col-title">Top scorers</h3>
        {d.topScorers.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Player</th>
                  <th>Team</th>
                  <th title="Appearances">Apps</th>
                  <th>Goals</th>
                  <th title="Assists">Ast</th>
                </tr>
              </thead>
              <tbody>
                {d.topScorers.map((s, i) => (
                  <tr key={s.player.id}>
                    <td className="muted">{i + 1}</td>
                    <td>
                      <Link to={`/players/${s.player.id}`} className="table-link">{s.player.name}</Link>
                    </td>
                    <td className="muted">{s.teamName ?? '—'}</td>
                    <td>{s.appearances}</td>
                    <td className="strong">{s.goals}</td>
                    <td>{s.assists}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted small">No goals recorded yet.</p>
        )}
      </section>
      <section>
        <h3 className="col-title">Awards</h3>
        {d.awards.length ? (
          <ul className="award-list">
            {d.awards.map((a) => (
              <li key={a.id}>
                <Link to={`/players/${a.player.id}`} className="award">
                  <span className="award__medal" aria-hidden><TrophyIcon size={18} /></span>
                  <span className="award__body">
                    <span className="award__name">{a.awardName}</span>
                    <span className="award__who">
                      {a.player.name} <span className="muted">· {positionLabel(a.player.position)}</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small">Awards are given out at the end of the tournament.</p>
        )}
      </section>
    </div>
  )
}

export function TournamentPage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const tab = (TABS.find((t) => t.key === params.get('tab'))?.key ?? 'overview') as Tab
  const { data, error, loading } = useAsync(() => publicApi.tournament(id), [id])

  if (loading) return <div className="container"><Loading /></div>
  if (error || !data) {
    const notFound = error instanceof ApiError && error.status === 404
    return (
      <div className="container section">
        <Alert title={notFound ? 'Tournament not found' : "Couldn't load this tournament"}>
          {notFound ? <Link to="/tournaments">See all tournaments</Link> : error?.message}
        </Alert>
      </div>
    )
  }

  const t = data.summary
  return (
    <>
      <section className="t-hero">
        <div className="container">
          <Link to="/tournaments" className="back-link">← Tournaments</Link>
          <div className="t-hero__row">
            <div>
              <StatusPill status={t.status} />
              <h1 className="t-hero__title">{t.name}</h1>
              <p className="t-hero__meta">
                {fmtRange(t.startDate, t.endDate)} · {plural(t.teamCount, 'team')} · {t.completedMatches}/{t.matchCount} matches played
              </p>
            </div>
            {t.champion && (
              <div className="t-hero__champ">
                <TrophyIcon size={28} />
                <div>
                  <span className="eyebrow eyebrow--light">Champions</span>
                  <strong>{t.champion.name}</strong>
                </div>
              </div>
            )}
          </div>
          <nav className="tabs" aria-label="Tournament sections">
            {TABS.map((x) => (
              <button
                key={x.key}
                className={`tabs__tab${tab === x.key ? ' is-active' : ''}`}
                aria-current={tab === x.key ? 'page' : undefined}
                onClick={() => setParams(x.key === 'overview' ? {} : { tab: x.key }, { replace: true })}
              >
                {x.label}
              </button>
            ))}
          </nav>
        </div>
      </section>
      <div className="container" key={tab}>
        {tab === 'overview' && <Overview d={data} />}
        {tab === 'fixtures' && <Fixtures d={data} />}
        {tab === 'teams' && <Teams d={data} />}
        {tab === 'stats' && <Stats d={data} />}
      </div>
    </>
  )
}
