// Exercise names and muscles from engine_spec.json (formulas.md section 11). volume.test.ts fails if the two ever differ.
export const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core'] as const
export type Muscle = (typeof MUSCLES)[number]

// The specific muscles inside each group
export type Part = { id: string; name: string; note?: string }
export const PARTS: Record<Muscle, Part[]> = {
  chest: [
    { id: 'upper', name: 'Upper chest' },
    { id: 'middle', name: 'Middle chest' },
    { id: 'lower', name: 'Lower chest' },
  ],
  back: [
    { id: 'lats', name: 'Lats' },
    { id: 'middle back', name: 'Middle back', note: 'rhomboids, middle traps' },
    { id: 'upper traps', name: 'Upper traps' },
    { id: 'lower back', name: 'Lower back' },
  ],
  shoulders: [
    { id: 'front', name: 'Front delts' },
    { id: 'side', name: 'Side delts' },
    { id: 'rear', name: 'Rear delts' },
  ],
  biceps: [
    { id: 'long head', name: 'Long head' },
    { id: 'short head', name: 'Short head' },
    { id: 'brachialis', name: 'Brachialis', note: 'under the biceps' },
  ],
  triceps: [
    { id: 'long head', name: 'Long head' },
    { id: 'side head', name: 'Side head' },
  ],
  quads: [
    { id: 'rectus femoris', name: 'Rectus femoris', note: 'front of the thigh' },
    { id: 'vasti', name: 'Vastus muscles', note: 'sides and deep' },
  ],
  hamstrings: [
    { id: 'hip side', name: 'Upper hamstrings', note: 'near the hip' },
    { id: 'knee side', name: 'Lower hamstrings', note: 'near the knee' },
  ],
  glutes: [
    { id: 'gluteus maximus', name: 'Gluteus maximus' },
    { id: 'gluteus medius', name: 'Gluteus medius', note: 'side' },
  ],
  calves: [
    { id: 'gastrocnemius', name: 'Gastrocnemius', note: 'upper' },
    { id: 'soleus', name: 'Soleus', note: 'lower' },
  ],
  core: [
    { id: 'front abs', name: 'Front abs' },
    { id: 'obliques', name: 'Obliques', note: 'sides' },
    { id: 'deep core', name: 'Deep core' },
  ],
}

// All 26 in one list. The 3D body stores the place in this list for every point (model/make_body.py).
export type Single = { muscle: Muscle; part: string }
export const SINGLES: Single[] = MUSCLES.flatMap((muscle) => PARTS[muscle].map((p) => ({ muscle, part: p.id })))
export const singleOf = (muscle: Muscle, part: string) => SINGLES.findIndex((s) => s.muscle === muscle && s.part === part)
// Lies under the other muscles, so it can't be shown on the body
export const HIDDEN = 'deep core'

// `part` is the one inside `main` that works most. `helps` names the part of a helping group, where that is known.
export type Exercise = { id: string; name: string; main: Muscle; helpers: Muscle[]; part: string; helps?: Partial<Record<Muscle, string>> }

export const EXERCISES: Exercise[] = [
  { id: 'barbell_bench_press', name: 'Barbell bench press', main: 'chest', helpers: ['triceps', 'shoulders'], part: 'middle', helps: { shoulders: 'front' } },
  { id: 'machine_chest_press', name: 'Machine chest press', main: 'chest', helpers: ['triceps', 'shoulders'], part: 'middle', helps: { shoulders: 'front' } },
  { id: 'incline_dumbbell_press', name: 'Incline dumbbell press', main: 'chest', helpers: ['triceps', 'shoulders'], part: 'upper', helps: { shoulders: 'front' } },
  { id: 'dumbbell_fly', name: 'Dumbbell fly', main: 'chest', helpers: ['shoulders'], part: 'middle', helps: { shoulders: 'front' } },
  { id: 'push_up', name: 'Push-up', main: 'chest', helpers: ['triceps', 'shoulders', 'core'], part: 'middle', helps: { shoulders: 'front' } },
  { id: 'chest_dip', name: 'Chest dip', main: 'chest', helpers: ['triceps', 'shoulders'], part: 'lower', helps: { shoulders: 'front' } },
  { id: 'lat_pulldown', name: 'Lat pulldown', main: 'back', helpers: ['biceps'], part: 'lats' },
  { id: 'pull_up', name: 'Pull-up', main: 'back', helpers: ['biceps'], part: 'lats' },
  { id: 'seated_cable_row', name: 'Seated cable row', main: 'back', helpers: ['biceps', 'shoulders'], part: 'middle back', helps: { shoulders: 'rear' } },
  { id: 'barbell_row', name: 'Barbell row', main: 'back', helpers: ['biceps'], part: 'middle back', helps: { back: 'lower back' } },
  { id: 'dumbbell_shrug', name: 'Dumbbell shrug', main: 'back', helpers: [], part: 'upper traps' },
  { id: 'back_extension', name: 'Back extension', main: 'back', helpers: ['glutes', 'hamstrings'], part: 'lower back' },
  { id: 'overhead_press', name: 'Overhead press', main: 'shoulders', helpers: ['triceps'], part: 'front' },
  { id: 'dumbbell_lateral_raise', name: 'Dumbbell lateral raise', main: 'shoulders', helpers: [], part: 'side' },
  { id: 'rear_delt_fly', name: 'Rear delt fly', main: 'shoulders', helpers: ['back'], part: 'rear', helps: { back: 'middle back' } },
  { id: 'incline_dumbbell_curl', name: 'Incline dumbbell curl', main: 'biceps', helpers: [], part: 'long head' },
  { id: 'preacher_curl', name: 'Preacher curl', main: 'biceps', helpers: [], part: 'short head' },
  { id: 'hammer_curl', name: 'Hammer curl', main: 'biceps', helpers: [], part: 'brachialis' },
  { id: 'overhead_cable_extension', name: 'Overhead cable extension', main: 'triceps', helpers: [], part: 'long head' },
  { id: 'cable_pushdown', name: 'Cable pushdown', main: 'triceps', helpers: [], part: 'side head' },
  { id: 'barbell_back_squat', name: 'Barbell back squat', main: 'quads', helpers: ['glutes'], part: 'vasti' },
  { id: 'leg_press', name: 'Leg press', main: 'quads', helpers: ['glutes'], part: 'vasti' },
  { id: 'leg_extension', name: 'Leg extension', main: 'quads', helpers: [], part: 'rectus femoris' },
  { id: 'bulgarian_split_squat', name: 'Bulgarian split squat', main: 'glutes', helpers: ['quads'], part: 'gluteus maximus' },
  { id: 'romanian_deadlift', name: 'Romanian deadlift', main: 'hamstrings', helpers: ['glutes', 'back'], part: 'hip side', helps: { back: 'lower back' } },
  { id: 'seated_leg_curl', name: 'Seated leg curl', main: 'hamstrings', helpers: ['calves'], part: 'knee side' },
  { id: 'lying_leg_curl', name: 'Lying leg curl', main: 'hamstrings', helpers: ['calves'], part: 'knee side' },
  { id: 'hip_thrust', name: 'Hip thrust', main: 'glutes', helpers: ['hamstrings'], part: 'gluteus maximus' },
  { id: 'cable_hip_abduction', name: 'Cable hip abduction', main: 'glutes', helpers: [], part: 'gluteus medius' },
  { id: 'standing_calf_raise', name: 'Standing calf raise', main: 'calves', helpers: [], part: 'gastrocnemius' },
  { id: 'seated_calf_raise', name: 'Seated calf raise', main: 'calves', helpers: [], part: 'soleus' },
  { id: 'cable_crunch', name: 'Cable crunch', main: 'core', helpers: [], part: 'front abs' },
  { id: 'plank', name: 'Plank', main: 'core', helpers: ['shoulders'], part: 'deep core' },
  { id: 'side_plank', name: 'Side plank', main: 'core', helpers: ['shoulders'], part: 'obliques' },
]
