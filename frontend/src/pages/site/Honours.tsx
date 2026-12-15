import { Link } from 'react-router-dom'
import { publicApi } from '../../lib/api'
import { fmtRange, yearOf } from '../../lib/format'
import { useAsync } from '../../lib/hooks'
import type { AwardView, TournamentSummary } from '../../lib/types'
import { Alert } from '../../components/ui'
import { EmptyState, Loading, SectionHead, TrophyIcon } from '../../components/football'

export function Honours() {
  const { data, error, loading } = useAsync(
    () => Promise.all([publicApi.tournaments(), publicApi.awards()]),
    [],
  )
  const [tournaments, awards] = data ?? [[], []] as [TournamentSummary[], AwardView[]]

  const finished = tournaments
    .filter((t) => t.status === 'COMPLETED')
    .sort((a, b) => (b.endDate ?? b.startDate ?? '').localeCompare(a.endDate ?? a.startDate ?? ''))

  const awardsByTournament = new Map<number, AwardView[]>()
  for (const a of awards) awardsByTournament.set(a.tournamentId, [...(awardsByTournament.get(a.tournamentId) ?? []), a])

  return (
    <div className="container">
      <header className="page-intro">
        <p className="eyebrow">History</p>
        <h1 className="page-intro__title">Honours</h1>
        <p className="page-intro__lede">Champions and individual awards from every completed tournament.</p>
      </header>

      {loading && <Loading />}
      {error && <Alert title="Couldn't load honours">{error.message}</Alert>}
      {data && finished.length === 0 && (
        <EmptyState title="No completed tournaments yet">Once a tournament finishes, its champions and award winners are kept here.</EmptyState>
      )}

      {finished.length > 0 && (
        <section className="section section--tight">
          <SectionHead title="Roll of honour" kicker={`${finished.length} completed`} />
          <ol className="honours">
            {finished.map((t) => {
              const list = awardsByTournament.get(t.id) ?? []
              return (
                <li key={t.id} className="honour rise">
                  <div className="honour__year">{yearOf(t.endDate ?? t.startDate)}</div>
                  <div className="honour__body">
                    <Link to={`/tournaments/${t.id}`} className="honour__name">{t.name}</Link>
                    <p className="muted small">{fmtRange(t.startDate, t.endDate)}</p>
                    <div className="honour__champ">
                      <TrophyIcon size={20} />
                      {t.champion ? <strong>{t.champion.name}</strong> : <span className="muted">Champion not recorded</span>}
                    </div>
                    {list.length > 0 && (
                      <ul className="honour__awards">
                        {list.map((a) => (
                          <li key={a.id}>
                            <span className="muted">{a.awardName}</span>
                            <Link to={`/players/${a.player.id}`}>{a.player.name}</Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </div>
  )
}
