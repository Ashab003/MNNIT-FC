import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, ApiError, onUnauthorized, tokenStore } from '../lib/api'
import type { Me } from '../lib/types'

type Status = 'loading' | 'anonymous' | 'authenticated'

/** Which door the user came in by. An admin can use either; a player only the first. */
export type LoginMode = 'player' | 'admin'

interface AuthState {
  status: Status
  me: Me | null
  isAdmin: boolean
  /** Admin who can also make and remove other admins. */
  isSuperAdmin: boolean
  /** Shown once on the sign-in screen, e.g. after a session expires. */
  notice: string | null
  clearNotice: () => void
  login: (identifier: string, password: string, mode: LoginMode) => Promise<Me>
  logout: (notice?: string) => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(() => (tokenStore.get() ? 'loading' : 'anonymous'))
  const [me, setMe] = useState<Me | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const logout = useCallback((message?: string) => {
    tokenStore.clear()
    setMe(null)
    setStatus('anonymous')
    setNotice(message ?? null)
  }, [])

  // Any authenticated request that comes back 401/403 ends the session.
  useEffect(() => {
    onUnauthorized(() => logout('Your session has ended. Please sign in again.'))
    return () => onUnauthorized(null)
  }, [logout])

  // Restore the session from a stored token.
  useEffect(() => {
    if (!tokenStore.get()) return
    let cancelled = false
    api
      .me()
      .then((user) => {
        if (cancelled) return
        setMe(user)
        setStatus('authenticated')
      })
      .catch(() => {
        if (!cancelled) logout()
      })
    return () => {
      cancelled = true
    }
  }, [logout])

  const login = useCallback(async (identifier: string, password: string, mode: LoginMode) => {
    const result = await api.login({ emailOrRegistrationNumber: identifier.trim(), password })
    tokenStore.set(result.token)
    try {
      const user = await api.me()
      // Admin login is only for admins. The backend enforces this on every /api/admin call too.
      if (mode === 'admin' && user.role !== 'ROLE_ADMIN') {
        throw new ApiError(403, 'Not an admin', "This account doesn't have admin access. Sign in as a player instead.")
      }
      setMe(user)
      setStatus('authenticated')
      setNotice(null)
      return user
    } catch (err) {
      tokenStore.clear()
      throw err
    }
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      status,
      me,
      isAdmin: me?.role === 'ROLE_ADMIN',
      isSuperAdmin: me?.role === 'ROLE_ADMIN' && me.superAdmin === true,
      notice,
      clearNotice: () => setNotice(null),
      login,
      logout,
    }),
    [status, me, notice, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** Where a signed-in user lands: the admin console for admin login, otherwise their player page. */
// eslint-disable-next-line react-refresh/only-export-components
export function homePath(me: Me | null, mode: LoginMode = 'player') {
  return mode === 'admin' && me?.role === 'ROLE_ADMIN' ? '/admin' : '/me'
}

/** Where to land after signing in: players go back where they were headed; admin login opens the console. */
export function afterLoginPath(me: Me | null, mode: LoginMode, from?: string) {
  const back = mode === 'player' && from && !from.startsWith('/login') && !from.startsWith('/admin')
  return back ? from : homePath(me, mode)
}
