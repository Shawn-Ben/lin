import { expect, test } from 'vitest'
import { emptyData, type Day, type Food } from '../lib/store.ts'
import { newId } from '../lib/id.ts'
import { mealsOf } from '../lib/treats.ts'
import { again, nextDay, recentFoods } from './recent.ts'

const food = (id: string, name: string, amount = 100): Food => ({ id, name, amount, unit: 'g', nutrition: { kcal: amount, protein: 1, carbs: 1, fat: 1, fiber: null, sugar: null, sodium: null }, source: 'typed' })
const day = (...foods: Food[]) => ({ foods }) as Day
const data = {
  ...emptyData(),
  days: { '2027-01-05': day(food('1', 'Rice', 150), food('2', 'Egg')), '2027-01-07': day(food('3', 'Adobo'), food('4', 'rice ', 220), food('5', 'Quick add')), '2027-01-06': day() },
}

test('newest first, each food once with its last amount', () => {
  expect(recentFoods(data).map((f) => [f.name, f.amount])).toEqual([['rice ', 220], ['Adobo', 100], ['Egg', 100]])
  expect(recentFoods(data, 1)).toHaveLength(1)
  expect(recentFoods(emptyData())).toEqual([])
})
test('logging again makes new entries, so undo and delete touch only those', () => {
  const [copy] = again([food('1', 'Rice')])
  expect(copy).toMatchObject({ name: 'Rice', amount: 100 })
  expect(copy.id).not.toBe('1')
})
test('a copied day keeps its meals apart, and the order they were eaten in', () => {
  const at = (hour: number) => new Date(2027, 0, 7, hour).getTime()
  const eaten = [food(newId(at(8)), 'Oats', 300), food(newId(at(13)), 'Adobo', 700), food(newId(at(19)), 'Sinigang', 600)]
  expect(mealsOf(nextDay(eaten))).toEqual([8, 13, 19].map((h, i) => ({ at: at(h + 24), kcal: [300, 700, 600][i] })))
})
