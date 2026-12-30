import { newId } from '../lib/id.ts'
import type { DateKey } from '../lib/dates.ts'
import { dayOf, setData, type Data, type Routine } from '../lib/store.ts'

export const MOST_ROUTINES = 20
export const MOST_EXERCISES = 15
export const LONGEST_ROUTINE = 40

const did = (data: Data, day: DateKey) => new Set(dayOf(data, day).sets.map((s) => s.exercise))
export const doneIn = (routine: Routine, data: Data, day: DateKey) => {
  const done = did(data, day)
  return routine.exercises.filter((e) => done.has(e)).length
}
// The exercise to do now. After one is finished or skipped, only what comes later counts, so a skipped one doesn't come right back.
export function nextIn(routine: Routine, data: Data, day: DateKey, after?: string): string | null {
  const done = did(data, day)
  const from = after === undefined ? 0 : routine.exercises.indexOf(after) + 1
  return routine.exercises.slice(from).find((e) => !done.has(e)) ?? null
}

export const sameExercises = (a: string[], b: string[]) => a.length === b.length && a.every((e) => b.includes(e))
export function routineProblem(name: string, exercises: string[], others: Routine[]): string | null {
  if (!name) return 'Give it a name.'
  if (others.some((r) => r.name.toLowerCase() === name.toLowerCase())) return 'You already have a workout with that name.'
  if (!exercises.length) return 'Add at least one exercise.'
  return null
}
export function putRoutine({ id, name, exercises }: Omit<Routine, 'id'> & { id?: string }): Routine {
  const routine = { id: id ?? newId(), name, exercises }
  setData((d) => ({ ...d, routines: [...d.routines.filter((r) => r.id !== routine.id), routine].sort((a, b) => (a.id < b.id ? -1 : 1)) }))
  return routine
}
export const dropRoutine = (id: string) => setData((d) => ({ ...d, routines: d.routines.filter((r) => r.id !== id) }))
