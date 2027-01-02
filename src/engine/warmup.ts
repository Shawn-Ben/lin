import { down } from './training.ts'

// Light sets before a big lift: formulas.md section 13.17
export type Warm = { kg: number; reps: number }

const SHARES = [0.4, 0.8] // of the weight for the real sets
const REPS = 6
const MANY = 15 // a set this long starts light enough to warm you up by itself
const LIGHT = 10 // kg. Below this there is nothing lighter worth picking up.
const BAR = 20 // kg, an empty barbell
const WITH_BAR = ['barbell_bench_press', 'barbell_row', 'barbell_back_squat', 'incline_barbell_press', 'deadlift']
export const WARM_REST = 60 // seconds between the two

// `warm` = this muscle already did an exercise today, so only the heavier one is left
export function warmUps(exercise: string, kg: number | null, reps: number | null, warm: boolean): Warm[] {
  if (!kg || kg < LIGHT || (reps ?? 0) > MANY) return []
  const least = WITH_BAR.includes(exercise) ? BAR : 1
  const weights = (warm ? SHARES.slice(1) : SHARES).map((share) => Math.max(least, down(kg * share)))
  return [...new Set(weights)].filter((w) => w < kg).map((w) => ({ kg: w, reps: REPS }))
}
export const justTheBar = (exercise: string, { kg }: Warm) => kg === BAR && WITH_BAR.includes(exercise)
