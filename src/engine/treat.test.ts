import { expect, test } from 'vitest'
import { bigMeal, budget, largestTreat } from './treat.ts'

test('the approved example: 2,190 kcal, 4 meals, a 950 kcal dinner', () => {
  expect(budget(2190, 4, 950)).toEqual({ treatDay: 2592, otherDays: 2123, saved: 67 })
})
test('no day goes under 1,200 and nobody saves more than 10% a day', () => {
  for (const daily of [1200, 1250, 1500, 2000, 3000, 4500])
    for (const meals of [3, 4, 5, 6]) {
      const most = largestTreat(daily, meals)
      const { otherDays, saved } = budget(daily, meals, most)
      expect(otherDays).toBeGreaterThanOrEqual(1200)
      expect(saved).toBeLessThanOrEqual(daily * 0.1)
      expect(most).toBeLessThanOrEqual(bigMeal(daily, meals))
      expect(budget(daily, meals, 9000)).toEqual(budget(daily, meals, most))
    }
})
test('at the lowest goal there is nothing to save up', () => {
  expect(budget(1200, 3, 1000)).toEqual({ treatDay: 1200, otherDays: 1200, saved: 0 })
})
