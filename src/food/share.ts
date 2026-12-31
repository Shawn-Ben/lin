import { NUTRIENTS, scale, tidy } from '../engine/food.ts'
import { nameToShare, plain, type BankFood, type FoodDraft } from '../lib/foodBank.ts'
import type { Food } from '../lib/store.ts'
import { isEmpty } from './log.ts'

// Numbers from Open Food Facts can't go into the shared Food Bank, because of their licence. A food from the bank is already there.
export const canShare = (food: Food) => food.source !== 'barcode' && food.source !== 'bank' && !isEmpty(food)

// What was eaten counts as one serving, unless the label says how big a serving is
export function toDraft(food: Food, one?: number | null): Partial<FoodDraft> {
  const by = one && food.amount ? one / food.amount : 1
  return { name: ['Quick add', 'Food'].includes(food.name) ? '' : nameToShare(food.name), serving: '', amount: food.amount && Math.round(food.amount * by * 10) / 10, unit: food.unit, ...tidy(scale(food.nutrition, by)) }
}

const SMALL = new Set(['a', 'and', 'in', 'no', 'of', 'the', 'with', 'without'])
const wordsOf = (name: string) => [...new Set(plain(name).split(/[^a-z0-9]+/).filter((w) => w && !SMALL.has(w)).map((w) => (w.length > 3 ? w.replace(/e?s$/, '') : w)))]

// One typing mistake: a letter too many, too few, or a wrong one
function almost(a: string, b: string): boolean {
  if (a === b) return true
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (a[i] === b[i]) i++
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)
}

// Foods that could be the same one under another name: "Adobo chicken" and "Chicken adobo", or "Banana" and "Bananas, raw".
// Best matches first. `skip` is the food that is being edited.
export function similar(foods: BankFood[], name: string, skip?: string): BankFood[] {
  const mine = wordsOf(name)
  if (!mine.length) return []
  const same = plain(name).trim()
  return foods
    .flatMap((food) => {
      if (food.id === skip) return []
      if (plain(food.name) === same) return [{ food, score: 2 }]
      const theirs = wordsOf(food.name)
      const shared = mine.filter((w) => theirs.some((t) => almost(w, t))).length
      const score = shared / Math.max(mine.length, theirs.length)
      // Every word of the shorter name is in the longer one, and together they aren't too different.
      // "Egg" is close to "Egg, boiled", but "Oatmeal with banana" isn't a banana.
      return shared >= Math.min(mine.length, theirs.length) && (score > 0.5 || (score === 0.5 && almost(mine[0], theirs[0]))) ? [{ food, score }] : []
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.food)
}
export const sameName = (foods: BankFood[], name: string, skip?: string) => foods.find((f) => f.id !== skip && plain(f.name) === plain(name).trim())

export const hasNumbers = (food: Partial<FoodDraft>) => NUTRIENTS.some((k) => food[k] !== null && food[k] !== undefined)
