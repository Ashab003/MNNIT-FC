// Dates from the backend are local ISO strings without a zone ("2026-12-14T16:00:00"), read as local time.

const dayMonth = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
const dayMonthYear = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const weekdayDay = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
const time = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' })

const parse = (iso: string | null | undefined) => (iso ? new Date(iso) : null)

export function fmtDate(iso: string | null | undefined) {
  const d = parse(iso)
  return d ? dayMonthYear.format(d) : 'Date TBC'
}

export function fmtKickoff(iso: string | null | undefined) {
  const d = parse(iso)
  return d ? `${weekdayDay.format(d)} · ${time.format(d)}` : 'Date TBC'
}

export function fmtTime(iso: string | null | undefined) {
  const d = parse(iso)
  return d ? time.format(d) : ''
}

/** "5 – 28 Sep 2025", "28 Nov 2026 – 3 Jan 2027", or a single date. */
export function fmtRange(start: string | null | undefined, end: string | null | undefined) {
  const s = parse(start)
  const e = parse(end)
  if (!s && !e) return 'Dates to be announced'
  if (s && !e) return `From ${dayMonthYear.format(s)}`
  if (!s && e) return `Until ${dayMonthYear.format(e)}`
  if (s!.getFullYear() === e!.getFullYear()) return `${dayMonth.format(s!)} – ${dayMonthYear.format(e!)}`
  return `${dayMonthYear.format(s!)} – ${dayMonthYear.format(e!)}`
}

export function yearOf(iso: string | null | undefined) {
  const d = parse(iso)
  return d ? String(d.getFullYear()) : '—'
}

/** For <input type="datetime-local">: "2026-12-14T16:00". */
export function toInputDateTime(iso: string | null | undefined) {
  return iso ? iso.slice(0, 16) : ''
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`
}
