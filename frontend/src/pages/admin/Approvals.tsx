import { useMemo, useState } from 'react'
import { api, ApiError } from '../../lib/api'
import { useAsync } from '../../lib/hooks'
import { branchLabel, footLabel, positionLabel, squadLabel } from '../../lib/labels'
import type { PendingRequest } from '../../lib/types'
import { useShell } from '../../components/AppShell'
import { useToast } from '../../components/Toast'
import { Alert, ConfirmDialog, PageHeader, Spinner } from '../../components/ui'

type Busy = { regNo: string; action: 'approve' | 'reject' } | null

export function Approvals() {
  const { data, error, loading, reload } = useAsync(() => api.pendingRequests(), [])
  const { refreshPending } = useShell()
  const toast = useToast()

  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState<Busy>(null)
  const [leaving, setLeaving] = useState<Set<string>>(new Set())
  const [removed, setRemoved] = useState<Set<string>>(new Set())
  const [confirmReject, setConfirmReject] = useState<PendingRequest | null>(null)

  const requests = useMemo(() => {
    const list = (data ?? []).filter((r) => !removed.has(r.registrationNumber))
    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter((r) =>
      [r.name, r.registrationNumber, r.email, branchLabel(r.academicBranch)].some((v) => v?.toLowerCase().includes(q)),
    )
  }, [data, removed, query])

  const total = (data ?? []).filter((r) => !removed.has(r.registrationNumber)).length

  async function decide(request: PendingRequest, action: 'approve' | 'reject') {
    const regNo = request.registrationNumber
    setBusy({ regNo, action })
    try {
      const result = action === 'approve' ? await api.approve(regNo) : await api.reject(regNo)
      setConfirmReject(null)
      // Let the row animate out, then drop it.
      setLeaving((s) => new Set(s).add(regNo))
      window.setTimeout(() => {
        setRemoved((s) => new Set(s).add(regNo))
        refreshPending()
      }, 320)
      toast.show(
        'success',
        action === 'approve' ? `${request.name} approved` : `${request.name} rejected`,
        action === 'approve' ? 'They can sign in now.' : result.message,
      )
    } catch (err) {
      toast.show('error', action === 'approve' ? "Couldn't approve" : "Couldn't reject", err instanceof ApiError ? err.message : undefined)
    } finally {
      setBusy(null)
    }
  }

  function refresh() {
    setRemoved(new Set())
    setLeaving(new Set())
    reload()
    refreshPending()
  }

  return (
    <>
      <PageHeader eyebrow="Admin" title="Approvals">
        <button className="btn btn--ghost btn--sm" onClick={refresh} disabled={loading}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
          </svg>
          Refresh
        </button>
      </PageHeader>

      <p className="page-lede">
        People who signed up and are waiting for a decision. Approving lets them sign in. Rejecting deletes their account.
      </p>

      {error && !loading && (
        <Alert title="Couldn't load requests">
          {error.message}{' '}
          <button className="link-btn" onClick={reload}>
            Try again
          </button>
        </Alert>
      )}

      {loading && (
        <div className="queue">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton skeleton--row" />
          ))}
        </div>
      )}

      {data && !loading && total === 0 && (
        <div className="empty rise">
          <div className="empty__art" aria-hidden>
            <svg viewBox="0 0 120 80">
              <rect x="4" y="4" width="112" height="72" rx="2" />
              <line x1="60" y1="4" x2="60" y2="76" />
              <circle cx="60" cy="40" r="12" />
            </svg>
          </div>
          <h2>All clear</h2>
          <p>No one is waiting for approval. New sign-ups will show up here.</p>
        </div>
      )}

      {data && !loading && total > 0 && (
        <>
          <div className="toolbar">
            <div className="search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <circle cx="11" cy="11" r="6.5" />
                <path d="M20 20l-4.2-4.2" />
              </svg>
              <input
                className="search__input"
                type="search"
                placeholder="Filter by name, reg. no., email or branch"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Filter requests"
              />
            </div>
            <span className="toolbar__count">
              <strong>{total}</strong> waiting
            </span>
          </div>

          {requests.length === 0 ? (
            <p className="empty-note">Nothing matches “{query}”.</p>
          ) : (
            <ul className="queue">
              {requests.map((r, i) => {
                const isBusy = busy?.regNo === r.registrationNumber
                const isAlumni = r.squadStatus === 'ALUMNI'
                return (
                  <li
                    key={r.registrationNumber}
                    className={`request rise${leaving.has(r.registrationNumber) ? ' is-leaving' : ''}`}
                    style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                  >
                    <div className="request__shirt" aria-label={r.jerseyNumber != null ? `Shirt ${r.jerseyNumber}` : 'No shirt number'}>
                      {r.jerseyNumber ?? '—'}
                    </div>

                    <div className="request__who">
                      <div className="request__name-row">
                        <h3 className="request__name">{r.name}</h3>
                        {isAlumni && <span className="tag tag--alumni">{squadLabel(r.squadStatus)} record</span>}
                      </div>
                      <p className="request__id mono">{r.registrationNumber}</p>
                    </div>

                    <dl className="request__facts">
                      <div>
                        <dt>Plays</dt>
                        <dd>
                          {positionLabel(r.position)}
                          <span className="muted"> · {footLabel(r.preferredFoot)} foot</span>
                        </dd>
                      </div>
                      <div>
                        <dt>Branch</dt>
                        <dd>
                          {branchLabel(r.academicBranch)}
                          <span className="muted"> · {r.graduationYear}</span>
                        </dd>
                      </div>
                      <div>
                        <dt>Contact</dt>
                        <dd className="request__contact">
                          <a href={`mailto:${r.email}`}>{r.email}</a>
                          {r.phoneNumber && <a href={`tel:${r.phoneNumber}`}>{r.phoneNumber}</a>}
                        </dd>
                      </div>
                    </dl>

                    <div className="request__actions">
                      <button
                        className="btn btn--ghost btn--danger-text"
                        onClick={() => setConfirmReject(r)}
                        disabled={!!busy}
                      >
                        Reject
                      </button>
                      <button className="btn btn--go" onClick={() => decide(r, 'approve')} disabled={!!busy}>
                        {isBusy && busy?.action === 'approve' ? <Spinner label="Approving" /> : 'Approve'}
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!confirmReject}
        title={`Reject ${confirmReject?.name ?? ''}?`}
        confirmLabel="Reject and delete"
        tone="danger"
        busy={busy?.action === 'reject'}
        onCancel={() => setConfirmReject(null)}
        onConfirm={() => confirmReject && decide(confirmReject, 'reject')}
      >
        <p>
          This deletes the account for <span className="mono">{confirmReject?.registrationNumber}</span>. They'd have to sign up
          again to request access.
        </p>
        {confirmReject?.squadStatus === 'ALUMNI' && (
          <Alert tone="error" title="Linked to an alumni record">
            This sign-up was matched to an existing alumni profile. Rejecting it also removes that profile.
          </Alert>
        )}
      </ConfirmDialog>
    </>
  )
}
