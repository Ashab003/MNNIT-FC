import type {
  AdminPlayer,
  AwardView,
  CreateProfilePayload,
  HomeData,
  MatchPayload,
  MatchResultPayload,
  PlayerCard,
  PlayerStatLine,
  PublicPlayerDetail,
  TournamentDetail,
  TournamentPayload,
  TournamentSummary,
  LoginPayload,
  LoginResult,
  Me,
  Member,
  MessageResult,
  PendingRequest,
  PlayerDashboard,
  RegisterPayload,
  Role,
} from './types'

/** Base URL for the backend. Empty means same origin (the Vite dev proxy handles /api). */
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

const TOKEN_KEY = 'mnnitfc.token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

/** Error carrying the backend's ErrorResponseDTO ({ status, error, message }). */
export class ApiError extends Error {
  status: number
  title: string

  constructor(status: number, title: string, message: string) {
    super(message)
    this.status = status
    this.title = title
  }
}

let unauthorizedHandler: (() => void) | null = null

/** Called when an authenticated request is refused: the token expired or was revoked. */
export function onUnauthorized(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

const FALLBACK_MESSAGES: Record<number, string> = {
  401: 'You need to sign in again.',
  403: "You don't have access to this.",
  404: 'Not found.',
  500: 'The server ran into a problem. Try again in a moment.',
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  /** Attach the stored token. Turned off for login and register. */
  auth?: boolean
}

async function request<T>(path: string, { method = 'GET', body, auth = true }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const token = auth ? tokenStore.get() : null
  if (token) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Offline', "Can't reach the server. Check your connection, or that the backend is running.")
  }

  const text = await res.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    if (token && (res.status === 401 || res.status === 403)) unauthorizedHandler?.()
    const payload = (data ?? {}) as { error?: string; message?: string }
    throw new ApiError(
      res.status,
      payload.error ?? 'Error',
      payload.message ?? FALLBACK_MESSAGES[res.status] ?? `Request failed (${res.status}).`,
    )
  }

  return data as T
}

const enc = encodeURIComponent

export const api = {
  login: (payload: LoginPayload) =>
    request<LoginResult>('/api/auth/login', { method: 'POST', body: payload, auth: false }),

  register: (payload: RegisterPayload) =>
    request<MessageResult>('/api/auth/register', { method: 'POST', body: payload, auth: false }),

  me: () => request<Me>('/api/auth/me'),

  myDashboard: () => request<PlayerDashboard>('/api/player/me'),

  pendingRequests: () => request<PendingRequest[]>('/api/admin/pending-requests'),

  approve: (regNo: string) =>
    request<MessageResult>(`/api/admin/approve-request/${enc(regNo)}`, { method: 'PUT' }),

  reject: (regNo: string) =>
    request<MessageResult>(`/api/admin/reject-request/${enc(regNo)}`, { method: 'PUT' }),

  playerStats: (regNo: string) =>
    request<PlayerDashboard>(`/api/admin/player-stats/${enc(regNo)}`),
}

/** Public site: no token is sent, so an expired session never breaks these pages. */
export const publicApi = {
  home: () => request<HomeData>('/api/public/home', { auth: false }),
  tournaments: () => request<TournamentSummary[]>('/api/public/tournaments', { auth: false }),
  tournament: (id: number | string) => request<TournamentDetail>(`/api/public/tournaments/${enc(String(id))}`, { auth: false }),
  players: () => request<PlayerCard[]>('/api/public/players', { auth: false }),
  player: (id: number | string) => request<PublicPlayerDetail>(`/api/public/players/${enc(String(id))}`, { auth: false }),
  awards: () => request<AwardView[]>('/api/public/awards', { auth: false }),
}

/** Super admin only: who is an admin. */
export const superAdminApi = {
  members: () => request<Member[]>('/api/super-admin/members'),
  changeRole: (regNo: string, role: Role) =>
    request<Member>(`/api/super-admin/members/${enc(regNo)}/role`, { method: 'PUT', body: { role } }),
}

/** Admin tournament tools. Every write returns the refreshed tournament. */
export const adminApi = {
  players: () => request<AdminPlayer[]>('/api/admin/players'),
  createProfile: (body: CreateProfilePayload) => request<AdminPlayer>('/api/admin/players', { method: 'POST', body }),

  createTournament: (body: TournamentPayload) => request<TournamentDetail>('/api/admin/tournaments', { method: 'POST', body }),
  /** Super admin only: removes the tournament and everything in it. */
  deleteTournament: (id: number) => request<MessageResult>(`/api/admin/tournaments/${id}`, { method: 'DELETE' }),
  updateTournament: (id: number, body: TournamentPayload) =>
    request<TournamentDetail>(`/api/admin/tournaments/${id}`, { method: 'PUT', body }),

  createGroup: (tournamentId: number, name: string) =>
    request<TournamentDetail>(`/api/admin/tournaments/${tournamentId}/groups`, { method: 'POST', body: { name } }),
  deleteGroup: (groupId: number) => request<TournamentDetail>(`/api/admin/groups/${groupId}`, { method: 'DELETE' }),

  createTeam: (tournamentId: number, name: string, groupId: number | null) =>
    request<TournamentDetail>(`/api/admin/tournaments/${tournamentId}/teams`, { method: 'POST', body: { name, groupId } }),
  setTeamGroup: (teamId: number, groupId: number | null) =>
    request<TournamentDetail>(`/api/admin/teams/${teamId}/group`, { method: 'PUT', body: { groupId } }),
  deleteTeam: (teamId: number) => request<TournamentDetail>(`/api/admin/teams/${teamId}`, { method: 'DELETE' }),
  addToRoster: (teamId: number, profileId: number) =>
    request<TournamentDetail>(`/api/admin/teams/${teamId}/players`, { method: 'POST', body: { profileId } }),
  removeFromRoster: (teamId: number, profileId: number) =>
    request<TournamentDetail>(`/api/admin/teams/${teamId}/players/${profileId}`, { method: 'DELETE' }),

  createMatch: (tournamentId: number, body: MatchPayload) =>
    request<TournamentDetail>(`/api/admin/tournaments/${tournamentId}/matches`, { method: 'POST', body }),
  deleteMatch: (matchId: number) => request<TournamentDetail>(`/api/admin/matches/${matchId}`, { method: 'DELETE' }),
  matchStats: (matchId: number) => request<PlayerStatLine[]>(`/api/admin/matches/${matchId}/stats`),
  saveResult: (matchId: number, body: MatchResultPayload) =>
    request<TournamentDetail>(`/api/admin/matches/${matchId}/result`, { method: 'PUT', body }),

  addAward: (tournamentId: number, awardName: string, profileId: number) =>
    request<TournamentDetail>(`/api/admin/tournaments/${tournamentId}/awards`, { method: 'POST', body: { awardName, profileId } }),
  deleteAward: (awardId: number) => request<TournamentDetail>(`/api/admin/awards/${awardId}`, { method: 'DELETE' }),
}
