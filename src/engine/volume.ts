import { MUSCLES, type Muscle } from './exercises.ts'

// Weekly sets per muscle: formulas.md section 3.1
export const HARD_SET_MIN_RPE = 7
export const HELPER_CREDIT = 0.5

export type LoggedSet = { main: Muscle; helpers: Muscle[]; rpe: number }
export type Tier = 'low' | 'moderate' | 'high'

export function weeklySets(sets: LoggedSet[]): Record<Muscle, number> {
  const total = Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>
  for (const { main, helpers, rpe } of sets) {
    if (rpe < HARD_SET_MIN_RPE) continue
    total[main] += 1
    for (const m of new Set(helpers)) if (m !== main) total[m] += HELPER_CREDIT
  }
  return total
}

export function volumeTier(sets: number): Tier {
  return sets < 5 ? 'low' : sets < 10 ? 'moderate' : 'high'
}
