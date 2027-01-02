import { expect, test } from 'vitest'
import { addDays, type DateKey } from './dates.ts'
import { FROM, stakeOf } from './stake.ts'

const day = (n: number) => addDays('2027-02-01', n)
const days = (...n: number[]) => n.map(day)
const plenty = () => 400
const at = (closed: DateKey[], n: number, earned: (d: DateKey) => number = plenty) => stakeOf(closed, day(n), earned)

test('a week without a goal costs 50, and not a day earlier', () => {
  const closed = days(0, 1, 2) // the 7 missed days are 3 to 9
  expect(at(closed, 9)).toMatchObject({ gone: 0, losses: [], redeem: null })
  expect(at(closed, 10)).toMatchObject({ gone: 50, risk: null, redeem: { done: 0, loss: { day: day(10), lost: 50, back: 25, wonBack: null } } })
})
test('warns on the sixth and seventh day, and a goal on either one is enough', () => {
  const closed = days(0, 1, 2)
  expect(at(closed, 7).risk).toBe(null)
  expect(at(closed, 8).risk).toEqual({ amount: 50, last: day(9) })
  expect(at(closed, 9).risk).toEqual({ amount: 50, last: day(9) })
  expect(at([...closed, day(9)], 9)).toMatchObject({ gone: 0, risk: null })
  expect(at([...closed, day(9)], 16)).toMatchObject({ gone: 0, risk: { last: day(16) } })
  expect(at([...closed, day(9)], 17).gone).toBe(50)
})
test('a longer break costs nothing extra', () => {
  expect(at(days(0, 1, 2), 90).gone).toBe(50)
  expect(at(days(0, 1, 2, 30), 90).losses).toHaveLength(1)
  expect(at(days(0, 1, 2, 30, 31), 90).losses).toHaveLength(1) // two days aren't a new streak yet
})
test('one or two days are no streak, so there is nothing to lose', () => {
  expect(at(days(0), 30)).toMatchObject({ gone: 0, risk: null, redeem: null })
  expect(at(days(0, 1, 5, 6), 30).losses).toEqual([])
  expect(at([], 30).losses).toEqual([])
})
test('three days in a row win half of it back, whenever that is', () => {
  const closed = days(0, 1, 2)
  expect(at([...closed, day(40)], 40).redeem?.done).toBe(1)
  expect(at([...closed, day(40)], 41).redeem?.done).toBe(1) // today can still be reached
  expect(at([...closed, day(40)], 42).redeem?.done).toBe(0)
  expect(at([...closed, day(40), day(41)], 41)).toMatchObject({ gone: 50, redeem: { done: 2 } })
  expect(at([...closed, day(40), day(41), day(42)], 42)).toMatchObject({ gone: 25, redeem: null, losses: [{ wonBack: day(42) }] })
  expect(at([...closed, day(40), day(42), day(43)], 43)).toMatchObject({ gone: 50, redeem: { done: 2 } })
})
test('a new streak can be lost again', () => {
  const closed = days(0, 1, 2, 20, 21, 22)
  expect(at(closed, 29).gone).toBe(25)
  expect(at(closed, 30)).toMatchObject({ gone: 75, redeem: { loss: { day: day(30) } } })
})
test('never more than someone has', () => {
  expect(at(days(0, 1, 2), 10, () => 31.5)).toMatchObject({ gone: 31, redeem: { loss: { back: 16 } } })
  expect(at(days(0, 1, 2), 10, () => 0)).toMatchObject({ gone: 0, losses: [], redeem: null })
  expect(at(days(0, 1, 2), 8, () => 0).risk).toBe(null)
  expect(at(days(0, 1, 2, 20, 21, 22), 30, () => 60)).toMatchObject({ gone: 60 }) // 35 was left
})
test('only the XP from before the break counts', () => {
  const asked: DateKey[] = []
  at(days(0, 1, 2), 30, (d) => (asked.push(d), 400))
  expect(asked).toEqual([day(9)])
})
test('fixing a missed day gives everything back', () => {
  expect(at(days(0, 1, 2, 6), 12).gone).toBe(0)
})
test('days before this came out never count as missed', () => {
  const old = ['2026-12-01', '2026-12-02', '2026-12-03']
  expect(stakeOf(old, addDays(FROM, 6), plenty)).toMatchObject({ gone: 0, risk: { last: addDays(FROM, 6) } })
  expect(stakeOf(old, addDays(FROM, 4), plenty).risk).toBe(null)
  expect(stakeOf(old, addDays(FROM, 7), plenty).gone).toBe(50)
})
test('logs from a day that is still to come are left out', () => {
  expect(at(days(0, 1, 2, 20), 10).gone).toBe(50)
})
