import { expect, test } from 'vitest'
import { checkFood, NOTHING, scale, tidy, total, type Nutrition } from './food.ts'

const food = (n: Partial<Nutrition>): Nutrition => ({ ...NOTHING, ...n })

test('portion math matches the label example in formulas.md 10.4', () => {
  expect(tidy(scale(food({ kcal: 405 }), 80 / 100)).kcal).toBe(324)
})

test('missing values stay missing instead of becoming 0', () => {
  expect(total([food({ kcal: 100, fiber: 2 }), food({ kcal: 50 })])).toEqual(food({ kcal: 150, fiber: 2 }))
  expect(scale(NOTHING, 2)).toEqual(NOTHING)
})

test('quality checks from formulas.md 10.5', () => {
  const rice = { kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 }
  expect(checkFood(food(rice), 100).problem).toBe(null)
  expect(checkFood(food({ ...rice, kcal: null }), 100)).toMatchObject({ problem: null, nutrition: { kcal: expect.closeTo(125.5) } })
  expect(checkFood(food({ kcal: 130, protein: 2.7 }), 100).problem).toBe('incomplete')
  expect(checkFood(food({ ...rice, carbs: -0.4 }), 100).nutrition.carbs).toBe(0)
  expect(checkFood(food({ ...rice, carbs: -4 }), 100).problem).toBe('impossible')
  expect(checkFood(food({ ...rice, kcal: 950 }), 100).problem).toBe('impossible')
  expect(checkFood(food({ ...rice, kcal: 950 }), 400).problem).toBe('mismatch') // fine per 100 g, but the macros don't explain it
  expect(checkFood(food({ kcal: 400, protein: 40, carbs: 40, fat: 40 }), 100).problem).toBe('impossible')
})
