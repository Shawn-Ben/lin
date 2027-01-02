import { total } from '../engine/food.ts'
import { fromKey, type DateKey } from './dates.ts'
import type { Goal } from './repeat.ts'
import { toPreset } from '../looks/looks.ts'
import { PARTS, type Muscle } from '../engine/exercises.ts'
import { cardioMinutes, emptyData, type Alarm, type Cardio, type Data, type Day, type Dish, type DoneSet, type Feel, type Food, type OwnExercise, type Routine, type SavedMeal, type Split, type TargetId, type Treat } from './store.ts'

// Syncing works on small pieces, so two devices can change different things at the same time without losing either.
// Each piece has a path like "day/2026-12-31/water". Anything that is still at its starting value is left out.
export type Flat = Record<string, unknown>

const NUMBERS = ['water', 'steps', 'sleep', 'weight'] as const
const TOTALS = ['kcal', 'protein'] as const
const SETTINGS = ['layout', 'streakView', 'caloriesAs', 'celebrated', 'answers', 'figure', 'trainDays', 'weighSkip', 'weighAsk', 'weighRemind', 'gear', 'meals', 'bedtime', 'tuned', 'auto', 'diabetes', 'eatingAsked', 'schedule', 'rest', 'streakRemind', 'streakTime', 'recapRemind', 'cheerRemind', 'xpRemind', 'atHome', 'glass', 'pages', 'askNumbers', 'split'] as const

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)
const round = (n: number) => Math.round(n * 10) / 10

type Group = { i: number; sets: DoneSet[] } // i keeps the exercises in the order they were done

function flatDay(key: DateKey, day: Day): Flat {
  const out: Flat = {}
  const at = `day/${key}/`
  for (const n of NUMBERS) if (day[n]) out[at + n] = day[n]
  // Only what was typed in on top of the foods. The foods bring their own, so two devices can each add one.
  const eaten = total(day.foods.map((f) => f.nutrition))
  for (const t of TOTALS) {
    const extra = round(day[t] - (eaten[t] ?? 0))
    if (extra) out[`${at}extra/${t}`] = extra
  }
  for (const f of day.foods) out[`${at}food/${f.id}`] = f
  // The same for minutes: runs, walks and rides bring their own
  const minutes = day.workout - cardioMinutes(day)
  if (minutes) out[`${at}workout`] = minutes
  for (const c of day.cardio ?? []) out[`${at}cardio/${c.id}`] = c
  for (const c of day.closed) out[`${at}closed/${c}`] = true
  for (const f of day.feels ?? []) out[`${at}feel/${f.id}`] = f
  for (const [from, to] of Object.entries(day.swaps ?? {})) out[`${at}swap/${from}`] = to
  if (day.turn) out[`${at}turn`] = day.turn
  ;[...new Set(day.sets.map((s) => s.exercise))].forEach((exercise, i) => {
    out[`${at}sets/${exercise}`] = { i, sets: day.sets.filter((s) => s.exercise === exercise) } satisfies Group
  })
  return out
}

function flatRest(data: Data): Flat {
  const start = emptyData()
  const out: Flat = {}
  for (const t of Object.keys(start.targets) as TargetId[]) if (data.targets[t] !== start.targets[t]) out[`target/${t}`] = data.targets[t]
  for (const s of SETTINGS) if (!same(data[s], start[s])) out[`set/${s}`] = data[s]
  for (const g of data.goals) out[`goal/${g.id}`] = g
  for (const a of data.alarms) out[`alarm/${a.id}`] = a // the database reads these too, to send them
  for (const e of data.own) out[`own/${e.id}`] = e
  for (const m of data.saved) out[`meal/${m.id}`] = m
  for (const d of data.dishes) out[`dish/${d.id}`] = d
  for (const r of data.routines) out[`routine/${r.id}`] = r
  for (const l of data.looks) out[`look/${l.id}`] = l
  for (const [id, periods] of Object.entries(data.done)) for (const p of periods) out[`done/${id}/${p}`] = true
  for (const monday of data.trainWeeks) out[`train/${monday}`] = true
  for (const [day, treat] of Object.entries(data.treats)) out[`treat/${day}`] = treat
  for (const [exercise, day] of Object.entries(data.pain)) out[`pain/${exercise}`] = day
  return out
}

export const flatten = (data: Data): Flat => Object.assign(flatRest(data), ...Object.entries(data.days).map(([key, day]) => flatDay(key, day)))

// The paths that are different. Days that weren't touched are skipped, so this stays quick with years of logs.
export function changed(before: Data, after: Data): string[] {
  const pairs: [Flat, Flat][] = [[flatRest(before), flatRest(after)]]
  if (before.days !== after.days)
    for (const key of new Set([...Object.keys(before.days), ...Object.keys(after.days)])) {
      const [a, b] = [before.days[key], after.days[key]]
      if (a !== b) pairs.push([a ? flatDay(key, a) : {}, b ? flatDay(key, b) : {}])
    }
  return pairs.flatMap(([a, b]) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((path) => !same(a[path], b[path])))
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const isOwn = (v: unknown): v is OwnExercise => isObject(v) && typeof v.id === 'string' && typeof v.name === 'string' && Array.isArray(v.helpers) && (PARTS[v.main as Muscle]?.some((p) => p.id === v.part) ?? false)

const isSplit = (v: unknown): v is Split => isObject(v) && typeof v.since === 'string' && Array.isArray(v.workouts) && v.workouts.length > 0 && v.workouts.every((w) => isObject(w) && typeof w.id === 'string' && Array.isArray(w.exercises) && w.exercises.length > 0)

export function unflatten(flat: Flat): Data {
  const data = emptyData()
  const groups: Record<DateKey, Group[]> = {}
  const extras: Record<DateKey, Partial<Record<(typeof TOTALS)[number], number>>> = {}
  const dayAt = (key: DateKey): Day => (data.days[key] ??= { kcal: 0, protein: 0, foods: [], water: 0, steps: 0, workout: 0, sleep: 0, weight: null, sets: [], closed: [] })

  for (const [path, value] of Object.entries(flat)) {
    if (value === null || value === undefined) continue
    const [kind, first, second] = path.split('/', 3)
    const rest = path.split('/').slice(2).join('/')
    if (kind === 'target' && first in data.targets && typeof value === 'number') data.targets[first as TargetId] = value
    else if (kind === 'set' && first === 'split') data.split = isSplit(value) ? value : null
    else if (kind === 'set' && (SETTINGS as readonly string[]).includes(first)) Object.assign(data, { [first]: value })
    else if (kind === 'goal' && isObject(value)) data.goals.push(value as Goal)
    else if (kind === 'alarm' && isObject(value) && Array.isArray(value.days) && typeof value.time === 'string') data.alarms.push(value as Alarm)
    else if (kind === 'own' && isOwn(value)) data.own.push(value)
    else if (kind === 'meal' && isObject(value) && Array.isArray(value.foods)) data.saved.push(value as SavedMeal)
    else if (kind === 'dish' && isObject(value) && Array.isArray(value.parts) && Number(value.servings) > 0) data.dishes.push(value as Dish)
    else if (kind === 'routine' && isObject(value) && Array.isArray(value.exercises)) data.routines.push(value as Routine)
    else if (kind === 'look' && isObject(value) && typeof value.name === 'string') data.looks.push(toPreset(value, first))
    else if (kind === 'done') (data.done[first] ??= []).push(rest)
    else if (kind === 'train') data.trainWeeks.push(first)
    else if (kind === 'treat' && isObject(value) && typeof value.kcal === 'number') data.treats[first] = value as Treat
    else if (kind === 'pain' && typeof value === 'string') data.pain[first] = value
    else if (kind === 'day') {
      const day = dayAt(first)
      const name = path.split('/').slice(3).join('/')
      if ((NUMBERS as readonly string[]).includes(second) && typeof value === 'number') Object.assign(day, { [second]: value })
      else if (second === 'extra' && typeof value === 'number') (extras[first] ??= {})[name as 'kcal'] = value
      else if (second === 'food' && isObject(value) && isObject(value.nutrition)) day.foods.push(value as Food)
      else if (second === 'workout' && typeof value === 'number') day.workout = value
      else if (second === 'cardio' && isObject(value) && typeof value.seconds === 'number') (day.cardio ??= []).push(value as Cardio)
      else if (second === 'closed') day.closed.push(name)
      else if (second === 'feel' && isObject(value)) (day.feels ??= []).push(value as Feel)
      else if (second === 'swap' && typeof value === 'string') (day.swaps ??= {})[name] = value
      else if (second === 'turn' && typeof value === 'string') day.turn = value
      else if (second === 'sets' && isObject(value) && Array.isArray(value.sets)) (groups[first] ??= []).push(value as Group)
    }
  }

  // New ids start with the time, so sorting by id is the order things were added in
  const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : 1)
  data.goals.sort(byId)
  data.alarms.sort(byId)
  data.own.sort(byId)
  data.saved.sort(byId)
  data.dishes.sort(byId)
  data.routines.sort(byId)
  data.looks.sort((a, b) => a.at - b.at || byId(a, b)) // in the order you put them
  data.trainWeeks.sort()
  for (const periods of Object.values(data.done)) periods.sort()
  for (const [key, day] of Object.entries(data.days)) {
    day.foods.sort(byId)
    day.feels?.sort(byId)
    day.cardio?.sort(byId)
    day.workout = Math.max(0, day.workout + cardioMinutes(day))
    day.closed.sort((a, b) => Number(a.startsWith('goal:')) - Number(b.startsWith('goal:')))
    day.sets = (groups[key] ?? []).sort((a, b) => a.i - b.i).flatMap((g) => g.sets)
    const eaten = total(day.foods.map((f) => f.nutrition))
    for (const t of TOTALS) day[t] = Math.max(0, round((extras[key]?.[t] ?? 0) + (eaten[t] ?? 0)))
  }
  return data
}

// For logs from before syncing existed, which don't know when they were made. Days count from their midnight,
// so anything logged live on that day is newer. Settings count from the day the questions were answered.
export function firstTimes(data: Data): Record<string, number> {
  const midnight = (day: DateKey) => fromKey(day).setHours(0)
  const answered = typeof data.answers === 'object' && data.answers ? midnight(data.answers.day) : 1
  return Object.fromEntries(
    Object.keys(flatten(data)).map((path) => {
      const [kind, first] = path.split('/', 2)
      return [path, kind === 'day' ? midnight(first) : kind === 'set' || kind === 'target' ? answered : 1]
    }),
  )
}
