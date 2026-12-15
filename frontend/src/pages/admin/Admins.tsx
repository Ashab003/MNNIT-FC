import { useMemo, useState } from 'react'
import { ApiError, superAdminApi } from '../../lib/api'
import { useAsync } from '../../lib/hooks'
import { branchLabel, roleLabel } from '../../lib/labels'
import type { Member, Role } from '../../lib/types'
import { useToast } from '../../components/Toast'
import { Alert, ConfirmDialog, PageHeader } from '../../components/ui'

type Filter = 'all' | 'admins' | 'players'

/** Super admin only: choose who runs the club. Changes apply on the member's next request. */
export function Admins() {
  const toast = useToast()
  const { data, error, loading } = useAsync(() => superAdminApi.members(), [])
  // Rows changed on this visit, layered over what was loaded
  const [changed, setChanged] = useState<Record<string, Member>>({})
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [pending, setPending] = useState<{ member: Member; role: Role } | null>(null)
  const [busy, setBusy] = useState(false)

  const members = useMemo(() => (data ?? []).map((m) => changed[m.registrationNumber] ?? m), [data, changed])
  const adminCount = members.filter((m) => m.role === 'ROLE_ADMIN').length

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return members.filter((m) => {
      if (filter === 'admins' && m.role !== 'ROLE_ADMIN') return false
      if (filter === 'players' && m.role === 'ROLE_ADMIN') return false
      return !q || m.name.toLowerCase().includes(q) || m.registrationNumber.includes(q) || m.email.toLowerCase().includes(q)
    })
  }, [members, query, filter])

  async function confirm() {
    if (!pending) return
    setBusy(true)
    try {
      const updated = await superAdminApi.changeRole(pending.member.registrationNumber, pending.role)
      setChanged((c) => ({ ...c, [updated.registrationNumber]: updated }))
      toast.show(
        'success',
        updated.role === 'ROLE_ADMIN' ? `${updated.name} is now an admin` : `${updated.name} is a player again`,
        'They see the change the next time their page loads.',
      )
      setPending(null)
    } catch (err) {
      toast.show('error', "Couldn't change the role", err instanceof ApiError ? err.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  const promoting = pending?.role === 'ROLE_ADMIN'

  return (
    <>
      <PageHeader eyebrow="Super admin" title="Admins" />
      <p className="page-lede">
        Choose who can run the club. Admins approve sign-ups and manage tournaments, results and players. Only you, as super admin, can make or
        remove admins, and the super admin account can't be changed.
      </p>

      <div className="toolbar">
        <div className="search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="6.5" />
            <path d="M20 20l-4.2-4.2" />
          </svg>
          <input className="search__input" type="search" placeholder="Search by name, registration number or email" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search members" />
        </div>
        <div className="chips" role="group" aria-label="Show">
          {(
            [
              ['all', 'Everyone'],
              ['admins', `Admins (${adminCount})`],
              ['players', 'Players'],
            ] as const
          ).map(([value, label]) => (
            <button key={value} className={`chip${filter === value ? ' is-on' : ''}`} aria-pressed={filter === value} onClick={() => setFilter(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && <Alert title="Couldn't load members">{error.message}</Alert>}
      {loading && <div className="skeleton skeleton--block" />}
      {data && (
        <div className="table-wrap panel panel--flush">
          <table className="data-table data-table--admin">
            <thead>
              <tr>
                <th>Name</th>
                <th className="hide-sm">Reg. no.</th>
                <th className="hide-sm">Branch</th>
                <th className="hide-sm">Role</th>
                <th className="row-actions"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted">No members match.</td>
                </tr>
              )}
              {list.map((m) => (
                <tr key={m.registrationNumber}>
                  <td>
                    <span className="strong">{m.name}</span>
                    <span className="muted small member-email">{m.email}</span>
                    {/* Phones: reg. no. and role sit under the name instead of in their own columns */}
                    <span className="show-sm member-meta">
                      <span className="muted small mono">{m.registrationNumber}</span> <RoleTag member={m} />
                    </span>
                  </td>
                  <td className="mono hide-sm">{m.registrationNumber}</td>
                  <td className="small hide-sm">{branchLabel(m.academicBranch)}</td>
                  <td className="hide-sm">
                    <RoleTag member={m} />
                  </td>
                  <td className="row-actions nowrap">
                    {m.superAdmin ? (
                      <span className="muted small">Protected</span>
                    ) : m.role === 'ROLE_ADMIN' ? (
                      <button className="btn btn--quiet-dark btn--sm" onClick={() => setPending({ member: m, role: 'ROLE_PLAYER' })}>
                        Remove admin
                      </button>
                    ) : (
                      <button className="btn btn--ghost btn--sm" onClick={() => setPending({ member: m, role: 'ROLE_ADMIN' })}>
                        Make admin
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={promoting ? `Make ${pending?.member.name} an admin?` : `Remove ${pending?.member.name} as admin?`}
        confirmLabel={promoting ? 'Make admin' : 'Remove admin'}
        tone={promoting ? 'primary' : 'danger'}
        busy={busy}
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      >
        {promoting
          ? 'They will be able to approve sign-ups and manage tournaments, results and players. They can still use their player page.'
          : 'They lose access to the admin console and keep their player page and record.'}
      </ConfirmDialog>
    </>
  )
}

function RoleTag({ member: m }: { member: Member }) {
  const tone = m.superAdmin ? 'super' : m.role === 'ROLE_ADMIN' ? 'admin' : 'player'
  return <span className={`role-tag role-tag--${tone}`}>{roleLabel(m.role, m.superAdmin)}</span>
}
