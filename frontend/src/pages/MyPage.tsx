import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { api, publicApi } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { PlayerReport, PlayerReportSkeleton } from '../components/PlayerReport'
import { Alert } from '../components/ui'
import { PlayerProfileView } from './site/Players'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

/** A signed-in player's own page: private dashboard (training etc.) plus their public record. */
export function MyPage() {
  const { me, isAdmin } = useAuth()
  const dashboard = useAsync(() => api.myDashboard(), [])
  const record = useAsync(
    () => (me?.profileId ? publicApi.player(me.profileId) : Promise.resolve(null)),
    [me?.profileId],
  )

  return (
    <div className="container container--narrow">
      <header className="page-intro page-intro--row">
        <div>
          <p className="eyebrow">{greeting()}, {me?.name.split(' ')[0]}</p>
          <h1 className="page-intro__title">My player page</h1>
        </div>
        <div className="page-intro__actions">
          {me?.profileId && (
            <Link className="btn btn--ghost btn--sm" to={`/players/${me.profileId}`}>View public profile</Link>
          )}
          {isAdmin && (
            <Link className="btn btn--primary btn--sm" to="/admin">Switch to admin console</Link>
          )}
        </div>
      </header>

      {dashboard.loading && <PlayerReportSkeleton />}
      {dashboard.error && (
        <Alert title="Couldn't load your page">
          {dashboard.error.message}{' '}
          <button className="link-btn" onClick={dashboard.reload}>Try again</button>
        </Alert>
      )}
      {dashboard.data && <PlayerReport data={dashboard.data} regNo={me?.registrationNumber} />}

      {record.data && (
        <div className="my-record">
          <PlayerProfileView d={record.data} embedded />
        </div>
      )}
    </div>
  )
}
