import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { afterLoginPath, useAuth, type LoginMode } from '../auth/AuthContext'
import { ApiError } from '../lib/api'
import { Alert, PasswordField, Spinner, TextField } from '../components/ui'
import { AuthLayout } from './AuthLayout'

const COPY: Record<LoginMode, { eyebrow: string; title: string; lede: string; button: string }> = {
  player: {
    eyebrow: 'Players',
    title: 'Player login',
    lede: 'See your appearances, goals, training attendance and tournaments.',
    button: 'Sign in as player',
  },
  admin: {
    eyebrow: 'Club officials',
    title: 'Admin login',
    lede: 'Approve members and run tournaments: teams, fixtures, results and awards.',
    button: 'Sign in to admin console',
  },
}

export function Login() {
  const { login, notice, clearNotice } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const mode: LoginMode = params.get('as') === 'admin' ? 'admin' : 'player'
  const from = (location.state as { from?: string } | null)?.from

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<{ title: string; message: string; tone: 'error' | 'info' } | null>(null)
  const [busy, setBusy] = useState(false)

  function switchMode(next: LoginMode) {
    setError(null)
    setParams(next === 'admin' ? { as: 'admin' } : { as: 'player' }, { replace: true })
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!identifier.trim() || password.length < 8) {
      setError({ tone: 'error', title: 'Check your details', message: 'Enter your email or registration number, and a password of at least 8 characters.' })
      return
    }
    setBusy(true)
    setError(null)
    clearNotice()
    try {
      const me = await login(identifier, password, mode)
      navigate(afterLoginPath(me, mode, from), { replace: true })
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null
      if (apiErr?.title === 'Pending Approval') {
        setError({ tone: 'info', title: 'Awaiting approval', message: apiErr.message })
      } else if (apiErr?.title === 'Not an admin') {
        setError({ tone: 'error', title: 'Not an admin account', message: apiErr.message })
      } else {
        setError({ tone: 'error', title: "Couldn't sign you in", message: apiErr?.message ?? 'Something went wrong. Try again.' })
      }
    } finally {
      setBusy(false)
    }
  }

  const copy = COPY[mode]

  return (
    <AuthLayout mode={mode}>
      <div className="auth-card rise" key={mode}>
        <div className="mode-switch" role="tablist" aria-label="Sign in as">
          <button role="tab" aria-selected={mode === 'player'} className={mode === 'player' ? 'is-on' : ''} onClick={() => switchMode('player')}>
            Player
          </button>
          <button role="tab" aria-selected={mode === 'admin'} className={mode === 'admin' ? 'is-on' : ''} onClick={() => switchMode('admin')}>
            Admin
          </button>
        </div>

        <header className="auth-card__head">
          <p className="eyebrow">{copy.eyebrow}</p>
          <h2 className="auth-card__title">{copy.title}</h2>
          <p className="auth-card__lede">{copy.lede}</p>
        </header>

        {notice && <Alert tone="info">{notice}</Alert>}
        {error && (
          <Alert tone={error.tone} title={error.title}>
            {error.message}
            {error.title === 'Not an admin account' && (
              <>
                {' '}
                <button className="link-btn" onClick={() => switchMode('player')}>Use player login</button>
              </>
            )}
          </Alert>
        )}

        <form className="form" onSubmit={onSubmit} noValidate>
          <TextField
            label="Email or registration number"
            name="username"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoFocus
          />
          <PasswordField
            label="Password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className={`btn btn--block btn--lg ${mode === 'admin' ? 'btn--signal' : 'btn--primary'}`} type="submit" disabled={busy}>
            {busy ? <Spinner label="Signing in" /> : copy.button}
          </button>
        </form>

        {mode === 'player' ? (
          <p className="auth-card__switch">
            Not a member yet? <Link to="/register">Request to join</Link>
          </p>
        ) : (
          <p className="auth-card__switch">
            Admins are also players: sign in here for the console, or use player login for your own page.
          </p>
        )}
        <p className="auth-card__switch">
          <Link to="/">← Back to the club site</Link>
        </p>
      </div>
    </AuthLayout>
  )
}
