import { newId } from '../lib/id.ts'
import type { DateKey } from '../lib/dates.ts'
import { dayOf, getState, logOn, setData, type Data, type Routine } from '../lib/store.ts'

export const MOST_ROUTINES = 20
export const MOST_EXERCISES = 15
export const LONGEST_ROUTINE = 40

const did = (data: Data, day: DateKey) => new Set(dayOf(data, day).sets.map((s) => s.exercise))
// What you do today in the place of an exercise of a saved workout. Usually that exercise itself.
export const standIn = (data: Data, day: DateKey, exercise: string) => dayOf(data, day).swaps?.[exercise] ?? exercise
export const doneIn = (routine: Routine, data: Data, day: DateKey) => {
  const done = did(data, day)
  return routine.exercises.filter((e) => done.has(e) || done.has(standIn(data, day, e))).length
}
// The exercise to do now. After one is finished or skipped, only what comes later counts, so a skipped one doesn't come right back.
export function nextIn(routine: Routine, data: Data, day: DateKey, after?: string): string | null {
  const done = did(data, day)
  const from = after === undefined ? 0 : routine.exercises.indexOf(after) + 1
  return routine.exercises.slice(from).find((e) => !done.has(e) && !done.has(standIn(data, day, e))) ?? null
}

export const sameExercises = (a: string[], b: string[]) => a.length === b.length && a.every((e) => b.includes(e))
export function routineProblem(name: string, exercises: string[], others: Routine[]): string | null {
  if (!name) return 'Give it a name.'
  if (others.some((r) => r.name.toLowerCase() === name.toLowerCase())) return 'You already have a workout with that name.'
  if (!exercises.length) return 'Add at least one exercise.'
  return null
}
// A saved workout, or one of the workouts in your plan
export const routineOf = (data: Data, id?: string) => (id ? [...data.routines, ...(data.split?.workouts ?? [])].find((r) => r.id === id) : undefined)
export const inPlan = (data: Data, id?: string) => !!data.split?.workouts.some((w) => w.id === id)
const inSplit = (d: Data, change: (workouts: Routine[]) => Routine[]): Data => (d.split ? { ...d, split: { ...d.split, workouts: change(d.split.workouts) } } : d)

export function putRoutine({ id, name, exercises }: Omit<Routine, 'id'> & { id?: string }): Routine {
  const routine = { id: id ?? newId(), name, exercises }
  if (inPlan(getState().data, id)) setData((d) => inSplit(d, (all) => all.map((w) => (w.id === id ? routine : w))))
  else setData((d) => ({ ...d, routines: [...d.routines.filter((r) => r.id !== routine.id), routine].sort((a, b) => (a.id < b.id ? -1 : 1)) }))
  return routine
}
export const swapOn = (day: DateKey, from: string, to: string) =>
  logOn(day, ({ swaps = {} }) => {
    const { [from]: _, ...others } = swaps
    return { swaps: from === to ? others : { ...others, [from]: to } }
  })
// For every time from now on
export function swapIn(routine: Routine, from: string, to: string, day: DateKey) {
  swapOn(day, from, from)
  const swapped = (all: Routine[]) => all.map((r) => (r.id === routine.id ? { ...r, exercises: r.exercises.map((e) => (e === from ? to : e)) } : r))
  setData((d) => inSplit({ ...d, routines: swapped(d.routines) }, swapped))
}
export const setPlanWorkouts = (workouts: Routine[]) => setData((d) => inSplit(d, () => workouts))
export const dropRoutine = (id: string) => setData((d) => ({ ...d, routines: d.routines.filter((r) => r.id !== id) }))
