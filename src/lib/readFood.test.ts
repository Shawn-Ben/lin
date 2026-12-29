import { expect, test } from 'vitest'
import { parseNumber } from './number.ts'
import { exampleReading, toReading } from './readFood.ts'

test('a plate becomes separate foods', () => {
  const { foods } = exampleReading('food')
  expect(foods.map((f) => [f.name, f.amount, f.source])).toEqual([['Chicken adobo', 160, 'photo'], ['White rice', 180, 'photo'], ['Fried egg', 46, 'photo']])
  expect(new Set(foods.map((f) => f.id)).size).toBe(3)
})

test('a label keeps what is not printed empty, and works out missing calories', () => {
  const { foods, servings } = toReading({ items: [{ name: '', amount: 30, unit: 'g', kcal: null, protein: 3, carbs: 20, fat: 5 }], servings_per_pack: 4 }, 'label')
  expect(servings).toBe(4)
  expect(foods[0]).toMatchObject({ name: 'Packaged food', source: 'label', kcalWorkedOut: true, nutrition: { kcal: 137, sugar: null, sodium: null } })
})

test('nonsense from the AI is dropped', () => {
  for (const bad of [null, 'hi', {}, { items: 'x' }, { items: [null, 3, { name: 'Air' }, { name: '', kcal: 5 }] }]) expect(toReading(bad, 'food').foods).toEqual([])
  const { foods, servings } = toReading({ items: [{ name: 'x'.repeat(300), amount: -5, unit: 'kg', kcal: 1e9, protein: '30', fat: 10 }], servings_per_pack: 0 }, 'food')
  expect(foods[0]).toMatchObject({ amount: null, unit: 'g', nutrition: { kcal: null, protein: null, fat: 10 } })
  expect(foods[0].name).toHaveLength(60)
  expect(servings).toBe(null)
})

test('typed numbers', () => {
  expect(['7,5', '1,500', '12.25', '', 'abc', '.', ' 80 '].map(parseNumber)).toEqual([7.5, 1500, 12.25, null, null, null, 80])
})
