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
  // Added on 2027-01-02, so that every specific muscle has something for the gym, dumbbells and no gear
  { id: 'incline_barbell_press', name: 'Incline barbell press', main: 'chest', helpers: ['triceps', 'shoulders'], part: 'upper', helps: { shoulders: 'front' } },
  { id: 'dumbbell_bench_press', name: 'Dumbbell bench press', main: 'chest', helpers: ['triceps', 'shoulders'], part: 'middle', helps: { shoulders: 'front' } },
  { id: 'high_cable_fly', name: 'High-to-low cable fly', main: 'chest', helpers: ['shoulders'], part: 'lower', helps: { shoulders: 'front' } },
  { id: 'bridge_dumbbell_press', name: 'Glute bridge floor press', main: 'chest', helpers: ['triceps', 'shoulders'], part: 'lower', helps: { shoulders: 'front' } },
  { id: 'decline_push_up', name: 'Decline push-up (feet up)', main: 'chest', helpers: ['triceps', 'shoulders', 'core'], part: 'upper', helps: { shoulders: 'front' } },
  { id: 'incline_push_up', name: 'Incline push-up (hands up)', main: 'chest', helpers: ['triceps', 'shoulders', 'core'], part: 'lower', helps: { shoulders: 'front' } },
  { id: 'deadlift', name: 'Deadlift', main: 'back', helpers: ['glutes', 'hamstrings'], part: 'lower back' },
  { id: 'barbell_shrug', name: 'Barbell shrug', main: 'back', helpers: [], part: 'upper traps' },
  { id: 'dumbbell_row', name: 'One-arm dumbbell row', main: 'back', helpers: ['biceps'], part: 'lats', helps: { back: 'middle back' } },
  { id: 'incline_dumbbell_row', name: 'Chest-supported dumbbell row', main: 'back', helpers: ['biceps', 'shoulders'], part: 'middle back', helps: { shoulders: 'rear' } },
  { id: 'backpack_row', name: 'Backpack row', main: 'back', helpers: ['biceps'], part: 'lats', helps: { back: 'middle back' } },
  { id: 'inverted_row', name: 'Inverted row', main: 'back', helpers: ['biceps', 'shoulders'], part: 'middle back', helps: { shoulders: 'rear' } },
  { id: 'iyt_raise', name: 'I-Y-T raise', main: 'back', helpers: ['shoulders'], part: 'middle back', helps: { shoulders: 'rear' } },
  { id: 'backpack_shrug', name: 'Backpack shrug', main: 'back', helpers: [], part: 'upper traps' },
  { id: 'superman', name: 'Superman', main: 'back', helpers: ['glutes'], part: 'lower back' },
  { id: 'cable_lateral_raise', name: 'Cable lateral raise', main: 'shoulders', helpers: [], part: 'side' },
  { id: 'face_pull', name: 'Face pull', main: 'shoulders', helpers: ['back'], part: 'rear', helps: { back: 'middle back' } },
  { id: 'reverse_machine_fly', name: 'Reverse machine fly', main: 'shoulders', helpers: ['back'], part: 'rear', helps: { back: 'middle back' } },
  { id: 'bent_arm_lateral_raise', name: 'Bent-arm lateral raise', main: 'shoulders', helpers: [], part: 'side' },
  { id: 'pike_push_up', name: 'Pike push-up', main: 'shoulders', helpers: ['triceps'], part: 'front' },
  { id: 'bottle_lateral_raise', name: 'Water bottle lateral raise', main: 'shoulders', helpers: [], part: 'side' },
  { id: 'wall_lateral_hold', name: 'Wall lateral raise hold', main: 'shoulders', helpers: [], part: 'side' },
  { id: 'reverse_snow_angel', name: 'Reverse snow angel', main: 'shoulders', helpers: ['back'], part: 'rear', helps: { back: 'middle back' } },
  { id: 'behind_body_cable_curl', name: 'Behind-the-body cable curl', main: 'biceps', helpers: [], part: 'long head' },
  { id: 'dumbbell_curl', name: 'Dumbbell curl', main: 'biceps', helpers: [], part: 'long head' },
  { id: 'concentration_curl', name: 'Concentration curl', main: 'biceps', helpers: [], part: 'short head' },
  { id: 'spider_curl', name: 'Spider curl', main: 'biceps', helpers: [], part: 'short head' },
  { id: 'reverse_curl', name: 'Reverse curl', main: 'biceps', helpers: [], part: 'brachialis' },
  { id: 'backpack_curl', name: 'Backpack curl', main: 'biceps', helpers: [], part: 'long head' },
  { id: 'self_resisted_curl', name: 'Self-resisted curl', main: 'biceps', helpers: [], part: 'short head' },
  { id: 'towel_curl', name: 'Towel curl', main: 'biceps', helpers: [], part: 'brachialis' },
  { id: 'lying_triceps_extension', name: 'Lying triceps extension', main: 'triceps', helpers: [], part: 'long head' },
  { id: 'dumbbell_overhead_extension', name: 'Dumbbell overhead extension', main: 'triceps', helpers: [], part: 'long head' },
  { id: 'dumbbell_kickback', name: 'Dumbbell kickback', main: 'triceps', helpers: [], part: 'side head' },
  { id: 'diamond_push_up', name: 'Diamond push-up (hands close)', main: 'triceps', helpers: ['chest', 'shoulders'], part: 'side head', helps: { shoulders: 'front' } },
  { id: 'chair_dip', name: 'Chair dip', main: 'triceps', helpers: ['chest', 'shoulders'], part: 'side head', helps: { shoulders: 'front' } },
  { id: 'backpack_overhead_extension', name: 'Backpack overhead extension', main: 'triceps', helpers: [], part: 'long head' },
  { id: 'goblet_squat', name: 'Goblet squat', main: 'quads', helpers: ['glutes'], part: 'vasti' },
  { id: 'bodyweight_squat', name: 'Bodyweight squat', main: 'quads', helpers: ['glutes'], part: 'vasti' },
  { id: 'split_squat', name: 'Split squat', main: 'quads', helpers: ['glutes'], part: 'vasti' },
  { id: 'straight_leg_raise', name: 'Seated straight-leg raise', main: 'quads', helpers: [], part: 'rectus femoris' },
  { id: 'reverse_nordic', name: 'Reverse Nordic curl', main: 'quads', helpers: [], part: 'rectus femoris' },
  { id: 'dumbbell_leg_curl', name: 'Dumbbell leg curl', main: 'hamstrings', helpers: ['calves'], part: 'knee side' },
  { id: 'straight_leg_bridge', name: 'Straight-leg bridge', main: 'hamstrings', helpers: ['glutes'], part: 'hip side' },
  { id: 'one_leg_deadlift', name: 'One-leg Romanian deadlift', main: 'hamstrings', helpers: ['glutes'], part: 'hip side' },
  { id: 'sliding_leg_curl', name: 'Sliding leg curl', main: 'hamstrings', helpers: ['glutes', 'calves'], part: 'knee side' },
  { id: 'nordic_curl', name: 'Nordic curl', main: 'hamstrings', helpers: ['calves'], part: 'knee side' },
  { id: 'hip_abduction_machine', name: 'Hip abduction machine', main: 'glutes', helpers: [], part: 'gluteus medius' },
  { id: 'side_lying_leg_raise', name: 'Side-lying leg raise', main: 'glutes', helpers: [], part: 'gluteus medius' },
  { id: 'side_step_up', name: 'Side step-up', main: 'glutes', helpers: ['quads'], part: 'gluteus medius' },
  { id: 'one_leg_calf_raise', name: 'One-leg calf raise', main: 'calves', helpers: [], part: 'gastrocnemius' },
  { id: 'dumbbell_seated_calf_raise', name: 'Seated dumbbell calf raise', main: 'calves', helpers: [], part: 'soleus' },
  { id: 'bent_knee_calf_raise', name: 'Bent-knee calf raise', main: 'calves', helpers: [], part: 'soleus' },
  { id: 'hanging_knee_raise', name: 'Hanging knee raise', main: 'core', helpers: [], part: 'front abs' },
  { id: 'cable_wood_chop', name: 'Cable wood chop', main: 'core', helpers: [], part: 'obliques' },
  { id: 'crunch', name: 'Crunch', main: 'core', helpers: [], part: 'front abs' },
  { id: 'reverse_crunch', name: 'Reverse crunch', main: 'core', helpers: [], part: 'front abs' },
  { id: 'bicycle_crunch', name: 'Bicycle crunch', main: 'core', helpers: [], part: 'obliques' },
  { id: 'dead_bug', name: 'Dead bug', main: 'core', helpers: [], part: 'deep core' },
]
