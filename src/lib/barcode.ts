import { isBarcode, type Product } from '../../supabase/functions/food-lookup/product.ts'
import { NOTHING, NUTRIENT, NUTRIENTS, scale } from '../engine/food.ts'
import { accountsConnected, supabase } from './auth.ts'
import { newId } from './id.ts'
import { problemFrom, ReadError, type Reading } from './readFood.ts'

export { isBarcode }

// Small cans have a short code (UPC-E). This writes it out in full, which is how food databases list it.
export function longCode(code: string): string | null {
  if (!/^[01]\d{7}$/.test(code)) return null
  const [s, a, b, c, d, e, last, check] = code
  const body = '012'.includes(last) ? a + b + last + '0000' + c + d + e : last === '3' ? a + b + c + '00000' + d + e : last === '4' ? a + b + c + d + '00000' + e : a + b + c + d + e + '0000' + last
  const full = `0${s}${body}${check}`
  return isBarcode(full) ? full : null
}

// Someone may type spaces the way they are printed. A 12-digit code (UPC) is the 13-digit one without its first 0.
export function readCode(typed: string, short = false): string | null {
  const digits = typed.replace(/[\s-]/g, '')
  if (short) return longCode(digits)
  const code = digits.length === 12 ? `0${digits}` : digits
  return isBarcode(code) ? code : digits.length === 8 ? longCode(digits) : null
}

const within = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= -1 && v <= max ? v : null)

// One serving, or 100 g when the product doesn't say how much that is
export function toReading(food: Product, source: 'barcode' | 'usda' = 'barcode'): Reading {
  const per100 = { ...NOTHING }
  for (const k of NUTRIENTS) per100[k] = within(food.per100?.[k], NUTRIENT[k].max)
  const amount = food.serving ?? 100
  const name = food.name || food.brand || 'Packaged food'
  const servings = food.pack && food.pack > amount ? Math.round((food.pack / amount) * 10) / 10 : null
  return { foods: [{ id: newId(), name, amount, unit: food.unit === 'ml' ? 'ml' : 'g', nutrition: scale(per100, amount / 100), source }], servings }
}

export type Found = { food: Product; numbers: boolean } | null // numbers = false when the product is known but its label isn't

export async function lookUp(barcode: string, signal: AbortSignal): Promise<Found> {
  if (!accountsConnected) throw new ReadError('not_connected')
  const { data, error } = await (await supabase()).functions.invoke('food-lookup', { body: { barcode }, signal, timeout: 20_000 })
  if (error) throw new ReadError(await problemFrom(error))
  const food = (data as { food?: Product | null } | null)?.food
  return food ? { food, numbers: NUTRIENTS.some((k) => typeof food.per100?.[k] === 'number') } : null
}
