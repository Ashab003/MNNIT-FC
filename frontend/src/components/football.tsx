import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { fmtKickoff, fmtRange, plural } from '../lib/format'
import { MATCH_STATUSES, positionLabel, squadLabel, stageLabel, tournamentStatusLabel } from '../lib/labels'
import type { MatchView, PlayerCard, StandingRow, TournamentSummary } from '../lib/types'

export function StatusPill({ status, kind = 'tournament' }: { status: string; kind?: 'tournament' | 'match' }) {
  const label = kind === 'match' ? MATCH_STATUSES[status] ?? status : tournamentStatusLabel(status)
  const tone = status === 'ACTIVE' ? 'ongoing' : status.toLowerCase()
  return <span className={`pill pill--${tone}`}>{label}</span>
}

export function SectionHead({ title, kicker, action }: { title: string; kicker?: string; action?: ReactNode }) {
  return (
    <div className="section-head">
      <div>
        {kicker && <p className="eyebrow">{kicker}</p>}
        <h2 className="section-head__title">{title}</h2>
      </div>
      {action}
    </div>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty-block">
      <svg viewBox="0 0 120 80" aria-hidden>
        <rect x="4" y="4" width="112" height="72" rx="2" />
        <line x1="60" y1="4" x2="60" y2="76" />
        <circle cx="60" cy="40" r="12" />
      </svg>
      <p className="empty-block__title">{title}</p>
      {children && <p className="empty-block__body">{children}</p>}
    </div>
  )
}

/** A fixture or a result. Winners are bolded; live matches pulse. */
export function MatchCard({ match, showTournament = true }: { match: MatchView; showTournament?: boolean }) {
  const played = match.status !== 'SCHEDULED' && match.homeScore != null && match.awayScore != null
  const homeWon = played && match.status === 'COMPLETED' && match.homeScore! > match.awayScore!
  const awayWon = played && match.status === 'COMPLETED' && match.awayScore! > match.homeScore!
  return (
    <Link to={`/tournaments/${match.tournamentId}?tab=fixtures`} className={`match match--${match.status.toLowerCase()}`}>
      <div className="match__meta">
        <span>{showTournament ? match.tournamentName : stageLabel(match)}</span>
        {match.status === 'SCHEDULED' ? (
          <span className="match__when">{fmtKickoff(match.matchDate)}</span>
        ) : (
          <StatusPill status={match.status} kind="match" />
        )}
      </div>
      <div className="match__teams">
        <span className={`match__team${homeWon ? ' is-winner' : ''}`}>{match.home.name}</span>
        <span className="match__score">
          {played ? (
            <>
              <b>{match.homeScore}</b>
              <i>–</i>
              <b>{match.awayScore}</b>
            </>
          ) : (
            <i className="match__vs">vs</i>
          )}
        </span>
        <span className={`match__team match__team--away${awayWon ? ' is-winner' : ''}`}>{match.away.name}</span>
      </div>
      {showTournament && <div className="match__stage">{stageLabel(match)}</div>}
    </Link>
  )
}

export function TournamentCard({ t, to }: { t: TournamentSummary; to?: string }) {
  const progress = t.matchCount > 0 ? Math.round((t.completedMatches / t.matchCount) * 100) : 0
  return (
    <Link to={to ?? `/tournaments/${t.id}`} className={`tcard tcard--${(t.status === 'ACTIVE' ? 'ongoing' : t.status).toLowerCase()}`}>
      <div className="tcard__top">
        <StatusPill status={t.status} />
        <span className="tcard__dates">{fmtRange(t.startDate, t.endDate)}</span>
      </div>
      <h3 className="tcard__name">{t.name}</h3>
      {t.champion ? (
        <p className="tcard__champ">
          <TrophyIcon /> {t.champion.name}
        </p>
      ) : (
        <p className="tcard__facts">
          {plural(t.teamCount, 'team')} · {plural(t.matchCount, 'match', 'matches')}
        </p>
      )}
      {t.status !== 'UPCOMING' && t.matchCount > 0 && (
        <div className="tcard__progress" aria-label={`${t.completedMatches} of ${t.matchCount} matches played`}>
          <span style={{ width: `${progress}%` }} />
        </div>
      )}
    </Link>
  )
}

export function TrophyIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
      <path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6" />
    </svg>
  )
}

export function StandingsTable({ rows, highlightTop = 2 }: { rows: StandingRow[]; highlightTop?: number }) {
  if (rows.length === 0) return <p className="muted small">No teams in this group yet.</p>
  return (
    <div className="table-wrap">
      <table className="standings">
        <thead>
          <tr>
            <th className="standings__pos">#</th>
            <th className="standings__team">Team</th>
            <th title="Played">P</th>
            <th title="Won">W</th>
            <th title="Drawn">D</th>
            <th title="Lost">L</th>
            <th title="Goal difference">GD</th>
            <th title="Points">Pts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.team.id} className={i < highlightTop && r.played > 0 ? 'is-qualifying' : undefined}>
              <td className="standings__pos">{i + 1}</td>
              <td className="standings__team">{r.team.name}</td>
              <td>{r.played}</td>
              <td>{r.won}</td>
              <td>{r.drawn}</td>
              <td>{r.lost}</td>
              <td>{r.goalDifference > 0 ? `+${r.goalDifference}` : r.goalDifference}</td>
              <td className="standings__pts">{r.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function PlayerTile({ p }: { p: PlayerCard }) {
  return (
    <Link to={`/players/${p.id}`} className="ptile">
      <span className="ptile__num" aria-hidden>
        {p.jerseyNumber ?? '—'}
      </span>
      <span className="ptile__body">
        <span className="ptile__name">{p.name}</span>
        <span className="ptile__pos">{positionLabel(p.position)}</span>
        <span className={`tag tag--${(p.squadStatus ?? '').toLowerCase()} tag--xs`}>{squadLabel(p.squadStatus)}</span>
      </span>
      <span className="ptile__stats">
        <span>
          <b>{p.appearances}</b> apps
        </span>
        <span>
          <b>{p.goals}</b> goals
        </span>
        <span>
          <b>{p.assists}</b> ast
        </span>
      </span>
    </Link>
  )
}

export function Loading() {
  return (
    <div className="page-loading" aria-busy="true">
      <div className="skeleton skeleton--hero" />
      <div className="skeleton skeleton--block" />
    </div>
  )
}
