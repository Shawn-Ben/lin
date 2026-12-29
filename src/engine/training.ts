
// What to lift next time: formulas.md section 3.4. training.test.ts compares it with the approved example.
export type Session = { kg: number | null; reps: number; rpe: number } // the first set at the heaviest weight of that day
export type Next = { kg: number | null; reps: number; why: 'heavier' | 'rep' | 'lighter' | 'rebuild' }

const PER_REP = 0.0289
const MOST_UP = 0.05
const MOST_DOWN = 0.1
const TARGET_LEFT = 2 // reps left at RPE 8

// Reps to aim for, close to how the person already trains: heavy, usual or light
const aimFor = (reps: number) => (reps <= 6 ? 5 : reps <= 12 ? 8 : 15)
const stepFor = (kg: number) => (kg < 20 ? 1 : 2.5)
const down = (kg: number) => Math.max(1, Math.floor(kg / stepFor(kg) + 1e-9) * stepFor(kg))
const spare = ({ reps, rpe }: Session) => reps - aimFor(reps) + (10 - rpe - TARGET_LEFT)

export function nextLoad(last: Session, before: Session | null, beginner: boolean): Next {
  const { kg, reps } = last
  const aim = aimFor(reps)
  const extra = spare(last)
  if (kg === null) return { kg, reps: extra < 0 ? reps : reps + 1, why: 'rep' }
  if (extra < 0) {
    if (before && spare(before) < 0) return { kg: down(kg * (1 - MOST_DOWN)), reps: aim, why: 'rebuild' }
    return { kg: down(kg * (1 + Math.max(-MOST_DOWN, PER_REP * extra))), reps: aim, why: 'lighter' }
  }
  // New lifters misjudge how many reps they had left, so that only counts when it happens twice
  const sure = !beginner || reps - aim >= 1 || (before !== null && spare(before) >= 1)
  if (extra >= 1 && sure) {
    let up = down(kg * (1 + Math.min(MOST_UP, PER_REP * extra)))
    // Small weights: one step up is more than 5%, so it waits until the extra reps cover the whole step
    if (up <= kg && stepFor(kg) / kg <= PER_REP * extra) up = kg + stepFor(kg)
    if (up > kg) return { kg: up, reps: aim, why: 'heavier' }
  }
  return { kg, reps: reps + 1, why: 'rep' }
}

// From engine_spec.json, like the names in exercises.ts. training.test.ts fails if they differ.
export type Detail = { compound: boolean; region: string; stretched: boolean; level: 'beginner' | 'intermediate' }
const d = (compound: boolean, region: string, stretched: boolean, level: Detail['level'] = 'beginner'): Detail => ({ compound, region, stretched, level })
export const DETAILS: Record<string, Detail> = {
  barbell_bench_press: d(true, 'middle', true),
  machine_chest_press: d(true, 'middle', false),
  incline_dumbbell_press: d(true, 'upper', true),
  dumbbell_fly: d(false, 'middle', true),
  push_up: d(true, 'middle', true),
  lat_pulldown: d(true, 'lats', false),
  pull_up: d(true, 'lats', false, 'intermediate'),
  seated_cable_row: d(true, 'middle back', false),
  barbell_row: d(true, 'middle back', false, 'intermediate'),
  overhead_press: d(true, 'front', true),
  dumbbell_lateral_raise: d(false, 'side', false),
  rear_delt_fly: d(false, 'rear', false),
  incline_dumbbell_curl: d(false, 'long head', true),
  preacher_curl: d(false, 'short head', true),
  overhead_cable_extension: d(false, 'long head', true),
  cable_pushdown: d(false, 'side head', false),
  barbell_back_squat: d(true, 'vasti', true, 'intermediate'),
  leg_press: d(true, 'vasti', true),
  leg_extension: d(false, 'rectus femoris', false),
  bulgarian_split_squat: d(true, 'gluteus maximus', true, 'intermediate'),
  romanian_deadlift: d(true, 'hip side', true),
  seated_leg_curl: d(false, 'knee side', true),
  lying_leg_curl: d(false, 'knee side', false),
  hip_thrust: d(true, 'gluteus maximus', false),
  standing_calf_raise: d(false, 'gastrocnemius', true),
  seated_calf_raise: d(false, 'soleus', true),
  cable_crunch: d(false, 'front abs', false),
  plank: d(false, 'whole core', false),
}

// What can be done without a gym. The pull-up still needs a bar.
export const WITH_DUMBBELLS = ['incline_dumbbell_press', 'dumbbell_fly', 'push_up', 'pull_up', 'overhead_press', 'dumbbell_lateral_raise', 'rear_delt_fly', 'incline_dumbbell_curl', 'bulgarian_split_squat', 'romanian_deadlift', 'hip_thrust', 'standing_calf_raise', 'plank']
export const WITHOUT_GEAR = ['push_up', 'pull_up', 'bulgarian_split_squat', 'hip_thrust', 'standing_calf_raise', 'plank']

export const WEEKLY_AIM = 10 // hard sets per muscle (section 3.1)
export const WANTED_AIM = 14 // for a muscle someone wants to build
export const MOST_EXERCISES = 5 // about 45 minutes with 3 sets each (section 11.3)
