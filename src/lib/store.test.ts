import { beforeEach, expect, test } from 'vitest'
import { NOTHING } from '../engine/food.ts'
import { sampleData } from './sample.ts'
import { dayOf, emptyData, exercisesOf, getState, lastTime, saveSets, setData, setFoods, upgrade, type DoneSet, type Food } from './store.ts'

const egg: Food = { id: 'egg', name: 'Egg', amount: 50, unit: 'g', nutrition: { ...NOTHING, kcal: 71.6, protein: 6.26 }, source: 'typed' }
const set = (exercise: string, kg: number, reps: number): DoneSet => ({ exercise, kg, reps, main: 'back', helpers: [], rpe: 8 })
const today = () => dayOf(getState().data, getState().today)

beforeEach(() => setData(() => emptyData()))

test('the calorie and protein totals follow the food list', () => {
  setFoods((f) => [...f, egg, { ...egg, id: 'egg2' }])
  expect(today()).toMatchObject({ kcal: 144, protein: 12.6 })
  setFoods((f) => f.filter((x) => x.id !== 'egg'))
  expect(today()).toMatchObject({ kcal: 72, protein: 6.3 })
  setFoods(() => [])
  expect(today()).toMatchObject({ kcal: 0, protein: 0 })
})

test('totals logged before the food list existed are kept', () => {
  const { today: key } = getState()
  setData((d) => ({ ...d, days: { [key]: { ...dayOf(d, key), kcal: 500 } } }))
  setFoods(() => [egg])
  setFoods(() => [])
  expect(today().kcal).toBe(500)
})

test('editing an exercise replaces its sets and keeps its place', () => {
  saveSets('lat_pulldown', [set('lat_pulldown', 40, 10)])
  saveSets('barbell_row', [set('barbell_row', 50, 8)])
  saveSets('lat_pulldown', [set('lat_pulldown', 40, 10), set('lat_pulldown', 42.5, 8)])
  expect(exercisesOf(today()).map((e) => [e.exercise, e.sets.length])).toEqual([['lat_pulldown', 2], ['barbell_row', 1]])
  saveSets('lat_pulldown', [])
  expect(exercisesOf(today()).map((e) => e.exercise)).toEqual(['barbell_row'])
  expect(lastTime(getState().data, 'barbell_row', getState().today)).toBe(null) // today doesn't count as last time
})

test('data saved by the first version still opens', () => {
  const { version: _, ...rest } = emptyData()
  const old = { ...rest, version: 1, layout: [{ id: 'calories', size: 'large' }, { id: 'water', size: 'small' }], days: { '2026-12-28': { kcal: 900, protein: 50, water: 0, steps: 0, workout: 0, sleep: 0, weight: null, closed: [], sets: [{ main: 'chest', helpers: [], rpe: 8 }] } } }
  const now = upgrade(old)!
  expect(now.layout.map((l) => l.id)).toEqual(['calories', 'nutrition', 'water'])
  expect(now.days['2026-12-28']).toMatchObject({ kcal: 900, foods: [], sets: [{ main: 'chest', exercise: '' }] })
  expect(upgrade(null)).toBe(null)
  expect(upgrade({ version: 99 })).toBe(null)
})

test('sample totals match the sample food list', () => {
  const { days } = sampleData()
  const day = days[Object.keys(days).sort().at(-1)!]
  expect(day.foods.reduce((sum, f) => sum + f.nutrition.kcal!, 0)).toBe(day.kcal)
  expect(day.foods.reduce((sum, f) => sum + f.nutrition.protein!, 0)).toBe(day.protein)
})
