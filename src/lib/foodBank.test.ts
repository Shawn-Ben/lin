import { expect, test } from 'vitest'
import { fromBank } from '../food/log.ts'
import { NOTHING } from '../engine/food.ts'
import { searchFoods, showFoods, toCook, type BankFood } from './foodBank.ts'

const food = (name: string, part: Partial<BankFood> = {}): BankFood => ({ ...NOTHING, id: name, name, type: 'Meal', serving: '1 cup', amount: 100, unit: 'g', vitamins: [], starter: false, ...part })
const bank = [food('Pineapple', { type: 'Fruit', vitamins: ['C'], sugar: 16 }), food('apple', { type: 'Fruit', sugar: 19 }), food('Crème brûlée'), food('Fried rice', { protein: 10, kcal: 238 }), food('Rice', { type: 'Rice', protein: 4.3 }), food('Whey', { protein: 25, vitamins: ['B2', 'B12'] })]
const names = (list: BankFood[]) => list.map((f) => f.name)

test('A to Z ignores capitals', () => expect(names(searchFoods(bank, ''))).toEqual(['apple', 'Crème brûlée', 'Fried rice', 'Pineapple', 'Rice', 'Whey']))
test('search finds words in any order, without accents, and by type', () => {
  expect(names(searchFoods(bank, 'apple'))).toEqual(['apple', 'Pineapple'])
  expect(names(searchFoods(bank, 'RICE'))).toEqual(['Rice', 'Fried rice'])
  expect(names(searchFoods(bank, 'rice fried'))).toEqual(['Fried rice'])
  expect(names(searchFoods(bank, 'creme'))).toEqual(['Crème brûlée'])
  expect(names(searchFoods(bank, 'fruit'))).toEqual(['apple', 'Pineapple'])
  expect(searchFoods(bank, 'zzz')).toEqual([])
})
test('"high in" keeps only foods over the line, highest first', () => {
  expect(names(showFoods(bank, '', 'protein', ''))).toEqual(['Whey', 'Fried rice'])
  expect(names(showFoods(bank, '', 'vitamins', ''))).toEqual(['Whey', 'Pineapple'])
  expect(names(showFoods(bank, 'pine', 'sugar', 'Fruit'))).toEqual(['Pineapple'])
  expect(names(showFoods(bank, '', 'az', 'Rice'))).toEqual(['Rice'])
})
test('logging one and a half servings', () => {
  const eaten = fromBank(food('Rice', { amount: 158, kcal: 205, protein: 4.3, sodium: null }), 1.5)
  expect(eaten).toMatchObject({ name: 'Rice', amount: 237, source: 'bank', nutrition: { kcal: 308, protein: 6.5, sodium: null } })
})

test('raw meat and dry rice are for cooking, a carrot or an apple is not', () => {
  const cook = ['Pork belly (liempo), raw', 'Egg, raw', 'White rice, uncooked', 'Pasta, dry', 'Mung beans (munggo), dry', 'Flour, all-purpose', 'Water spinach (kangkong), raw']
  for (const name of cook) expect([name, toCook(food(name))]).toEqual([name, true])
  for (const name of ['Carrot, raw', 'Tomato, raw', 'Red bell pepper, raw', 'White rice, cooked', 'Peanuts, dry-roasted', 'Strawberry', 'Flour tortilla']) expect([name, toCook(food(name))]).toEqual([name, false])
  expect(toCook(food('Mango, raw', { type: 'Fruit' }))).toBe(false)
})
test('while logging the cooked food comes first, while cooking the raw one', () => {
  const eggs = [food('Egg, raw'), food('Egg, boiled')]
  expect(names(searchFoods(eggs, 'egg', 'ready'))).toEqual(['Egg, boiled', 'Egg, raw'])
  expect(names(searchFoods(eggs, 'egg', 'raw'))).toEqual(['Egg, raw', 'Egg, boiled'])
})
