import { checkFood, NOTHING, NUTRIENT, NUTRIENTS } from '../engine/food.ts'
import { accountsConnected, supabase } from './auth.ts'
import { newId } from './id.ts'
import { openPhoto } from './photo.ts'
import type { Food } from './store.ts'

export type PhotoMode = 'food' | 'label'
export type Reading = { foods: Food[]; servings: number | null } // on a label, each food is one serving
export type PhotoProblem = 'not_connected' | 'log_in' | 'offline' | 'busy' | 'daily_limit' | 'not_allowed' | 'not_food' | 'nothing_found' | 'cant_open' | 'failed'

export class ReadError extends Error {
  problem: PhotoProblem
  constructor(problem: PhotoProblem) {
    super(problem)
    this.problem = problem
  }
}

const LONGEST_SIDE = 1600 // enough to read small print, and small enough to send on mobile data

async function shrink(file: File): Promise<string> {
  const photo = await openPhoto(file, LONGEST_SIDE).catch(() => {
    throw new ReadError('cant_open')
  })
  return photo.toDataURL('image/jpeg', 0.85).split(',')[1]
}

const KNOWN: PhotoProblem[] = ['not_connected', 'busy', 'daily_limit', 'not_allowed', 'not_food', 'failed']

export async function problemFrom(error: { name: string; context?: unknown }): Promise<PhotoProblem> {
  if (!(error.context instanceof Response)) return (error.context as Error | undefined)?.name === 'AbortError' ? 'busy' : 'offline' // aborted = took too long
  const { status } = error.context
  const said = await error.context.json().catch(() => null)
  if (KNOWN.includes(said?.error)) return said.error
  return status === 401 ? 'log_in' : status === 404 ? 'not_connected' : status === 429 || status >= 500 ? 'busy' : 'failed'
}

export async function readPhoto(mode: PhotoMode, file: File, signal: AbortSignal): Promise<Reading> {
  if (!accountsConnected) throw new ReadError('not_connected')
  const image = await shrink(file)
  signal.throwIfAborted()
  const { data, error } = await (await supabase()).functions.invoke('read-food', { body: { mode, image }, signal, timeout: 60_000 })
  if (error) throw new ReadError(await problemFrom(error))
  const reading = toReading(data, mode)
  if (!reading.foods.length) throw new ReadError('nothing_found')
  return reading
}

const number = (value: unknown, max: number) => (typeof value === 'number' && Number.isFinite(value) && value >= -1 && value <= max ? value : null)

// The answer comes from an AI, so nothing in it is trusted until it has been checked here
export function toReading(answer: unknown, mode: PhotoMode): Reading {
  const { items, servings_per_pack } = (answer ?? {}) as { items?: unknown; servings_per_pack?: unknown }
  const foods = (Array.isArray(items) ? items : []).slice(0, 10).flatMap((item: Record<string, unknown> | null): Food[] => {
    const name = typeof item?.name === 'string' ? item.name.trim().slice(0, 60) : ''
    if (!item || (!name && mode === 'food')) return []
    const amount = number(item.amount, 5000)
    const found = { ...NOTHING }
    for (const k of NUTRIENTS) found[k] = number(item[k], NUTRIENT[k].max)
    if (NUTRIENTS.every((k) => found[k] === null)) return []
    const { nutrition } = checkFood(found, amount || null)
    return [
      {
        id: newId(),
        name: name || 'Packaged food',
        amount: amount && amount > 0 ? amount : null,
        unit: item.unit === 'ml' ? 'ml' : 'g',
        nutrition,
        source: mode === 'food' ? 'photo' : 'label',
        ...(found.kcal === null && nutrition.kcal !== null ? { kcalWorkedOut: true } : {}),
      },
    ]
  })
  const servings = number(servings_per_pack, 200)
  return { foods, servings: servings && servings > 0 ? servings : null }
}

// Lets you try the review screen before photo reading is connected
export const exampleReading = (mode: PhotoMode): Reading =>
  toReading(
    mode === 'food'
      ? {
          items: [
            { name: 'Chicken adobo', amount: 160, unit: 'g', kcal: 335, protein: 31, carbs: 5, fat: 21, fiber: 0.5, sugar: 2, sodium: 890 },
            { name: 'White rice', amount: 180, unit: 'g', kcal: 234, protein: 4.9, carbs: 50.6, fat: 0.5, fiber: 0.7, sugar: 0.1, sodium: 2 },
            { name: 'Fried egg', amount: 46, unit: 'g', kcal: 90, protein: 6.3, carbs: 0.4, fat: 6.8, fiber: 0, sugar: 0.2, sodium: 95 },
          ],
        }
      : { items: [{ name: 'Oat biscuits', amount: 30, unit: 'g', kcal: 140, protein: 2.4, carbs: 20, fat: 5.6, fiber: 2.1, sugar: 6, sodium: 105 }], servings_per_pack: 6 },
    mode,
  )
