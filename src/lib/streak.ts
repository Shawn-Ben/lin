import { addDays, type DateKey } from './dates.ts'

// Consecutive days with at least one closed goal. Today only adds to the count:
// until today is closed, the streak still stands at yesterday's number.
export function streakLength(isClosed: (day: DateKey) => boolean, today: DateKey): number {
  let day = isClosed(today) ? today : addDays(today, -1)
  let n = 0
  while (isClosed(day)) {
    n++
    day = addDays(day, -1)
  }
  return n
}
