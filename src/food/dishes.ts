import { useSyncExternalStore } from 'react'
import { checkFood, perServing, tidy, total, type Nutrient } from '../engine/food.ts'
import type { BankFood, FoodDraft } from '../lib/foodBank.ts'
import { setData, userKey, type Dish, type Food } from '../lib/store.ts'
import type { FoodTask } from './FoodSheet.tsx'
import { fromBank, ready } from './log.ts'

export const MOST_DISHES = 50
export const MOST_PARTS = 30 // a dish has to fit in one synced piece
export const MOST_SERVINGS = 50
const USUAL_SERVINGS = 4

export const servingOfDish = (dish: Dish) => perServing(dish.parts.map((p) => p.nutrition), dish.servings)

// One serving, in the same shape as a food from the Food Bank, so logging works the same way
export const asFood = (dish: Dish): Omit<BankFood, 'id' | 'starter'> => ({
  name: dish.name,
  type: 'Meal',
  serving: '1 serving',
  amount: dish.cooked && dish.cooked / dish.servings,
  unit: 'g',
  vitamins: [],
  ...servingOfDish(dish).nutrition,
})
// Saved as "typed", because older versions of the app don't know a source called "homemade"
export const fromDish = (dish: Dish, servings: number): Food => ({ ...fromBank(asFood(dish), servings), source: 'typed', homemade: true })

// What goes into the Food Bank: one serving, without the ingredients. Numbers that an ingredient doesn't list are left empty,
// because other people can't see that they would be too low.
export function toShare(dish: Dish): Partial<FoodDraft> {
  const { nutrition, atLeast } = servingOfDish(dish)
  const amount = asFood(dish).amount
  return { ...asFood(dish), amount: amount && Math.round(amount), ...tidy(nutrition), ...Object.fromEntries(atLeast.map((k: Nutrient) => [k, null])) }
}
// Open Food Facts has a share-alike licence, so its numbers can't be mixed into the Food Bank (formulas.md section 10.7)
export const notToShare = (dish: Dish) => dish.parts.filter((p) => p.source === 'barcode').map((p) => p.name)

// Lighter than its ingredients can be: over 900 kcal, or 105 g of protein, carbs and fat, in 100 g
export const tooLight = ({ parts, cooked }: Dish) => cooked !== null && parts.length > 0 && checkFood(total(parts.map((p) => p.nutrition)), cooked).problem === 'impossible'

export const putDish = (dish: Dish) => setData((d) => ({ ...d, dishes: d.dishes.some((x) => x.id === dish.id) ? d.dishes.map((x) => (x.id === dish.id ? dish : x)) : [...d.dishes, dish].sort((a, b) => (a.id < b.id ? -1 : 1)) }))
export const dropDish = (id: string) => setData((d) => ({ ...d, dishes: d.dishes.filter((x) => x.id !== id) }))

// The dish that is being written down. A new one (without an id yet) is also kept on this device after every change,
// because cooking takes a while and phones close apps that are in the background.
let open: Dish | null = null
let kept: { key: string; dish: Dish | null } | null = null
const listeners = new Set<() => void>()

export const blank = (name = ''): Dish => ({ id: '', name, servings: USUAL_SERVINGS, cooked: null, parts: [] })
const started = (dish: Dish) => dish.parts.length > 0 || dish.name.trim() !== ''

function unfinished(): Dish | null {
  const key = userKey('dish') ?? ''
  if (kept?.key !== key) {
    let dish: Dish | null = null
    try {
      const found = JSON.parse(localStorage.getItem(key) ?? 'null') as Dish | null
      if (found && Array.isArray(found.parts) && found.servings > 0) dish = found
    } catch {
      // Unreadable: there is nothing to finish
    }
    kept = { key, dish }
  }
  return kept.dish
}
function keep(dish: Dish | null) {
  const key = userKey('dish') ?? ''
  kept = { key, dish }
  try {
    if (dish) localStorage.setItem(key, JSON.stringify(dish))
    else localStorage.removeItem(key)
  } catch {
    // Storage is full: it stays until the app closes
  }
}
const tell = () => listeners.forEach((l) => l())

// Opens a dish to change it, or null for a new one. A new one that wasn't finished comes back.
export function openDish(dish: Dish | null, name = '') {
  const old = unfinished()
  open = dish ?? (old ? { ...old, name: old.name || name } : blank(name))
  tell()
}
export function newDish(name = ''): FoodTask {
  openDish(null, name)
  return { kind: 'dish-form' }
}
export function changeDish(part: Partial<Dish>) {
  open = { ...(open ?? blank()), ...part }
  if (!open.id) keep(started(open) ? open : null)
  tell()
}
export function startOver() {
  open = blank()
  keep(null)
  tell()
}
// After saving
export function closeDish() {
  if (!open?.id) keep(null)
  open = null
  tell()
}

const whole = (food: Food): Food => {
  const done = ready(food)
  return { ...done, amount: done.amount && Math.round(done.amount * 10) / 10, nutrition: tidy(done.nutrition) }
}
// Gives back how to undo it
export function putPart(food: Food) {
  const parts = open?.parts ?? []
  changeDish({ parts: parts.some((p) => p.id === food.id) ? parts.map((p) => (p.id === food.id ? whole(food) : p)) : [...parts, whole(food)] })
  return () => changeDish({ parts })
}
export const dropPart = (id: string) => changeDish({ parts: (open?.parts ?? []).filter((p) => p.id !== id) })

const listen = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
const shown = blank()
export const useDish = () => useSyncExternalStore(listen, () => open ?? shown)
export const useUnfinished = () => useSyncExternalStore(listen, unfinished)
export const isEditing = () => !!open?.id
