import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Wordmark } from '../components/Brand'
import { PitchLines } from '../components/Pitch'

/**
 * Split screen for sign-in and registration: club panel on the left, form on the right.
 * Admin mode switches the panel to the ink "officials" variant so the two doors feel distinct.
 */
export function AuthLayout({ children, wide = false, mode = 'player' }: { children: ReactNode; wide?: boolean; mode?: 'player' | 'admin' }) {
  return (
    <div className={`auth auth--${mode}`}>
      <aside className="auth__panel">
        <PitchLines animated className="auth__pitch" />
        <div className="auth__panel-top">
          <Link to="/" aria-label="MNNIT FC home">
            <Wordmark />
          </Link>
        </div>
        <div className="auth__panel-copy">
          {mode === 'admin' ? (
            <>
              <p className="auth__kicker">Admin console</p>
              <h1 className="auth__headline">
                Run the club.
                <br />
                <em>Keep the record.</em>
              </h1>
            </>
          ) : (
            <>
              <p className="auth__kicker">Players · Matches · Training</p>
              <h1 className="auth__headline">
                Every player.
                <br />
                Every match.
                <br />
                <em>On record.</em>
              </h1>
            </>
          )}
        </div>
        <p className="auth__panel-foot">Motilal Nehru National Institute of Technology, Prayagraj</p>
      </aside>
      <main className={`auth__main${wide ? ' auth__main--wide' : ''}`}>
        <div className="auth__mobile-brand">
          <Link to="/" aria-label="MNNIT FC home">
            <Wordmark />
          </Link>
        </div>
        {children}
      </main>
    </div>
  )
}
