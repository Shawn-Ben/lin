import { MUSCLES, type Muscle } from '../engine/exercises.ts'
import type { Level } from '../engine/levels.ts'
import type { Levels } from '../lib/progress.ts'

export type RankUp = { who: Muscle | 'overall'; level: Level; also: Muscle[] }

// The biggest new rank, with any other muscles that also moved up a rank
export function rankUpBetween(was: Levels, now: Levels): RankUp | null {
  const up = MUSCLES.filter((m) => now.of[m].rank > was.of[m].rank).sort((a, b) => now.of[b].xp - now.of[a].xp)
  if (now.overall.rank > was.overall.rank) return { who: 'overall', level: now.overall, also: up }
  return up.length ? { who: up[0], level: now.of[up[0]], also: up.slice(1) } : null
}
