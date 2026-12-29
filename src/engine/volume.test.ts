import { expect, test } from 'vitest'
import spec from '../../engine_spec.json'
import { EXERCISES, MUSCLES, type Muscle } from './exercises.ts'
import { volumeTier, weeklySets } from './volume.ts'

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
    })),
  )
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
