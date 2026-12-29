import { expect, test } from 'vitest'
import { addDays, monthOf, weekOf } from './dates.ts'
import { closestOrder, pack, type Item } from './pack.ts'
import { describeRepeat, isDue, nextDue, periodKey } from './repeat.ts'
import { streakLength } from './streak.ts'

test('weeks start on Monday and can cross a year', () => {
  expect(weekOf('2026-12-29')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  expect(monthOf('2028-02-10')).toHaveLength(29)
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
})

test('the streak survives an unfinished today and stops at a missed day', () => {
  const days = new Set(['2026-12-25', '2026-12-27', '2026-12-28'])
  expect(streakLength((d) => days.has(d), '2026-12-29')).toBe(2)
  days.add('2026-12-29')
  expect(streakLength((d) => days.has(d), '2026-12-29')).toBe(3)
  expect(streakLength(() => false, '2026-12-29')).toBe(0)
})

test('goals repeat on the chosen days', () => {
  expect(isDue({ every: 'week', on: [1] }, '2026-12-29')).toBe(true) // a Tuesday
  expect(isDue({ every: 'week', on: [0, 2] }, '2026-12-29')).toBe(false)
  expect(isDue({ every: 'month', on: [31] }, '2027-02-28')).toBe(true) // short month
  expect(isDue({ every: 'month', on: [31] }, '2027-01-30')).toBe(false)
  expect(isDue({ every: 'year', on: ['02-29'] }, '2027-02-28')).toBe(true)
  expect(nextDue({ every: 'year', on: ['12-28'] }, '2026-12-29')).toBe('2027-12-28')
})

test('"any time" goals stay done for their whole week, month or year', () => {
  const weekly = { every: 'week', on: [] } as const
  expect(periodKey({ ...weekly, on: [] }, '2026-12-28')).toBe(periodKey({ ...weekly, on: [] }, '2027-01-03'))
  expect(periodKey({ ...weekly, on: [] }, '2027-01-04')).not.toBe(periodKey({ ...weekly, on: [] }, '2027-01-03'))
  expect(periodKey({ every: 'week', on: [1] }, '2026-12-29')).toBe('2026-12-29')
  expect(periodKey({ every: 'month', on: [] }, '2026-12-29')).toBe('month 2026-12')
})

test('repeats read like plain English', () => {
  expect(describeRepeat({ every: 'week', on: [4, 0, 2] })).toBe('Mon, Wed and Fri')
  expect(describeRepeat({ every: 'week', on: [0, 1, 2, 3, 4] })).toBe('Weekdays')
  expect(describeRepeat({ every: 'month', on: [22, 1, 11] })).toBe('Monthly on the 1st, 11th and 22nd')
  expect(describeRepeat({ every: 'year', on: ['12-25'] })).toBe('Yearly on Dec 25')
})

const items: Item[] = [
  { id: 'a', size: 'large' },
  { id: 'b', size: 'small' },
  { id: 'c', size: 'wide' },
  { id: 'd', size: 'small' },
]

test('widgets fill gaps and never overlap', () => {
  const { at, rows } = pack(items, 2)
  expect(at.d).toEqual({ x: 1, y: 2, w: 1, h: 1 }) // moves up beside b
  expect(rows).toBe(4)
  for (const cols of [2, 3, 4]) {
    const cells = Object.values(pack(items, cols).at).flatMap((r) =>
      Array.from({ length: r.w * r.h }, (_, i) => `${r.x + (i % r.w)},${r.y + Math.floor(i / r.w)}`),
    )
    expect(new Set(cells).size).toBe(cells.length)
  }
})

test('dragging a widget settles: asking again with the same finger position changes nothing', () => {
  for (let cx = 0; cx <= 2; cx += 0.25)
    for (let cy = 0; cy <= 4; cy += 0.25) {
      const once = closestOrder(items, 'd', 2, cx, cy)
      const twice = closestOrder(once, 'd', 2, cx, cy)
      expect(twice).toBe(once)
    }
  expect(closestOrder(items, 'd', 2, 0.5, 0.5)[0].id).toBe('d')
})
