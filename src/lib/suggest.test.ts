import { expect, test } from 'vitest'
import { EXERCISES, MUSCLES, PARTS } from '../engine/exercises.ts'
import { AT_HOME, SPARE } from '../engine/training.ts'
import { emptyData, type Data, type Gear } from './store.ts'
import { canDo, exercisesFor } from './suggest.ts'
import { swapsFor } from './swap.ts'

const TODAY = '2027-01-02'
const GEARS: Gear[] = ['gym', 'dumbbells', 'none']

test('tapping a muscle lists only exercises for it', () => {
  const ids = (data: Data, muscle: 'shoulders' | 'chest' | 'back', part: string | null) => exercisesFor(data, TODAY, muscle, part).map((e) => e.id)
  const gym = emptyData()
  expect(ids(gym, 'shoulders', 'rear')[0]).toBe('rear_delt_fly')
  for (const e of exercisesFor(gym, TODAY, 'shoulders', 'rear')) expect([e.main, e.part]).toEqual(['shoulders', 'rear'])
  // too few of its own: then what helps it, after its own
  expect(exercisesFor({ ...gym, gear: 'none' }, TODAY, 'shoulders', 'rear').map((e) => e.part === 'rear')).toEqual([true, false, false])
  for (const e of exercisesFor(gym, TODAY, 'chest', null)) expect(e.main).toBe('chest') // enough of its own, so no helpers
  const light: Data = { ...gym, gear: 'dumbbells' }
  expect(ids(light, 'shoulders', 'rear')).toContain('rear_delt_fly')
  expect(ids(light, 'chest', null)).not.toContain('barbell_bench_press')
  expect(ids({ ...light, pain: { rear_delt_fly: TODAY } }, 'shoulders', 'rear')).not.toContain('rear_delt_fly')
})

test('no list is ever empty: every muscle has its own exercise for the gym, dumbbells and no gear', () => {
  for (const muscle of MUSCLES)
    for (const gear of GEARS) {
      for (const { id } of PARTS[muscle]) {
        const list = exercisesFor({ ...emptyData(), gear }, TODAY, muscle, id)
        expect([list[0]?.main, list[0]?.part], `${muscle} ${id} ${gear}`).toEqual([muscle, id])
        if (gear === 'gym') expect(list.length, `${muscle} ${id}`).toBeGreaterThanOrEqual(2)
      }
      // The whole group: a bit of every part, and short enough to choose from
      const group = exercisesFor({ ...emptyData(), gear }, TODAY, muscle, null)
      expect(new Set(group.map((e) => e.part)).size, `${muscle} ${gear}`).toBe(PARTS[muscle].length)
      expect(group.length).toBeLessThanOrEqual(8)
      expect(new Set(group).size).toBe(group.length)
    }
})

test('things from home are only for people without gear', () => {
  const data = emptyData()
  for (const id of AT_HOME) expect(GEARS.map((gear) => canDo(data, id, gear)), id).toEqual([false, false, true])
  for (const id of SPARE) expect(GEARS.every((gear) => canDo(data, id, gear)), id).toBe(true)
  expect(exercisesFor(data, TODAY, 'chest', 'middle').map((e) => e.id)).not.toContain('push_up')
  // what you did today stays, whatever you have now
  const day = { kcal: 0, protein: 0, foods: [], water: 0, steps: 0, workout: 0, sleep: 0, weight: null, closed: [], sets: [{ exercise: 'towel_curl', main: 'biceps' as const, helpers: [], kg: null, reps: 12, rpe: 8 }] }
  expect(exercisesFor({ ...data, days: { [TODAY]: day } }, TODAY, 'biceps', null)[0].id).toBe('towel_curl')
})

test('an exercise you added yourself is never cut from a list', () => {
  const own = { id: 'own-1', name: 'My fly', main: 'chest' as const, helpers: [], part: 'middle', gear: 'gym' as const, timed: false }
  const data = { ...emptyData(), own: [own] }
  for (const part of [null, 'middle']) expect(exercisesFor(data, TODAY, 'chest', part).map((e) => e.id)).toContain('own-1')
  expect(swapsFor(data, EXERCISES.find((e) => e.id === 'incline_dumbbell_press')!, TODAY, 'gym').swaps.map((s) => s.exercise.id)).toContain('own-1')
})
