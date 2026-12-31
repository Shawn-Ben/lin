import { expect, test } from 'vitest'
import { NOTHING } from '../engine/food.ts'
import type { BankFood } from '../lib/foodBank.ts'
import type { Food } from '../lib/store.ts'
import { canShare, sameName, similar, toDraft } from './share.ts'

const bank = (name: string): BankFood => ({ ...NOTHING, id: name, name, type: 'Meal', serving: '1 cup', amount: 100, unit: 'g', vitamins: [], starter: false })
const FOODS = ['Chicken adobo', 'Pork adobo', 'Banana', 'White rice, cooked', 'Brown rice, cooked', 'Chicken breast, roasted, no skin', 'Pancit canton', 'Milk, whole', 'Egg, boiled'].map(bank)
const names = (typed: string, skip?: string) => similar(FOODS, typed, skip).map((f) => f.name)
const food = (part: Partial<Food>): Food => ({ id: '1', name: 'Oatmeal', amount: 200, unit: 'g', nutrition: { ...NOTHING, kcal: 300, protein: 10 }, source: 'typed', ...part })

test('finds the same food under another name', () => {
  expect(names('chicken ADOBO')[0]).toBe('Chicken adobo')
  expect(names('Adobo chicken')).toContain('Chicken adobo')
  expect(names('Bananas')).toEqual(['Banana'])
  expect(names('Pancit cantom')).toEqual(['Pancit canton'])
  expect(names('White rice')).toEqual(['White rice, cooked'])
  expect(names('Boiled eggs')).toEqual(['Egg, boiled'])
})
test('leaves different foods alone', () => {
  expect(names('Beef tapa')).toEqual([])
  expect(names('Chicken')).not.toContain('Chicken breast, roasted, no skin')
  expect(names('Oatmeal with banana')).toEqual([])
  expect(names('Egg')).toEqual(['Egg, boiled'])
  expect(names('')).toEqual([])
  expect(names('Chicken adobo', 'Chicken adobo')).not.toContain('Chicken adobo')
  expect(sameName(FOODS, ' chicken adobo ')?.name).toBe('Chicken adobo')
  expect(sameName(FOODS, 'Adobo')).toBeUndefined()
})
test('shares the numbers of one serving', () => {
  expect(toDraft(food({}))).toMatchObject({ name: 'Oatmeal', amount: 200, kcal: 300, protein: 10 })
  expect(toDraft(food({}), 100)).toMatchObject({ amount: 100, kcal: 150, protein: 5 }) // two servings were eaten
  expect(toDraft(food({ name: 'Quick add' })).name).toBe('')
  expect(toDraft(food({ name: 'Mami 🍜 “special”' })).name).toBe('Mami special')
})
test('Open Food Facts numbers are never shared', () => {
  expect(canShare(food({ source: 'barcode' }))).toBe(false)
  expect(canShare(food({ source: 'bank' }))).toBe(false)
  expect(canShare(food({ nutrition: NOTHING }))).toBe(false)
  expect(['typed', 'photo', 'label', 'usda'].every((source) => canShare(food({ source: source as Food['source'] })))).toBe(true)
})
