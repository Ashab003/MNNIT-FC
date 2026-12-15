import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { initials } from '../lib/labels'
import { Wordmark } from './Brand'

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/tournaments', label: 'Tournaments' },
  { to: '/players', label: 'Players' },
  { to: '/honours', label: 'Honours' },
]

/** Signed-in menu: one account can be both a player and an admin, so both doors are offered. */
function AccountMenu() {
  const { me, isAdmin, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  if (!me) return null
  return (
    <div className="account" ref={ref}>
      <button className="account__btn" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((o) => !o)}>
        <span className="avatar avatar--sm" aria-hidden>
          {initials(me.name)}
        </span>
        <span className="account__name">{me.name.split(' ')[0]}</span>
        <span className="account__caret" aria-hidden />
      </button>
      {open && (
        <div className="account__menu" role="menu">
          <div className="account__who">
            <strong>{me.name}</strong>
            <span className="mono">{me.registrationNumber}</span>
          </div>
          <Link role="menuitem" to="/me" onClick={() => setOpen(false)}>
            My player page
          </Link>
          {isAdmin && (
            <Link role="menuitem" to="/admin" onClick={() => setOpen(false)}>
              Admin console
            </Link>
          )}
          <button role="menuitem" onClick={() => logout()}>
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export function PublicLayout() {
  const { status, isAdmin } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="site">
      <header className={`site-header${menuOpen ? ' is-open' : ''}`}>
        <div className="site-header__inner">
          <Link to="/" className="site-header__brand" onClick={() => setMenuOpen(false)}>
            <Wordmark />
          </Link>

          <nav className="site-nav" aria-label="Main">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className="site-nav__link" onClick={() => setMenuOpen(false)}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="site-header__actions">
            {status === 'authenticated' ? (
              <AccountMenu />
            ) : status === 'anonymous' ? (
              <>
                <Link className="btn btn--ghost-light btn--sm" to="/login?as=player" state={{ from: location.pathname }}>
                  Player login
                </Link>
                <Link className="btn btn--signal btn--sm" to="/login?as=admin">
                  Admin login
                </Link>
              </>
            ) : null}
            <button
              className="site-header__burger"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span className="burger" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <main className="site-main" key={location.pathname}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <div>
            <Wordmark />
            <p className="site-footer__about">
              The football club of Motilal Nehru National Institute of Technology, Prayagraj.
            </p>
          </div>
          <nav className="site-footer__links" aria-label="Footer">
            <p className="site-footer__title">Club</p>
            <Link to="/tournaments">Tournaments</Link>
            <Link to="/players">Players</Link>
            <Link to="/honours">Honours</Link>
          </nav>
          <nav className="site-footer__links" aria-label="Members">
            <p className="site-footer__title">Members</p>
            {status === 'authenticated' ? (
              <>
                <Link to="/me">My player page</Link>
                {isAdmin && <Link to="/admin">Admin console</Link>}
              </>
            ) : (
              <>
                <Link to="/login?as=player">Player login</Link>
                <Link to="/register">Join the club</Link>
                <Link to="/login?as=admin">Admin login</Link>
              </>
            )}
          </nav>
        </div>
      </footer>
    </div>
  )
}
