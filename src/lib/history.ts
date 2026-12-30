import type { DateKey } from './dates.ts'
import { exerciseOf, isTimed } from './exercises.ts'
import type { Data, DoneSet } from './store.ts'

// How one exercise went over time: formulas.md sections 3.3 and 13.7
export type Measure = 'kg' | 'reps' | 'seconds'
export type Session = { day: DateKey; top: DoneSet; best: number; sets: DoneSet[] } // `top` = the best set of that day, `best` = its number
export type History = { exercise: string; measure: Measure; sessions: Session[] } // oldest first, at least one

const PER_REP = 0.0289
const MOST_REPS = 10 // no one-rep max is worked out above this

const more = (measure: Measure, a: DoneSet, b: DoneSet) => (measure === 'kg' ? (a.kg ?? 0) - (b.kg ?? 0) : 0) || (a.reps ?? 0) - (b.reps ?? 0)

export function historyOf(data: Data, exercise: string, until?: DateKey): History | null {
  const days = Object.keys(data.days)
    .filter((d) => !until || d <= until)
    .sort()
    .flatMap((day) => {
      const sets = data.days[day].sets.filter((s) => s.exercise === exercise && s.reps)
      return sets.length ? [{ day, sets }] : []
    })
  if (!days.length) return null
  // A pull-up can be done with and without extra weight. The last workout decides which of the two is shown.
  const measure: Measure = isTimed(exercise) ? 'seconds' : days.at(-1)!.sets.some((s) => s.kg) ? 'kg' : 'reps'
  const sessions = days.flatMap(({ day, sets }) => {
    const fitting = measure === 'seconds' ? sets : sets.filter((s) => Boolean(s.kg) === (measure === 'kg'))
    if (!fitting.length) return []
    const top = fitting.reduce((a, b) => (more(measure, b, a) > 0 ? b : a))
    return [{ day, top, best: measure === 'kg' ? top.kg! : top.reps!, sets: fitting }]
  })
  return { exercise, measure, sessions }
}

// Every exercise that was ever logged, the last one first
export function histories(data: Data, today: DateKey): History[] {
  const names = new Set<string>()
  for (const day of Object.keys(data.days).filter((d) => d <= today).sort().reverse()) for (const s of data.days[day].sets) if (s.exercise && exerciseOf(s.exercise)) names.add(s.exercise)
  return [...names].flatMap((id) => historyOf(data, id, today) ?? [])
}

// The most someone could probably lift once. Only from hard sets, because nobody can tell how much is left after an easy one.
export function oneRepMax({ kg, reps, rpe }: Pick<DoneSet, 'kg' | 'reps' | 'rpe'>): number | null {
  if (!kg || !reps || rpe < 7) return null
  const most = reps + (10 - rpe)
  return most > MOST_REPS ? null : kg / (1 - PER_REP * (most - 1))
}

export type Bests = {
  top: Session // heaviest weight (then most reps), most reps, or longest hold
  total: { day: DateKey; amount: number } // most in one workout: kg lifted, reps or seconds
  max: { day: DateKey; kg: number } | null
}
export function bestsOf({ measure, sessions }: History): Bests {
  const top = sessions.reduce((a, b) => (more(measure, b.top, a.top) > 0 ? b : a))
  const totals = sessions.map(({ day, sets }) => ({ day, amount: sets.reduce((sum, s) => sum + s.reps! * (measure === 'kg' ? s.kg! : 1), 0) }))
  const maxes = sessions.flatMap(({ day, sets }) => sets.flatMap((s) => (oneRepMax(s) === null ? [] : [{ day, kg: oneRepMax(s)! }])))
  return {
    top,
    total: totals.reduce((a, b) => (b.amount > a.amount ? b : a)),
    max: maxes.length ? maxes.reduce((a, b) => (b.kg > a.kg ? b : a)) : null,
  }
}

// Whether this day beat everything before it. The first workout has nothing to beat, so it doesn't count.
export function isNewBest(data: Data, exercise: string, day: DateKey): boolean {
  const now = historyOf(data, exercise, day)
  const last = now?.sessions.at(-1)
  if (!now || !last || last.day !== day || now.sessions.length < 2) return false
  return now.sessions.slice(0, -1).every((s) => more(now.measure, last.top, s.top) > 0)
}
