import { MUSCLES, PARTS, type Exercise, type Muscle } from '../engine/exercises.ts'
import { AT_HOME, DETAILS, nextLoad, SPARE, WITH_DUMBBELLS, WITHOUT_GEAR, type Detail, type Next, type Session } from '../engine/training.ts'
import { HELPER_CREDIT, weeklySets } from '../engine/volume.ts'
import { addDays, weekOf, type DateKey } from './dates.ts'
import { allExercises, isTimed } from './exercises.ts'
import { trainingOf } from './newPlan.ts'
import { answersOf, isRested, restOf } from './progress.ts'
import { dayOf, exercisesOf, setsThisWeek, type Data, type DoneSet, type Gear } from './store.ts'

// What to train today: formulas.md sections 11.3 and 13.13. Rested muscles only, the ones with the fewest sets this week first.
export type Pick = { exercise: Exercise; sets: number; next: Next | null; last: Session | null }
export type Suggested = { picks: Pick[]; muscles: Muscle[]; done: number; most: number; resting: boolean } // resting = every muscle still needs a break

const SETS = 3
const KEEP = 42 // days. Six weeks with the same exercise makes progress easy to see.
// Arms, calves and core come second: the big lifts already work the arms, and these are quick to add
const SECOND: Muscle[] = ['biceps', 'triceps', 'calves', 'core']
const HURTS = 14 // days to leave an exercise alone after it hurt

export const hurts = (data: Data, exercise: string, today: DateKey) => (data.pain[exercise] ?? '') > addDays(today, -HURTS)

// The first half year of logging counts as new to lifting
export function isBeginner(data: Data, today: DateKey) {
  const first = Object.keys(data.days).filter((d) => data.days[d].sets.length).sort()[0]
  return !first || first > addDays(today, -182)
}

// Nobody checked how hard your own exercises are, so they count as fine for beginners. One that works several muscles is a big lift.
export const detailOf = (e: Exercise): Detail => DETAILS[e.id] ?? { compound: e.helpers.length > 0, stretched: false, level: 'beginner' }
export function canDo(data: Data, exercise: string, gear: Gear): boolean {
  if (gear === 'gym') return !AT_HOME.includes(exercise)
  const needs = data.own.find((e) => e.id === exercise)?.gear
  if (needs) return needs === 'none' || needs === gear
  return (gear === 'dumbbells' ? WITH_DUMBBELLS : WITHOUT_GEAR).includes(exercise)
}
export const isRecent = (data: Data, exercise: string, today: DateKey) => Object.keys(data.days).some((d) => d > addDays(today, -KEEP) && data.days[d].sets.some((s) => s.exercise === exercise))
export const isOwn = (data: Data, id: string) => data.own.some((e) => e.id === id)
// With gear around, bodyweight exercises come last, unless you already do them
export const isSpare = (data: Data, e: Exercise, today: DateKey, gear: Gear) => gear !== 'none' && SPARE.includes(e.id) && !isRecent(data, e.id, today)
// Harder to learn than someone new to lifting should start with
export const isHard = (data: Data, e: Exercise, today: DateKey) => isBeginner(data, today) && detailOf(e).level !== 'beginner' && !isRecent(data, e.id, today)

const topSet = (sets: DoneSet[]): Session | null => {
  const known = sets.filter((s) => s.reps)
  const most = Math.max(...known.map((s) => s.kg ?? 0))
  const top = known.find((s) => (s.kg ?? 0) === most)
  return top ? { kg: top.kg, reps: top.reps!, rpe: top.rpe } : null
}

export function nextFor(data: Data, exercise: string, today: DateKey): { next: Next; last: Session } | null {
  const [last, before = null] = Object.keys(data.days)
    .filter((d) => d < today)
    .sort()
    .reverse()
    .flatMap((d) => topSet(data.days[d].sets.filter((s) => s.exercise === exercise)) ?? [])
  if (!last) return null
  if (isTimed(exercise)) return { last, next: { kg: last.kg, reps: last.reps + 5, why: 'rep' } } // seconds
  return { last, next: nextLoad(last, before, isBeginner(data, today)) }
}

export function suggest(data: Data, today: DateKey): Suggested {
  const wanted = answersOf(data)?.muscles ?? []
  const goal = trainingOf(data)
  const before = Object.fromEntries(Object.entries(data.days).filter(([d]) => d < today))
  const rest = restOf({ ...data, days: before }, today)
  const doneToday = exercisesOf(dayOf(data, today)).map((e) => e.exercise)
  const sets = weeklySets(setsThisWeek(data, today))
  const beginner = isBeginner(data, today)
  const recent = new Set(Object.keys(data.days).filter((d) => d > addDays(today, -KEEP)).flatMap((d) => data.days[d].sets.map((s) => s.exercise)))
  const thisWeek = new Set(weekOf(today).flatMap((d) => dayOf(data, d).sets.map((s) => s.exercise)))
  const all = allExercises(data)
  const fits = (e: Exercise) =>
    canDo(data, e.id, data.gear) && !doneToday.includes(e.id) && !hurts(data, e.id, today) && (!beginner || detailOf(e).level === 'beginner' || recent.has(e.id))

  const picked: Exercise[] = []
  const free = MUSCLES.filter((m) => isRested(rest[m]))
  const needOf = (m: Muscle) => {
    const aim = wanted.includes(m) ? goal.wanted : goal.sets
    return (aim - sets[m]) / aim + (wanted.includes(m) ? 0.3 : SECOND.includes(m) ? -0.2 : 0) - (sets[m] >= aim ? 9 : 0)
  }
  const worth = (e: Exercise) => {
    const { compound, stretched } = detailOf(e)
    const covered = [...thisWeek, ...picked.map((p) => p.id)].some((id) => all.some((x) => x.id === id && x.main === e.main && x.part === e.part))
    return (recent.has(e.id) ? 3 : 0) + (covered ? 0 : 2) + (compound ? 1.5 : 0) + (stretched ? 0.3 : 0) - (isSpare(data, e, today, data.gear) ? 2 : 0)
  }
  while (picked.length < goal.exercises - doneToday.length) {
    const options = free
      .filter((m) => needOf(m) > -0.2 && picked.filter((p) => p.main === m).length < 2)
      .sort((a, b) => needOf(b) - needOf(a))
      .flatMap((m) => all.filter((e) => e.main === m && !picked.includes(e) && fits(e)).sort((a, b) => worth(b) - worth(a)))
    const [best] = options
    if (!best) break
    picked.push(best)
    sets[best.main] += SETS
    for (const m of best.helpers) sets[m] += SETS * HELPER_CREDIT
  }
  // Big lifts first, while you are fresh
  picked.sort((a, b) => Number(detailOf(b).compound) - Number(detailOf(a).compound))
  // Big lifts that were already done today used up some of the 4th sets
  const extra = goal.extra - doneToday.filter((id) => dayOf(data, today).sets.filter((s) => s.exercise === id).length > SETS).length
  return {
    picks: picked.map((exercise, i) => {
      const known = nextFor(data, exercise.id, today)
      return { exercise, sets: SETS + (i < extra && detailOf(exercise).compound && !isTimed(exercise.id) ? 1 : 0), next: known?.next ?? null, last: known?.last ?? null }
    }),
    muscles: [...new Set(picked.map((e) => e.main))],
    done: doneToday.length,
    most: goal.exercises,
    resting: free.length === 0,
  }
}

// Everything for one muscle, for when someone taps it on the body. What was done today and what someone
// added themselves always stays in the list.
const ENOUGH = 3
const PER_PART = 2 // for a whole group. Tapping one part of it shows the rest.
export function exercisesFor(data: Data, today: DateKey, muscle: Muscle, part: string | null): Exercise[] {
  const done = new Set(dayOf(data, today).sets.map((s) => s.exercise))
  const all = allExercises(data).filter((e) => done.has(e.id) || (canDo(data, e.id, data.gear) && !hurts(data, e.id, today)))
  const spare = (e: Exercise) => !done.has(e.id) && isSpare(data, e, today, data.gear)
  const worth = (e: Exercise) => (done.has(e.id) ? 9 : 0) + (isHard(data, e, today) ? -5 : 0) + (isRecent(data, e.id, today) ? 3 : 0) + (detailOf(e).compound ? 1.5 : 0) + (detailOf(e).stretched ? 0.3 : 0) - (spare(e) ? 2 : 0)
  const best = (list: Exercise[]) => list.sort((a, b) => worth(b) - worth(a))
  const ofPart = (id: string, most: number) => {
    const own = best(all.filter((e) => e.main === muscle && e.part === id))
    const good = own.filter((e) => !spare(e))
    return [...good.filter((e, i) => i < most || done.has(e.id) || isOwn(data, e.id)), ...own.filter(spare).slice(0, Math.max(0, Math.min(most, ENOUGH) - good.length))]
  }
  const own = part ? ofPart(part, Infinity) : best(PARTS[muscle].flatMap((p) => ofPart(p.id, PER_PART)))
  // Exercises that only help that muscle are for when there is little else
  const help = best(all.filter((e) => e.main !== muscle && (part ? e.helps?.[muscle] === part : e.helpers.includes(muscle))))
  return own.length < ENOUGH ? [...own, ...help.slice(0, ENOUGH - own.length)] : own
}
