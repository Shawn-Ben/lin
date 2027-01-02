import { PARTS, type Muscle } from '../engine/exercises.ts'
import { BODYWEIGHT, type Next, type Session } from '../engine/training.ts'
import { isTimed, ownExercise } from '../lib/exercises.ts'
import { show } from '../lib/number.ts'
import type { DoneSet } from '../lib/store.ts'

export const title = (word: string) => word[0].toUpperCase() + word.slice(1)
export const list = (words: string[]) => new Intl.ListFormat('en', { style: 'long' }).format(words)

export const partName = (group: Muscle, part: string) => PARTS[group].find((p) => p.id === part)!.name.toLowerCase()
// On its own, "long head" doesn't say of what
export const fullPart = (group: Muscle, part: string) => title(partName(group, part).endsWith(' head') ? `${group} ${partName(group, part)}` : partName(group, part))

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
// One line for a list: what to try, or how to start with something new
export function adviceOn(exercise: string, next: Next | null, last: Session | null): string {
  if (next && last) return `Try ${describeNext(exercise, next)}. Last time ${amountOf(exercise, last)}`
  if (isTimed(exercise)) return 'New for you. Hold for 20 to 30 seconds'
  return BODYWEIGHT.includes(exercise) || ownExercise(exercise)?.gear === 'none' ? 'New for you. Stop with 2 reps left' : 'New for you, so start light'
}
