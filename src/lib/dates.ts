// Dates are stored as text like "2026-12-29" in the phone's own time zone, so a day never shifts when you travel or sync.
export type DateKey = string

const pad = (n: number) => String(n).padStart(2, '0')

export function toKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function fromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d, 12) // noon, so clock changes can't push it to another day
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export const daysBetween = (a: DateKey, b: DateKey) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000)

// Monday = 0 ... Sunday = 6
export function weekday(key: DateKey): number {
  return (fromKey(key).getDay() + 6) % 7
}

export function weekOf(key: DateKey): DateKey[] {
  const monday = addDays(key, -weekday(key))
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate() // month is 1-12
}

export function monthOf(key: DateKey): DateKey[] {
  const [y, m] = key.split('-').map(Number)
  return Array.from({ length: daysInMonth(y, m) }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`)
}

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const WEEKDAYS_SHORT = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
