import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { adminApi, ApiError } from '../../lib/api'
import { useAsync } from '../../lib/hooks'
import { FEET, POSITIONS, positionLabel, SQUAD_STATUSES, squadLabel } from '../../lib/labels'
import type { AdminPlayer, Position, PreferredFoot, SquadStatus } from '../../lib/types'
import { useToast } from '../../components/Toast'
import { Alert, Modal, PageHeader, SelectField, TextField } from '../../components/ui'

/** Every player profile, with private details for admins, and adding profiles that have no login. */
export function AdminPlayers() {
  const { data, error, loading, reload } = useAsync(() => adminApi.players(), [])
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (data ?? []).filter((p) => !q || p.name.toLowerCase().includes(q) || p.registrationNumber.includes(q))
  }, [data, query])

  return (
    <>
      <PageHeader eyebrow="Admin" title="Players">
        <button className="btn btn--primary btn--sm" onClick={() => setAdding(true)}>+ Add player without account</button>
      </PageHeader>
      <p className="page-lede">
        Everyone with a player profile. Players who signed up have an account. Alumni and guests you add here don't need one; if they sign up later
        with the same registration number, their history is linked automatically.
      </p>

      <div className="toolbar">
        <div className="search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="6.5" />
            <path d="M20 20l-4.2-4.2" />
          </svg>
          <input className="search__input" type="search" placeholder="Search by name or registration number" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search players" />
        </div>
        {data && <span className="toolbar__count"><strong>{list.length}</strong> of {data.length}</span>}
      </div>

      {error && <Alert title="Couldn't load players">{error.message}</Alert>}
      {loading && <div className="skeleton skeleton--block" />}
      {data && (
        <div className="table-wrap panel panel--flush">
          <table className="data-table data-table--admin">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Reg. no.</th>
                <th>Position</th>
                <th>Squad</th>
                <th>Account</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p: AdminPlayer) => (
                <tr key={p.id}>
                  <td className="mono muted">{p.jerseyNumber ?? '—'}</td>
                  <td>
                    {/* Account holders open the private dashboard; others the public record */}
                    <Link className="table-link" to={p.hasAccount ? `/admin/players/${encodeURIComponent(p.registrationNumber)}` : `/players/${p.id}`}>
                      {p.name}
                    </Link>
                  </td>
                  <td className="mono">{p.registrationNumber}</td>
                  <td>{positionLabel(p.position)}</td>
                  <td>{squadLabel(p.squadStatus)}</td>
                  <td>
                    {!p.hasAccount ? <span className="muted">No login</span> : p.approved ? 'Active' : <Link to="/admin/approvals" className="pending-link">Pending approval</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={adding} title="Add player without account" onClose={() => setAdding(false)}>
        <CreateProfileForm
          onCancel={() => setAdding(false)}
          onCreated={() => {
            setAdding(false)
            reload()
          }}
        />
      </Modal>
    </>
  )
}

function CreateProfileForm({ onCancel, onCreated }: { onCancel: () => void; onCreated: () => void }) {
  const toast = useToast()
  const [form, setForm] = useState({ registrationNumber: '', playerName: '', position: '' as Position | '', preferredFoot: 'RIGHT' as PreferredFoot, jerseyNumber: '', squadStatus: 'ALUMNI' as SquadStatus })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!form.playerName.trim() || !form.registrationNumber.trim() || !form.position) return setError('Name, registration number and position are required.')
    const jersey = form.jerseyNumber === '' ? null : Number(form.jerseyNumber)
    if (jersey !== null && (!Number.isInteger(jersey) || jersey < 1 || jersey > 99)) return setError('Shirt number must be 1–99.')
    setBusy(true)
    setError(null)
    try {
      const created = await adminApi.createProfile({
        registrationNumber: form.registrationNumber.trim(),
        playerName: form.playerName.trim(),
        position: form.position as Position,
        preferredFoot: form.preferredFoot,
        jerseyNumber: jersey,
        squadStatus: form.squadStatus,
      })
      toast.show('success', `${created.name} added`)
      onCreated()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      {error && <Alert>{error}</Alert>}
      <TextField label="Full name" value={form.playerName} onChange={(e) => set({ playerName: e.target.value })} autoFocus />
      <div className="form-grid">
        <TextField label="Registration number" value={form.registrationNumber} onChange={(e) => set({ registrationNumber: e.target.value })} className="mono-input" />
        <TextField label="Shirt number" type="number" min={1} max={99} value={form.jerseyNumber} onChange={(e) => set({ jerseyNumber: e.target.value })} />
        <SelectField label="Position" value={form.position} placeholder="Choose position" onChange={(e) => set({ position: e.target.value as Position })} options={Object.entries(POSITIONS).map(([value, label]) => ({ value, label: `${label} (${value})` }))} />
        <SelectField label="Foot" value={form.preferredFoot} onChange={(e) => set({ preferredFoot: e.target.value as PreferredFoot })} options={Object.entries(FEET).map(([value, label]) => ({ value, label }))} />
      </div>
      <SelectField label="Squad" value={form.squadStatus} onChange={(e) => set({ squadStatus: e.target.value as SquadStatus })} options={Object.entries(SQUAD_STATUSES).map(([value, label]) => ({ value, label }))} />
      <div className="dialog__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn--primary" disabled={busy}>Add player</button>
      </div>
    </form>
  )
}
