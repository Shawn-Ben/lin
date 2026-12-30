import { bigMeal, budget, largestTreat, usualMeal } from '../engine/treat.ts'
import { maintenance } from '../engine/plan.ts'
import { canPlan } from './answers.ts'
import { addDays, toKey, type DateKey } from './dates.ts'
import { timeOf } from './id.ts'
import { answersOf } from './progress.ts'
import { setData, setTarget, type Data, type Food, type Treat } from './store.ts'

const WEEK = 7
const day6 = (from: DateKey) => addDays(from, WEEK - 1)

// Only for adults without a health reason to leave calorie plans to a doctor
export const usesCalories = (data: Data) => {
  const a = answersOf(data)
  return a !== null && canPlan(a)
}

export type Planned = Treat & { day: DateKey }
const planned = (data: Data): Planned[] => Object.entries(data.treats).map(([day, t]) => ({ day, ...t })).sort((a, b) => (a.day < b.day ? -1 : 1))

// The treat meal whose week this day is part of
export const treatFor = (data: Data, day: DateKey): Planned | null => (usesCalories(data) ? (planned(data).findLast((t) => t.from <= day && day <= day6(t.from)) ?? null) : null)

// The calorie goal for one day. Days that share a treat meal are a little lower, the treat day is higher.
export function goalOn(data: Data, day: DateKey): number {
  const { kcal } = data.targets
  const treat = treatFor(data, day)
  if (!treat) return kcal
  const { treatDay, otherDays } = budget(kcal, data.meals, treat.kcal)
  return treat.day === day ? treatDay : otherDays
}

// Still to come, or today
export const nextTreat = (data: Data, today: DateKey) => (usesCalories(data) ? (planned(data).find((t) => t.day >= today) ?? null) : null)

// Days that can still be planned: from tomorrow on, and at least a week after the last one
export function treatDays(data: Data, today: DateKey): DateKey[] {
  const last = planned(data).findLast((t) => t.day <= today)
  return Array.from({ length: WEEK }, (_, i) => addDays(today, i + 1)).filter((d) => !last || d >= addDays(last.day, WEEK))
}

export function planTreat(day: DateKey, kcal: number, today: DateKey) {
  setData((d) => {
    const last = planned(d).findLast((t) => t.day <= today)
    const free = last ? addDays(day6(last.from), 1) : today
    const from = [today, addDays(day, 1 - WEEK), free].sort().at(-1)!
    return { ...d, treats: { ...Object.fromEntries(Object.entries(d.treats).filter(([k]) => k <= today)), [day]: { kcal, from } } }
  })
}
export const cancelTreat = (day: DateKey) =>
  setData((d) => {
    const { [day]: _, ...treats } = d.treats
    return { ...d, treats }
  })
export { budget, largestTreat, usualMeal }

// ---- meals, told apart by when the foods were logged ----
export const loggedAt = (food: Food): number => timeOf(food.id)
const HOUR = 3_600_000
// 0 when nothing was eaten yet. Food copied from yesterday keeps its time of day, so some of it can still be ahead.
export const lastEaten = (foods: Food[], now: number) => Math.max(0, ...foods.map(loggedAt).filter((at) => at <= now))

export function mealsOf(foods: Food[]): { at: number; kcal: number }[] {
  const meals: { at: number; last: number; kcal: number }[] = []
  for (const food of foods.toSorted((a, b) => loggedAt(a) - loggedAt(b))) {
    const at = loggedAt(food)
    const meal = meals.at(-1)
    if (meal && at - meal.last <= HOUR) Object.assign(meal, { last: at, kcal: meal.kcal + (food.nutrition.kcal ?? 0) })
    else meals.push({ at, last: at, kcal: food.nutrition.kcal ?? 0 })
  }
  return meals.map(({ at, kcal }) => ({ at, kcal }))
}

// Section 9.2: two or more very big meals in two weeks that weren't planned. Only a reason to ask, never a judgement.
export function shouldAskEating(data: Data, today: DateKey): boolean {
  if (answersOf(data)?.care) return false
  const since = [addDays(today, -13), data.eatingAsked ? addDays(data.eatingAsked, 1) : ''].sort().at(-1)!
  const limit = bigMeal(data.targets.kcal, data.meals)
  const big = Object.keys(data.days)
    .filter((d) => d >= since && d <= today && !data.treats[d])
    .flatMap((d) => {
      // Foods added on a later day don't say when they were eaten, and two dinners filled in together aren't one big meal
      const meals = mealsOf(data.days[d].foods.filter((f) => toKey(new Date(loggedAt(f))) === d))
      return meals.length > 1 ? meals.filter((m) => m.kcal >= limit) : [] // one meal can also mean the whole day was logged at once
    })
  return big.length >= 2
}

// It felt out of control: no more weight loss plan, weigh-ins or treat budgets. Calories go to what the body burns.
export function pausePlan(today: DateKey) {
  setData((d) => ({ ...d, eatingAsked: today, treats: {}, tuned: null, answers: typeof d.answers === 'object' && d.answers ? { ...d.answers, care: true, planned: false } : d.answers }))
}
export function easierGoal(data: Data): number | null {
  const a = answersOf(data)
  if (!a || !canPlan(a)) return null
  const burns = Math.round((maintenance(a) * (data.tuned?.scale ?? 1)) / 10) * 10
  return burns - data.targets.kcal >= 100 ? Math.min(burns, data.targets.kcal + 200) : null
}
export const maintainNow = (data: Data) => {
  const a = answersOf(data)
  if (a) setTarget('kcal', Math.max(data.targets.kcal, Math.round((maintenance(a) * (data.tuned?.scale ?? 1)) / 10) * 10))
}
