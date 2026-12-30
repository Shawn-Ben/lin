import { WANTED_AIM, WEEKLY_AIM } from './training.ts'

// What each goal means for training and moving: formulas.md section 13.13. The calories and protein are in plan.ts.
export type Aim = 'lose' | 'lose_build' | 'keep' | 'gain' | 'build' | 'gain_build'

export type Training = {
  sets: number // hard sets a week for each muscle
  wanted: number // the same, for a muscle someone wants to build
  exercises: number // in one workout
  extra: number // how many big lifts get a 4th set. Never more than 2, so a workout stays around 45 minutes
}
export type AimRule = Training & { workouts: number; cardio: number; steps: number } // workouts and cardio minutes a week, steps a day

// For people who didn't answer the questions, and for whom Lin makes no plan
export const USUAL: Training = { sets: WEEKLY_AIM, wanted: WANTED_AIM, exercises: 5, extra: 0 }

export const AIM_RULES: Record<Aim, AimRule> = {
  lose: { sets: 8, wanted: 12, exercises: 4, extra: 0, workouts: 3, cardio: 250, steps: 10000 },
  lose_build: { ...USUAL, workouts: 3, cardio: 150, steps: 10000 },
  keep: { ...USUAL, exercises: 4, workouts: 3, cardio: 150, steps: 8000 },
  gain: { ...USUAL, workouts: 3, cardio: 150, steps: 8000 },
  build: { sets: 12, wanted: 16, exercises: 5, extra: 2, workouts: 4, cardio: 150, steps: 8000 },
  gain_build: { sets: 12, wanted: 16, exercises: 5, extra: 2, workouts: 4, cardio: 150, steps: 8000 },
}

export const builds = (aim: Aim) => aim === 'lose_build' || aim === 'build' || aim === 'gain_build'
export const loses = (aim: Aim) => aim === 'lose' || aim === 'lose_build'
export const gains = (aim: Aim) => aim === 'gain' || aim === 'gain_build'

// From 60 on, more than 8,000 steps a day adds little (S32)
export const stepsFor = (aim: Aim, age: number) => (age >= 60 ? Math.min(8000, AIM_RULES[aim].steps) : AIM_RULES[aim].steps)
