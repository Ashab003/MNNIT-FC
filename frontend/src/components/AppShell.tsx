import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useOutletContext } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { api } from '../lib/api'
import { initials, roleLabel } from '../lib/labels'
import { Wordmark } from './Brand'

export interface ShellContext {
  /** Pending sign-ups, for admins. null until loaded or for players. */
  pendingCount: number | null
  refreshPending: () => void
}

// eslint-disable-next-line react-refresh/only-export-components
export function useShell() {
  return useOutletContext<ShellContext>()
}

interface NavItem {
  to: string
  label: string
  icon: 'person' | 'inbox' | 'search' | 'trophy' | 'globe' | 'shield'
  badge?: number | null
}

function Icon({ name }: { name: NavItem['icon'] }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  switch (name) {
    case 'person':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
        </svg>
      )
    case 'inbox':
      return (
        <svg {...common}>
          <path d="M3 13l3-8h12l3 8v6H3z" />
          <path d="M3 13h5l1.5 3h5L16 13h5" />
        </svg>
      )
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="6.5" />
          <path d="M20 20l-4.2-4.2" />
        </svg>
      )
    case 'trophy':
      return (
        <svg {...common}>
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
          <path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8" />
        </svg>
      )
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      )
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
        </svg>
      )
  }
}

export function AppShell() {
  const { me, isAdmin, isSuperAdmin, logout } = useAuth()
  const [pendingCount, setPendingCount] = useState<number | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  const refreshPending = useCallback(() => {
    if (!isAdmin) return
    api
      .pendingRequests()
      .then((list) => setPendingCount(list.length))
      .catch(() => setPendingCount(null))
  }, [isAdmin])

  useEffect(() => {
    refreshPending()
  }, [refreshPending])


  if (!me) return null

  // Admin console. Add future sections (practice, attendance, ...) here.
  const sections: { title: string; items: NavItem[] }[] = [
    {
      title: 'Manage',
      items: [
        { to: '/admin/approvals', label: 'Approvals', icon: 'inbox', badge: pendingCount },
        { to: '/admin/tournaments', label: 'Tournaments', icon: 'trophy' },
        { to: '/admin/players', label: 'Players', icon: 'search' },
        // Only the super admin chooses who the admins are
        ...(isSuperAdmin ? [{ to: '/admin/admins', label: 'Admins', icon: 'shield' } satisfies NavItem] : []),
      ],
    },
    {
      // An admin is also a player: one click to their own page or the public site
      title: 'Switch view',
      items: [
        { to: '/me', label: 'My player page', icon: 'person' },
        { to: '/', label: 'Public site', icon: 'globe' },
      ],
    },
  ]

  return (
    <div className={`shell${menuOpen ? ' shell--menu-open' : ''}`}>
      <header className="topbar">
        <Wordmark compact />
        <button
          className="topbar__menu"
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
          <span className="burger" aria-hidden />
        </button>
      </header>

      <aside className="sidebar" id="sidebar">
        <div className="sidebar__brand">
          <Wordmark />
          <span className="sidebar__badge">{isSuperAdmin ? 'Super admin' : 'Admin console'}</span>
        </div>

        <nav className="sidebar__nav" aria-label="Main">
          {sections.map((section) => (
            <div key={section.title} className="nav-group">
              <p className="nav-group__title">{section.title}</p>
              {section.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-link" onClick={() => setMenuOpen(false)}>
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                  {item.badge ? <span className="nav-link__badge">{item.badge}</span> : null}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar__user">
          <span className="avatar" aria-hidden>
            {initials(me.name)}
          </span>
          <div className="sidebar__who">
            <strong>{me.name}</strong>
            <span>
              {roleLabel(me.role, me.superAdmin)} · <span className="mono">{me.registrationNumber}</span>
            </span>
          </div>
          <button className="btn btn--quiet btn--sm" onClick={() => logout()}>
            Sign out
          </button>
        </div>
      </aside>

      <div className="scrim" onClick={() => setMenuOpen(false)} aria-hidden />

      <main className="main" id="main">
        <div className="main__inner" key={location.pathname}>
          <Outlet context={{ pendingCount, refreshPending } satisfies ShellContext} />
        </div>
      </main>
    </div>
  )
}
