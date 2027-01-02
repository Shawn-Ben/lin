import type { Exercise } from '../engine/exercises.ts'
import type { Next, Session } from '../engine/training.ts'
import type { DateKey } from './dates.ts'
import { allExercises } from './exercises.ts'
import { canDo, detailOf, hurts, isHard, isOwn, isSpare, nextFor } from './suggest.ts'
import { dayOf, type Data, type Gear } from './store.ts'

// Something else for the same muscle: formulas.md section 13.16
export type Fit = 'part' | 'muscle' | 'helper' // the same part of the muscle, another part of it, or only helping
export type Swap = { exercise: Exercise; fit: Fit; hard: boolean; next: Next | null; last: Session | null }

const FITS: Fit[] = ['part', 'muscle', 'helper']
const ENOUGH = 3
const MOST = 8 // other parts of the muscle only fill the list up to here

// `not` are the other exercises of a saved workout, which come anyway. `sore` were left out because they hurt.
export function swapsFor(data: Data, from: Exercise, day: DateKey, gear: Gear, not: string[] = []): { swaps: Swap[]; sore: Exercise[] } {
  const done = new Set(dayOf(data, day).sets.map((s) => s.exercise))
  const fitOf = (e: Exercise): Fit | null => (e.main === from.main ? (e.part === from.part ? 'part' : 'muscle') : e.helpers.includes(from.main) ? 'helper' : null)
  const all = allExercises(data).filter((e) => fitOf(e) && !not.includes(e.id) && !done.has(e.id) && canDo(data, e.id, gear))
  const big = detailOf(from).compound
  const swaps = all
    .filter((e) => !hurts(data, e.id, day))
    .map((exercise): Swap => {
      const known = nextFor(data, exercise.id, day)
      return { exercise, fit: fitOf(exercise)!, hard: isHard(data, exercise, day), next: known?.next ?? null, last: known?.last ?? null }
    })
    .sort(
      (a, b) =>
        FITS.indexOf(a.fit) - FITS.indexOf(b.fit) ||
        Number(a.hard) - Number(b.hard) ||
        Number(isSpare(data, a.exercise, day, gear)) - Number(isSpare(data, b.exercise, day, gear)) ||
        Number(b.last !== null) - Number(a.last !== null) ||
        Number(detailOf(b.exercise).compound === big) - Number(detailOf(a.exercise).compound === big),
    )
  // Exercises that only help count half, so they are for when there is little else
  const own = swaps.filter((s, i) => s.fit === 'part' || (s.fit === 'muscle' && (i < MOST || isOwn(data, s.exercise.id))))
  const help = own.length < ENOUGH ? swaps.filter((s) => s.fit === 'helper').slice(0, ENOUGH) : []
  return { swaps: [...own, ...help], sore: all.filter((e) => e.main === from.main && hurts(data, e.id, day)) }
}
