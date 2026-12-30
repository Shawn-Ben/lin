import { expect, test } from 'vitest'
import { NOTHING } from '../engine/food.ts'
import type { Dish, Food } from '../lib/store.ts'
import { asFood, fromDish, notToShare, servingOfDish, tooLight, toShare } from './dishes.ts'
import { sourceOf } from './words.ts'

const part = (id: string, amount: number, nutrition: Partial<Food['nutrition']>, source: Food['source'] = 'bank'): Food => ({ id, name: id, amount, unit: 'g', nutrition: { ...NOTHING, ...nutrition }, source })
const adobo: Dish = {
  id: 'a',
  name: 'Adobo',
  servings: 4,
  cooked: 1000,
  parts: [part('Chicken', 1000, { kcal: 1200, protein: 220, carbs: 0, fat: 32, sodium: 800 }), part('Oil', 28, { kcal: 248, protein: 0, carbs: 0, fat: 28, sodium: 0 }), part('Soy sauce', 128, { kcal: 68, protein: 10.4, carbs: 6.4, fat: 0.8 })],
}

test('one serving is everything that went in, divided by the servings', () => {
  const { nutrition } = servingOfDish(adobo)
  expect(nutrition.kcal).toBe(379)
  expect(nutrition.protein).toBeCloseTo(57.6)
  expect(nutrition.fat).toBeCloseTo(15.2)
})

test('a number that an ingredient does not list is "or more", and one that nobody lists stays empty', () => {
  const { nutrition, atLeast } = servingOfDish(adobo)
  expect(atLeast).toEqual(['sodium'])
  expect(nutrition.sodium).toBe(200)
  expect(nutrition.fiber).toBeNull()
})

test('logging one and a half servings, in servings or in grams', () => {
  expect(fromDish(adobo, 1.5)).toMatchObject({ name: 'Adobo', amount: 375, unit: 'g', homemade: true, nutrition: { kcal: 569, protein: 86.4 } })
  expect(fromDish({ ...adobo, cooked: null }, 1).amount).toBeNull()
  expect(sourceOf(fromDish(adobo, 1))).toBe('homemade')
})

test('sharing sends one serving without the ingredients, and leaves out numbers that would be too low', () => {
  const shared = toShare(adobo)
  expect(shared).toMatchObject({ name: 'Adobo', type: 'Meal', serving: '1 serving', amount: 250, kcal: 379, sodium: null, fiber: null })
  expect(shared).not.toHaveProperty('parts')
  expect(shared).not.toHaveProperty('id')
  expect(notToShare(adobo)).toEqual([])
  expect(notToShare({ ...adobo, parts: [...adobo.parts, part('Ketchup', 20, { kcal: 20 }, 'barcode')] })).toEqual(['Ketchup'])
})

test('a cooked weight that is too low for the ingredients is caught', () => {
  expect(tooLight(adobo)).toBe(false)
  expect(tooLight({ ...adobo, cooked: 100 })).toBe(true)
  expect(tooLight({ ...adobo, cooked: null })).toBe(false)
  expect(tooLight({ ...adobo, parts: [] })).toBe(false)
  expect(asFood({ ...adobo, cooked: null }).amount).toBeNull()
})
