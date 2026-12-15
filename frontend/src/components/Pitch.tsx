import type { Position } from '../lib/types'
import { POSITIONS } from '../lib/labels'

/** Margin around the touchlines, in metres. */
const M = 3

/**
 * Pitch markings in real proportions (68 × 105 m), attacking upwards.
 * Used as line art on the auth screens and as the base for position pickers.
 */
export function PitchLines({ className, animated = false }: { className?: string; animated?: boolean }) {
  return (
    <svg
      className={`pitch-lines${animated ? ' pitch-lines--draw' : ''}${className ? ` ${className}` : ''}`}
      viewBox={`${-M} ${-M} ${68 + 2 * M} ${105 + 2 * M}`}
      fill="none"
      aria-hidden
    >
      <rect x="0" y="0" width="68" height="105" />
      <line x1="0" y1="52.5" x2="68" y2="52.5" />
      <circle cx="34" cy="52.5" r="9.15" />
      <circle cx="34" cy="52.5" r="0.5" className="spot" />
      {/* top end */}
      <rect x="13.84" y="0" width="40.32" height="16.5" />
      <rect x="24.84" y="0" width="18.32" height="5.5" />
      <circle cx="34" cy="11" r="0.5" className="spot" />
      <path d="M26.7 16.5 A9.15 9.15 0 0 0 41.3 16.5" />
      {/* bottom end */}
      <rect x="13.84" y="88.5" width="40.32" height="16.5" />
      <rect x="24.84" y="99.5" width="18.32" height="5.5" />
      <circle cx="34" cy="94" r="0.5" className="spot" />
      <path d="M26.7 88.5 A9.15 9.15 0 0 1 41.3 88.5" />
      {/* corner arcs */}
      <path d="M0 1 A1 1 0 0 0 1 0 M67 0 A1 1 0 0 0 68 1 M68 104 A1 1 0 0 0 67 105 M1 105 A1 1 0 0 0 0 104" />
    </svg>
  )
}

/** Where each position sits on the pitch, in metres (x across, y down from the attacking goal). */
const SPOTS: Record<Position, [number, number]> = {
  ST: [34, 11],
  CF: [34, 21],
  LW: [12, 29],
  RW: [56, 29],
  SS: [34, 32],
  CAM: [34, 44],
  LM: [9, 50],
  RM: [59, 50],
  CM: [34, 58],
  LWB: [8, 67],
  RWB: [60, 67],
  CDM: [34, 71],
  LB: [11, 82],
  RB: [57, 82],
  CB: [34, 86],
  GK: [34, 98],
}

const ORDER = Object.keys(SPOTS) as Position[]

interface PositionPitchProps {
  value: Position | null
  /** Omit for a read-only pitch that only marks `value`. */
  onChange?: (position: Position) => void
  size?: 'sm' | 'lg'
  label?: string
}

export function PositionPitch({ value, onChange, size = 'lg', label = 'Playing position' }: PositionPitchProps) {
  const interactive = !!onChange
  return (
    <div
      className={`pitch pitch--${size}${interactive ? ' pitch--interactive' : ''}`}
      role={interactive ? 'radiogroup' : 'img'}
      aria-label={interactive ? label : value ? `${label}: ${POSITIONS[value]}` : label}
    >
      <PitchLines />
      {ORDER.map((pos) => {
        const [x, y] = SPOTS[pos]
        const selected = pos === value
        if (!interactive && !selected) return null
        const style = { left: `${((x + M) / (68 + 2 * M)) * 100}%`, top: `${((y + M) / (105 + 2 * M)) * 100}%` }
        return interactive ? (
          <button
            key={pos}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={POSITIONS[pos]}
            title={POSITIONS[pos]}
            className={`pitch__spot${selected ? ' is-selected' : ''}`}
            style={style}
            onClick={() => onChange(pos)}
          >
            {pos}
          </button>
        ) : (
          <span key={pos} className="pitch__spot is-selected is-marker" style={style}>
            {pos}
          </span>
        )
      })}
    </div>
  )
}
