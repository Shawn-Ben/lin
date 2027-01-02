import { expect, test } from 'vitest'
import type { Answers } from './answers.ts'
import { addDays } from './dates.ts'
import { comparisons, figureOf, isRested, levelsOf, nextSaturday, restOf, shapeOf, stakeFor, trainedDays, weekStreaks, weighInDue } from './progress.ts'
import { emptyData, getState, logToday, openStore, setTrainDays, upgrade, type Data, type Day, type DoneSet } from './store.ts'

const SATURDAY = '2027-01-02'
const bench: DoneSet = { exercise: 'barbell_bench_press', main: 'chest', helpers: ['triceps', 'shoulders'], rpe: 8, kg: 50, reps: 10 }
const day = (part: Partial<Day>): Day => ({ kcal: 0, protein: 0, foods: [], water: 0, steps: 0, workout: 0, sleep: 0, weight: null, sets: [], closed: [], ...part })
const withDays = (days: Record<string, Partial<Day>>, part: Partial<Data> = {}): Data => ({ ...emptyData(), days: Object.fromEntries(Object.entries(days).map(([k, d]) => [k, day(d)])), ...part })
const answers: Answers = { sex: 'female', age: 20, cm: 165, kg: 60, activity: 'light', care: false, bigDays: [], foods: [], dreamKg: 55, muscles: [], aim: 'lose', day: SATURDAY, planned: true }

test('levels come from all logged sets, and can be read for an earlier day', () => {
  const data = withDays({ '2026-12-21': { sets: Array(10).fill(bench) }, '2026-12-30': { sets: Array(10).fill(bench) } })
  expect(levelsOf(data, SATURDAY).of.chest.xp).toBe(200)
  expect(levelsOf(data, '2026-12-22').of.chest.xp).toBe(100)
  expect(levelsOf(data, SATURDAY).of.back.level).toBe(1)
  expect(levelsOf(data, SATURDAY).heat[0]).toBeGreaterThan(levelsOf(data, SATURDAY).heat[4])
})
test('the weekly cap counts per calendar week, across days', () => {
  expect(levelsOf(withDays({ '2026-12-28': { sets: Array(15).fill(bench) }, '2026-12-30': { sets: Array(15).fill(bench) } }), SATURDAY).of.chest.xp).toBe(200)
})
test('a muscle is rested after 2 days, and easy sets do not count', () => {
  const rest = restOf(withDays({ '2026-12-30': { sets: [bench] }, '2027-01-01': { sets: [{ ...bench, main: 'back', helpers: ['biceps'] }, { ...bench, main: 'core', helpers: [], rpe: 5 }] } }), SATURDAY)
  expect(rest).toMatchObject({ chest: 3, triceps: 3, back: 1, biceps: 1, core: null })
  expect([rest.chest, rest.back, rest.core].map(isRested)).toEqual([true, false, true])
})
test('week streaks: this week does not break it, a missed week does', () => {
  const data = withDays({}, { trainWeeks: ['2026-11-23', '2026-11-30', '2026-12-07', '2026-12-21'] })
  expect(weekStreaks(data, SATURDAY)).toEqual({ now: 1, best: 3 })
  expect(weekStreaks({ ...data, trainWeeks: [...data.trainWeeks, '2026-12-28'] }, SATURDAY)).toEqual({ now: 2, best: 3 })
  expect(weekStreaks(withDays({}), SATURDAY)).toEqual({ now: 0, best: 0 })
})
test('logging sets ticks the week, and undoing them unticks it', () => {
  openStore('progress-test')
  setTrainDays(1)
  logToday(() => ({ sets: [bench] }))
  expect(getState().data.trainWeeks).toHaveLength(1)
  expect(trainedDays(getState().data, getState().today)).toEqual([getState().today])
  logToday(() => ({ sets: [] }))
  expect(getState().data.trainWeeks).toEqual([])
})
test('weeks trained before the weekly goal existed count too', () => {
  const { trainWeeks: _, ...old } = withDays({ '2026-12-21': { sets: [bench] }, '2026-12-23': { sets: [bench] }, '2026-12-25': { sets: [bench] }, '2026-12-28': { sets: [bench] } })
  expect(upgrade(old)!.trainWeeks).toEqual(['2026-12-21'])
  expect(upgrade({ ...old, trainWeeks: [] })!.trainWeeks).toEqual([])
})
test('the body follows the weight', () => {
  expect(shapeOf(22 * 1.65 ** 2, 165)).toBeCloseTo(0)
  expect(shapeOf(27 * 1.65 ** 2, 165)).toBeGreaterThan(0.3) // overweight has to show
  expect(shapeOf(45 * 1.65 ** 2, 165)).toBe(1)
  expect(shapeOf(15 * 1.65 ** 2, 165)).toBe(-1)
  expect(shapeOf(19 * 1.65 ** 2, 165, 14)).toBeCloseTo(0, 0)
  const data = withDays({ '2026-12-20': { weight: 80 }, '2026-12-27': { weight: 72 } }, { answers })
  expect(figureOf(data).shape).toBeLessThan(figureOf(data, 80).shape)
  expect(figureOf(data).sex).toBe('female')
  expect(figureOf({ ...data, figure: 'male' }).sex).toBe('male')
  expect(figureOf({ ...data, answers: { ...answers, care: true } }).shape).toBe(0)
  expect(figureOf({ ...data, answers: 'later' }).shape).toBe(0)
  expect(figureOf({ ...data, answers: { ...answers, cm: null, age: null } })).toEqual({ sex: 'female', tall: 1, shape: 0 }) // skipped
})
test('the weigh-in asks on Saturday, and on Sunday when it was missed', () => {
  const data = withDays({ '2026-12-26': { weight: 60 } }, { answers })
  expect(weighInDue(data, '2027-01-01')).toBe(null)
  expect(weighInDue(data, SATURDAY)).toBe(SATURDAY)
  expect(weighInDue(data, '2027-01-03')).toBe(SATURDAY)
  expect(weighInDue(data, '2027-01-04')).toBe(null)
  expect(weighInDue({ ...data, weighSkip: SATURDAY }, '2027-01-03')).toBe(null)
  expect(weighInDue(withDays({ [SATURDAY]: { weight: 60 } }, { answers }), '2027-01-03')).toBe(null)
  expect(weighInDue({ ...data, answers: { ...answers, care: true } }, SATURDAY)).toBe(null)
  expect([0, 1, 2, 3, 4, 5, 6, 7].map((n) => nextSaturday(addDays('2026-12-28', n)))).toEqual([...Array(5).fill(SATURDAY), '2027-01-09', '2027-01-09', '2027-01-09'])
})
test('compares with the first weigh-in and with the week before', () => {
  const data = withDays({ '2026-12-01': { weight: 80 }, '2026-12-26': { weight: 78 }, '2026-12-29': { weight: 77.5 }, [SATURDAY]: { weight: 77 } })
  expect(comparisons(data, SATURDAY)).toEqual({ now: { day: SATURDAY, kg: 77 }, last: { day: '2026-12-26', kg: 78 }, first: { day: '2026-12-01', kg: 80 } })
  expect(comparisons(withDays({}), SATURDAY)).toBe(null)
  expect(comparisons(withDays({ [SATURDAY]: { weight: 77 } }), SATURDAY)).toMatchObject({ last: null, first: null })
})
test('a week away takes 50 XP off the overall level only, and three days in a row give half back', () => {
  const lit = { closed: ['water'] }
  const trained = { sets: Array(20).fill(bench), closed: ['workout'] } // 400 XP over 10 muscles
  const days = { '2027-02-01': trained, '2027-02-02': trained, '2027-02-08': trained, '2027-02-09': lit, '2027-02-10': lit }
  const xp = (d: Data, on: string) => levelsOf(d, on).overall.xp
  const away = withDays(days)
  const full = xp(away, '2027-02-17')
  expect(full).toBeGreaterThan(50)
  expect(xp(away, '2027-02-18')).toBe(full - 50)
  expect(levelsOf(away, '2027-02-18').of).toEqual(levelsOf(away, '2027-02-17').of)
  const back = withDays({ ...days, '2027-02-20': lit, '2027-02-21': lit, '2027-02-22': lit })
  expect(xp(back, '2027-02-21')).toBe(full - 50)
  expect(xp(back, '2027-02-22')).toBe(full - 25)
  expect(xp(back, '2027-02-17')).toBe(full) // looking back at a day from before
  expect(stakeFor(withDays(days, { answers: { ...answers, care: true } }), '2027-02-18').gone).toBe(0)
})
