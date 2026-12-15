import type { ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useOutletContext, useSearchParams } from 'react-router-dom'
import { afterLoginPath, AuthProvider, useAuth } from './auth/AuthContext'
import { AppShell } from './components/AppShell'
import { Mark } from './components/Brand'
import { PublicLayout } from './components/PublicLayout'
import { ToastProvider } from './components/Toast'
import { Spinner } from './components/ui'
import { Login } from './pages/Login'
import { MyPage } from './pages/MyPage'
import { Register } from './pages/Register'
import { AdminPlayers } from './pages/admin/AdminPlayers'
import { AdminTournament } from './pages/admin/AdminTournament'
import { AdminTournaments } from './pages/admin/AdminTournaments'
import { Admins } from './pages/admin/Admins'
import { Approvals } from './pages/admin/Approvals'
import { PlayerDetail } from './pages/admin/PlayerLookup'
import { Home } from './pages/site/Home'
import { Honours } from './pages/site/Honours'
import { PlayerPage, Players } from './pages/site/Players'
import { TournamentPage, Tournaments } from './pages/site/Tournaments'

function Splash() {
  return (
    <div className="splash" aria-busy="true">
      <Mark size={40} />
      <Spinner label="Loading" />
    </div>
  )
}

/** Signed-in users only; remembers where they were headed. Admin pages send people to admin login. */
function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Splash />
  if (status === 'anonymous') {
    return <Navigate to={admin ? '/login?as=admin' : '/login?as=player'} replace state={{ from: location.pathname }} />
  }
  return <>{children}</>
}

/** Admin console: admins only. A signed-in player who isn't an admin goes to their own page. */
function RequireAdmin() {
  const { isAdmin } = useAuth()
  // Pass the shell's outlet context (pending count) through to admin pages.
  const shellContext = useOutletContext()
  return isAdmin ? <Outlet context={shellContext} /> : <Navigate to="/me" replace />
}

/** Admin management: the super admin only. Other admins go back to the console. */
function RequireSuperAdmin({ children }: { children: ReactNode }) {
  const { isSuperAdmin } = useAuth()
  return isSuperAdmin ? <>{children}</> : <Navigate to="/admin" replace />
}

/**
 * Sign-in and registration: signed-in users are sent on. Uses the same rule as the login form,
 * so an admin on admin login reaches the console and a player returns where they were headed.
 */
function GuestOnly({ children }: { children: ReactNode }) {
  const { status, me } = useAuth()
  const [params] = useSearchParams()
  const location = useLocation()
  if (status === 'loading') return <Splash />
  if (status === 'authenticated') {
    const mode = params.get('as') === 'admin' ? 'admin' : 'player'
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={afterLoginPath(me, mode, from)} replace />
  }
  return <>{children}</>
}

function NotFound() {
  return (
    <div className="not-found">
      <p className="not-found__code">404</p>
      <h1>Off the pitch</h1>
      <p>This page doesn't exist.</p>
      <Link className="btn btn--primary" to="/">Back to the club</Link>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public site, open to everyone */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/tournaments" element={<Tournaments />} />
              <Route path="/tournaments/:id" element={<TournamentPage />} />
              <Route path="/players" element={<Players />} />
              <Route path="/players/:id" element={<PlayerPage />} />
              <Route path="/honours" element={<Honours />} />
              {/* Player view: any signed-in member, admins included */}
              <Route path="/me" element={<RequireAuth><MyPage /></RequireAuth>} />
            </Route>

            <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />

            {/* Admin console */}
            <Route element={<RequireAuth admin><AppShell /></RequireAuth>}>
              <Route path="/admin" element={<RequireAdmin />}>
                <Route index element={<Navigate to="approvals" replace />} />
                <Route path="approvals" element={<Approvals />} />
                <Route path="tournaments" element={<AdminTournaments />} />
                <Route path="tournaments/:id" element={<AdminTournament />} />
                <Route path="players" element={<AdminPlayers />} />
                <Route path="players/:regNo" element={<PlayerDetail />} />
                <Route path="admins" element={<RequireSuperAdmin><Admins /></RequireSuperAdmin>} />
              </Route>
            </Route>

            {/* Old address of the player page */}
            <Route path="/profile" element={<Navigate to="/me" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
