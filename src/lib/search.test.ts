import { expect, test } from 'vitest'
import type { BankFood } from './foodBank.ts'
import { searchAll } from './search.ts'
import { emptyData, type Data } from './store.ts'

const food = (name: string, type: BankFood['type'] = 'Meat') => ({ id: name, name, type, serving: '100 g', amount: 100, unit: 'g', kcal: 100, protein: 1, carbs: 1, fat: 1 }) as unknown as BankFood
const FOODS = [food('Chicken breast, cooked'), food('Chicken breast, raw'), food('Egg, boiled', 'Egg'), food('Water spinach', 'Vegetable')]
const data: Data = { ...emptyData(), dishes: [{ id: 'd', name: 'Lola’s chicken adobo', servings: 4, cooked: null, parts: [] }] }
const find = (typed: string, change: Partial<Data> = {}, account = true) => searchAll(typed, { data: { ...data, ...change }, today: '2027-01-03', foods: FOODS, account })
const names = (typed: string, title: string) => find(typed).find((f) => f.title === title)?.hits.map((h) => h.name) ?? []

test('finds foods, dishes and recipes with one word', () => {
  expect(names('chicken', 'Foods')).toEqual(['Chicken breast, cooked', 'Chicken breast, raw'])
  expect(names('chicken', 'My dishes')).toEqual(['Lola’s chicken adobo'])
  expect(names('chicken', 'Recipes').length).toBeGreaterThan(0)
  expect(names('lolas adobo', 'My dishes')).toHaveLength(1)
})
test('finds exercises however you write them, and by muscle', () => {
  for (const typed of ['push up', 'Push-ups', 'pushup', 'pushups']) expect(names(typed, 'Exercises')).toContain('Push-up')
  expect(names('lats', 'Exercises')).toContain('Lat pulldown')
})
test('finds settings by what people call them', () => {
  expect(names('dark mode', 'In Lin')).toContain('Theme maker')
  expect(names('notifications', 'In Lin')).toContain('Reminders')
  expect(find('reminders', {}, false).flatMap((f) => f.hits.map((h) => h.name))).not.toContain('Reminders') // needs an account
})
test('the best match comes first', () => {
  expect(find('water')[0]).toMatchObject({ title: 'In Lin', hits: [{ name: 'Water' }] })
  expect(find('egg')[0].title).toBe('Foods')
})
test('says which page something is on, also after you moved or removed it', () => {
  const note = (change: Partial<Data>) => find('sleep', change).find((f) => f.title === 'In Lin')!.hits.find((h) => h.name === 'Sleep')!.note
  expect(note({})).toBe('On Home')
  const gone = { order: ['water'], hidden: ['sleep'], sizes: {} }
  expect(note({ pages: { home: gone } })).toMatch(/Tap to add it back/)
  expect(note({ pages: { home: gone, diet: { order: ['sleep'], hidden: [], sizes: {} } } })).toBe('On Diet')
})
test('nothing typed, nothing found', () => {
  expect(find('  ')).toEqual([])
  expect(find('zzzz')).toEqual([])
})
