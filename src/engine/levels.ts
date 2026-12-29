import { MUSCLES, type Muscle } from './exercises.ts'
import { HARD_SET_MIN_RPE, type LoggedSet } from './volume.ts'

// Where two ranks share a level (Bronze ends at 30, Iron starts at 31, but Copper and Bronze both had 15), the higher rank starts there.
export const RANKS = [
  { name: 'Beginner', from: 1 },
  { name: 'Copper', from: 6 },
  { name: 'Bronze', from: 15 },
  { name: 'Iron', from: 31 },
  { name: 'Silver', from: 51 },
  { name: 'Gold', from: 76 },
  { name: 'Platinum', from: 101 },
  { name: 'Diamond', from: 126 },
  { name: 'Titanium', from: 151 },
  { name: 'Pro', from: 200 },
  { name: 'Master', from: 250 },
  { name: 'Grandmaster', from: 300 },
  { name: 'Legend', from: 350 },
  { name: 'Mythic', from: 400 },
  { name: 'Ascendant', from: 500 },
  { name: 'Radiant', from: 600 },
  { name: 'Zenith', from: 800 },
  { name: 'Zenith Immortal', from: 1000 },
  { name: 'Zenith Immortal++', from: 20000 },
] as const

// XP for one set. Helping muscles get half, the same as in the weekly set count.
const HARD = 10
const EASY = 2
// More than 20 hard sets a week for one muscle is where the spec starts to warn, so it earns nothing extra. Rest days cost nothing.
export const WEEKLY_MOST = 20 * HARD

export type Xp = Record<Muscle, number>

// One list of sets per calendar week
export function xpFrom(weeks: LoggedSet[][]): Xp {
  const total = Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Xp
  for (const sets of weeks) {
    const week: Partial<Xp> = {}
    for (const { main, helpers, rpe } of sets) {
      const xp = rpe >= HARD_SET_MIN_RPE ? HARD : EASY
      week[main] = (week[main] ?? 0) + xp
      for (const m of new Set(helpers)) if (m !== main) week[m] = (week[m] ?? 0) + xp / 2
    }
    for (const m of MUSCLES) total[m] += Math.min(WEEKLY_MOST, week[m] ?? 0)
  }
  return total
}

// A muscle that gets 10 hard sets a week earns 100 XP. At that pace: Copper in 2 weeks, Bronze in 6 weeks, Silver in 7 months, Gold in a year.
// Each level costs a little more than the last, until it levels off at 100 XP.
const STEEP = 75 // levels
export function xpToReach(level: number): number {
  const n = level - 1
  const early = Math.min(n, STEEP)
  return Math.round(38 * early + 0.42 * early * (early - 1)) + 100 * (n - early)
}

export type Level = { level: number; rank: number; xp: number; into: number; need: number } // into / need = progress to the next level
export function levelOf(xp: number): Level {
  let low = 1
  let high = 2
  while (xpToReach(high) <= xp) high *= 2
  while (high - low > 1) {
    const mid = (low + high) >> 1
    if (xpToReach(mid) <= xp) low = mid
    else high = mid
  }
  const start = xpToReach(low)
  return { level: low, rank: RANKS.findLastIndex((r) => r.from <= low), xp, into: xp - start, need: xpToReach(low + 1) - start }
}

// Your overall level is the average of all muscles, so training everything counts most
export const overall = (xp: Xp): Level => levelOf(MUSCLES.reduce((sum, m) => sum + xp[m], 0) / MUSCLES.length)

// How brightly a muscle glows on the body: 0 = never trained, a dull ember for beginners, white-hot from Titanium on
export function heatOf({ level, rank, xp }: Level): number {
  if (xp <= 0) return 0
  const next = RANKS[rank + 1]?.from ?? Infinity
  const part = (level - RANKS[rank].from) / (next - RANKS[rank].from)
  return 1.2 * (1 - Math.exp(-(rank + part + 0.35) / 5))
}
