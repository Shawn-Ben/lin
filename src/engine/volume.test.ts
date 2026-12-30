import { expect, test } from 'vitest'
import spec from '../../engine_spec.json'
import { EXERCISES, MUSCLES, PARTS, type Muscle } from './exercises.ts'
import { partSets, volumeTier, weeklySets } from './volume.ts'

const partOf = spec.lookups.helperPartMap as Record<string, string>
const tracked = spec.lookups.helperMuscleMap as Record<string, Muscle | null>
const track = (names: string[]) => names.map((n) => tracked[n]).filter((m) => m !== null)

test('the exercise list matches the approved spec', () => {
  expect([...MUSCLES]).toEqual(spec.$defs.muscle.enum)
  expect(EXERCISES).toEqual(
    spec.lookups.exercises.items.map((e) => ({
      id: e.id,
      name: e.name,
      main: e.primaryMuscle,
      helpers: [...new Set(track(e.secondaryMuscles))].filter((m) => m !== e.primaryMuscle),
      part: e.region,
      ...(e.secondaryMuscles.some((n) => partOf[n]) && { helps: Object.fromEntries(e.secondaryMuscles.filter((n) => partOf[n]).map((n) => [tracked[n], partOf[n]])) }),
    })),
  )
  expect(PARTS).toEqual(spec.lookups.muscleParts.items)
})

test('every specific muscle has an exercise, and every exercise has a specific muscle', () => {
  for (const m of MUSCLES) expect(new Set(EXERCISES.filter((e) => e.main === m).map((e) => e.part))).toEqual(new Set(PARTS[m].map((p) => p.id)))
  for (const e of EXERCISES) for (const [m, part] of Object.entries(e.helps ?? {})) expect(PARTS[m as Muscle].map((p) => p.id)).toContain(part)
})

test('sets land on the right part of a group', () => {
  const set = (id: string, times: number, rpe = 8) => {
    const { main, helpers } = EXERCISES.find((e) => e.id === id)!
    return Array.from({ length: times }, () => ({ exercise: id, main, helpers, rpe }))
  }
  const week = [...set('barbell_bench_press', 4), ...set('rear_delt_fly', 3), ...set('barbell_row', 2), ...set('plank', 2), ...set('dumbbell_lateral_raise', 3, 5)]
  expect(partSets(week, 'shoulders')).toEqual({ of: { front: 2, side: 0, rear: 3 }, loose: 1 }) // the easy lateral raises don't count, the planks don't say which part
  expect(partSets(week, 'back')).toEqual({ of: { lats: 0, 'middle back': 3.5, 'upper traps': 0, 'lower back': 1 }, loose: 0 })
  expect(partSets(week, 'triceps')).toEqual({ of: { 'long head': 0, 'side head': 0 }, loose: 2 })
  // Logged before the lower back counted: it stays the way it was
  expect(partSets([{ exercise: 'romanian_deadlift', main: 'hamstrings', helpers: ['glutes'], rpe: 8 }], 'back')).toEqual({ of: { lats: 0, 'middle back': 0, 'upper traps': 0, 'lower back': 0 }, loose: 0 })
  expect(partSets(set('romanian_deadlift', 1), 'back').of['lower back']).toBe(0.5)
  // An exercise a newer version added
  expect(partSets([{ exercise: 'new_thing', main: 'chest', helpers: ['core'], rpe: 8 }], 'chest').loose).toBe(0)
})

test('weekly sets match every worked example in the spec', () => {
  for (const { input, output } of spec.modules.weeklyVolume.examples) {
    const total = weeklySets(
      input.sets.map((s) => ({
        main: s.primaryMuscle as Muscle,
        helpers: track(s.helperMuscles),
        rpe: s.rpe,
      })),
    )
    for (const m of output.muscles) {
      expect(total[m.muscle as Muscle]).toBe(m.hardSets)
      expect(volumeTier(m.hardSets)).toBe(m.tier)
    }
  }
})
