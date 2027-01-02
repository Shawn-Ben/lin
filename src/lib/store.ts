import type { Preset } from '../looks/looks.ts'
import { useSyncExternalStore } from 'react'
import type { Exercise } from '../engine/exercises.ts'
import { tidy, total, type Nutrition } from '../engine/food.ts'
import type { LoggedSet } from '../engine/volume.ts'
import type { Sex } from '../engine/plan.ts'
import type { Answers } from './answers.ts'
import type { Arranged, Size } from './arrange.ts'
import { toKey, weekOf, type DateKey } from './dates.ts'
import { periodKey, type Goal } from './repeat.ts'
import { streakLength } from './streak.ts'

export type TargetId = 'kcal' | 'protein' | 'water' | 'steps' | 'workout' | 'sleep'
export type WidgetId = 'calories' | 'nutrition' | 'steps' | 'water' | 'protein' | 'workout' | 'muscles' | 'weight' | 'sleep'
export type StreakView = 'week' | 'row' | 'month'

export type Food = {
  id: string
  name: string
  amount: number | null // null when only the calories were typed in
  unit: 'g' | 'ml'
  nutrition: Nutrition // for the amount eaten
  source: 'photo' | 'label' | 'typed' | 'bank' | 'barcode' | 'usda' // barcode = Open Food Facts, also when it was found by name
  kcalWorkedOut?: boolean // calories weren't given, so they come from protein, carbs and fat
  homemade?: boolean // from one of your dishes
}
export type DoneSet = LoggedSet & { exercise: string; kg: number | null; reps: number | null } // kg is null for bodyweight

export type Day = {
  kcal: number // kcal and protein always include everything in `foods`
  protein: number // g
  foods: Food[]
  water: number // ml
  steps: number
  workout: number // minutes. Always includes everything in `cardio`
  sleep: number // hours
  weight: number | null // kg
  sets: DoneSet[]
  closed: string[] // which goals were reached; saved, so changing a target later never rewrites past days
  feels?: Feel[] // the "How are you feeling?" checks. Days from before that existed don't have it.
  cardio?: Cardio[]
  swaps?: Record<string, string> // in saved workouts: the usual exercise -> what you did instead on this day
  turn?: string // the workout of your plan that you picked for this day, when it wasn't the next in line
}

export type CardioKind = 'run' | 'walk' | 'ride'
export type Cardio = { id: string; kind: CardioKind; seconds: number; km: number | null }

export type Feeling = 'good' | 'sleepy' | 'low'
export type Feel = { id: string; feeling: Feeling; at: string } // at = "15:30"
export type Gear = 'gym' | 'dumbbells' | 'none'
export type Treat = { kcal: number; from: DateKey } // a planned big meal. `from` = first of the 7 days that share its calories
export type Tuned = { day: DateKey; from: number; to: number; scale: number; seen: boolean } // the last time the scale corrected the calorie goal
export type AutoId = 'kcal' | 'protein' | 'steps' | 'trainDays'
export type Auto = Partial<Record<AutoId, number>>
export type Schedule = { days: number[]; time: string } // workout days to put in Bukas. Monday = 0

// An exercise you made yourself. `gone` = removed from the list; it stays saved, so older workouts keep its name.
export type OwnExercise = Exercise & { gear: Gear; timed: boolean; gone?: boolean }
export type SavedMeal = { id: string; name: string; foods: Omit<Food, 'id'>[] }
// Something you cook. `cooked` is what all of it weighs when it's done, in grams, if you weighed it.
export type Dish = { id: string; name: string; servings: number; cooked: number | null; parts: Food[]; steps?: string[] } // steps come from a recipe
export type Routine = { id: string; name: string; exercises: string[] } // a workout you do often, like push day
export type SplitId = 'full' | 'upper_lower' | 'ppl' | 'ucl' | 'ppl_ul' | 'own'
export type Split = { id: SplitId; since: DateKey; workouts: Routine[] } // your workout plan. The workouts come one after the other, whatever day it is.
export type PageId = 'home' | 'workout' | 'diet' | 'friends'
export type Rest = { on: boolean; big: number; small: number } // seconds between sets: big lifts, and everything else

export type Alarm = { id: string; text: string; days: number[]; time: string; on: boolean } // your own reminder. Monday = 0, time = "19:00"

export type Data = {
  version: 2
  sample: boolean
  targets: Record<TargetId, number>
  days: Record<DateKey, Day>
  layout: { id: WidgetId; size: Size }[]
  goals: Goal[]
  done: Record<string, string[]> // goal id -> the days (or weeks, months, years) it was ticked
  streakView: StreakView
  caloriesAs: 'percent' | 'kcal'
  celebrated: DateKey | null
  answers: Answers | 'later' | null // the first-time questions; null = not asked yet
  figure: Sex | null // which 3D body to show; null = the one from the answers
  trainDays: number // workouts a week to aim for
  trainWeeks: DateKey[] // Mondays of the weeks that reached it; saved, so changing the goal never rewrites past weeks
  weighSkip: DateKey | null // the Saturday whose weigh-in was skipped
  weighAsk: boolean // whether to ask every Saturday
  weighRemind: boolean // whether phones get a notification for it
  alarms: Alarm[]
  gear: Gear // what there is to train with
  pain: Record<string, DateKey> // exercise -> the last day it hurt
  meals: number // meals a day
  bedtime: string // "23:00"
  treats: Record<DateKey, Treat>
  tuned: Tuned | null
  auto: Auto | null // the numbers Lin worked out itself; null = from before this was saved
  diabetes: boolean | null // takes diabetes medicine; null = not asked yet
  eatingAsked: DateKey | null // when the private question about big meals was last answered
  schedule: Schedule | null
  own: OwnExercise[]
  saved: SavedMeal[]
  dishes: Dish[]
  atHome: string[] // foods you have at home, by their name in the Food Bank
  routines: Routine[]
  split: Split | null
  glass: number // ml, what the + on the water card adds
  pages: Partial<Record<PageId, Arranged>> // how you arranged each page. Missing = the usual way
  looks: Preset[] // saved in the theme maker
  askNumbers: boolean // whether LinAI may see today's numbers
  rest: Rest
  streakRemind: boolean // a notification in the evening when a streak is about to end
  streakTime: string // "20:00"
  recapRemind: boolean // a notification on Sunday evening, when there is a week to look back on
  cheerRemind: boolean // a notification when a friend cheers you on
  xpRemind: boolean // a notification the day before the last day to keep your XP
}

const EMPTY_DAY: Day = { kcal: 0, protein: 0, foods: [], water: 0, steps: 0, workout: 0, sleep: 0, weight: null, sets: [], closed: [] }

// Calories are left out on purpose: the approved spec keeps streaks separate from how much someone eats.
const STREAK_TARGETS = ['protein', 'water', 'steps', 'workout', 'sleep'] as const

// Starting numbers only. The calculation engine will replace them with personal targets.
export function emptyData(): Data {
  return {
    version: 2,
    sample: false,
    targets: { kcal: 2000, protein: 100, water: 2000, steps: 8000, workout: 30, sleep: 8 },
    days: {},
    layout: [
      { id: 'calories', size: 'large' },
      { id: 'nutrition', size: 'wide' },
      { id: 'water', size: 'small' },
      { id: 'protein', size: 'small' },
      { id: 'steps', size: 'wide' },
      { id: 'workout', size: 'small' },
      { id: 'sleep', size: 'small' },
      { id: 'weight', size: 'wide' },
      { id: 'muscles', size: 'large' },
    ],
    goals: [],
    done: {},
    streakView: 'week',
    caloriesAs: 'percent',
    celebrated: null,
    answers: null,
    figure: null,
    trainDays: 3,
    trainWeeks: [],
    weighSkip: null,
    weighAsk: true,
    weighRemind: true,
    alarms: [],
    gear: 'gym',
    pain: {},
    meals: 3,
    bedtime: '23:00',
    treats: {},
    tuned: null,
    auto: null,
    diabetes: null,
    eatingAsked: null,
    schedule: null,
    own: [],
    saved: [],
    dishes: [],
    atHome: [],
    routines: [],
    split: null,
    glass: 250,
    pages: {},
    looks: [],
    askNumbers: false,
    rest: { on: true, big: 120, small: 90 },
    streakRemind: true,
    streakTime: '20:00',
    recapRemind: true,
    cheerRemind: true,
    xpRemind: true,
  }
}

// Your arrangement of a page. Before every page could be arranged, Home kept its cards in `layout`.
export function arrangedOn({ pages, layout }: Pick<Data, 'pages' | 'layout'>, page: PageId): Arranged | undefined {
  if (page !== 'home' || pages.home) return pages[page]
  const usual = emptyData().layout
  if (JSON.stringify(layout) === JSON.stringify(usual)) return undefined
  return {
    order: ['streak', ...layout.map((l) => l.id), 'feel', 'goals'],
    hidden: usual.map((l) => l.id).filter((id) => !layout.some((l) => l.id === id)),
    sizes: Object.fromEntries(layout.map((l) => [l.id, l.size])),
  }
}

// Brings data saved by an older version of the app up to date. Returns null when it can't be read.
export function upgrade(saved: unknown): Data | null {
  const old = saved as (Omit<Data, 'version'> & { version: number }) | null
  if (old?.version === 2) {
    const data: Data = { ...emptyData(), ...old, version: 2 }
    // Workouts from before the weekly goal existed count too
    return 'trainWeeks' in old ? data : Object.keys(data.days).reduce((d, key) => withWeek(d, key), data)
  }
  if (old?.version !== 1) return null
  const days = Object.fromEntries(
    Object.entries(old.days).map(([key, day]) => [key, { ...day, foods: [], sets: day.sets.map((s) => ({ ...s, exercise: '', kg: null, reps: null })) }]),
  )
  const at = old.layout.findIndex((l) => l.id === 'calories') + 1
  return { ...emptyData(), ...old, version: 2, days, layout: old.layout.toSpliced(at, 0, { id: 'nutrition', size: 'wide' }) }
}

type State = { data: Data; today: DateKey }

let storageKey: string | null = null
// For other things this device keeps for this account. Add new ones to forget() in account.ts too.
export const userKey = (what: string) => storageKey && storageKey.replace('fitness.', `lin.${what}.`)
let state: State = { data: emptyData(), today: toKey(new Date()) }
const listeners = new Set<() => void>()

function publish(next: State) {
  state = next
  listeners.forEach((l) => l())
}

function save(): boolean {
  if (!storageKey) return true
  try {
    localStorage.setItem(storageKey, JSON.stringify(state.data))
    return true
  } catch {
    // Private browsing or a full disk: the app keeps working, it just won't remember after closing
    return false
  }
}

function read(): Data | null {
  try {
    return storageKey ? upgrade(JSON.parse(localStorage.getItem(storageKey) ?? 'null')) : null
  } catch {
    return null // Unreadable data: start fresh
  }
}

// Each account keeps its own copy on this device, so everything opens right away and works offline.
// Returns whether there was one.
export function openStore(user: string, fallback: () => Data = emptyData): boolean {
  storageKey = `fitness.${user}`
  known.clear()
  const data = read()
  publish({ data: data ?? fallback(), today: toKey(new Date()) })
  return data !== null
}

// Told about every change made here, so sync.ts can send it to your other devices
let onEdit: ((before: Data, after: Data) => void) | null = null
export const watchEdits = (watcher: typeof onEdit) => (onEdit = watcher)

export function setData(change: (data: Data) => Data) {
  const before = state.data
  const after = change(before)
  onEdit?.(before, after)
  publish({ ...state, data: after })
  save()
}

// What came in from another device. Returns false when it couldn't be saved.
export function replaceData(data: Data): boolean {
  publish({ ...state, data })
  return save()
}

// Another device's logs can complete a goal together with the ones from here
export function recount(days: DateKey[]) {
  setData((data) => {
    const next = days.includes(state.today) ? withDay(data, state.today, {}) : data
    return days.reduce((d, day) => withWeek(d, day, true), next)
  })
}

export function useStore(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

export const getState = () => state

// Told when the logs change, from here or from another device
export function watchChanges(watcher: () => void) {
  let data = state.data
  const check = () => {
    if (state.data === data) return
    data = state.data
    watcher()
  }
  listeners.add(check)
  return () => void listeners.delete(check)
}

// The app can stay open past midnight, or in two tabs at once
export function watchDate() {
  const check = () => {
    const today = toKey(new Date())
    if (today !== state.today) publish({ ...state, today })
  }
  const otherTab = (e: StorageEvent) => {
    const data = e.key === storageKey ? read() : null
    if (data) publish({ ...state, data })
  }
  const timer = setInterval(check, 30_000)
  document.addEventListener('visibilitychange', check)
  addEventListener('storage', otherTab)
  return () => {
    clearInterval(timer)
    removeEventListener('storage', otherTab)
    document.removeEventListener('visibilitychange', check)
  }
}

export const dayOf = (data: Data, day: DateKey): Day => data.days[day] ?? EMPTY_DAY
export const isClosed = (data: Data, day: DateKey) => (data.days[day]?.closed.length ?? 0) > 0
export const streakOf = (data: Data, today: DateKey) => streakLength((d) => isClosed(data, d), today)
export const setsThisWeek = (data: Data, today: DateKey) => weekOf(today).flatMap((d) => dayOf(data, d).sets)
export const latestWeight = (data: Data): number | null => {
  const day = Object.keys(data.days).filter((d) => data.days[d].weight !== null).sort().at(-1)
  return day ? data.days[day].weight : null
}
export const isTicked = (data: Data, goal: Goal, day: DateKey) =>
  (data.done[goal.id] ?? []).includes(periodKey(goal.repeat, day))

// Your goals can change, and what they were on an earlier day isn't saved. So an earlier day only gets or loses a goal when its
// own number changes. This remembers which numbers counted back then, so Undo puts the goal back too.
const known = new Map<string, { enough: number; short: number }>()
function stillCounts(id: string, before: number, counted: boolean, now: number, goal: number): boolean {
  if (now === before) return counted
  const { enough, short } = known.get(id) ?? { enough: Infinity, short: -Infinity }
  const next = counted ? { enough: Math.min(enough, before), short } : { enough, short: Math.max(short, before) }
  known.set(id, next)
  return now >= next.enough || (now > next.short && now >= goal)
}

function reached(data: Data, key: DateKey, day: Day): string[] {
  const before = dayOf(data, key)
  return STREAK_TARGETS.filter((t) =>
    key < state.today ? stillCounts(`${key} ${t}`, before[t], before.closed.includes(t), day[t], data.targets[t]) : day[t] >= data.targets[t],
  )
}

function withDay(data: Data, key: DateKey, change: Partial<Day>): Data {
  const day = { ...dayOf(data, key), ...change }
  day.closed = [...reached(data, key, day), ...day.closed.filter((c) => c.startsWith('goal:'))]
  const next = { ...data, days: { ...data.days, [key]: day } }
  const week = weekOf(key)
  const [before, now, counted] = [trained(data, week), trained(next, week), data.trainWeeks.includes(week[0])]
  // This week keeps its tick when a new plan asks for more, until there is less training in it
  if (week.includes(state.today)) return tickWeek(next, week[0], now >= data.trainDays || (counted && now >= before))
  return tickWeek(next, week[0], stillCounts(week[0], before, counted, now, data.trainDays))
}

// A run or a ride is a workout too. A walk only counts for the minutes.
export const isWorkout = (day: Day) => day.sets.length > 0 || (day.cardio ?? []).some((c) => c.kind !== 'walk')
const trained = (data: Data, week: DateKey[]) => week.filter((d) => isWorkout(dayOf(data, d))).length
function tickWeek(data: Data, monday: DateKey, on: boolean): Data {
  if (on === data.trainWeeks.includes(monday)) return data
  return { ...data, trainWeeks: on ? [...data.trainWeeks, monday].sort() : data.trainWeeks.filter((m) => m !== monday) }
}
// Ticks or unticks the week of this day for the weekly workout goal
function withWeek(data: Data, key: DateKey, onlyTick = false): Data {
  const week = weekOf(key)
  const done = trained(data, week) >= data.trainDays
  return onlyTick && !done ? data : tickWeek(data, week[0], done)
}

export const setTrainDays = (trainDays: number) => setData((data) => withWeek({ ...data, trainDays }, state.today))

export function logOn(day: DateKey, change: (day: Day) => Partial<Day>) {
  setData((data) => withDay(data, day, change(dayOf(data, day))))
}
export const logToday = (change: (day: Day) => Partial<Day>) => logOn(state.today, change)

// Changes the food list of a day and moves its calorie and protein totals along with it
export function setFoods(change: (foods: Food[]) => Food[], on = state.today) {
  logOn(on, (day) => {
    const foods = change(day.foods).map((f) => ({ ...f, nutrition: tidy(f.nutrition) }))
    const before = total(day.foods.map((f) => f.nutrition))
    const after = total(foods.map((f) => f.nutrition))
    const moved = (k: 'kcal' | 'protein') => Math.max(0, Math.round((day[k] - (before[k] ?? 0) + (after[k] ?? 0)) * 10) / 10)
    return { foods, kcal: moved('kcal'), protein: moved('protein') }
  })
}

export const cardioMinutes = (day: Day) => (day.cardio ?? []).reduce((sum, c) => sum + Math.round(c.seconds / 60), 0)

// Changes the runs, walks and rides of a day and moves its minutes of exercise along with them
export function setCardio(change: (list: Cardio[]) => Cardio[], on = state.today) {
  logOn(on, (day) => {
    const cardio = change(day.cardio ?? [])
    return { cardio, workout: Math.max(0, day.workout - cardioMinutes(day) + cardioMinutes({ ...day, cardio })) }
  })
}

export type Exercised = { exercise: string; sets: DoneSet[] }
// One entry per exercise, in the order they were done. Sets from before exercises were saved have no name and are left out.
export function exercisesOf(day: Day): Exercised[] {
  const names = [...new Set(day.sets.map((s) => s.exercise))].filter(Boolean)
  return names.map((exercise) => ({ exercise, sets: day.sets.filter((s) => s.exercise === exercise) }))
}

export function lastTime(data: Data, exercise: string, before: DateKey): { day: DateKey; sets: DoneSet[] } | null {
  const days = Object.keys(data.days).filter((d) => d < before && data.days[d].sets.some((s) => s.exercise === exercise && s.reps))
  const day = days.sort().at(-1)
  return day ? { day, sets: data.days[day].sets.filter((s) => s.exercise === exercise && s.reps) } : null
}

// Replaces a day's sets of one exercise, keeping its place in the workout
export function saveSets(exercise: string, sets: DoneSet[], on = state.today) {
  logOn(on, (day) => {
    const at = day.sets.findIndex((s) => s.exercise === exercise)
    const rest = day.sets.filter((s) => s.exercise !== exercise)
    return { sets: rest.toSpliced(at < 0 ? rest.length : at, 0, ...sets) }
  })
}

export function setTarget(id: TargetId, value: number) {
  setData((data) => withDay({ ...data, targets: { ...data.targets, [id]: value } }, state.today, {}))
}

// Several goals at once, after a weigh-in. A day or week that was already reached stays reached, even when the new goal is higher.
const BEFORE = 'goal:before-new-plan'
export type Reached = { closed: string[]; weeks: DateKey[] }
export function changePlan(change: (data: Data) => Pick<Data, 'answers' | 'auto' | 'tuned'> & { numbers: Auto }, reached?: Reached) {
  setData((data) => {
    const { numbers, ...rest } = change(data)
    const { trainDays = data.trainDays, ...targets } = numbers
    const was = reached?.closed ?? dayOf(data, state.today).closed
    const next = withDay({ ...data, ...rest, trainDays, trainWeeks: reached?.weeks ?? data.trainWeeks, targets: { ...data.targets, ...targets } }, state.today, { closed: was.filter((c) => c !== BEFORE) })
    const day = next.days[state.today]
    if (was.length && !day.closed.length) next.days = { ...next.days, [state.today]: { ...day, closed: [BEFORE] } }
    return next
  })
}

export function toggleGoal(goal: Goal, on = state.today) {
  setData((data) => {
    const key = periodKey(goal.repeat, on)
    const done = data.done[goal.id] ?? []
    const ticked = !done.includes(key)
    const tag = `goal:${goal.id}`
    const next = { ...data, done: { ...data.done, [goal.id]: ticked ? [...done, key] : done.filter((k) => k !== key) } }
    const closed = dayOf(data, on).closed.filter((c) => c !== tag)
    return withDay(next, on, { closed: ticked ? [...closed, tag] : closed })
  })
}

export function saveGoal(goal: Goal) {
  setData((data) => ({
    ...data,
    goals: data.goals.some((g) => g.id === goal.id)
      ? data.goals.map((g) => (g.id === goal.id ? goal : g))
      : [...data.goals, goal],
  }))
}

// Days already counted stay counted, so removing a goal never breaks a streak
export function removeGoal(id: string) {
  setData((data) => ({ ...data, goals: data.goals.filter((g) => g.id !== id) }))
}
