import { expect, test } from 'vitest'
import { bestsOf, histories, historyOf, isNewBest, oneRepMax } from './history.ts'
import { dayOf, emptyData, type Data, type DoneSet } from './store.ts'

const set = (exercise: string, kg: number | null, reps: number, rpe = 8): DoneSet => ({ exercise, main: 'chest', helpers: [], rpe, kg, reps })
const data = (days: Record<string, DoneSet[]>): Data => ({ ...emptyData(), days: Object.fromEntries(Object.entries(days).map(([d, sets]) => [d, { ...dayOf(emptyData(), 'x'), sets }])) })
const BENCH = 'barbell_bench_press'

const mine = data({ '2027-01-01': [set(BENCH, 40, 10), set(BENCH, 40, 12)], '2027-01-04': [set(BENCH, 50, 5), set('plank', null, 40)], '2027-01-06': [set(BENCH, 45, 8)] })

test('the line goes through the heaviest set of each day', () => {
  const h = historyOf(mine, BENCH)!
  expect(h.measure).toBe('kg')
  expect(h.sessions.map((s) => [s.day, s.best, s.top.reps])).toEqual([['2027-01-01', 40, 12], ['2027-01-04', 50, 5], ['2027-01-06', 45, 8]])
  expect(bestsOf(h).top.day).toBe('2027-01-04')
  expect(bestsOf(h).total).toEqual({ day: '2027-01-01', amount: 880 })
  expect(historyOf(mine, 'plank')).toMatchObject({ measure: 'seconds', sessions: [{ best: 40 }] })
  expect(historyOf(mine, 'pull_up')).toBe(null)
  expect(histories(mine, '2027-01-08').map((x) => x.exercise)).toEqual([BENCH, 'plank'])
})

test('pull-ups with and without weight are not mixed', () => {
  const d = data({ '2027-01-01': [set('pull_up', null, 12)], '2027-01-03': [set('pull_up', 10, 5), set('pull_up', null, 8)] })
  expect(historyOf(d, 'pull_up')).toMatchObject({ measure: 'kg', sessions: [{ day: '2027-01-03', best: 10 }] })
  expect(historyOf(d, 'pull_up', '2027-01-02')).toMatchObject({ measure: 'reps', sessions: [{ best: 12 }] })
})

test('a one-rep max only comes from hard sets that are short enough (section 3.3)', () => {
  expect(oneRepMax({ kg: 100, reps: 1, rpe: 10 })).toBe(100)
  expect(oneRepMax({ kg: 80, reps: 5, rpe: 8 })).toBeCloseTo(80 / (1 - 0.0289 * 6))
  expect(oneRepMax({ kg: 80, reps: 9, rpe: 8 })).toBe(null) // 11 reps at most
  expect(oneRepMax({ kg: 80, reps: 5, rpe: 5 })).toBe(null)
  expect(oneRepMax({ kg: null, reps: 5, rpe: 9 })).toBe(null)
})

test('a new best has to beat something', () => {
  expect(isNewBest(mine, BENCH, '2027-01-04')).toBe(true)
  expect(isNewBest(mine, BENCH, '2027-01-06')).toBe(false)
  expect(isNewBest(mine, BENCH, '2027-01-01')).toBe(false) // the first time
  expect(isNewBest(data({ '2027-01-01': [set(BENCH, 40, 8)], '2027-01-02': [set(BENCH, 40, 9)] }), BENCH, '2027-01-02')).toBe(true)
  expect(isNewBest(data({ '2027-01-01': [set(BENCH, 40, 8)], '2027-01-02': [set(BENCH, 40, 8)] }), BENCH, '2027-01-02')).toBe(false)
})
