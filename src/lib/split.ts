import { MUSCLES, type Exercise, type Muscle } from '../engine/exercises.ts'
import { weeklySets } from '../engine/volume.ts'
import { doneIn } from '../workout/routines.ts'
import { addDays, type DateKey } from './dates.ts'
import { allExercises, isTimed } from './exercises.ts'
import { newId } from './id.ts'
import { trainingOf } from './newPlan.ts'
import { answersOf, isRested, restOf } from './progress.ts'
import { dayOf, lastTime, logOn, setData, setTrainDays, type Data, type Gear, type Routine, type Split, type SplitId } from './store.ts'
import { canDo, detailOf, hurts, isHard, isRecent, isSpare } from './suggest.ts'

// Workout plans: which workout comes when, like push, pull, legs. Formulas.md section 13.20.

// What a kind of day trains, the most important first. Lin takes as many as fit in one workout.
// 'only' = nothing else of that muscle will do there.
type Slot = [Muscle, string?, 'only'?]
const KINDS = {
  push: [['chest', 'middle'], ['shoulders', 'front'], ['triceps'], ['shoulders', 'side'], ['chest', 'upper'], ['triceps']],
  pull: [['back', 'lats'], ['back', 'middle back'], ['biceps'], ['shoulders', 'rear'], ['biceps'], ['back', 'lower back'], ['back', 'upper traps']],
  legs: [['quads', 'vasti'], ['hamstrings', 'hip side'], ['glutes', 'gluteus maximus'], ['calves'], ['hamstrings', 'knee side'], ['quads', 'rectus femoris'], ['core']],
  upper: [['chest', 'middle'], ['back', 'middle back'], ['shoulders', 'front'], ['back', 'lats'], ['biceps'], ['triceps'], ['shoulders', 'side']],
  upper2: [['back', 'lats'], ['chest', 'upper'], ['shoulders', 'side'], ['triceps'], ['back', 'middle back'], ['biceps'], ['shoulders', 'rear']],
  upper3: [['back', 'lats'], ['chest', 'upper'], ['back', 'middle back'], ['triceps'], ['biceps'], ['chest', 'middle']], // after a push and a pull day, so less for the shoulders
  lower: [['quads', 'vasti'], ['hamstrings', 'hip side'], ['calves'], ['glutes', 'gluteus maximus'], ['core', 'front abs'], ['quads', 'rectus femoris']],
  lower2: [['glutes', 'gluteus maximus'], ['hamstrings', 'knee side'], ['quads'], ['calves'], ['core', 'obliques'], ['glutes', 'gluteus medius']],
  core: [['core', 'front abs'], ['core', 'obliques'], ['back', 'lower back', 'only'], ['core', 'deep core'], ['glutes', 'gluteus medius', 'only']],
  full: [['quads', 'vasti'], ['chest', 'middle'], ['back', 'middle back'], ['hamstrings', 'hip side'], ['shoulders', 'side'], ['core'], ['biceps']],
  full2: [['quads', 'rectus femoris'], ['back', 'lats'], ['chest', 'upper'], ['hamstrings', 'knee side'], ['triceps'], ['biceps'], ['calves']],
  chest: [['chest', 'middle'], ['chest', 'upper'], ['chest', 'lower'], ['chest'], ['triceps']],
  back: [['back', 'lats'], ['back', 'middle back'], ['back', 'lats'], ['back', 'lower back'], ['shoulders', 'rear'], ['back', 'upper traps']],
  shoulders: [['shoulders', 'front'], ['shoulders', 'side'], ['shoulders', 'rear'], ['back', 'upper traps']],
  arms: [['biceps', 'long head'], ['triceps', 'long head'], ['biceps', 'short head'], ['triceps', 'side head'], ['biceps', 'brachialis']],
} satisfies Record<string, Slot[]>
export type Kind = keyof typeof KINDS
const LOWER: Muscle[] = ['quads', 'hamstrings', 'glutes', 'calves']

type Info = { name: string; days: number[]; about: string; workouts: [string, Kind][] } // days = workouts a week it is made for
export const SPLITS: Record<Exclude<SplitId, 'own'>, Info> = {
  full: { name: 'Full body', days: [2, 3], about: 'Every workout trains almost everything, so a missed day costs you the least.', workouts: [['Full body A', 'full'], ['Full body B', 'full2']] },
  upper_lower: { name: 'Upper, Lower', days: [4], about: 'Your upper body one day, your legs the next. Everything gets its turn twice a week.', workouts: [['Upper A', 'upper'], ['Lower A', 'lower'], ['Upper B', 'upper2'], ['Lower B', 'lower2']] },
  ppl: { name: 'Push, Pull, Legs', days: [3, 6], about: 'Muscles that work together share a day. With 3 workouts a week each one is trained once, with 6 it’s twice.', workouts: [['Push', 'push'], ['Pull', 'pull'], ['Legs', 'lower']] },
  ucl: { name: 'Upper, Core, Legs', days: [3], about: 'A whole day for your abs and lower back. Your arms and chest get one day a week.', workouts: [['Upper', 'upper'], ['Core', 'core'], ['Legs', 'legs']] },
  ppl_ul: { name: 'Push, Pull, Legs, Upper, Lower', days: [5], about: 'Five different workouts that train everything twice a week.', workouts: [['Push', 'push'], ['Pull', 'pull'], ['Legs', 'lower'], ['Upper', 'upper3'], ['Lower', 'lower2']] },
}
export const SPLIT_IDS = Object.keys(SPLITS) as Exclude<SplitId, 'own'>[]
export const splitName = (id: SplitId) => (id === 'own' ? 'Your own plan' : SPLITS[id].name)

// The workouts you can put in your own plan
export const OWN_KINDS: [string, Kind][] = [['Push', 'push'], ['Pull', 'pull'], ['Legs', 'legs'], ['Upper', 'upper'], ['Lower', 'lower'], ['Core', 'core'], ['Full body', 'full'], ['Chest', 'chest'], ['Back', 'back'], ['Shoulders', 'shoulders'], ['Arms', 'arms']]
export const MOST_WORKOUTS = 7
export const FEW = 3 // a workout with fewer exercises than this gets a warning

// Picks the exercises for one workout. `week` = workouts a week, `used` are the ones in the plan's other workouts, so Upper A and Upper B differ.
export function fillDay(data: Data, today: DateKey, kind: Kind, gear: Gear = data.gear, used: string[] = [], week = data.trainDays): string[] {
  const wanted = answersOf(data)?.muscles ?? []
  const able = allExercises(data).filter((e) => canDo(data, e.id, gear) && !hurts(data, e.id, today))
  const easy = able.filter((e) => !isHard(data, e, today))
  const base: Slot[] = KINDS[kind]
  // A muscle someone wants to build comes earlier, and gets one more exercise when there is room
  const more = wanted.filter((m) => base.some(([b]) => b === m)).map((m): Slot => [m])
  const slots = [...base, ...more].map((slot, i) => ({ slot, at: i - (wanted.includes(slot[0]) ? 3 : 0) })).sort((a, b) => a.at - b.at)

  const picked: Exercise[] = []
  const most = trainingOf(data).exercises + (week > 5 ? 0 : 1) // almost every day: shorter workouts
  for (const { slot: [main, part, only] } of slots) {
    if (picked.length === most) break
    const worth = (e: Exercise) => {
      const { compound, stretched } = detailOf(e)
      return (part === e.part ? 4 : 0) + (isRecent(data, e.id, today) ? 3 : 0) - (used.includes(e.id) ? 2.5 : 0) + (compound ? 1.5 : 0) + (stretched ? 0.3 : 0) - (isSpare(data, e, today, gear) ? 2 : 0)
    }
    const from = (list: Exercise[], works = (e: Exercise) => e.main === main) => list.filter((e) => works(e) && (!only || e.part === part) && !picked.includes(e)).sort((a, b) => worth(b) - worth(a)).at(0)
    let best = from(easy)
    // Harder to learn is better than leaving a muscle out, or than a shrug in the place of a pull-up
    const big = from(able.filter((e) => detailOf(e).compound))
    if (big && part && (!best || (best.part !== part && !detailOf(best).compound))) best = big
    // Nothing left for your quads, because it hurt? A split squat helps them
    const reached = picked.some((p) => p.main === main || p.helpers.includes(main))
    if (!best && !only && !reached) best = from(able) ?? from(able, (e) => detailOf(e).compound && (base.some(([m]) => m === e.main) || (LOWER.includes(main) && LOWER.includes(e.main))) && e.helpers.includes(main))
    if (best) picked.push(best)
  }
  // Big lifts first, while you are fresh
  return picked.sort((a, b) => Number(detailOf(b).compound) - Number(detailOf(a).compound)).map((e) => e.id)
}

export function fillSplit(data: Data, today: DateKey, id: Exclude<SplitId, 'own'>, gear: Gear = data.gear): Routine[] {
  const used: string[] = []
  return SPLITS[id].workouts.map(([name, kind]) => {
    const exercises = fillDay(data, today, kind, gear, used, daysFor(id, data.trainDays))
    used.push(...exercises)
    return { id: newId(), name, exercises }
  })
}

// How many workouts a week fit a plan, as close as possible to what someone does now
export const daysFor = (id: SplitId, now: number) => (id === 'own' ? now : SPLITS[id].days.reduce((a, b) => (Math.abs(b - now) < Math.abs(a - now) ? b : a)))

// Muscles that would get more than 20 sets a week. Above that, recovering gets hard (formulas.md section 3.1).
const PLENTY = 20
export function overdone(data: Data, workouts: Routine[], week: number): Muscle[] {
  const all = allExercises(data)
  const sets = workouts.flatMap((w) => w.exercises).flatMap((id) => all.find((e) => e.id === id) ?? []).flatMap(({ main, helpers }) => Array.from({ length: 3 }, () => ({ main, helpers, rpe: 8 })))
  const total = weeklySets(sets)
  return MUSCLES.filter((m) => (total[m] * week) / Math.max(1, workouts.length) > PLENTY)
}

// The one Lin recommends. All of them work about as well with the same number of sets, so it's the one that fits the days.
export function splitFor(data: Data, today: DateKey): Exclude<SplitId, 'own'> {
  const n = data.trainDays
  const best = n <= 3 ? 'full' : n === 4 ? 'upper_lower' : n === 5 ? 'ppl_ul' : 'ppl'
  return fillSplit(data, today, best).some((w) => w.exercises.length < FEW) ? 'full' : best
}

// ---- whose turn it is ----
const COUNTS = 0.5 // of its exercises. Less than that, and the workout comes up again.

export type Turn = { at: number; now: Routine; done: number; next: Routine; round: number[] } // round = the workouts done since the plan last started over

// Which workout of the plan someone did on a day, also when they logged it without the plan
function didOn(split: Split, data: Data, day: DateKey, at: number): number | null {
  const all = split.workouts
  const share = all.map((w) => doneIn(w, data, day) / w.exercises.length)
  const chosen = all.findIndex((w) => w.id === dayOf(data, day).turn)
  if (chosen >= 0 && share[chosen] >= COUNTS) return chosen
  const most = Math.max(...share)
  if (!(most >= COUNTS)) return null
  // Two can have the same exercises. Then it was the one whose turn it was.
  return all.map((_, i) => (at + i) % all.length).find((i) => share[i] === most)!
}

export function turnOf(data: Data, today: DateKey): Turn | null {
  const { split } = data
  if (!split?.workouts.length) return null
  const all = split.workouts
  let at = 0
  let round: number[] = []
  for (const day of Object.keys(data.days).filter((d) => d >= split.since && d < today && data.days[d].sets.length).sort()) {
    const did = didOn(split, data, day, at)
    if (did === null) continue
    at = (did + 1) % all.length
    round = at === 0 ? [] : [...(round.includes(did) ? [] : round), did]
  }
  const chosen = all.findIndex((w) => w.id === dayOf(data, today).turn)
  if (chosen >= 0) at = chosen
  else at = didOn(split, data, today, at) ?? at
  return { at, now: all[at], done: doneIn(all[at], data, today), next: all[(at + 1) % all.length], round: round.filter((i) => i !== at) }
}

// The muscles of a workout that were trained yesterday, when that is most of it
export function tiredFor(data: Data, today: DateKey, workout: Routine): Muscle[] {
  const before = Object.fromEntries(Object.entries(data.days).filter(([d]) => d < today && d >= addDays(today, -3)))
  const rest = restOf({ ...data, days: before }, today)
  const mains = [...new Set(allExercises(data).filter((e) => workout.exercises.includes(e.id)).map((e) => e.main))]
  const tired = mains.filter((m) => !isRested(rest[m]))
  return tired.length * 2 >= mains.length ? tired : []
}

// About how long it takes: 45 seconds for a set, and the rest you set for after it
export const setsOf = (data: Data, exercise: string, today: DateKey) => lastTime(data, exercise, today)?.sets.length ?? 3
export function minutesOf(data: Data, exercises: string[], today: DateKey): number {
  const all = allExercises(data)
  const seconds = exercises.reduce((n, id) => {
    const e = all.find((x) => x.id === id)
    const rest = e && !isTimed(id) && detailOf(e).compound ? data.rest.big : data.rest.small
    return n + setsOf(data, id, today) * (45 + rest)
  }, 0)
  return Math.max(5, Math.round(seconds / 300) * 5)
}

// ---- saving ----
// Days from `since` on count for whose turn it is. `aim` = how many workouts a week to go for from now on
export function startSplit(id: SplitId, workouts: Routine[], since: DateKey, aim: number | null = null) {
  setData((d) => ({ ...d, split: { id, since, workouts } }))
  if (aim !== null) setTrainDays(aim)
}
export const stopSplit = () => setData((d) => ({ ...d, split: null }))
export const takeTurn = (day: DateKey, id: string) => logOn(day, () => ({ turn: id }))
