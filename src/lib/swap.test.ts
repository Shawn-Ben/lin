import { expect, test } from 'vitest'
import { EXERCISES } from '../engine/exercises.ts'
import { addDays } from './dates.ts'
import { changed, flatten, unflatten } from './flat.ts'
import { emptyData, type Data, type Day } from './store.ts'
import { swapsFor } from './swap.ts'

const TODAY = '2027-01-08'
const by = (id: string) => EXERCISES.find((e) => e.id === id)!
const did = (id: string, kg: number | null = 40) => {
  const { main, helpers } = by(id)
  return [1, 2, 3].map(() => ({ exercise: id, main, helpers, rpe: 8, kg, reps: 10 }))
}
const withDays = (days: Record<string, Partial<Day>>, more: Partial<Data> = {}): Data => ({ ...emptyData(), ...more, days: days as Record<string, Day> })
const day = (sets: Day['sets']): Partial<Day> => ({ sets, foods: [], closed: [], kcal: 0, protein: 0, water: 0, steps: 0, workout: 0, sleep: 0, weight: null })
const ids = (data: Data, id: string, gear: Data['gear'] = 'gym', not: string[] = [id]) => swapsFor(data, by(id), TODAY, gear, not).swaps.map((s) => s.exercise.id)

test('everything in the list works the same muscle, the same part first', () => {
  for (const from of EXERCISES) {
    const { swaps } = swapsFor(emptyData(), from, TODAY, 'gym', [from.id])
    expect(swaps.length, from.id).toBeGreaterThan(0)
    const order = swaps.map((s) => ['part', 'muscle', 'helper'].indexOf(s.fit))
    expect(order, from.id).toEqual([...order].sort())
    for (const s of swaps) {
      expect(s.exercise.id).not.toBe(from.id)
      if (s.fit === 'helper') expect(s.exercise.helpers).toContain(from.main)
      else expect(s.exercise.main).toBe(from.main)
      expect(s.fit === 'part').toBe(s.exercise.main === from.main && s.exercise.part === from.part)
    }
  }
})
test('only what you can do with the gear that is there', () => {
  const home = ids(emptyData(), 'barbell_bench_press', 'none')
  expect(home).toContain('push_up')
  expect(home.some((id) => /barbell|machine|cable|dumbbell/.test(id))).toBe(false)
  expect(ids(emptyData(), 'barbell_bench_press', 'dumbbells')).toContain('incline_dumbbell_press')
})
test('leaves out what you did today, what comes anyway, and what hurt', () => {
  const data = withDays({ [TODAY]: day(did('push_up', null)) }, { pain: { incline_dumbbell_press: addDays(TODAY, -2) } })
  const list = ids(data, 'barbell_bench_press', 'gym', ['barbell_bench_press', 'machine_chest_press'])
  for (const id of ['push_up', 'incline_dumbbell_press', 'machine_chest_press']) expect(list).not.toContain(id)
  expect(swapsFor(data, by('barbell_bench_press'), TODAY, 'gym', ['barbell_bench_press']).sore.map((e) => e.id)).toEqual(['incline_dumbbell_press'])
})
test('brings its own last numbers, never those of the other exercise', () => {
  const data = withDays({ [addDays(TODAY, -3)]: day([...did('barbell_bench_press', 80), ...did('incline_dumbbell_press', 22.5)]) })
  const { swaps } = swapsFor(data, by('barbell_bench_press'), TODAY, 'gym', ['barbell_bench_press'])
  const known = swaps.find((s) => s.exercise.id === 'incline_dumbbell_press')!
  expect(known.last?.kg).toBe(22.5)
  expect(known.next!.kg!).toBeLessThan(30)
  expect(swaps.filter((s) => s !== known).every((s) => s.next === null)).toBe(true)
})
test('swapping back is possible', () => expect(ids(emptyData(), 'barbell_bench_press', 'gym', ['incline_dumbbell_press'])).toContain('barbell_bench_press'))
test('a swap is saved for its day and travels to your other devices', () => {
  const before = withDays({ [TODAY]: day(did('push_up', null)) })
  const after = withDays({ [TODAY]: { ...day(did('push_up', null)), swaps: { barbell_bench_press: 'push_up' } } })
  expect(changed(before, after)).toEqual([`day/${TODAY}/swap/barbell_bench_press`])
  expect(unflatten(flatten(after)).days[TODAY].swaps).toEqual({ barbell_bench_press: 'push_up' })
  expect(unflatten(flatten(before)).days[TODAY].swaps).toBeUndefined()
})
