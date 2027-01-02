import { addDays, type DateKey } from './dates.ts'

// Losing XP after a week away, and winning half of it back: formulas.md section 13.21.
// It is worked out from the days with a goal you reached, so fixing an earlier day fixes this too.
export const AT_STAKE = 50 // XP of your overall level. The levels of your muscles never drop.
export const AWAY = 7 // days in a row without a goal
export const IN_A_ROW = 3 // days: from here on it's a streak you can lose, and this many win half of it back
const WARN = 2 // the last days before it happens
export const FROM: DateKey = '2027-01-03' // the day this came out. Days before it never count as missed.

export type Loss = { day: DateKey; lost: number; back: number; wonBack: DateKey | null }
export type Stake = {
  losses: Loss[]
  gone: number // what is missing from your overall level right now
  redeem: { loss: Loss; done: number } | null // half of this one can still be won back. done = days in a row so far
  risk: { amount: number; last: DateKey } | null // reach a goal on this day at the latest, and nothing happens
}

// `closed` = the days with a goal you reached, the earliest first. `earned` = your overall XP at the end of a day.
export function stakeOf(closed: DateKey[], today: DateKey, earned: (day: DateKey) => number): Stake {
  const losses: Loss[] = []
  let gone = 0
  let open: Loss | null = null
  let streak = false // one you can lose
  let run = 0
  let last: DateKey | null = null

  // The first day after a whole week without a goal
  const end = (day: DateKey) => addDays(addDays(day, 1) < FROM ? FROM : addDays(day, 1), AWAY)
  const worth = (day: DateKey) => Math.min(AT_STAKE, Math.max(0, Math.floor(earned(addDays(day, -1)) - gone)))
  const lose = (day: DateKey) => {
    streak = false
    const lost = worth(day)
    if (!lost) return
    open = { day, lost, back: Math.round(lost / 2), wonBack: null }
    losses.push(open)
    gone += lost
  }

  for (const day of closed) {
    if (day > today) break
    if (last && streak && day >= end(last)) lose(end(last))
    run = last && day === addDays(last, 1) ? run + 1 : 1
    last = day
    if (run < IN_A_ROW) continue
    streak = true
    const won = open as Loss | null
    if (won) {
      won.wonBack = day
      gone -= won.back
      open = null
    }
  }
  if (last && streak && today >= end(last)) lose(end(last))

  const loss = open as Loss | null
  const going = last !== null && last >= addDays(today, -1) ? run : 0 // today can still be reached
  const until = last && streak ? addDays(end(last), -1) : null
  const amount = until ? worth(addDays(until, 1)) : 0
  return {
    losses,
    gone,
    redeem: loss && { loss, done: going },
    risk: until && amount && today > addDays(until, -WARN) ? { amount, last: until } : null,
  }
}
