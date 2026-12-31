import type { OnlineFood, Source } from '../../supabase/functions/food-search/search.ts'
import { accountsConnected, supabase } from './auth.ts'
import { toReading } from './barcode.ts'
import { nameToShare, type FoodDraft } from './foodBank.ts'
import { problemFrom, ReadError, type Reading } from './readFood.ts'

export type { OnlineFood }
export type FoundOnline = { foods: OnlineFood[]; missing: Source[] } // missing: the databases that couldn't be reached

// Going back from a food to the list doesn't ask again
const kept = new Map<string, FoundOnline>()
const keyOf = (words: string) => words.trim().toLowerCase()
export const foundBefore = (words: string) => kept.get(keyOf(words))

export async function searchOnline(words: string, signal: AbortSignal): Promise<FoundOnline> {
  const before = foundBefore(words)
  if (before) return before
  if (!accountsConnected) throw new ReadError('not_connected')
  const { data, error } = await (await supabase()).functions.invoke('food-search', { body: { words }, signal, timeout: 25_000 })
  if (error) throw new ReadError(await problemFrom(error))
  const { foods, missing } = data as FoundOnline
  const found = { foods: Array.isArray(foods) ? foods.filter((f) => f.name && f.per100) : [], missing: missing ?? [] }
  if (!found.missing.length) kept.set(keyOf(words), found)
  return found
}

export const readingOf = (food: OnlineFood): Reading => toReading(food, food.from === 'usda' ? 'usda' : 'barcode')

// Only for USDA, which is public domain. Open Food Facts asks that its numbers aren't mixed into another shared list.
export function draftOf(food: OnlineFood): Partial<FoodDraft> {
  const [one] = readingOf(food).foods
  return { name: nameToShare(food.brand && !one.name.toLowerCase().includes(food.brand.toLowerCase()) ? `${food.brand} ${one.name}` : one.name), serving: food.measure || (food.serving ? '' : `100 ${one.unit}`), amount: one.amount, unit: one.unit, ...one.nutrition }
}
