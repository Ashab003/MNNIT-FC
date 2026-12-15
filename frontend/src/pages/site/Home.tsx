import { Link } from 'react-router-dom'
import { publicApi } from '../../lib/api'
import { fmtRange, plural, yearOf } from '../../lib/format'
import { useAsync, useCountUp } from '../../lib/hooks'
import { positionLabel } from '../../lib/labels'
import type { HomeData, MatchView, TournamentSummary } from '../../lib/types'
import { PitchLines } from '../../components/Pitch'
import { Alert } from '../../components/ui'
import { EmptyState, Loading, MatchCard, SectionHead, TournamentCard, TrophyIcon } from '../../components/football'

function Count({ value, label }: { value: number; label: string }) {
  const shown = useCountUp(value)
  return (
    <div className="count">
      <span className="count__value">{Math.round(shown)}</span>
      <span className="count__label">{label}</span>
    </div>
  )
}

/** The big band at the top: the tournament happening now, else the next one, else the club itself. */
function Hero({ data }: { data: HomeData }) {
  const featured: TournamentSummary | undefined = data.ongoing[0] ?? data.upcoming[0]
  const live: MatchView[] = data.upcomingMatches.filter((m) => m.status === 'LIVE')
  const liveFromFeatured = featured ? live.filter((m) => m.tournamentId === featured.id) : []
  const next = featured ? data.upcomingMatches.find((m) => m.tournamentId === featured.id && m.status === 'SCHEDULED') : undefined
  const progress = featured && featured.matchCount > 0 ? Math.round((featured.completedMatches / featured.matchCount) * 100) : 0

  return (
    <section className="hero">
      <PitchLines animated className="hero__pitch" />
      <div className="hero__inner">
        {featured ? (
          <div className="hero__feature rise">
            <p className="hero__kicker">
              {featured.status === 'UPCOMING' ? 'Next up' : (
                <>
                  <span className="live-dot" aria-hidden /> Now playing
                </>
              )}
            </p>
            <h1 className="hero__title">{featured.name}</h1>
            <p className="hero__meta">
              {fmtRange(featured.startDate, featured.endDate)} · {plural(featured.teamCount, 'team')}
              {featured.matchCount > 0 && ` · ${featured.completedMatches}/${featured.matchCount} matches played`}
            </p>
            {featured.status !== 'UPCOMING' && featured.matchCount > 0 && (
              <div className="hero__progress" aria-hidden>
                <span style={{ width: `${progress}%` }} />
              </div>
            )}
            <div className="hero__actions">
              <Link className="btn btn--signal btn--lg" to={`/tournaments/${featured.id}`}>
                Follow the tournament
              </Link>
              <Link className="btn btn--ghost-light btn--lg" to="/tournaments">
                All tournaments
              </Link>
            </div>
          </div>
        ) : (
          <div className="hero__feature rise">
            <p className="hero__kicker">MNNIT Football Club</p>
            <h1 className="hero__title hero__title--club">
              Every player. Every match. <em>On record.</em>
            </h1>
            <p className="hero__meta">Tournaments, results, players and honours of the club, all in one place.</p>
          </div>
        )}

        {(liveFromFeatured.length > 0 || next) && (
          <aside className="hero__side rise" style={{ animationDelay: '120ms' }}>
            {liveFromFeatured.map((m) => (
              <div key={m.id} className="hero__match">
                <p className="hero__match-label">
                  <span className="live-dot" aria-hidden /> Live now
                </p>
                <MatchCard match={m} showTournament={false} />
              </div>
            ))}
            {next && liveFromFeatured.length === 0 && (
              <div className="hero__match">
                <p className="hero__match-label">Next fixture</p>
                <MatchCard match={next} showTournament={false} />
              </div>
            )}
          </aside>
        )}
      </div>

      <div className="counts">
        <Count value={data.counts.players} label="Players on record" />
        <Count value={data.counts.tournaments} label="Tournaments" />
        <Count value={data.counts.matchesPlayed} label="Matches played" />
        <Count value={data.counts.goals} label="Goals scored" />
      </div>
    </section>
  )
}

export function Home() {
  const { data, error, loading, reload } = useAsync(() => publicApi.home(), [])

  if (loading) return <div className="container"><Loading /></div>
  if (error || !data) {
    return (
      <div className="container section">
        <Alert title="Couldn't load the club's data">
          {error?.message}{' '}
          <button className="link-btn" onClick={reload}>Try again</button>
        </Alert>
      </div>
    )
  }

  const otherTournaments = [...data.ongoing.slice(data.ongoing.length ? 1 : 0), ...data.upcoming.slice(data.ongoing.length ? 0 : 1)]
  const fixtures = data.upcomingMatches.filter((m) => m.status === 'SCHEDULED' || m.status === 'LIVE')

  return (
    <>
      <Hero data={data} />

      <div className="container">
        <section className="section">
          <SectionHead kicker="Matchday" title="Fixtures & results" action={<Link className="text-link" to="/tournaments">All tournaments →</Link>} />
          <div className="two-col">
            <div>
              <h3 className="col-title">Coming up</h3>
              {fixtures.length ? (
                <div className="match-list">{fixtures.map((m) => <MatchCard key={m.id} match={m} />)}</div>
              ) : (
                <EmptyState title="No fixtures scheduled">New fixtures appear here once they're announced.</EmptyState>
              )}
            </div>
            <div>
              <h3 className="col-title">Latest results</h3>
              {data.recentResults.length ? (
                <div className="match-list">{data.recentResults.map((m) => <MatchCard key={m.id} match={m} />)}</div>
              ) : (
                <EmptyState title="No results yet">Scores show up here after each full-time whistle.</EmptyState>
              )}
            </div>
          </div>
        </section>

        {otherTournaments.length > 0 && (
          <section className="section">
            <SectionHead kicker="On the calendar" title="More tournaments" />
            <div className="card-grid">{otherTournaments.map((t) => <TournamentCard key={t.id} t={t} />)}</div>
          </section>
        )}

        <section className="section">
          <SectionHead kicker="History" title="Roll of honour" action={<Link className="text-link" to="/honours">All honours →</Link>} />
          {data.champions.length === 0 && data.recentAwards.length === 0 ? (
            <EmptyState title="The trophy cabinet is waiting">Champions and individual awards are listed here as tournaments finish.</EmptyState>
          ) : (
            <div className="two-col two-col--honours">
              <ol className="timeline">
                {data.champions.slice(0, 6).map((t) => (
                  <li key={t.id}>
                    <Link to={`/tournaments/${t.id}`} className="timeline__item">
                      <span className="timeline__year">{yearOf(t.endDate ?? t.startDate)}</span>
                      <span className="timeline__body">
                        <span className="timeline__champ">
                          <TrophyIcon /> {t.champion?.name}
                        </span>
                        <span className="timeline__event">{t.name}</span>
                      </span>
                    </Link>
                  </li>
                ))}
                {data.champions.length === 0 && <li className="muted small">No champions recorded yet.</li>}
              </ol>
              <ul className="award-list">
                {data.recentAwards.map((a) => (
                  <li key={a.id}>
                    <Link to={`/players/${a.player.id}`} className="award">
                      <span className="award__medal" aria-hidden>
                        <TrophyIcon size={18} />
                      </span>
                      <span className="award__body">
                        <span className="award__name">{a.awardName}</span>
                        <span className="award__who">
                          {a.player.name} <span className="muted">· {a.tournamentName}</span>
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="section">
          <SectionHead kicker="All-time" title="Top scorers" action={<Link className="text-link" to="/players">All players →</Link>} />
          {data.topScorers.length === 0 ? (
            <EmptyState title="No goals on record yet" />
          ) : (
            <ol className="leaderboard">
              {data.topScorers.map((p, i) => (
                <li key={p.id}>
                  <Link to={`/players/${p.id}`} className="leader">
                    <span className="leader__rank">{i + 1}</span>
                    <span className="leader__num">{p.jerseyNumber ?? '—'}</span>
                    <span className="leader__who">
                      <span className="leader__name">{p.name}</span>
                      <span className="leader__pos">{positionLabel(p.position)}</span>
                    </span>
                    <span className="leader__stat">
                      <b>{p.goals}</b> goals
                    </span>
                    <span className="leader__stat leader__stat--minor">
                      <b>{p.assists}</b> assists
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="section join">
          <div>
            <h2 className="join__title">Play for MNNIT?</h2>
            <p>Create your player account to track your appearances, goals, training and awards.</p>
          </div>
          <div className="join__actions">
            <Link className="btn btn--primary btn--lg" to="/register">Join the club</Link>
            <Link className="btn btn--ghost btn--lg" to="/login?as=player">Player login</Link>
          </div>
        </section>
      </div>
    </>
  )
}

