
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
// To a weight that exists: whole kilos up to 20, then steps of 2.5
export const down = (kg: number) => Math.max(1, Math.floor(kg / stepFor(kg) + 1e-9) * stepFor(kg))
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
export type Detail = { compound: boolean; stretched: boolean; level: 'beginner' | 'intermediate' }
const d = (compound: boolean, stretched: boolean, level: Detail['level'] = 'beginner'): Detail => ({ compound, stretched, level })
export const DETAILS: Record<string, Detail> = {
  barbell_bench_press: d(true, true),
  machine_chest_press: d(true, false),
  incline_dumbbell_press: d(true, true),
  dumbbell_fly: d(false, true),
  push_up: d(true, true),
  chest_dip: d(true, true, 'intermediate'),
  lat_pulldown: d(true, false),
  pull_up: d(true, false, 'intermediate'),
  seated_cable_row: d(true, false),
  barbell_row: d(true, false, 'intermediate'),
  dumbbell_shrug: d(false, false),
  back_extension: d(false, false),
  overhead_press: d(true, true),
  dumbbell_lateral_raise: d(false, false),
  rear_delt_fly: d(false, false),
  incline_dumbbell_curl: d(false, true),
  preacher_curl: d(false, true),
  hammer_curl: d(false, false),
  overhead_cable_extension: d(false, true),
  cable_pushdown: d(false, false),
  barbell_back_squat: d(true, true, 'intermediate'),
  leg_press: d(true, true),
  leg_extension: d(false, false),
  bulgarian_split_squat: d(true, true, 'intermediate'),
  romanian_deadlift: d(true, true),
  seated_leg_curl: d(false, true),
  lying_leg_curl: d(false, false),
  hip_thrust: d(true, false),
  cable_hip_abduction: d(false, false),
  standing_calf_raise: d(false, true),
  seated_calf_raise: d(false, true),
  cable_crunch: d(false, false),
  plank: d(false, false),
  side_plank: d(false, false),
  incline_barbell_press: d(true, true),
  dumbbell_bench_press: d(true, true),
  high_cable_fly: d(false, true),
  bridge_dumbbell_press: d(true, false),
  decline_push_up: d(true, true),
  incline_push_up: d(true, true),
  deadlift: d(true, false, 'intermediate'),
  barbell_shrug: d(false, false),
  dumbbell_row: d(true, false),
  incline_dumbbell_row: d(true, false),
  backpack_row: d(true, false),
  inverted_row: d(true, false),
  iyt_raise: d(false, false),
  backpack_shrug: d(false, false),
  superman: d(false, false),
  cable_lateral_raise: d(false, false),
  face_pull: d(false, false),
  reverse_machine_fly: d(false, false),
  bent_arm_lateral_raise: d(false, false),
  pike_push_up: d(true, true),
  bottle_lateral_raise: d(false, false),
  wall_lateral_hold: d(false, false),
  reverse_snow_angel: d(false, false),
  behind_body_cable_curl: d(false, true),
  dumbbell_curl: d(false, false),
  concentration_curl: d(false, false),
  spider_curl: d(false, false),
  reverse_curl: d(false, false),
  backpack_curl: d(false, false),
  self_resisted_curl: d(false, false),
  towel_curl: d(false, false),
  lying_triceps_extension: d(false, false),
  dumbbell_overhead_extension: d(false, true),
  dumbbell_kickback: d(false, false),
  diamond_push_up: d(true, true),
  chair_dip: d(true, true),
  backpack_overhead_extension: d(false, true),
  goblet_squat: d(true, true),
  bodyweight_squat: d(true, true),
  split_squat: d(true, true),
  straight_leg_raise: d(false, false),
  reverse_nordic: d(false, true, 'intermediate'),
  dumbbell_leg_curl: d(false, false),
  straight_leg_bridge: d(false, false),
  one_leg_deadlift: d(true, true, 'intermediate'),
  sliding_leg_curl: d(false, false),
  nordic_curl: d(false, false, 'intermediate'),
  hip_abduction_machine: d(false, false),
  side_lying_leg_raise: d(false, false),
  side_step_up: d(true, false),
  one_leg_calf_raise: d(false, true),
  dumbbell_seated_calf_raise: d(false, true),
  bent_knee_calf_raise: d(false, true),
  hanging_knee_raise: d(false, false),
  cable_wood_chop: d(false, false),
  crunch: d(false, false),
  reverse_crunch: d(false, false),
  bicycle_crunch: d(false, false),
  dead_bug: d(false, false),
}

// Needs things from home, such as a backpack with books, a towel or a wall. Only offered to people without gear.
export const AT_HOME = ['backpack_row', 'backpack_shrug', 'bottle_lateral_raise', 'wall_lateral_hold', 'backpack_curl', 'self_resisted_curl', 'towel_curl', 'backpack_overhead_extension']
// Bodyweight exercises for when there is nothing better. With gear they come last.
export const SPARE = ['push_up', 'decline_push_up', 'incline_push_up', 'inverted_row', 'iyt_raise', 'superman', 'pike_push_up', 'reverse_snow_angel', 'diamond_push_up', 'chair_dip', 'bodyweight_squat', 'split_squat', 'straight_leg_raise', 'reverse_nordic', 'straight_leg_bridge', 'one_leg_deadlift', 'sliding_leg_curl', 'nordic_curl', 'side_lying_leg_raise', 'side_step_up', 'one_leg_calf_raise', 'bent_knee_calf_raise', 'crunch', 'reverse_crunch', 'bicycle_crunch', 'dead_bug']
// What can be done without a gym. The pull-up still needs a bar.
export const WITH_DUMBBELLS = ['incline_dumbbell_press', 'dumbbell_fly', 'pull_up', 'overhead_press', 'dumbbell_lateral_raise', 'rear_delt_fly', 'dumbbell_shrug', 'incline_dumbbell_curl', 'hammer_curl', 'bulgarian_split_squat', 'romanian_deadlift', 'hip_thrust', 'standing_calf_raise', 'plank', 'side_plank', 'dumbbell_bench_press', 'bridge_dumbbell_press', 'dumbbell_row', 'incline_dumbbell_row', 'bent_arm_lateral_raise', 'dumbbell_curl', 'concentration_curl', 'spider_curl', 'reverse_curl', 'lying_triceps_extension', 'dumbbell_overhead_extension', 'dumbbell_kickback', 'goblet_squat', 'dumbbell_leg_curl', 'dumbbell_seated_calf_raise', ...SPARE]
export const WITHOUT_GEAR = ['pull_up', 'bulgarian_split_squat', 'hip_thrust', 'standing_calf_raise', 'plank', 'side_plank', ...SPARE, ...AT_HOME]
export const BODYWEIGHT = [...WITHOUT_GEAR, 'chest_dip', 'back_extension', 'hanging_knee_raise'] // the last three need a bar or a bench
export const TIMED = ['plank', 'side_plank', 'wall_lateral_hold'] // counted in seconds instead of reps

export const WEEKLY_AIM = 10 // sets per muscle (section 3.1)
export const WANTED_AIM = 14 // for a muscle someone wants to build
