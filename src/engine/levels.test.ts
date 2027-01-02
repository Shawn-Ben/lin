import { expect, test } from 'vitest'
import { MUSCLES } from './exercises.ts'
import { heatOf, levelOf, overallXp, RANKS, xpFrom, xpToReach } from './levels.ts'
import type { LoggedSet } from './volume.ts'

const bench: LoggedSet = { main: 'chest', helpers: ['triceps', 'shoulders'], rpe: 8 }
const rank = (level: number) => RANKS[levelOf(xpToReach(level)).rank].name

test('hard sets earn 10, helpers half, easy sets a little', () => {
  expect(xpFrom([[bench, bench]])).toMatchObject({ chest: 20, triceps: 10, shoulders: 10, back: 0 })
  expect(xpFrom([[{ ...bench, rpe: 5 }]])).toMatchObject({ chest: 2, triceps: 1 })
})
test('a muscle stops earning after 20 hard sets in a week', () => {
  expect(xpFrom([Array(35).fill(bench)]).chest).toBe(200)
  expect(xpFrom([Array(20).fill(bench), Array(15).fill(bench)]).chest).toBe(350)
})
test('the ranks start at the levels that were asked for', () => {
  const asked = { 1: 'Beginner', 5: 'Beginner', 6: 'Copper', 14: 'Copper', 15: 'Bronze', 30: 'Bronze', 31: 'Iron', 50: 'Iron', 51: 'Silver', 75: 'Silver', 76: 'Gold', 100: 'Gold', 101: 'Platinum', 125: 'Platinum', 126: 'Diamond', 150: 'Diamond', 151: 'Titanium', 199: 'Titanium', 200: 'Pro', 250: 'Master', 300: 'Grandmaster', 350: 'Legend', 400: 'Mythic', 500: 'Ascendant', 600: 'Radiant', 800: 'Zenith', 999: 'Zenith', 1000: 'Zenith Immortal', 19999: 'Zenith Immortal', 20000: 'Zenith Immortal++' }
  for (const [level, name] of Object.entries(asked)) expect([level, rank(+level)]).toEqual([level, name])
})
test('10 hard sets a week per muscle: Copper in 2 weeks, Bronze in 6, Gold in a year', () => {
  const weeks = (level: number) => xpToReach(level) / 100
  expect(weeks(6)).toBeCloseTo(2, 0)
  expect(weeks(15)).toBeCloseTo(6, 0)
  expect(weeks(51)).toBeLessThan(31)
  expect(weeks(76)).toBeCloseTo(52, 0)
})
test('levels and XP agree both ways, and every level costs something', () => {
  for (let l = 1; l < 1200; l++) {
    expect(levelOf(xpToReach(l)).level).toBe(l)
    expect(levelOf(xpToReach(l + 1) - 1).level).toBe(l)
  }
  expect(levelOf(0)).toMatchObject({ level: 1, rank: 0, into: 0, need: 38 })
})
test('overall is the average, and the glow only grows', () => {
  const xp = xpFrom([])
  xp.chest = 1000
  expect(levelOf(overallXp(xp))).toEqual(levelOf(100))
  expect(heatOf(levelOf(0))).toBe(0)
  const glow = Array.from({ length: 60 }, (_, i) => heatOf(levelOf(10 + i * 400)))
  expect(glow).toEqual(glow.toSorted((a, b) => a - b))
  expect(MUSCLES).toHaveLength(10)
})
