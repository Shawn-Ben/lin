import { gains } from '../engine/aims.ts'
import { addDays, weekday, weekOf, type DateKey } from './dates.ts'
import { ruleOf } from './newPlan.ts'
import { answersOf } from './progress.ts'
import type { Cardio, CardioKind, Data } from './store.ts'

// How much to move, and what to do today: formulas.md section 13.13
const COUNTS: Record<CardioKind, number> = { walk: 1, ride: 1, run: 2 } // a hard minute does as much as two easy ones (S30)
const LONGEST = 45 // minutes in one go
const SHORTEST = 15
const KEEP = 42 // days to look back for what someone usually does

const minutesOf = (list: Cardio[] = []) => list.reduce((sum, c) => sum + (c.seconds / 60) * COUNTS[c.kind], 0)
const five = (n: number) => Math.ceil(n / 5) * 5

export function cardioWeek(data: Data, today: DateKey): { goal: number; done: number } | null {
  const rule = ruleOf(data)
  return rule && { goal: rule.cardio, done: Math.round(weekOf(today).reduce((sum, d) => sum + minutesOf(data.days[d]?.cardio), 0)) }
}

export type Move = { kind: CardioKind; minutes: number }
// Spreads what is left of the week over the days that are left. null = done for today, or no goal
export function cardioToday(data: Data, today: DateKey): Move | null {
  const week = cardioWeek(data, today)
  if (!week) return null
  const doneToday = minutesOf(data.days[today]?.cardio)
  const left = week.goal - (week.done - doneToday)
  if (left <= 0) return null
  const share = Math.min(LONGEST, Math.max(SHORTEST, left / (7 - weekday(today)))) - doneToday
  if (share < 5) return null
  const kind = usualKind(data, today)
  return { kind, minutes: five(share / COUNTS[kind]) }
}

function usualKind(data: Data, today: DateKey): CardioKind {
  // Easy walks leave the most energy, and the most calories, for getting bigger
  if (gains(answersOf(data)!.aim)) return 'walk'
  const since = addDays(today, -KEEP)
  const done = Object.keys(data.days).filter((d) => d > since && d <= today).flatMap((d) => data.days[d].cardio ?? [])
  const times = (kind: CardioKind) => done.filter((c) => c.kind === kind).length
  return (['walk', 'run', 'ride'] as const).reduce((best, kind) => (times(kind) > times(best) ? kind : best))
}
