import { addDays, daysInMonth, fromKey, MONTHS, weekday, WEEKDAYS, weekOf, type DateKey } from './dates.ts'

// `on` is empty when the goal can be done at any time in the week, month or year.
export type Repeat =
  | { every: 'day' }
  | { every: 'week'; on: number[] } // Monday = 0 ... Sunday = 6
  | { every: 'month'; on: number[] } // 1-31
  | { every: 'year'; on: string[] } // "MM-DD"

export type Goal = { id: string; title: string; repeat: Repeat }

export function isDue(repeat: Repeat, day: DateKey): boolean {
  if (repeat.every === 'day' || repeat.on.length === 0) return true
  const [y, m, d] = day.split('-').map(Number)
  if (repeat.every === 'week') return repeat.on.includes(weekday(day))
  const last = daysInMonth(y, m)
  // The 29th, 30th and 31st fall on the last day of shorter months, so a goal is never skipped
  if (repeat.every === 'month') return repeat.on.some((n) => Math.min(n, last) === d)
  return repeat.on.some((md) => {
    const [mm, dd] = md.split('-').map(Number)
    return mm === m && Math.min(dd, last) === d
  })
}

// Ticking a goal stores this key. "Any time" goals stay ticked for their whole week, month or year.
export function periodKey(repeat: Repeat, day: DateKey): string {
  if (repeat.every === 'day' || repeat.on.length > 0) return day
  if (repeat.every === 'week') return `week ${weekOf(day)[0]}`
  if (repeat.every === 'month') return `month ${day.slice(0, 7)}`
  return `year ${day.slice(0, 4)}`
}

export function nextDue(repeat: Repeat, today: DateKey): DateKey | null {
  let day = today
  for (let i = 0; i <= 366; i++) {
    if (isDue(repeat, day)) return day
    day = addDays(day, 1)
  }
  return null
}

const ordinal = (n: number) => {
  const tens = n % 100
  if (tens >= 11 && tens <= 13) return `${n}th`
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
}
const list = (items: string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`

export function describeRepeat(repeat: Repeat): string {
  if (repeat.every === 'day') return 'Every day'
  if (repeat.on.length === 0) return { week: 'Once a week', month: 'Once a month', year: 'Once a year' }[repeat.every]
  if (repeat.every === 'week') {
    const on = [...repeat.on].sort((a, b) => a - b)
    if (on.length === 7) return 'Every day'
    if (on.join() === '0,1,2,3,4') return 'Weekdays'
    if (on.join() === '5,6') return 'Weekends'
    return on.length === 1 ? `Every ${WEEKDAYS[on[0]]}` : list(on.map((n) => WEEKDAYS[n].slice(0, 3)))
  }
  if (repeat.every === 'month') return `Monthly on the ${list([...repeat.on].sort((a, b) => a - b).map(ordinal))}`
  return `Yearly on ${list([...repeat.on].sort().map((md) => `${MONTHS[Number(md.slice(0, 2)) - 1]} ${Number(md.slice(3))}`))}`
}

// An earlier day, to use inside a sentence: "yesterday" or "Tue, 29 Dec"
export const pastDay = (day: DateKey, today: DateKey) => (day === addDays(today, -1) ? 'yesterday' : describeDay(day, today))

export function describeDay(day: DateKey, today: DateKey): string {
  if (day === today) return 'Today'
  if (day === addDays(today, 1)) return 'Tomorrow'
  const d = fromKey(day)
  const label = `${WEEKDAYS[weekday(day)].slice(0, 3)}, ${d.getDate()} ${MONTHS[d.getMonth()]}`
  return day.slice(0, 4) === today.slice(0, 4) ? label : `${label} ${day.slice(0, 4)}`
}
