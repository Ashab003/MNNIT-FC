/** Centre-circle mark + wordmark. */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="mark">
      <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path d="M16 2v28" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="16" cy="16" r="2.8" className="mark__ball" />
    </svg>
  )
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="wordmark">
      <Mark />
      <span className="wordmark__text">
        <span className="wordmark__name">MNNIT FC</span>
        {!compact && <span className="wordmark__sub">Football Club</span>}
      </span>
    </span>
  )
}
