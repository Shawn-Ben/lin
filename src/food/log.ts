import { checkFood, NUTRIENTS, scale, tidy, type Nutrition } from '../engine/food.ts'
import type { DateKey } from '../lib/dates.ts'
import type { BankFood } from '../lib/foodBank.ts'
import { newId } from '../lib/id.ts'
import { pastDay } from '../lib/repeat.ts'
import { getState, setFoods, type Food } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'

export const ready = (food: Food): Food => {
  const { nutrition } = checkFood(food.nutrition, food.amount)
  return { ...food, name: food.name.trim() || 'Food', nutrition, kcalWorkedOut: food.kcalWorkedOut || (food.nutrition.kcal === null && nutrition.kcal !== null) }
}
export const isEmpty = (food: Food) => NUTRIENTS.every((k) => !food.nutrition[k])

// `called` is the name of the whole meal, when it has one
export function addFoods(foods: Food[], day = getState().today, called?: string) {
  const { today } = getState()
  const ids = foods.map((f) => f.id)
  setFoods((all) => [...all, ...foods.map(ready)], day)
  const [first, ...rest] = foods.map((f) => ready(f).name)
  showToast(`Added ${called ?? `${first}${rest.length ? ` and ${rest.length} more` : ''}`}${day < today ? ` to ${pastDay(day, today)}` : ''}`, () => setFoods((all) => all.filter((f) => !ids.includes(f.id)), day))
}

export function removeFromDay(food: Food, day: DateKey) {
  let at = 0
  setFoods((all) => {
    at = all.findIndex((f) => f.id === food.id)
    return all.filter((f) => f.id !== food.id)
  }, day)
  showToast(`Removed ${food.name}`, () => setFoods((all) => (all.some((f) => f.id === food.id) ? all : all.toSpliced(at, 0, food)), day))
}

export const nutritionOf = ({ kcal, protein, carbs, fat, fiber, sugar, sodium }: Nutrition): Nutrition => ({ kcal, protein, carbs, fat, fiber, sugar, sodium })

// The log keeps its own copy, so a later change in the Food Bank never changes what you already ate
export const fromBank = (food: Omit<BankFood, 'id' | 'starter'>, servings: number): Food => ({
  id: newId(),
  name: food.name,
  amount: food.amount && food.amount * servings,
  unit: food.unit,
  nutrition: tidy(scale(nutritionOf(food), servings)),
  source: 'bank',
})
