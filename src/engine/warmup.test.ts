import { expect, test } from 'vitest'
import { justTheBar, warmUps } from './warmup.ts'

test('two light sets: 40% and 80% of the real weight, rounded down', () => {
  expect(warmUps('leg_press', 100, 8, false)).toEqual([{ kg: 40, reps: 6 }, { kg: 80, reps: 6 }])
  expect(warmUps('leg_press', 72.5, 8, false)).toEqual([{ kg: 27.5, reps: 6 }, { kg: 57.5, reps: 6 }]) // 29 and 58
  expect(warmUps('incline_dumbbell_press', 14, 10, false)).toEqual([{ kg: 5, reps: 6 }, { kg: 11, reps: 6 }])
})
test('only the heavier one when this muscle already worked today', () => expect(warmUps('leg_press', 100, 8, true)).toEqual([{ kg: 80, reps: 6 }]))
test('a barbell is never lighter than the bar', () => {
  expect(warmUps('barbell_bench_press', 40, 8, false)).toEqual([{ kg: 20, reps: 6 }, { kg: 30, reps: 6 }]) // 16 and 32
  expect(justTheBar('barbell_bench_press', { kg: 20, reps: 6 })).toBe(true)
  expect(justTheBar('leg_press', { kg: 20, reps: 6 })).toBe(false)
  expect(warmUps('barbell_bench_press', 22.5, 8, false)).toEqual([{ kg: 20, reps: 6 }]) // both would be the bar
  expect(warmUps('barbell_bench_press', 20, 8, false)).toEqual([])
})
test('nothing for body weight, very light weights and long sets', () => {
  expect(warmUps('push_up', null, 10, false)).toEqual([])
  expect(warmUps('leg_press', 9, 10, false)).toEqual([])
  expect(warmUps('leg_press', 60, 16, false)).toEqual([])
  expect(warmUps('leg_press', 60, null, false)).toHaveLength(2)
})
test('never as heavy as the real set, whatever the weight', () => {
  for (let kg = 1; kg <= 300; kg += 0.5)
    for (const id of ['leg_press', 'barbell_back_squat'])
      for (const warm of [true, false]) {
        const sets = warmUps(id, kg, 8, warm)
        expect(sets.every((s) => s.kg > 0 && s.kg < kg), `${id} ${kg}`).toBe(true)
        expect(sets.every((s, i) => !i || s.kg > sets[i - 1].kg)).toBe(true)
      }
})
