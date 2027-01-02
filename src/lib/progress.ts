import { MUSCLES, type Muscle } from '../engine/exercises.ts'
import { heatOf, levelOf, overallXp, xpFrom, type Level, type Xp } from '../engine/levels.ts'
import { bmi, type Sex } from '../engine/plan.ts'
import { HARD_SET_MIN_RPE } from '../engine/volume.ts'
import type { Answers } from './answers.ts'
import { addDays, fromKey, weekday, weekOf, type DateKey } from './dates.ts'
import { stakeOf, type Stake } from './stake.ts'
import { dayOf, isClosed, isWorkout, latestWeight, type Data, type DoneSet } from './store.ts'

export type Levels = { overall: Level; of: Record<Muscle, Level>; heat: number[] }

function xpOn(data: Data, until: DateKey): Xp {
  const weeks = new Map<DateKey, DoneSet[]>()
  for (const [day, { sets }] of Object.entries(data.days)) {
    if (!sets.length || day > until) continue
    const monday = addDays(day, -weekday(day))
    weeks.set(monday, [...(weeks.get(monday) ?? []), ...sets])
  }
  return xpFrom([...weeks.values()])
}

// XP lost after a week away, and what can be won back. Not for people whose doctor should set their goals.
export function stakeFor(data: Data, today: DateKey): Stake {
  if (!usesWeight(data)) return { losses: [], gone: 0, redeem: null, risk: null }
  const closed = Object.keys(data.days).filter((d) => d <= today && isClosed(data, d)).sort()
  return stakeOf(closed, today, (day) => overallXp(xpOn(data, day)))
}

// How it is today, or was at the end of an earlier day.
// Levels come from the sets that were logged, so fixing or removing an exercise fixes the levels too.
export function levelsOf(data: Data, day: DateKey): Levels {
  const xp = xpOn(data, day)
  const of = Object.fromEntries(MUSCLES.map((m) => [m, levelOf(xp[m])])) as Record<Muscle, Level>
  return { overall: levelOf(Math.max(0, overallXp(xp) - stakeFor(data, day).gone)), of, heat: MUSCLES.map((m) => heatOf(of[m])) }
}

// Days since each muscle last did a hard set, as the main muscle or as a helper. null = never
export function restOf(data: Data, today: DateKey): Record<Muscle, number | null> {
  const rest = Object.fromEntries(MUSCLES.map((m) => [m, null])) as Record<Muscle, number | null>
  for (const day of Object.keys(data.days).filter((d) => d <= today).sort()) {
    const ago = Math.round((fromKey(today).getTime() - fromKey(day).getTime()) / 86_400_000)
    for (const { main, helpers, rpe } of data.days[day].sets) if (rpe >= HARD_SET_MIN_RPE) for (const m of [main, ...helpers]) rest[m] = ago
  }
  return rest
}
export const RESTED = 2 // days. A rule of thumb, not a measurement
export const isRested = (ago: number | null) => ago === null || ago >= RESTED

// ---- the weekly workout goal ----
export function trainedDays(data: Data, today: DateKey): DateKey[] {
  return weekOf(today).filter((d) => isWorkout(dayOf(data, d)))
}
export function weekStreaks(data: Data, today: DateKey): { now: number; best: number } {
  const monday = weekOf(today)[0]
  const hit = new Set(data.trainWeeks)
  let now = 0
  // This week can still be reached, so until then the count runs up to last week
  for (let w = hit.has(monday) ? monday : addDays(monday, -7); hit.has(w); w = addDays(w, -7)) now++
  let best = 0
  for (const start of hit) {
    if (hit.has(addDays(start, -7))) continue
    let run = 1
    while (hit.has(addDays(start, run * 7))) run++
    best = Math.max(best, run)
  }
  return { now, best }
}

// ---- the 3D body ----
export const answersOf = (data: Data): Answers | null => (typeof data.answers === 'object' ? data.answers : null)
// Google's AI is for adults only, so photos and typed foods of younger people are never sent there
export const isAdult = (data: Data) => (answersOf(data)?.age ?? 18) >= 18
// Someone who is pregnant, or has or had an eating disorder, is never shown a body shaped by weight or asked to weigh in
export const usesWeight = (data: Data) => !answersOf(data)?.care

// -1 = thinnest body, 0 = usual, 1 = heaviest. Teenagers normally have a lower BMI, so their middle is lower.
export function shapeOf(kg: number, cm: number, age = 18): number {
  const off = bmi(kg, cm) - (22 - 0.7 * Math.max(0, 18 - age))
  return off < 0 ? Math.max(-1, off / 5.5) : Math.min(1, (off / 18) ** 0.8)
}

export type Figure = { sex: Sex; tall: number; shape: number }
export function figureOf(data: Data, kg = latestWeight(data)): Figure {
  const a = answersOf(data)
  const sex = data.figure ?? a?.sex ?? 'male'
  const weight = kg ?? a?.kg
  if (!a?.cm) return { sex, tall: 1, shape: 0 }
  return { sex, tall: Math.min(1.05, Math.max(0.88, a.cm / 176)), shape: a.care || !weight ? 0 : shapeOf(weight, a.cm, a.age ?? undefined) }
}

// ---- the Saturday weigh-in ----
export type WeighIn = { day: DateKey; kg: number }
export function weighIns(data: Data): WeighIn[] {
  return Object.keys(data.days)
    .sort()
    .flatMap((day) => (data.days[day].weight === null ? [] : [{ day, kg: data.days[day].weight! }]))
}

// Asks on Saturday, and still on Sunday when Saturday was missed. Weighing yourself in the app any other way counts too.
export function weighInDue(data: Data, today: DateKey): DateKey | null {
  const day = weekday(today)
  if (day < 5 || !data.weighAsk || !usesWeight(data)) return null
  const saturday = addDays(today, 5 - day)
  const done = [saturday, today].some((d) => dayOf(data, d).weight !== null)
  return done || data.weighSkip === saturday ? null : saturday
}
export const nextSaturday = (today: DateKey) => addDays(today, (12 - weekday(today)) % 7 || 7)

// What to compare today's body with: the first weigh-in, and the last one from an earlier week
export function comparisons(data: Data, today: DateKey): { now: WeighIn; first: WeighIn | null; last: WeighIn | null } | null {
  const all = weighIns(data)
  const now = all.at(-1)
  if (!now) return null
  const monday = weekOf(now.day <= today ? now.day : today)[0]
  const last = all.findLast((w) => w.day < monday) ?? null
  return { now, last, first: all[0].day < now.day ? all[0] : null }
}
