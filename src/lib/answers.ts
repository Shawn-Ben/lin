import { builds, type Aim } from '../engine/aims.ts'
import type { Muscle } from '../engine/exercises.ts'
import { bmi, kgAt, LOWEST_BMI, stayPlan, weightPlan, type Body, type Plan } from '../engine/plan.ts'
import { accountsConnected, supabase } from './auth.ts'
import { addDays, fromKey, MONTHS, type DateKey } from './dates.ts'
import { problemFrom } from './readFood.ts'

export type { Aim }
// Every question can be skipped. null = no answer, and then Lin works out what it can without it.
export type Answers = { [K in keyof Body]: Body[K] | null } & {
  care: boolean // pregnancy, an eating disorder, or an illness where a calorie target needs a doctor
  bigDays: number[] // Monday = 0. Empty = about the same every day
  foods: string[]
  dreamKg: number | null
  muscles: Muscle[]
  aim: Aim | null
  day: DateKey // when it was answered
  aimDay?: DateKey // when the goal was last answered after a weigh-in
  planned: boolean // the daily goals came from these answers
}

export const AIMS: { id: Aim; name: string }[] = [
  { id: 'lose', name: 'Lose weight' },
  { id: 'lose_build', name: 'Lose weight and gain muscle' },
  { id: 'keep', name: 'Maintain weight' },
  { id: 'gain', name: 'Gain weight' },
  { id: 'build', name: 'Gain muscle' },
  { id: 'gain_build', name: 'Gain weight and gain muscle' },
]
export const FOODS = ['Pork', 'Chicken', 'Beef', 'Seafood', 'Eggs', 'Grains', 'Bread', 'Noodles', 'Vegetables', 'Fruit', 'Dairy', 'Beans']

export type Given = Omit<Answers, 'day' | 'planned'>
// The formulas are only for adults, and only when no doctor should be setting the numbers (spec section 5.2)
export const noPlan = (a: Pick<Answers, 'age' | 'care'>) => a.care || (a.age !== null && a.age < 18)
export const hasBody = <A extends Given>(a: A): a is A & Body => a.sex !== null && a.age !== null && a.cm !== null && a.kg !== null && a.activity !== null
export const canPlan = <A extends Given>(a: A): a is A & Body => hasBody(a) && !noPlan(a)
// A dream weight needs less than a plan: only enough to know which weights are healthy
export const canDream = <A extends Given>(a: A): a is A & Pick<Body, 'age' | 'cm' | 'kg'> => a.age !== null && a.cm !== null && a.kg !== null && !noPlan(a)

// The answers Lin still needs for the daily goals, in words
export function stillNeeds(a: Given): string[] {
  if (noPlan(a)) return []
  const needs: [string, boolean][] = [
    ['weight', a.kg === null],
    ['height', a.cm === null],
    ['age', a.age === null],
    ['sex', a.sex === null],
    ['normal day', a.activity === null],
    ['dream weight', canDream(a) && a.dreamKg === null && a.aim !== 'keep' && a.aim !== 'build'],
    ['goal', a.aim === null],
  ]
  return needs.flatMap(([name, missing]) => (missing ? [name] : []))
}

// "By the end of the year". Close to New Year there is no time left, so it means the next one.
export function deadline(today: DateKey): { year: number; weeks: number } {
  const year = fromKey(today).getFullYear()
  const weeksTo = (y: number) => Math.floor((fromKey(`${y}-12-31`).getTime() - fromKey(today).getTime()) / (7 * 86_400_000))
  return weeksTo(year) >= 8 ? { year, weeks: weeksTo(year) } : { year: year + 1, weeks: weeksTo(year + 1) }
}

const SAME = 0.5 // kg
export function aimFits(aim: Aim, kg: number, dreamKg: number | null): boolean {
  if (dreamKg === null || aim === 'keep' || aim === 'build') return true
  return aim === 'lose' || aim === 'lose_build' ? dreamKg <= kg - SAME : dreamKg >= kg + SAME
}

export function dreamProblem(kg: number, cm: number, dreamKg: number | null): string | null {
  if (!dreamKg) return 'Enter the weight you want to reach.'
  if (dreamKg < 25) return 'Enter a weight from 25 to 300 kg.'
  const lowest = Math.ceil(kgAt(LOWEST_BMI, cm) * 10) / 10
  return dreamKg < lowest && dreamKg < kg ? `For your height, going under ${lowest} kg is underweight. Choose ${lowest} kg or more.` : null
}

export function planFor(a: Given, today: DateKey, scale = 1): Plan | null {
  if (!canPlan(a)) return null
  // Without a goal or a dream weight there is nothing to go to yet, so the plan is to stay
  if (a.aim === null || a.dreamKg === null) return stayPlan(a, scale, a.aim !== null && builds(a.aim))
  const up = a.dreamKg >= a.kg + SAME
  if (a.aim === 'keep' || (a.aim === 'build' && !up)) return stayPlan(a, scale, builds(a.aim))
  return weightPlan(a, a.dreamKg, deadline(today).weeks, scale, builds(a.aim))
}

export function monthAfter(today: DateKey, weeks: number): string {
  const d = fromKey(addDays(today, weeks * 7))
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export type Range = 'under' | 'usual' | 'over' | 'high'
export const rangeOf = (kg: number, cm: number): Range => {
  const n = Math.round(bmi(kg, cm) * 10) / 10
  return n < 18.5 ? 'under' : n < 25 ? 'usual' : n < 30 ? 'over' : 'high'
}

// Typed foods. An AI checks that it is food and fixes the spelling. Nothing here is trusted until it has been cleaned.
const clean = (text: string) => text.replace(/[^\p{L}\p{M}\p{N} ,&'’-]/gu, '').replace(/\s+/g, ' ').trim()
export const toFoods = (list: unknown): string[] =>
  (Array.isArray(list) ? list : [])
    .flatMap((f) => (typeof f === 'string' ? [clean(f).slice(0, 40)] : []))
    .filter((f) => /\p{L}{2}/u.test(f))
    .map((f) => f[0].toUpperCase() + f.slice(1))
    .slice(0, 8)

export const LONGEST_FOOD_TEXT = 80
export type Checked = { foods: string[]; problem?: string }
const NOT_FOOD = 'That doesn’t look like food. Try a food name, like tofu or sinigang.'

export async function checkFoods(typed: string, adult: boolean): Promise<Checked> {
  const asTyped = toFoods(typed.split(','))
  if (!asTyped.length) return { foods: [], problem: NOT_FOOD }
  if (!accountsConnected || !adult) return { foods: asTyped } // Google's AI is for adults only, so nothing is sent for anyone younger
  const { data, error } = await (await supabase()).functions.invoke('read-food', { body: { mode: 'diet', text: typed.trim() }, timeout: 30_000 })
  if (error) {
    const problem = await problemFrom(error)
    if (problem === 'not_food' || problem === 'not_allowed') return { foods: [], problem: NOT_FOOD }
    return { foods: asTyped, problem: 'The check isn’t available right now, so it’s saved the way you typed it.' }
  }
  const foods = toFoods(data?.foods)
  return foods.length ? { foods } : { foods: [], problem: NOT_FOOD }
}
