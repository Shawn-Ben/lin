// Exercise names and muscles from engine_spec.json (section 11). volume.test.ts fails if the two ever differ.
export const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core'] as const
export type Muscle = (typeof MUSCLES)[number]

export type Exercise = { id: string; name: string; main: Muscle; helpers: Muscle[] }

export const EXERCISES: Exercise[] = [
  { id: 'barbell_bench_press', name: 'Barbell bench press', main: 'chest', helpers: ['triceps', 'shoulders'] },
  { id: 'machine_chest_press', name: 'Machine chest press', main: 'chest', helpers: ['triceps', 'shoulders'] },
  { id: 'incline_dumbbell_press', name: 'Incline dumbbell press', main: 'chest', helpers: ['triceps', 'shoulders'] },
  { id: 'dumbbell_fly', name: 'Dumbbell fly', main: 'chest', helpers: ['shoulders'] },
  { id: 'push_up', name: 'Push-up', main: 'chest', helpers: ['triceps', 'shoulders', 'core'] },
  { id: 'lat_pulldown', name: 'Lat pulldown', main: 'back', helpers: ['biceps'] },
  { id: 'pull_up', name: 'Pull-up', main: 'back', helpers: ['biceps'] },
  { id: 'seated_cable_row', name: 'Seated cable row', main: 'back', helpers: ['biceps', 'shoulders'] },
  { id: 'barbell_row', name: 'Barbell row', main: 'back', helpers: ['biceps'] },
  { id: 'overhead_press', name: 'Overhead press', main: 'shoulders', helpers: ['triceps'] },
  { id: 'dumbbell_lateral_raise', name: 'Dumbbell lateral raise', main: 'shoulders', helpers: [] },
  { id: 'rear_delt_fly', name: 'Rear delt fly', main: 'shoulders', helpers: ['back'] },
  { id: 'incline_dumbbell_curl', name: 'Incline dumbbell curl', main: 'biceps', helpers: [] },
  { id: 'preacher_curl', name: 'Preacher curl', main: 'biceps', helpers: [] },
  { id: 'overhead_cable_extension', name: 'Overhead cable extension', main: 'triceps', helpers: [] },
  { id: 'cable_pushdown', name: 'Cable pushdown', main: 'triceps', helpers: [] },
  { id: 'barbell_back_squat', name: 'Barbell back squat', main: 'quads', helpers: ['glutes'] },
  { id: 'leg_press', name: 'Leg press', main: 'quads', helpers: ['glutes'] },
  { id: 'leg_extension', name: 'Leg extension', main: 'quads', helpers: [] },
  { id: 'bulgarian_split_squat', name: 'Bulgarian split squat', main: 'glutes', helpers: ['quads'] },
  { id: 'romanian_deadlift', name: 'Romanian deadlift', main: 'hamstrings', helpers: ['glutes'] },
  { id: 'seated_leg_curl', name: 'Seated leg curl', main: 'hamstrings', helpers: ['calves'] },
  { id: 'lying_leg_curl', name: 'Lying leg curl', main: 'hamstrings', helpers: ['calves'] },
  { id: 'hip_thrust', name: 'Hip thrust', main: 'glutes', helpers: ['hamstrings'] },
  { id: 'standing_calf_raise', name: 'Standing calf raise', main: 'calves', helpers: [] },
  { id: 'seated_calf_raise', name: 'Seated calf raise', main: 'calves', helpers: [] },
  { id: 'cable_crunch', name: 'Cable crunch', main: 'core', helpers: [] },
  { id: 'plank', name: 'Plank', main: 'core', helpers: ['shoulders'] },
]
