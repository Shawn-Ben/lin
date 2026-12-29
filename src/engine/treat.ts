// Planned treat meals: formulas.md section 9.1. The week's total stays the same, so nothing has to be made up for afterwards.
export const LOWEST_DAY = 1200
const OTHER_DAYS = 6
const MOST_SAVED = 0.1 // of a day's calories
const BIG_MEAL = 1000

export const usualMeal = (daily: number, meals: number) => Math.round(daily / meals)
export const bigMeal = (daily: number, meals: number) => Math.max(BIG_MEAL, 1.5 * usualMeal(daily, meals))

const mostSaved = (daily: number) => Math.max(0, Math.min(daily * MOST_SAVED, daily - LOWEST_DAY))
// The biggest treat meal that still fits, in steps of 50
export function largestTreat(daily: number, meals: number): number {
  return Math.floor(Math.min(bigMeal(daily, meals), usualMeal(daily, meals) + mostSaved(daily) * OTHER_DAYS) / 50) * 50
}

export type Budget = { treatDay: number; otherDays: number; saved: number }
export function budget(daily: number, meals: number, treat: number): Budget {
  const extra = Math.max(0, Math.min(treat, largestTreat(daily, meals)) - usualMeal(daily, meals))
  const saved = Math.round(extra / OTHER_DAYS)
  return { treatDay: daily + Math.round(extra), otherDays: daily - saved, saved }
}
