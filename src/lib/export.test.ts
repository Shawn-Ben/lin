import { expect, test } from 'vitest'
import { NOTHING } from '../engine/food.ts'
import { toEverything, toSpreadsheet } from './export.ts'
import { emptyData, type Day } from './store.ts'

const day = (change: Partial<Day>): Day => ({ kcal: 0, protein: 0, foods: [], water: 0, steps: 0, workout: 0, sleep: 0, weight: null, sets: [], closed: [], ...change })
const food = (name: string, carbs: number | null = null) => ({ id: name, name, amount: null, unit: 'g' as const, source: 'typed' as const, nutrition: { ...NOTHING, carbs } })
const set = (exercise: string, kg: number | null, reps: number | null) => ({ exercise, kg, reps, main: 'chest' as const, helpers: [], rpe: 8 })

test('one row for each day with something in it, oldest first', () => {
  const data = { ...emptyData(), days: { '2027-01-08': day({ water: 750, weight: 70.5 }), '2027-01-07': day({}), '2027-01-02': day({ kcal: 640, foods: [food('Rice', 50.25), food('Egg, fried', 0.3)] }) } }
  expect(toSpreadsheet(data).split('\r\n')).toEqual([
    'Day,Calories (kcal),Protein (g),Carbs (g),Fat (g),Water (ml),Steps,Exercise (min),Sleep (h),Weight (kg),Food,Sets,Cardio',
    '2027-01-02,640,,50.6,,,,,,,"Rice; Egg, fried",,',
    '2027-01-08,,,,,750,,,,70.5,,,',
  ])
})

test('sets and cardio read like sentences', () => {
  const data = { ...emptyData(), days: { '2027-01-08': day({ sets: [set('barbell_bench_press', 60, 8), set('barbell_bench_press', 60, 7), set('plank', null, 45), set('pull_up', null, null)], cardio: [{ id: 'a', kind: 'run', seconds: 1800, km: 5 }] }) } }
  expect(toSpreadsheet(data)).toContain('"Barbell bench press: 60 kg x 8, 60 kg x 7; Plank: 45 s; Pull-up: 1 set","Run: 5 km, 30:00, 6:00 per km"')
})

test('a food name can’t run as a formula or break the table', () => {
  const row = (name: string) => toSpreadsheet({ ...emptyData(), days: { '2027-01-08': day({ foods: [food(name)] }) } }).split('\r\n').slice(1).join('\r\n')
  expect(row('=HYPERLINK("http://x")')).toBe(`2027-01-08,,,,,,,,,,"'=HYPERLINK(""http://x"")",,`)
  expect(row('+1')).toContain(",'+1,")
  expect(row('Two\nlines')).toContain('"Two\nlines"')
})

test('the full file can be read back', () => {
  const data = { ...emptyData(), bedtime: '22:15' }
  expect(JSON.parse(toEverything(data, { name: 'Ñora', photo: null }, '2027-01-08'))).toMatchObject({ app: 'Lin', profile: { name: 'Ñora' }, data: { bedtime: '22:15' } })
})
