import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { adminApi, ApiError, publicApi } from '../../lib/api'
import { useAsync } from '../../lib/hooks'
import { STATUS_OPTIONS } from '../../lib/labels'
import type { TournamentPayload, TournamentStatus } from '../../lib/types'
import { EmptyState, TournamentCard } from '../../components/football'
import { useToast } from '../../components/Toast'
import { Alert, Modal, PageHeader, SelectField, Spinner, TextField } from '../../components/ui'


/** Tournament list for admins; each card opens the management screen. */
export function AdminTournaments() {
  const { data, error, loading } = useAsync(() => publicApi.tournaments(), [])
  const [creating, setCreating] = useState(false)
  // Only the super admin creates tournaments; other admins manage the ones that exist
  const { isSuperAdmin } = useAuth()

  return (
    <>
      <PageHeader eyebrow="Admin" title="Tournaments">
        {isSuperAdmin && (
          <button className="btn btn--primary btn--sm" onClick={() => setCreating(true)}>
            + New tournament
          </button>
        )}
      </PageHeader>
      <p className="page-lede">
        {isSuperAdmin
          ? 'Create a tournament, then add groups, teams and squads, fixtures, results and awards. Everything appears on the public site straight away.'
          : 'Open a tournament to manage its groups, teams and squads, fixtures, results and awards. Only the super admin can create or delete tournaments.'}
      </p>

      {error && <Alert title="Couldn't load tournaments">{error.message}</Alert>}
      {loading && <div className="skeleton skeleton--block" />}
      {data && data.length === 0 && (
        <EmptyState title="No tournaments yet">
          {isSuperAdmin ? (
            <button className="btn btn--primary" onClick={() => setCreating(true)}>Create the first one</button>
          ) : (
            'The super admin creates tournaments. They will appear here.'
          )}
        </EmptyState>
      )}
      {data && data.length > 0 && (
        <div className="card-grid card-grid--admin">
          {data.map((t) => <TournamentCard key={t.id} t={t} to={`/admin/tournaments/${t.id}`} />)}
        </div>
      )}

      <Modal open={creating} title="New tournament" onClose={() => setCreating(false)}>
        <CreateTournamentForm onCancel={() => setCreating(false)} />
      </Modal>
    </>
  )
}

function CreateTournamentForm({ onCancel }: { onCancel: () => void }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [name, setName] = useState('')
  const [status, setStatus] = useState<TournamentStatus>('UPCOMING')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Give the tournament a name.')
    setBusy(true)
    setError(null)
    const body: TournamentPayload = { name: name.trim(), status, startDate: start || null, endDate: end || null, championTeamId: null }
    try {
      const created = await adminApi.createTournament(body)
      toast.show('success', `${created.summary.name} created`, 'Add groups and teams next.')
      navigate(`/admin/tournaments/${created.summary.id}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      {error && <Alert>{error}</Alert>}
      <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Inter-Hostel Cup 2026" autoFocus />
      <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value as TournamentStatus)} options={STATUS_OPTIONS} />
      <div className="form-grid">
        <TextField label="Starts" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
        <TextField label="Ends" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
      </div>
      <div className="dialog__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn--primary" disabled={busy}>{busy ? <Spinner /> : 'Create tournament'}</button>
      </div>
    </form>
  )
}
