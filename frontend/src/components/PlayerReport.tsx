import type { PlayerDashboard } from '../lib/types'
import { branchLabel, footLabel, isPosition, positionLabel, squadLabel } from '../lib/labels'
import { useCountUp } from '../lib/hooks'
import { PositionPitch } from './Pitch'

export function Stat({ label, value, decimals = 0, note }: { label: string; value: number | null; decimals?: number; note?: string }) {
  const shown = useCountUp(value ?? 0)
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      <span className="stat__value">{value === null ? '—' : shown.toFixed(decimals)}</span>
      {note && <span className="stat__note">{note}</span>}
    </div>
  )
}

export function AttendanceRing({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent))
  const shown = useCountUp(clamped)
  const r = 42
  const circumference = 2 * Math.PI * r
  return (
    <div className="ring" role="img" aria-label={`Training attendance ${clamped}%`}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle className="ring__track" cx="50" cy="50" r={r} />
        <circle
          className="ring__bar"
          cx="50"
          cy="50"
          r={r}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown / 100)}
        />
      </svg>
      <span className="ring__value">
        {shown.toFixed(Number.isInteger(clamped) ? 0 : 1)}
        <small>%</small>
      </span>
    </div>
  )
}

export function Booking({ tone, count }: { tone: 'yellow' | 'red'; count: number }) {
  return (
    <div className="booking">
      <span className={`booking__card booking__card--${tone}`} aria-hidden />
      <span className="booking__count">{count}</span>
      <span className="booking__label">{tone === 'yellow' ? 'Yellow' : 'Red'}</span>
    </div>
  )
}

/** The full player sheet: identity, position, match record, discipline and training. */
export function PlayerReport({ data, regNo }: { data: PlayerDashboard; regNo?: string }) {
  const contributions = data.goals + data.assists
  const perMatch = data.matchesPlayed > 0 ? contributions / data.matchesPlayed : null
  const position = isPosition(data.position) ? data.position : null

  return (
    <article className="report">
      <section className="report__hero rise">
        <div className="report__number" aria-label={data.jerseyNumber != null ? `Shirt number ${data.jerseyNumber}` : 'No shirt number'}>
          {data.jerseyNumber ?? '—'}
        </div>
        <div className="report__identity">
          <span className={`tag tag--${(data.squadStatus || '').toLowerCase()}`}>{squadLabel(data.squadStatus)}</span>
          <h2 className="report__name">{data.name}</h2>
          <dl className="report__facts">
            <div>
              <dt>Position</dt>
              <dd>{positionLabel(data.position)}</dd>
            </div>
            <div>
              <dt>Foot</dt>
              <dd>{footLabel(data.preferredFoot)}</dd>
            </div>
            <div>
              <dt>Branch</dt>
              <dd>{branchLabel(data.academicBranch)}</dd>
            </div>
            {regNo && (
              <div>
                <dt>Reg. no.</dt>
                <dd className="mono">{regNo}</dd>
              </div>
            )}
          </dl>
        </div>
        <div className="report__pitch">
          <PositionPitch value={position} size="sm" />
        </div>
      </section>

      <section className="report__block rise" style={{ animationDelay: '80ms' }} aria-labelledby="record-h">
        <div className="block-head">
          <h3 id="record-h">Match record</h3>
          <span className="block-head__meta">All competitions</span>
        </div>
        <div className="stats">
          <Stat label="Appearances" value={data.matchesPlayed} />
          <Stat label="Goals" value={data.goals} />
          <Stat label="Assists" value={data.assists} />
          <Stat label="G+A per match" value={perMatch} decimals={2} note={perMatch === null ? 'Needs an appearance' : `${contributions} total`} />
        </div>
        {data.matchesPlayed === 0 && (
          <p className="empty-note">No appearances logged yet. Numbers fill in as match results are recorded.</p>
        )}
      </section>

      <div className="report__split">
        <section className="report__block rise" style={{ animationDelay: '160ms' }} aria-labelledby="disc-h">
          <div className="block-head">
            <h3 id="disc-h">Discipline</h3>
          </div>
          <div className="bookings">
            <Booking tone="yellow" count={data.yellowCards} />
            <Booking tone="red" count={data.redCards} />
          </div>
        </section>

        <section className="report__block report__block--training rise" style={{ animationDelay: '240ms' }} aria-labelledby="train-h">
          <div className="block-head">
            <h3 id="train-h">Training</h3>
          </div>
          <div className="training">
            <AttendanceRing percent={data.trainingAttendancePercentage} />
            <p>
              Share of recorded practice sessions attended.
              {data.trainingAttendancePercentage === 0 && ' Nothing recorded yet.'}
            </p>
          </div>
        </section>
      </div>
    </article>
  )
}

export function PlayerReportSkeleton() {
  return (
    <div className="report report--skeleton" aria-busy="true" aria-label="Loading player">
      <div className="skeleton skeleton--hero" />
      <div className="skeleton skeleton--block" />
      <div className="report__split">
        <div className="skeleton skeleton--small" />
        <div className="skeleton skeleton--small" />
      </div>
    </div>
  )
}
