// Shapes mirror the Spring Boot DTOs. Keep in sync with the backend.

export type Role = 'ROLE_ADMIN' | 'ROLE_PLAYER'

export type AcademicBranch =
  | 'COMPUTER_SCIENCE_AND_ENGINEERING'
  | 'ELECTRONICS_AND_COMMUNICATION_ENGINEERING'
  | 'ELECTRICAL_ENGINEERING'
  | 'MECHANICAL_ENGINEERING'
  | 'CIVIL_ENGINEERING'
  | 'CHEMICAL_ENGINEERING'
  | 'PRODUCTION_AND_INDUSTRIAL_ENGINEERING'
  | 'BIOTECHNOLOGY'
  | 'INFORMATION_TECHNOLOGY'
  | 'MCA'
  | 'MBA'

export type Position =
  | 'GK' | 'CB' | 'LB' | 'RB' | 'LWB' | 'RWB'
  | 'CDM' | 'CM' | 'CAM' | 'LM' | 'RM'
  | 'LW' | 'RW' | 'SS' | 'CF' | 'ST'

export type PreferredFoot = 'LEFT' | 'RIGHT' | 'BOTH'

export type SquadStatus = 'MNNIT_SQUAD' | 'TOURNAMENT_PLAYER' | 'ALUMNI' | 'GUEST'

/** GET /api/auth/me */
export interface Me {
  registrationNumber: string
  name: string
  email: string
  role: Role
  profileId: number | null
  /** The super admin can make and remove other admins. */
  superAdmin: boolean
}

/** GET /api/super-admin/members: an approved member as the super admin sees them. */
export interface Member {
  registrationNumber: string
  name: string
  email: string
  role: Role
  superAdmin: boolean
  academicBranch: AcademicBranch | null
  graduationYear: number | null
}

/** POST /api/auth/login */
export interface LoginPayload {
  emailOrRegistrationNumber: string
  password: string
}
export interface LoginResult {
  token: string
  message: string
}

/** POST /api/auth/register */
export interface RegisterPayload {
  registrationNumber: string
  name: string
  email: string
  password: string
  academicBranch: AcademicBranch
  phoneNumber: string
  dateOfBirth: string // yyyy-mm-dd
  position: Position
  preferredFoot: PreferredFoot
  jerseyNumber: number
  graduationYear: number
}

/** GET /api/player/me and GET /api/admin/player-stats/{regNo} */
export interface PlayerDashboard {
  name: string
  academicBranch: string
  squadStatus: string
  position: string
  jerseyNumber: number | null
  preferredFoot: string
  matchesPlayed: number
  goals: number
  assists: number
  yellowCards: number
  redCards: number
  trainingAttendancePercentage: number
}

/** GET /api/admin/pending-requests */
export interface PendingRequest {
  registrationNumber: string
  name: string
  email: string
  phoneNumber: string | null
  academicBranch: string
  graduationYear: number
  position: string | null
  preferredFoot: string | null
  jerseyNumber: number | null
  squadStatus: string | null
}

/** Approve / reject / register all answer with a single message. */
export interface MessageResult {
  message: string
}

// ---------- Public site (GET /api/public/**) ----------

export type TournamentStatus = 'UPCOMING' | 'ONGOING' | 'COMPLETED'
export type MatchStatus = 'SCHEDULED' | 'LIVE' | 'COMPLETED'
export type MatchStage = 'GROUP_STAGE' | 'KNOCKOUT'

export interface TeamRef {
  id: number
  name: string
}

export interface PlayerRef {
  id: number
  name: string
  position: string | null
  jerseyNumber: number | null
}

export interface TournamentSummary {
  id: number
  name: string
  status: string
  startDate: string | null
  endDate: string | null
  teamCount: number
  matchCount: number
  completedMatches: number
  champion: TeamRef | null
}

export interface MatchView {
  id: number
  tournamentId: number
  tournamentName: string
  home: TeamRef
  away: TeamRef
  homeScore: number | null
  awayScore: number | null
  status: MatchStatus
  matchDate: string | null
  stage: MatchStage | string
  groupId: number | null
  groupName: string | null
  knockoutRound: string | null
}

export interface StandingRow {
  team: TeamRef
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  goalDifference: number
  points: number
}

export interface GroupView {
  id: number
  name: string
  standings: StandingRow[]
}

export interface TeamView {
  id: number
  name: string
  groupId: number | null
  groupName: string | null
  players: PlayerRef[]
}

export interface AwardView {
  id: number
  awardName: string
  tournamentId: number
  tournamentName: string
  player: PlayerRef
}

export interface ScorerView {
  player: PlayerRef
  teamName: string | null
  appearances: number
  goals: number
  assists: number
}

export interface TournamentDetail {
  summary: TournamentSummary
  groups: GroupView[]
  teams: TeamView[]
  matches: MatchView[]
  awards: AwardView[]
  topScorers: ScorerView[]
}

export interface PlayerCard {
  id: number
  name: string
  position: string | null
  jerseyNumber: number | null
  preferredFoot: string | null
  squadStatus: string | null
  academicBranch: string | null
  graduationYear: number | null
  appearances: number
  goals: number
  assists: number
}

export interface PlayerTournament {
  tournamentId: number
  tournamentName: string
  status: string
  teamName: string
  champion: boolean
}

export interface PublicPlayerDetail {
  player: PlayerCard
  yellowCards: number
  redCards: number
  awards: AwardView[]
  tournaments: PlayerTournament[]
}

export interface HomeData {
  counts: { players: number; tournaments: number; matchesPlayed: number; goals: number }
  ongoing: TournamentSummary[]
  upcoming: TournamentSummary[]
  upcomingMatches: MatchView[]
  recentResults: MatchView[]
  champions: TournamentSummary[]
  recentAwards: AwardView[]
  topScorers: PlayerCard[]
}

// ---------- Admin tools ----------

export interface AdminPlayer {
  id: number
  registrationNumber: string
  name: string
  position: string | null
  jerseyNumber: number | null
  squadStatus: string | null
  hasAccount: boolean
  approved: boolean
}

export interface TournamentPayload {
  name: string
  status: TournamentStatus
  startDate: string | null
  endDate: string | null
  championTeamId: number | null
}

export interface MatchPayload {
  homeTeamId: number
  awayTeamId: number
  matchDate: string | null
  stage: MatchStage
  groupId: number | null
  knockoutRound: string | null
}

export interface PlayerStatLine {
  profileId: number
  goals: number
  assists: number
  yellowCards: number
  redCards: number
  minutesPlayed: number | null
}

export interface MatchResultPayload {
  homeScore: number | null
  awayScore: number | null
  status: MatchStatus
  stats: PlayerStatLine[]
}

export interface CreateProfilePayload {
  registrationNumber: string
  playerName: string
  position: Position
  preferredFoot: PreferredFoot
  jerseyNumber: number | null
  squadStatus: SquadStatus
}
