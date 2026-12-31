import { useEffect, useSyncExternalStore } from 'react'
import type { Nutrient, Nutrition } from '../engine/food.ts'
import { call } from './api.ts'
import { accountsConnected } from './auth.ts'

// The database has the same two lists (supabase/migrations, food_bank), so change both together
export const TYPES = ['Alcohol', 'Baked', 'Bread', 'Creatine', 'Dairy', 'Dessert', 'Drink', 'Egg', 'Fast food', 'Fried', 'Fruit', 'Grain', 'Grilled', 'Legumes', 'Meal', 'Meat', 'Noodles', 'Nuts and seeds', 'Other', 'Pasta', 'Protein', 'Rice', 'Salad', 'Sauce', 'Seafood', 'Snack', 'Soup', 'Steamed', 'Vegetable', 'Vitamin', 'Yogurt'] as const
export const VITAMINS = ['A', 'B1', 'B2', 'B3', 'B5', 'B6', 'B7', 'B9', 'B12', 'C', 'D', 'E', 'K'] as const
export type FoodType = (typeof TYPES)[number]
export type Vitamin = (typeof VITAMINS)[number]

// All numbers are for one serving
export type BankFood = Nutrition & {
  id: string
  name: string
  type: FoodType
  serving: string // "1 cup"
  amount: number | null // what that serving weighs
  unit: 'g' | 'ml'
  vitamins: Vitamin[] // the ones it is high in
  starter: boolean // from USDA: can be edited and put back, but not removed
  usda?: string // the name it has at USDA, only there when someone changed the food
}

// The Food Bank only takes letters, numbers and simple signs
export const nameToShare = (name: string) => name.replace(/[^A-Za-z0-9À-ÖØ-öø-ÿ ,.'’&()%/+!:½¼¾⅓⅔-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim()

// Recipes and "What’s at home?" know the USDA foods by their first name
export const knownAs = (food: BankFood) => food.usda ?? food.name

export type High = Exclude<Nutrient, 'fat'> | 'vitamins'
export type Show = 'az' | High

// What counts as "high" in one serving. Protein, fiber, sodium and vitamins: 20% of the FDA daily value, the rule for US food labels.
// Sugar: 20% of the daily limit for added sugar. Carbs and calories: 10% of a day, because almost no single food reaches 20%.
export const HIGH: Record<Exclude<High, 'vitamins'>, number> = { protein: 10, fiber: 5.6, carbs: 28, sugar: 10, sodium: 460, kcal: 200 }

export const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const byName = (a: BankFood, b: BankFood) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })

// Raw meat, uncooked rice and so on are there for cooking. These vegetables are fine to eat raw, and so is fruit.
const EATEN_RAW = /^(carrot|cabbage|spinach|tomato|red bell pepper|cucumber|celery|lettuce)/i
export const toCook = (f: Pick<BankFood, 'name' | 'type'>) => f.type !== 'Fruit' && /\b(raw|uncooked|dry(?!-)|flour(?=,))\b/i.test(f.name) && !EATEN_RAW.test(f.name)

// Your own dishes are found the same way
export const matches = (name: string, typed: string) => {
  const text = plain(name)
  return plain(typed).trim().split(/\s+/).every((w) => text.includes(w))
}

// Every word has to appear in the name or the type. Names that start with what was typed come first.
// `prefer` puts foods that still have to be cooked before or after the ones you can eat, when they match equally well.
export function searchFoods(foods: BankFood[], typed: string, prefer?: 'raw' | 'ready'): BankFood[] {
  const wanted = plain(typed).trim()
  if (!wanted) return foods.toSorted(byName)
  const words = wanted.split(/\s+/)
  const rank = (f: BankFood) => {
    const name = plain(f.name)
    return name.startsWith(wanted) ? 0 : name.split(/[^a-z0-9]+/).some((w) => w.startsWith(words[0])) ? 1 : 2
  }
  const later = (f: BankFood) => (prefer ? Number(toCook(f) !== (prefer === 'raw')) : 0)
  return foods.filter((f) => words.every((w) => plain(`${f.name} ${f.type}`).includes(w))).sort((a, b) => rank(a) - rank(b) || later(a) - later(b) || byName(a, b))
}

export function showFoods(foods: BankFood[], typed: string, show: Show, type: FoodType | ''): BankFood[] {
  const found = searchFoods(type ? foods.filter((f) => f.type === type) : foods, typed)
  if (show === 'az') return found
  const value = (f: BankFood) => (show === 'vitamins' ? f.vitamins.length : (f[show] ?? 0))
  return found.filter((f) => value(f) >= (show === 'vitamins' ? 1 : HIGH[show])).sort((a, b) => value(b) - value(a) || byName(a, b))
}


type State = { foods: BankFood[] | null; problem: string | null } // foods is null until the first answer
const KEY = 'lin.foods' // a copy for searching right away and without internet

const saved = (): BankFood[] | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}
let state: State | null = null
let latest = 0
let loadedAt = 0
const listeners = new Set<() => void>()
const read = () => (state ??= { foods: saved(), problem: null })

function publish(next: State) {
  state = next
  listeners.forEach((l) => l())
}

export async function loadFoods() {
  const mine = ++latest // an older, slower answer must not replace a newer one
  loadedAt = Date.now()
  try {
    const foods = await call<BankFood[]>('food_bank')
    if (mine !== latest) return
    publish({ foods, problem: null })
    try {
      localStorage.setItem(KEY, JSON.stringify(foods))
    } catch {
      // Storage is full: it loads from the internet next time
    }
  } catch (error) {
    loadedAt = 0
    if (mine === latest) publish({ ...read(), problem: (error as Error).message })
  }
}

// Asks for the newest list when it is older than `fresh`. Search waits with `on` until it is opened.
export function useFoodBank({ on = true, fresh = 30_000 } = {}): State {
  useEffect(() => {
    if (on && accountsConnected && Date.now() - loadedAt > fresh) loadFoods()
  }, [on, fresh])
  return useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, read)
}


const TOO_MANY = 'You’ve reached today’s limit for changing the Food Bank. Try again tomorrow.'
const SAID: Record<string, string> = {
  exists: 'The Food Bank already has a food with that name.',
  invalid: 'Something here isn’t allowed. Check the name and the numbers.',
  locked: 'This food came from USDA, so it can’t be removed.',
  gone: 'Someone already removed this food.',
  too_many: TOO_MANY,
}
async function change(name: string, args: Record<string, unknown>, good: string) {
  const result = await call<string>(name, args)
  if (result === good) return loadFoods()
  if (result === 'gone') loadFoods()
  throw new Error(SAID[result] ?? SAID.invalid)
}

export type FoodDraft = Omit<BankFood, 'id' | 'starter' | 'usda'> & { id?: string }
const put = ({ id, name, type, serving, amount, unit, kcal, protein, carbs, fat, fiber, sugar, sodium, vitamins }: FoodDraft) => change('save_food', { food: { id, name, type, serving, amount, unit, kcal, protein, carbs, fat, fiber, sugar, sodium, vitamins } }, 'saved')
const now = () => read().foods ?? []

// Both give back how to undo it
export async function saveFood(food: FoodDraft): Promise<() => Promise<void>> {
  const before = food.id ? now().find((f) => f.id === food.id) : undefined
  await put(food)
  if (before) return () => (before.starter && !before.usda ? resetFood(before).then(() => {}) : put(before))
  const added = now().find((f) => plain(f.name) === plain(food.name))
  return () => (added ? removeFood(added) : Promise.reject(new Error('It can’t be undone right now. Open its menu in the Food Bank and remove it there.')))
}
export async function resetFood(food: BankFood): Promise<() => Promise<void>> {
  const result = await call<string>('reset_food', { which: food.id })
  if (result === 'exists') throw new Error(`Another food is called ${food.usda} now. Rename or remove that one first.`)
  if (result !== 'reset') {
    if (result === 'gone') loadFoods()
    throw new Error(SAID[result] ?? SAID.invalid)
  }
  await loadFoods()
  return () => put(food)
}
export const removeFood = (food: BankFood) => change('remove_food', { which: food.id }, 'removed')
export const restoreFood = (food: BankFood) => change('restore_food', { which: food.id }, 'restored')
