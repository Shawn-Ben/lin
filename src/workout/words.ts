import { EXERCISES } from '../engine/exercises.ts'
import { show } from '../lib/number.ts'
import type { Next } from '../engine/training.ts'
import type { DoneSet } from '../lib/store.ts'

export const exerciseOf = (id: string) => EXERCISES.find((e) => e.id === id)
export const title = (word: string) => word[0].toUpperCase() + word.slice(1)
export const list = (words: string[]) => new Intl.ListFormat('en', { style: 'long' }).format(words)
export const isTimed = (id: string) => id === 'plank' // counted in seconds instead of reps

// "50 kg × 10, 10, 9", then "45 kg × 8" when the weight changes
export function describeSets(exercise: string, sets: DoneSet[]): string {
  const runs: { kg: number | null; reps: string[] }[] = []
  for (const { kg, reps } of sets) {
    const last = runs.at(-1)
    const n = reps === null ? '?' : show(reps)
    if (last && last.kg === kg) last.reps.push(n)
    else runs.push({ kg, reps: [n] })
  }
  const unit = isTimed(exercise) ? 'seconds' : 'reps'
  return runs.map(({ kg, reps }) => (kg === null ? `${reps.join(', ')} ${unit}` : `${show(kg, 2)} kg × ${reps.join(', ')}`)).join('; ')
}

export const amountOf = (exercise: string, { kg, reps }: { kg: number | null; reps: number }) => (isTimed(exercise) ? `${reps} seconds` : kg === null ? `${reps} reps` : `${show(kg, 2)} kg × ${reps}`)

const WHY: Record<Next['why'], string> = {
  heavier: 'a little heavier',
  rep: 'one more rep',
  lighter: 'a little lighter, to get the reps back',
  rebuild: '10% lighter, then build up again',
}
export function describeNext(exercise: string, next: Next): string {
  return `${amountOf(exercise, next)}, ${isTimed(exercise) ? '5 seconds longer' : WHY[next.why]}`
}
