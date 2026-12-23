/** Dates are plain YYYY-MM-DD strings in the device's own time zone. */
export function isoDay(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const today = () => isoDay(new Date())

export function inDays(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return isoDay(d)
}

export function formatDay(day: string) {
  const [y, m, d] = day.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const sameYear = y === new Date().getFullYear()
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
  })
}

export function formatDue(day: string) {
  if (day < today()) return `Overdue, ${formatDay(day)}`
  if (day === today()) return 'Today'
  if (day === inDays(1)) return 'Tomorrow'
  return formatDay(day)
}
