import { expect, test } from 'vitest'
import { EXERCISES } from '../engine/exercises.ts'
import { latestRecap, recapDue, recapOf, recapWeeks, weekName } from './recap.ts'
import { emptyData, type Data, type Day } from './store.ts'

const MON = '2026-12-28'
const SUN = '2027-01-03'
const bench = EXERCISES.find((e) => e.id === 'barbell_bench_press')!
const sets = (kg: number, n = 3) => Array.from({ length: n }, () => ({ exercise: bench.id, main: bench.main, helpers: bench.helpers, rpe: 8, kg, reps: 8 }))
const day = (d: Partial<Day>): Day => ({ kcal: 0, protein: 0, water: 0, steps: 0, workout: 0, sleep: 0, weight: null, foods: [], sets: [], closed: [], ...d })
const answers = { age: 28, care: false } as unknown as Data['answers']
const make = (days: Record<string, Partial<Day>>, more: Partial<Data> = {}): Data => ({ ...emptyData(), answers, ...more, days: Object.fromEntries(Object.entries(days).map(([k, d]) => [k, day(d)])) })

const WEEK = make({
  '2026-12-22': { sets: sets(50), weight: 71 },
  '2026-12-28': { sets: sets(55), kcal: 2000, protein: 100, closed: ['protein'] },
  '2026-12-30': { sets: sets(60), kcal: 1800, protein: 80, weight: 70.4 },
  '2027-01-01': { water: 2000, weight: 70.6 },
  '2027-01-03': { kcal: 300, protein: 10, steps: 4000 },
})

test('counts workouts, and averages only the days you logged', () => {
  const r = recapOf(WEEK, MON, '2027-01-04')!
  expect(r.trained).toEqual([true, false, true, false, false, false, false])
  expect([r.workouts, r.before, r.hardSets]).toEqual([2, 1, 6])
  expect(r.kcal).toEqual({ amount: (2000 + 1800 + 300) / 3, days: 3 })
  expect(r.water).toEqual({ amount: 2000, days: 1 })
  expect(r.sleep).toBe(null)
  expect(r.proteinDays).toBe(1)
})
test('today isn’t over yet, so it stays out of the averages', () => {
  const r = recapOf(WEEK, MON, SUN)!
  expect(r.unfinished).toBe(true)
  expect(r.kcal).toEqual({ amount: 1900, days: 2 })
  expect(r.steps).toBe(null)
})
test('weight is the average of the week, next to the last week that had one', () => {
  expect(recapOf(WEEK, MON, SUN)!.weight).toEqual({ kg: 70.5, change: -0.5, weeks: 1 })
  expect(recapOf(WEEK, '2026-12-21', SUN)!.weight).toEqual({ kg: 71, change: null, weeks: 0 })
})
test('a personal best shows once, with the best numbers of the week', () => expect(recapOf(WEEK, MON, SUN)!.bests).toEqual([{ exercise: bench.id, kg: 60, reps: 8 }]))
test('no calories or weight for under 18 and for people with a health reason', () => {
  for (const no of [{ age: 15, care: false }, { age: 28, care: true }]) {
    const r = recapOf({ ...WEEK, answers: no as unknown as Data['answers'] }, MON, SUN)!
    expect([r.kcal, r.weight]).toEqual([null, null])
    expect(r.workouts).toBe(2)
  }
})
test('shows on Sunday and Monday, and only when something was logged', () => {
  expect(recapDue(WEEK, '2027-01-02')).toBe(null)
  expect(recapDue(WEEK, SUN)!.monday).toBe(MON)
  expect(recapDue(WEEK, '2027-01-04')!.monday).toBe(MON)
  expect(recapDue(WEEK, '2027-01-05')).toBe(null)
  expect(recapDue(WEEK, '2027-01-10')).toBe(null)
  expect(recapDue(make({ '2026-12-30': { closed: ['water'] } }), SUN)).toBe(null)
})
test('older weeks, with this week from Sunday on', () => {
  expect(recapWeeks(WEEK, '2027-01-02')).toEqual(['2026-12-21'])
  expect(recapWeeks(WEEK, SUN)).toEqual([MON, '2026-12-21'])
  expect(latestRecap(WEEK, '2027-01-02')).toBe('2026-12-21')
  expect(latestRecap(emptyData(), SUN)).toBe(null)
})
test('the name of a week', () => {
  expect(weekName(MON)).toBe('Dec 28 to Jan 3')
  expect(weekName('2027-01-04')).toBe('Jan 4 to 10')
})
