import { MUSCLES, type Muscle } from '../engine/exercises.ts'
import { HARD_SET_MIN_RPE, weeklySets } from '../engine/volume.ts'
import { addDays, fromKey, MONTHS, weekday, weekOf, type DateKey } from './dates.ts'
import { exerciseOf } from './exercises.ts'
import { historyOf, isNewBest } from './history.ts'
import { isAdult, usesWeight } from './progress.ts'
import { dayOf, isWorkout, type Data, type Day } from './store.ts'

// Looking back on a week: formulas.md section 13.18
export type Average = { amount: number; days: number } // days = how many had something logged
export type Recap = {
  monday: DateKey
  trained: boolean[] // Monday first
  workouts: number
  before: number | null // workouts the week before; null when nothing was logged then
  reached: boolean // the weekly workout goal
  hardSets: number
  most: Muscle[] // the muscles with the most hard sets, two at most
  kcal: Average | null
  protein: Average | null
  proteinDays: number // how often the protein goal was reached
  steps: Average | null
  water: Average | null
  sleep: Average | null
  weight: { kg: number; change: number | null; weeks: number } | null // change since the last earlier week with a weigh-in, `weeks` ago
  bests: { exercise: string; kg: number | null; reps: number }[]
  unfinished: boolean // today is part of this week, and not in the averages yet
}

const FAR = 8 // weeks back to look for an earlier weight

const logged = (d: Day) => d.sets.length > 0 || (d.cardio?.length ?? 0) > 0 || d.kcal > 0 || d.protein > 0 || d.water > 0 || d.steps > 0 || d.workout > 0 || d.sleep > 0 || d.weight !== null
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length
const round = (n: number) => Math.round(n * 10) / 10

export function recapOf(data: Data, monday: DateKey, today: DateKey): Recap | null {
  const week = weekOf(monday).filter((d) => d <= today)
  const days = week.map((d) => dayOf(data, d))
  if (!days.some(logged)) return null

  const whole = week.filter((d) => d < today).map((d) => dayOf(data, d)) // half a day would pull the averages down
  const average = (of: (d: Day) => number): Average | null => {
    const some = whole.map(of).filter((n) => n > 0)
    return some.length ? { amount: mean(some), days: some.length } : null
  }
  const weightIn = (start: DateKey) => {
    const some = weekOf(start).flatMap((d) => (d <= today ? (dayOf(data, d).weight ?? []) : []))
    return some.length ? round(mean(some)) : null
  }
  // People whose doctor should set their goals, and anyone under 18, don't get to see calories and weight here
  const numbers = usesWeight(data) && isAdult(data)
  const kg = numbers ? weightIn(monday) : null
  const earlier = kg === null ? undefined : Array.from({ length: FAR }, (_, i) => i + 1).find((n) => weightIn(addDays(monday, -7 * n)) !== null)

  const sets = days.flatMap((d) => d.sets)
  const perMuscle = weeklySets(sets)
  const last = weekOf(addDays(monday, -7)).map((d) => dayOf(data, d))
  const trained = weekOf(monday).map((d) => d <= today && isWorkout(dayOf(data, d)))
  const names = [...new Set(sets.map((s) => s.exercise))].filter((id) => id && exerciseOf(id))
  return {
    monday,
    trained,
    workouts: trained.filter(Boolean).length,
    before: last.some(logged) ? last.filter(isWorkout).length : null,
    reached: data.trainWeeks.includes(monday),
    hardSets: sets.filter((s) => s.rpe >= HARD_SET_MIN_RPE).length,
    most: MUSCLES.filter((m) => perMuscle[m] > 0).sort((a, b) => perMuscle[b] - perMuscle[a]).slice(0, 2),
    kcal: numbers ? average((d) => d.kcal) : null,
    protein: average((d) => d.protein),
    proteinDays: days.filter((d) => d.closed.includes('protein')).length,
    steps: average((d) => d.steps),
    water: average((d) => d.water),
    sleep: average((d) => d.sleep),
    weight: kg === null ? null : { kg, change: earlier ? round(kg - weightIn(addDays(monday, -7 * earlier))!) : null, weeks: earlier ?? 0 },
    // The last day that beat everything before it is the best one of the week
    bests: names.flatMap((exercise) => {
      const day = week.findLast((d) => isNewBest(data, exercise, d))
      const top = day && historyOf(data, exercise, day)?.sessions.at(-1)?.top
      return top ? [{ exercise, kg: top.kg, reps: top.reps! }] : []
    }),
    unfinished: week.includes(today),
  }
}

// The week to look back on right now: this one on Sunday, last week on Monday
export function recapDue(data: Data, today: DateKey): Recap | null {
  const day = weekday(today)
  return day === 6 ? recapOf(data, addDays(today, -6), today) : day === 0 ? recapOf(data, addDays(today, -7), today) : null
}

// Mondays of every week with something in it, the newest first. This week joins on Sunday.
export function recapWeeks(data: Data, today: DateKey): DateKey[] {
  const open = addDays(today, -weekday(today))
  const mondays = new Set(Object.keys(data.days).filter((d) => d <= today && logged(data.days[d])).map((d) => addDays(d, -weekday(d))))
  return [...mondays].filter((m) => m < open || weekday(today) === 6).sort().reverse()
}

// "Dec 28 to Jan 3"
export function weekName(monday: DateKey): string {
  const [from, to] = [fromKey(monday), fromKey(addDays(monday, 6))]
  const day = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}`
  return `${day(from)} to ${from.getMonth() === to.getMonth() ? to.getDate() : day(to)}`
}

// What to open from the search, the Workout page or a notification
export const latestRecap = (data: Data, today: DateKey): DateKey | null => recapDue(data, today)?.monday ?? recapWeeks(data, today)[0] ?? null
