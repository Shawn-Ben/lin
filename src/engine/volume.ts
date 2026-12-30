import { EXERCISES, MUSCLES, PARTS, type Exercise, type Muscle } from './exercises.ts'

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

// Where a group's sets went this week. `loose` = helping sets that don't say which part they worked, like triceps in a bench press.
export function partSets(sets: (LoggedSet & { exercise: string })[], group: Muscle, all: Exercise[] = EXERCISES): { of: Record<string, number>; loose: number } {
  const of = Object.fromEntries(PARTS[group].map((p) => [p.id, 0]))
  let loose = 0
  for (const { exercise, main, helpers, rpe } of sets) {
    if (rpe < HARD_SET_MIN_RPE) continue
    const known = all.find((e) => e.id === exercise)
    const helped = main === group || helpers.includes(group) ? known?.helps?.[group] : undefined
    // Someone's own exercise can move to another muscle later. Sets from before that stay where they were counted.
    if (main === group && known?.main === group) of[known.part] += 1
    if (helped) of[helped] += HELPER_CREDIT
    else if (main !== group && helpers.includes(group)) loose += HELPER_CREDIT
  }
  return { of, loose }
}
