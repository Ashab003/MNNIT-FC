import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { adminApi, ApiError, publicApi } from '../../lib/api'
import { fmtKickoff, fmtRange, toInputDateTime } from '../../lib/format'
import { useAsync } from '../../lib/hooks'
import { stageLabel, STATUS_OPTIONS } from '../../lib/labels'
import type {
  AdminPlayer,
  MatchStage,
  MatchStatus,
  MatchView,
  PlayerStatLine,
  TeamView,
  TournamentDetail,
  TournamentStatus,
} from '../../lib/types'
import { StatusPill } from '../../components/football'
import { useToast } from '../../components/Toast'
import { Alert, ConfirmDialog, Modal, PageHeader, Segmented, SelectField, Spinner, TextField } from '../../components/ui'


type Tab = 'details' | 'teams' | 'fixtures' | 'awards'
const TABS: { key: Tab; label: string }[] = [
  { key: 'details', label: 'Details' },
  { key: 'teams', label: 'Groups & teams' },
  { key: 'fixtures', label: 'Fixtures & results' },
  { key: 'awards', label: 'Awards' },
]

const AWARD_SUGGESTIONS = ['Golden Boot', 'Golden Glove', 'Player of the Tournament', 'Best Young Player', 'Fair Play Award', 'Best Defender']

/** Shared write helper: runs an admin call, swaps in the refreshed tournament, reports the outcome. */
function useMutation(setDetail: (d: TournamentDetail) => void) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  async function run(call: () => Promise<TournamentDetail>, success?: string) {
    setBusy(true)
    try {
      setDetail(await call())
      if (success) toast.show('success', success)
      return true
    } catch (err) {
      toast.show('error', "That didn't work", err instanceof ApiError ? err.message : undefined)
      return false
    } finally {
      setBusy(false)
    }
  }
  return { busy, run }
}

type Mutate = ReturnType<typeof useMutation>

export function AdminTournament() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const tab = (TABS.find((t) => t.key === params.get('tab'))?.key ?? 'details') as Tab

  const loaded = useAsync(() => publicApi.tournament(id), [id])
  const players = useAsync(() => adminApi.players(), [])
  // Each admin write returns the refreshed tournament; it replaces what was loaded.
  const [updated, setDetail] = useState<TournamentDetail | null>(null)
  const detail = updated && String(updated.summary.id) === id ? updated : loaded.data
  const mutation = useMutation(setDetail)
  const { isSuperAdmin } = useAuth()

  if (loaded.error) return <Alert title="Couldn't load this tournament">{loaded.error.message}</Alert>
  if (!detail) return <div className="skeleton skeleton--hero" />

  const t = detail.summary
  return (
    <>
      <PageHeader eyebrow="Admin · Tournaments" title={t.name}>
        <Link className="btn btn--ghost btn--sm" to={`/tournaments/${t.id}`} target="_blank">
          View public page ↗
        </Link>
      </PageHeader>
      <div className="admin-summary">
        <StatusPill status={t.status} />
        <span>{fmtRange(t.startDate, t.endDate)}</span>
        <span>{detail.groups.length} groups</span>
        <span>{detail.teams.length} teams</span>
        <span>{t.completedMatches}/{t.matchCount} matches played</span>
        {mutation.busy && <Spinner label="Saving" />}
      </div>

      <nav className="tabs tabs--admin" aria-label="Manage">
        {TABS.map((x) => (
          <button
            key={x.key}
            className={`tabs__tab${tab === x.key ? ' is-active' : ''}`}
            aria-current={tab === x.key ? 'page' : undefined}
            onClick={() => setParams(x.key === 'details' ? {} : { tab: x.key }, { replace: true })}
          >
            {x.label}
          </button>
        ))}
      </nav>

      <div className="admin-tab" key={tab}>
        {tab === 'details' && (
          <div className="admin-stack">
            <DetailsTab d={detail} m={mutation} />
            {isSuperAdmin && <DeleteTournament d={detail} />}
          </div>
        )}
        {tab === 'teams' && <TeamsTab d={detail} m={mutation} players={players.data ?? []} />}
        {tab === 'fixtures' && <FixturesTab d={detail} m={mutation} />}
        {tab === 'awards' && <AwardsTab d={detail} m={mutation} players={players.data ?? []} />}
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------
// Delete (super admin only)

function DeleteTournament({ d }: { d: TournamentDetail }) {
  const t = d.summary
  const toast = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const matches = typed.trim() === t.name.trim()

  async function remove(e: FormEvent) {
    e.preventDefault()
    if (!matches) return
    setBusy(true)
    setError(null)
    try {
      await adminApi.deleteTournament(t.id)
      toast.show('success', `${t.name} deleted`)
      navigate('/admin/tournaments', { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
      setBusy(false)
    }
  }

  function close() {
    setOpen(false)
    setTyped('')
    setError(null)
  }

  return (
    <section className="panel panel--danger">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">Delete tournament</h2>
          <p className="panel__hint">
            Removes this tournament for good, with its {d.teams.length} teams and squads, {t.matchCount} fixtures and results, and {d.awards.length} awards.
            Players keep their profiles.
          </p>
        </div>
        <button className="btn btn--danger btn--sm" onClick={() => setOpen(true)}>Delete…</button>
      </div>

      <Modal open={open} title={`Delete ${t.name}?`} onClose={close}>
        <form className="form" onSubmit={remove} noValidate>
          <Alert title="This can't be undone">
            Teams, squads, fixtures, results, player stats and awards from this tournament are deleted with it.
          </Alert>
          <TextField label={`Type ${t.name} to confirm`} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          {error && <Alert title="Couldn't delete">{error}</Alert>}
          <div className="dialog__actions">
            <button type="button" className="btn btn--ghost" onClick={close}>Cancel</button>
            <button className="btn btn--danger" disabled={!matches || busy}>{busy ? 'Deleting…' : 'Delete tournament'}</button>
          </div>
        </form>
      </Modal>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Details

function DetailsTab({ d, m }: { d: TournamentDetail; m: Mutate }) {
  const t = d.summary
  const [name, setName] = useState(t.name)
  const [status, setStatus] = useState<TournamentStatus>((t.status === 'ACTIVE' ? 'ONGOING' : t.status) as TournamentStatus)
  const [start, setStart] = useState(toInputDateTime(t.startDate))
  const [end, setEnd] = useState(toInputDateTime(t.endDate))
  const [champion, setChampion] = useState(t.champion ? String(t.champion.id) : '')

  function save(e: FormEvent) {
    e.preventDefault()
    m.run(
      () => adminApi.updateTournament(t.id, {
        name: name.trim(),
        status,
        startDate: start || null,
        endDate: end || null,
        championTeamId: champion ? Number(champion) : null,
      }),
      'Tournament saved',
    )
  }

  return (
    <form className="panel form" onSubmit={save} noValidate>
      <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="form-grid">
        <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value as TournamentStatus)} options={STATUS_OPTIONS} hint="Ongoing tournaments are featured on the home page." />
        <SelectField
          label="Champion"
          value={champion}
          onChange={(e) => setChampion(e.target.value)}
          options={[{ value: '', label: 'Not decided' }, ...d.teams.map((team) => ({ value: String(team.id), label: team.name }))]}
          hint={d.teams.length ? 'Shown on the honours page once the tournament is completed.' : 'Add teams first.'}
        />
        <TextField label="Starts" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
        <TextField label="Ends" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
      </div>
      <div className="form__actions form__actions--end">
        <button className="btn btn--primary" disabled={m.busy || !name.trim()}>Save details</button>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Groups & teams

function TeamsTab({ d, m, players }: { d: TournamentDetail; m: Mutate; players: AdminPlayer[] }) {
  const tid = d.summary.id
  const [groupName, setGroupName] = useState('')
  const [teamName, setTeamName] = useState('')
  const [teamGroup, setTeamGroup] = useState('')
  const [confirmTeam, setConfirmTeam] = useState<TeamView | null>(null)

  // A player can be on one team per tournament
  const taken = useMemo(() => new Set(d.teams.flatMap((t) => t.players.map((p) => p.id))), [d.teams])
  const available = players.filter((p) => !taken.has(p.id) && p.approved)
  const groupOptions = [{ value: '', label: 'No group' }, ...d.groups.map((g) => ({ value: String(g.id), label: g.name }))]

  return (
    <div className="admin-stack">
      <section className="panel">
        <h3 className="panel__title">Groups</h3>
        <p className="panel__hint">Optional. Use groups for a league stage; group tables are calculated from results automatically.</p>
        <div className="chip-row">
          {d.groups.map((g) => (
            <span key={g.id} className="chip chip--static">
              {g.name}
              <button className="chip__x" aria-label={`Delete ${g.name}`} onClick={() => m.run(() => adminApi.deleteGroup(g.id), `${g.name} deleted`)}>×</button>
            </span>
          ))}
          {d.groups.length === 0 && <span className="muted small">No groups.</span>}
        </div>
        <form
          className="inline-form"
          onSubmit={async (e) => {
            e.preventDefault()
            if (groupName.trim() && (await m.run(() => adminApi.createGroup(tid, groupName.trim()), `${groupName.trim()} added`))) setGroupName('')
          }}
        >
          <input className="input" placeholder={`Group ${String.fromCharCode(65 + d.groups.length)}`} value={groupName} onChange={(e) => setGroupName(e.target.value)} aria-label="New group name" />
          <button className="btn btn--ghost" disabled={m.busy || !groupName.trim()}>Add group</button>
        </form>
      </section>

      <section className="panel">
        <h3 className="panel__title">Teams</h3>
        <form
          className="inline-form"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!teamName.trim()) return
            if (await m.run(() => adminApi.createTeam(tid, teamName.trim(), teamGroup ? Number(teamGroup) : null), `${teamName.trim()} added`)) setTeamName('')
          }}
        >
          <input className="input" placeholder="Team name" value={teamName} onChange={(e) => setTeamName(e.target.value)} aria-label="New team name" />
          {d.groups.length > 0 && (
            <div className="select select--inline">
              <select value={teamGroup} onChange={(e) => setTeamGroup(e.target.value)} aria-label="Group for new team">
                {groupOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          )}
          <button className="btn btn--primary" disabled={m.busy || !teamName.trim()}>Add team</button>
        </form>

        <div className="admin-teams">
          {d.teams.map((team) => (
            <div key={team.id} className="admin-team">
              <div className="admin-team__head">
                <strong>{team.name}</strong>
                {d.groups.length > 0 && (
                  <div className="select select--inline select--sm">
                    <select
                      value={team.groupId ?? ''}
                      onChange={(e) => m.run(() => adminApi.setTeamGroup(team.id, e.target.value ? Number(e.target.value) : null))}
                      aria-label={`Group for ${team.name}`}
                    >
                      {groupOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                )}
                <button className="btn btn--quiet-dark btn--sm" onClick={() => setConfirmTeam(team)}>Delete</button>
              </div>
              <ul className="admin-roster">
                {team.players.map((p) => (
                  <li key={p.id}>
                    <span className="mono muted">{p.jerseyNumber ?? '—'}</span>
                    <span>{p.name}</span>
                    <button className="chip__x" aria-label={`Remove ${p.name}`} onClick={() => m.run(() => adminApi.removeFromRoster(team.id, p.id))}>×</button>
                  </li>
                ))}
                {team.players.length === 0 && <li className="muted small admin-roster__empty">No players yet.</li>}
              </ul>
              <PlayerPicker
                players={available}
                placeholder="Add player…"
                onPick={(pid) => m.run(() => adminApi.addToRoster(team.id, pid))}
                disabled={m.busy}
              />
            </div>
          ))}
          {d.teams.length === 0 && <p className="muted small">No teams yet. Add the first one above.</p>}
        </div>
      </section>

      <ConfirmDialog
        open={!!confirmTeam}
        title={`Delete ${confirmTeam?.name}?`}
        confirmLabel="Delete team"
        tone="danger"
        busy={m.busy}
        onCancel={() => setConfirmTeam(null)}
        onConfirm={async () => {
          if (confirmTeam && (await m.run(() => adminApi.deleteTeam(confirmTeam.id), 'Team deleted'))) setConfirmTeam(null)
        }}
      >
        <p>The team and its squad list are removed. Teams that already have fixtures can't be deleted.</p>
      </ConfirmDialog>
    </div>
  )
}

/** A filterable select of players, by name or registration number. */
function PlayerPicker({ players, onPick, placeholder, disabled }: { players: AdminPlayer[]; onPick: (id: number) => void; placeholder: string; disabled?: boolean }) {
  const [value, setValue] = useState('')
  return (
    <div className="select select--sm">
      <select
        value={value}
        disabled={disabled || players.length === 0}
        onChange={(e) => {
          const pid = Number(e.target.value)
          setValue('')
          if (pid) onPick(pid)
        }}
        aria-label={placeholder}
      >
        <option value="">{players.length ? placeholder : 'No available players'}</option>
        {players.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {p.registrationNumber}{p.jerseyNumber != null ? ` · #${p.jerseyNumber}` : ''}
          </option>
        ))}
      </select>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Fixtures & results

function FixturesTab({ d, m }: { d: TournamentDetail; m: Mutate }) {
  const [adding, setAdding] = useState(false)
  const [resultFor, setResultFor] = useState<MatchView | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<MatchView | null>(null)

  return (
    <div className="admin-stack">
      <section className="panel">
        <div className="panel__head">
          <h3 className="panel__title">Fixtures</h3>
          <button className="btn btn--primary btn--sm" onClick={() => setAdding(true)} disabled={d.teams.length < 2}>
            + Add fixture
          </button>
        </div>
        {d.teams.length < 2 && <p className="panel__hint">Add at least two teams first.</p>}
        {d.matches.length === 0 ? (
          <p className="muted small">No fixtures yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table data-table--admin">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Stage</th>
                  <th>Match</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {d.matches.map((x) => (
                  <tr key={x.id}>
                    <td className="nowrap muted">{fmtKickoff(x.matchDate)}</td>
                    <td className="nowrap">{stageLabel(x)}</td>
                    <td>
                      <strong>{x.home.name}</strong>
                      <span className="score-cell">
                        {x.homeScore != null && x.awayScore != null && x.status !== 'SCHEDULED' ? ` ${x.homeScore} – ${x.awayScore} ` : ' vs '}
                      </span>
                      <strong>{x.away.name}</strong>
                    </td>
                    <td><StatusPill status={x.status} kind="match" /></td>
                    <td className="nowrap row-actions">
                      <button className="btn btn--ghost btn--sm" onClick={() => setResultFor(x)}>
                        {x.status === 'SCHEDULED' ? 'Enter result' : 'Edit result'}
                      </button>
                      <button className="btn btn--quiet-dark btn--sm" onClick={() => setConfirmDelete(x)} aria-label="Delete fixture">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal open={adding} title="Add fixture" onClose={() => setAdding(false)}>
        <FixtureForm d={d} m={m} onDone={() => setAdding(false)} />
      </Modal>

      <Modal open={!!resultFor} title={resultFor ? `${resultFor.home.name} vs ${resultFor.away.name}` : ''} onClose={() => setResultFor(null)} wide>
        {resultFor && <ResultForm d={d} m={m} match={resultFor} onDone={() => setResultFor(null)} />}
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete this fixture?"
        confirmLabel="Delete fixture"
        tone="danger"
        busy={m.busy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete && (await m.run(() => adminApi.deleteMatch(confirmDelete.id), 'Fixture deleted'))) setConfirmDelete(null)
        }}
      >
        <p>The fixture, its score and all player stats from it are removed. Tables and top scorers update.</p>
      </ConfirmDialog>
    </div>
  )
}

function FixtureForm({ d, m, onDone }: { d: TournamentDetail; m: Mutate; onDone: () => void }) {
  const [stage, setStage] = useState<MatchStage>(d.groups.length ? 'GROUP_STAGE' : 'KNOCKOUT')
  const [groupId, setGroupId] = useState(d.groups[0] ? String(d.groups[0].id) : '')
  const [round, setRound] = useState('')
  const [home, setHome] = useState('')
  const [away, setAway] = useState('')
  const [when, setWhen] = useState('')
  const [error, setError] = useState<string | null>(null)

  // In the group stage only teams from the chosen group can meet
  const teams = stage === 'GROUP_STAGE' ? d.teams.filter((t) => String(t.groupId) === groupId) : d.teams
  const teamOptions = [{ value: '', label: 'Choose team' }, ...teams.map((t) => ({ value: String(t.id), label: t.name }))]

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!home || !away) return setError('Pick both teams.')
    if (home === away) return setError("A team can't play itself.")
    setError(null)
    const ok = await m.run(
      () => adminApi.createMatch(d.summary.id, {
        homeTeamId: Number(home),
        awayTeamId: Number(away),
        matchDate: when || null,
        stage,
        groupId: stage === 'GROUP_STAGE' ? Number(groupId) : null,
        knockoutRound: stage === 'KNOCKOUT' ? round.trim() || null : null,
      }),
      'Fixture added',
    )
    if (ok) onDone()
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      {error && <Alert>{error}</Alert>}
      <Segmented
        label="Stage"
        value={stage}
        onChange={(v) => { setStage(v); setHome(''); setAway('') }}
        options={[
          ...(d.groups.length ? [{ value: 'GROUP_STAGE' as MatchStage, label: 'Group stage' }] : []),
          { value: 'KNOCKOUT' as MatchStage, label: 'Knockout' },
        ]}
      />
      {stage === 'GROUP_STAGE' ? (
        <SelectField label="Group" value={groupId} onChange={(e) => { setGroupId(e.target.value); setHome(''); setAway('') }} options={d.groups.map((g) => ({ value: String(g.id), label: g.name }))} />
      ) : (
        <>
          <TextField label="Round" value={round} onChange={(e) => setRound(e.target.value)} placeholder="Quarter-final, Semi-final, Final…" list="rounds" />
          <datalist id="rounds">
            {['Round of 16', 'Quarter-final', 'Semi-final', 'Third place', 'Final'].map((r) => <option key={r} value={r} />)}
          </datalist>
        </>
      )}
      <div className="form-grid">
        <SelectField label="Home" value={home} onChange={(e) => setHome(e.target.value)} options={teamOptions} />
        <SelectField label="Away" value={away} onChange={(e) => setAway(e.target.value)} options={teamOptions} />
      </div>
      <TextField label="Kick-off" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} hint="Leave empty if not fixed yet." />
      <div className="dialog__actions">
        <button type="button" className="btn btn--ghost" onClick={onDone}>Cancel</button>
        <button className="btn btn--primary" disabled={m.busy}>Add fixture</button>
      </div>
    </form>
  )
}

interface Line {
  played: boolean
  goals: number
  assists: number
  yellowCards: number
  redCards: number
  minutesPlayed: string
}

const emptyLine = (): Line => ({ played: false, goals: 0, assists: 0, yellowCards: 0, redCards: 0, minutesPlayed: '' })

function ResultForm({ d, m, match, onDone }: { d: TournamentDetail; m: Mutate; match: MatchView; onDone: () => void }) {
  const homeTeam = d.teams.find((t) => t.id === match.home.id)
  const awayTeam = d.teams.find((t) => t.id === match.away.id)
  const [status, setStatus] = useState<MatchStatus>(match.status === 'SCHEDULED' ? 'COMPLETED' : match.status)
  const [homeScore, setHomeScore] = useState(match.homeScore != null ? String(match.homeScore) : '')
  const [awayScore, setAwayScore] = useState(match.awayScore != null ? String(match.awayScore) : '')
  const [lines, setLines] = useState<Record<number, Line>>({})
  const [loadingStats, setLoadingStats] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load stat lines saved earlier
  useEffect(() => {
    adminApi
      .matchStats(match.id)
      .then((saved: PlayerStatLine[]) => {
        const next: Record<number, Line> = {}
        for (const s of saved) {
          next[s.profileId] = { played: true, goals: s.goals, assists: s.assists, yellowCards: s.yellowCards, redCards: s.redCards, minutesPlayed: s.minutesPlayed != null ? String(s.minutesPlayed) : '' }
        }
        setLines(next)
      })
      .catch(() => setError("Couldn't load saved player stats."))
      .finally(() => setLoadingStats(false))
  }, [match.id])

  const line = (pid: number) => lines[pid] ?? emptyLine()
  const update = (pid: number, patch: Partial<Line>) =>
    setLines((all) => {
      const merged = { ...line(pid), ...patch }
      // Entering any number marks the player as having played
      if (patch.played === undefined && (merged.goals || merged.assists || merged.yellowCards || merged.redCards || merged.minutesPlayed)) merged.played = true
      return { ...all, [pid]: merged }
    })

  const teamGoals = (team?: TeamView) => (team?.players ?? []).reduce((sum, p) => sum + (line(p.id).played ? line(p.id).goals : 0), 0)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (status !== 'SCHEDULED' && (homeScore === '' || awayScore === '')) return setError('Enter both scores.')
    setError(null)
    const stats: PlayerStatLine[] = Object.entries(lines)
      .filter(([, l]) => l.played)
      .map(([pid, l]) => ({
        profileId: Number(pid),
        goals: l.goals,
        assists: l.assists,
        yellowCards: l.yellowCards,
        redCards: l.redCards,
        minutesPlayed: l.minutesPlayed === '' ? null : Number(l.minutesPlayed),
      }))
    const ok = await m.run(
      () => adminApi.saveResult(match.id, {
        status,
        homeScore: status === 'SCHEDULED' ? null : Number(homeScore),
        awayScore: status === 'SCHEDULED' ? null : Number(awayScore),
        stats,
      }),
      'Result saved',
    )
    if (ok) onDone()
  }

  const num = (v: string) => Math.max(0, Math.floor(Number(v) || 0))

  const squad = (team: TeamView | undefined, label: string, score: string) => (
    <div className="squad-stats">
      <div className="squad-stats__head">
        <strong>{label}</strong>
        {team && team.players.length > 0 && score !== '' && teamGoals(team) !== Number(score) && (
          <span className="squad-stats__warn">Player goals add up to {teamGoals(team)} (score says {score}). Own goals? Fine to save.</span>
        )}
      </div>
      {!team || team.players.length === 0 ? (
        <p className="muted small">No squad listed for this team. Add players under Groups & teams to record their stats.</p>
      ) : (
        <div className="table-wrap">
          <table className="stat-entry">
            <thead>
              <tr>
                <th>Played</th>
                <th>Player</th>
                <th title="Goals">G</th>
                <th title="Assists">A</th>
                <th title="Yellow cards">YC</th>
                <th title="Red card">RC</th>
                <th title="Minutes played">Min</th>
              </tr>
            </thead>
            <tbody>
              {team.players.map((p) => {
                const l = line(p.id)
                return (
                  <tr key={p.id} className={l.played ? 'is-played' : undefined}>
                    <td><input type="checkbox" checked={l.played} onChange={(e) => update(p.id, { played: e.target.checked })} aria-label={`${p.name} played`} /></td>
                    <td className="stat-entry__name">{p.name}</td>
                    <td><input className="num" type="number" min={0} value={l.goals} onChange={(e) => update(p.id, { goals: num(e.target.value) })} aria-label={`${p.name} goals`} /></td>
                    <td><input className="num" type="number" min={0} value={l.assists} onChange={(e) => update(p.id, { assists: num(e.target.value) })} aria-label={`${p.name} assists`} /></td>
                    <td><input className="num" type="number" min={0} max={2} value={l.yellowCards} onChange={(e) => update(p.id, { yellowCards: Math.min(2, num(e.target.value)) })} aria-label={`${p.name} yellow cards`} /></td>
                    <td><input type="checkbox" checked={l.redCards > 0} onChange={(e) => update(p.id, { redCards: e.target.checked ? 1 : 0 })} aria-label={`${p.name} red card`} /></td>
                    <td><input className="num num--wide" type="number" min={0} max={200} value={l.minutesPlayed} placeholder="—" onChange={(e) => update(p.id, { minutesPlayed: e.target.value === '' ? '' : String(num(e.target.value)) })} aria-label={`${p.name} minutes`} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )

  return (
    <form className="form" onSubmit={submit} noValidate>
      {error && <Alert>{error}</Alert>}
      <p className="muted small">{stageLabel(match)} · {fmtKickoff(match.matchDate)}</p>
      <Segmented
        label="Status"
        value={status}
        onChange={setStatus}
        options={[
          { value: 'SCHEDULED' as MatchStatus, label: 'Not played' },
          { value: 'LIVE' as MatchStatus, label: 'Live' },
          { value: 'COMPLETED' as MatchStatus, label: 'Full time' },
        ]}
      />
      {status !== 'SCHEDULED' && (
        <div className="scoreline">
          <label>
            <span>{match.home.name}</span>
            <input className="input scoreline__input" type="number" min={0} value={homeScore} onChange={(e) => setHomeScore(e.target.value === '' ? '' : String(num(e.target.value)))} />
          </label>
          <span className="scoreline__dash">–</span>
          <label>
            <span>{match.away.name}</span>
            <input className="input scoreline__input" type="number" min={0} value={awayScore} onChange={(e) => setAwayScore(e.target.value === '' ? '' : String(num(e.target.value)))} />
          </label>
        </div>
      )}
      {loadingStats ? (
        <div className="skeleton skeleton--row" />
      ) : (
        <div className="squads">
          {squad(homeTeam, match.home.name, homeScore)}
          {squad(awayTeam, match.away.name, awayScore)}
        </div>
      )}
      <div className="dialog__actions">
        <button type="button" className="btn btn--ghost" onClick={onDone}>Cancel</button>
        <button className="btn btn--primary" disabled={m.busy || loadingStats}>Save result</button>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Awards

function AwardsTab({ d, m, players }: { d: TournamentDetail; m: Mutate; players: AdminPlayer[] }) {
  const [awardName, setAwardName] = useState('')
  const [playerId, setPlayerId] = useState('')

  // Players from this tournament's squads first, then everyone else
  const inTournament = new Set(d.teams.flatMap((t) => t.players.map((p) => p.id)))
  const sorted = [...players].sort((a, b) => Number(inTournament.has(b.id)) - Number(inTournament.has(a.id)))

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!awardName.trim() || !playerId) return
    if (await m.run(() => adminApi.addAward(d.summary.id, awardName.trim(), Number(playerId)), `${awardName.trim()} awarded`)) {
      setAwardName('')
      setPlayerId('')
    }
  }

  return (
    <div className="admin-stack">
      <section className="panel">
        <h3 className="panel__title">Give an award</h3>
        <form className="inline-form inline-form--wrap" onSubmit={submit}>
          <input className="input" placeholder="Award, e.g. Golden Boot" list="award-names" value={awardName} onChange={(e) => setAwardName(e.target.value)} aria-label="Award name" />
          <datalist id="award-names">{AWARD_SUGGESTIONS.map((a) => <option key={a} value={a} />)}</datalist>
          <div className="select">
            <select value={playerId} onChange={(e) => setPlayerId(e.target.value)} aria-label="Player">
              <option value="">Choose player</option>
              {sorted.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.registrationNumber}{inTournament.has(p.id) ? '' : ' (not in a squad)'}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn--primary" disabled={m.busy || !awardName.trim() || !playerId}>Add award</button>
        </form>
      </section>

      <section className="panel">
        <h3 className="panel__title">Awards given</h3>
        {d.awards.length === 0 ? (
          <p className="muted small">None yet.</p>
        ) : (
          <ul className="admin-awards">
            {d.awards.map((a) => (
              <li key={a.id}>
                <strong>{a.awardName}</strong>
                <span>{a.player.name}</span>
                <button className="btn btn--quiet-dark btn--sm" onClick={() => m.run(() => adminApi.deleteAward(a.id), 'Award removed')}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
