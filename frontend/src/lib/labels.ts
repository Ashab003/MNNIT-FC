import type { AcademicBranch, Position, PreferredFoot, SquadStatus } from './types'

export const POSITIONS: Record<Position, string> = {
  GK: 'Goalkeeper',
  CB: 'Centre-back',
  LB: 'Left-back',
  RB: 'Right-back',
  LWB: 'Left wing-back',
  RWB: 'Right wing-back',
  CDM: 'Defensive midfielder',
  CM: 'Central midfielder',
  CAM: 'Attacking midfielder',
  LM: 'Left midfielder',
  RM: 'Right midfielder',
  LW: 'Left winger',
  RW: 'Right winger',
  SS: 'Second striker',
  CF: 'Centre-forward',
  ST: 'Striker',
}

export const BRANCHES: Record<AcademicBranch, string> = {
  COMPUTER_SCIENCE_AND_ENGINEERING: 'Computer Science & Engineering',
  ELECTRONICS_AND_COMMUNICATION_ENGINEERING: 'Electronics & Communication Engineering',
  ELECTRICAL_ENGINEERING: 'Electrical Engineering',
  MECHANICAL_ENGINEERING: 'Mechanical Engineering',
  CIVIL_ENGINEERING: 'Civil Engineering',
  CHEMICAL_ENGINEERING: 'Chemical Engineering',
  PRODUCTION_AND_INDUSTRIAL_ENGINEERING: 'Production & Industrial Engineering',
  BIOTECHNOLOGY: 'Biotechnology',
  INFORMATION_TECHNOLOGY: 'Information Technology',
  MCA: 'MCA',
  MBA: 'MBA',
}

export const FEET: Record<PreferredFoot, string> = {
  LEFT: 'Left',
  RIGHT: 'Right',
  BOTH: 'Both',
}

export const SQUAD_STATUSES: Record<SquadStatus, string> = {
  MNNIT_SQUAD: 'Club squad',
  TOURNAMENT_PLAYER: 'Tournament player',
  ALUMNI: 'Alumni',
  GUEST: 'Guest',
}

/** Look up a label, falling back to the raw value (the backend sends "null" for missing enums). */
function lookup<T extends string>(table: Record<T, string>, value: string | null | undefined): string {
  if (!value || value === 'null') return '—'
  return (table as Record<string, string>)[value] ?? value
}

export const positionLabel = (v: string | null | undefined) => lookup(POSITIONS, v)
export const branchLabel = (v: string | null | undefined) => lookup(BRANCHES, v)
export const footLabel = (v: string | null | undefined) => lookup(FEET, v)
export const squadLabel = (v: string | null | undefined) => lookup(SQUAD_STATUSES, v)

export function isPosition(v: string | null | undefined): v is Position {
  return !!v && v in POSITIONS
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const first = parts[0][0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? '' : ''
  return (first + last).toUpperCase()
}

export const roleLabel = (role: string, superAdmin = false) => (role !== 'ROLE_ADMIN' ? 'Player' : superAdmin ? 'Super admin' : 'Admin')

export const TOURNAMENT_STATUSES: Record<string, string> = {
  ONGOING: 'Ongoing',
  ACTIVE: 'Ongoing',
  UPCOMING: 'Upcoming',
  COMPLETED: 'Completed',
}

export const tournamentStatusLabel = (v: string | null | undefined) => (v ? TOURNAMENT_STATUSES[v] ?? v : '—')

export const MATCH_STATUSES: Record<string, string> = {
  SCHEDULED: 'Scheduled',
  LIVE: 'Live',
  COMPLETED: 'Full time',
}

/** "Group A", "Semi-final", "Knockout". */
export function stageLabel(m: { stage: string; groupName: string | null; knockoutRound: string | null }) {
  if (m.stage === 'GROUP_STAGE') return m.groupName ?? 'Group stage'
  return m.knockoutRound ?? 'Knockout'
}

/** Coarse position line, for filters. */
export function positionLine(pos: string | null | undefined): 'GK' | 'DEF' | 'MID' | 'FWD' | null {
  if (!pos) return null
  if (pos === 'GK') return 'GK'
  if (['CB', 'LB', 'RB', 'LWB', 'RWB'].includes(pos)) return 'DEF'
  if (['CDM', 'CM', 'CAM', 'LM', 'RM'].includes(pos)) return 'MID'
  return 'FWD'
}

export const STATUS_OPTIONS = [
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'ONGOING', label: 'Ongoing' },
  { value: 'COMPLETED', label: 'Completed' },
]
