import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../../lib/api'
import { useAsync } from '../../lib/hooks'
import { PlayerReport, PlayerReportSkeleton } from '../../components/PlayerReport'
import { Alert, PageHeader } from '../../components/ui'

const RECENT_KEY = 'mnnitfc.recentLookups'

interface Recent {
  regNo: string
  name: string
}

function readRecent(): Recent[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.slice(0, 6) : []
  } catch {
    return []
  }
}

function pushRecent(entry: Recent) {
  const next = [entry, ...readRecent().filter((r) => r.regNo !== entry.regNo)].slice(0, 6)
  localStorage.setItem(RECENT_KEY, JSON.stringify(next))
}

function LookupForm({ initial = '' }: { initial?: string }) {
  const navigate = useNavigate()
  const [value, setValue] = useState(initial)

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const regNo = value.trim()
    if (regNo) navigate(`/admin/players/${encodeURIComponent(regNo)}`)
  }

  return (
    <form className="lookup" onSubmit={onSubmit} role="search">
      <label htmlFor="lookup" className="sr-only">
        Registration number
      </label>
      <input
        id="lookup"
        className="lookup__input mono"
        placeholder="Registration number, e.g. 20233536"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        inputMode="numeric"
        autoComplete="off"
        autoFocus={!initial}
      />
      <button className="btn btn--primary" type="submit" disabled={!value.trim()}>
        Look up
      </button>
    </form>
  )
}

export function PlayerLookup() {
  const recent = readRecent()
  return (
    <>
      <PageHeader eyebrow="Admin" title="Player lookup" />
      <p className="page-lede">Open any member's profile and record by their registration number.</p>
      <LookupForm />
      {recent.length > 0 && (
        <section className="recent rise">
          <h2 className="recent__title">Recently viewed</h2>
          <ul className="recent__list">
            {recent.map((r) => (
              <li key={r.regNo}>
                <Link to={`/admin/players/${encodeURIComponent(r.regNo)}`} className="recent__item">
                  <span>{r.name}</span>
                  <span className="mono muted">{r.regNo}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

export function PlayerDetail() {
  const { regNo = '' } = useParams()
  const { data, error, loading } = useAsync(() => api.playerStats(regNo), [regNo])

  useEffect(() => {
    if (data) pushRecent({ regNo, name: data.name })
  }, [data, regNo])

  const notFound = error instanceof ApiError && error.status === 400

  return (
    <>
      <PageHeader eyebrow="Admin · Players" title={data?.name ?? 'Player'}>
        <Link className="btn btn--ghost btn--sm" to="/admin/players">
          ← All players
        </Link>
      </PageHeader>
      <LookupForm key={regNo} initial={regNo} />
      <div className="lookup-result">
        {loading && <PlayerReportSkeleton />}
        {error && !loading && (
          <Alert title={notFound ? 'No player found' : "Couldn't load this player"}>
            {notFound ? (
              <>
                Nobody is registered with <span className="mono">{regNo}</span>. Check the number and try again.
              </>
            ) : (
              error.message
            )}
          </Alert>
        )}
        {data && !loading && <PlayerReport data={data} regNo={regNo} />}
      </div>
    </>
  )
}
