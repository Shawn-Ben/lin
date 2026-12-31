// Turns the answers of two online food databases into the one shape Lin uses for every food (formulas.md 10.3)
import { toProduct, type Product } from '../food-lookup/product.ts'

export type Source = 'usda' | 'off' // USDA FoodData Central, or Open Food Facts
export type OnlineFood = Product & {
  id: string
  from: Source
  measure: string // what one serving is called, like "1 cup". Empty when nobody says.
}
const MOST = 12

// The same words in the same order are the same search. Only what a food name can have is sent on.
export function toWords(typed: unknown): string | null {
  if (typeof typed !== 'string') return null
  const words = typed
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}%&'’.,-]+/gu, ' ')
    .trim()
    .slice(0, 60)
    .trim()
  return /[\p{L}\p{N}].*[\p{L}\p{N}]/u.test(words) ? words : null
}

const round = (n: number | null) => (n === null ? null : Math.round(n * 100) / 100)
type Raw = Record<string, unknown>
const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : [])
const text = (v: unknown, most: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, most).trim() : '')
// Many names are written in capitals only: "OAT MILK" -> "Oat milk"
const calm = (name: string) => (name === name.toUpperCase() ? name.charAt(0) + name.slice(1).toLowerCase() : name)
const title = (name: string) => (name === name.toUpperCase() || name === name.toLowerCase() ? name.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase()) : name)

// Calories that are far from what the protein, carbs and fat add up to are often a typing mistake, so those come last
function odd({ per100: { kcal, protein, carbs, fat } }: Product) {
  if (kcal === null || protein === null || carbs === null || fat === null) return 1
  const sum = 4 * protein + 4 * carbs + 9 * fat
  return kcal > 902 || Math.abs(sum - kcal) > Math.max(40, sum * 0.3) ? 2 : 0
}

function pick(foods: OnlineFood[], most: number): OnlineFood[] {
  const seen = new Set<string>()
  const good = foods.filter((f) => {
    const same = `${f.name} ${f.brand}`.toLowerCase()
    if (!f.name || f.per100.kcal === null || f.per100.kcal < 0 || seen.has(same)) return false
    return seen.add(same)
  })
  return good.sort((a, b) => odd(a) - odd(b)).slice(0, most)
}

export function fromOff(answer: unknown): OnlineFood[] {
  const hits = list((answer as Raw | null)?.hits)
  return pick(
    hits.map((hit) => {
      // The search writes brands as "xx:lucky-me"
      const brand = Array.isArray(hit.brands) ? text(hit.brands[0], 60).replace(/^\w\w:/, '').replaceAll('-', ' ') : hit.brands
      const food = toProduct({ ...hit, brands: typeof brand === 'string' ? title(brand) : '' })
      for (const k of Object.keys(food.per100) as (keyof Product['per100'])[]) food.per100[k] = round(food.per100[k])
      return { ...food, name: calm(food.name), id: `off-${text(hit.code, 14)}`, from: 'off', measure: '' }
    }),
    MOST,
  )
}

// "1 oz, raw (yield after cooking)" -> "1 oz"
const nameOf = (measure: unknown) => text(text(measure, 200).split(/ ?[(,;]/)[0], 24).toLowerCase()
const NUMBERS = { kcal: ['208', '958', '957'], protein: ['203'], carbs: ['205'], fat: ['204'], fiber: ['291'], sugar: ['269'], sodium: ['307'] } as const

export function fromUsda(answer: unknown, most = MOST): OnlineFood[] {
  return pick(
    list((answer as Raw | null)?.foods).map((food) => {
      const nutrients = list(food.foodNutrients)
      const per = (numbers: readonly string[]) => {
        for (const n of numbers) {
          const value = nutrients.find((x) => x.nutrientNumber === n)?.value
          if (typeof value === 'number' && Number.isFinite(value)) return round(value)
        }
        return null
      }
      const unit = String(food.servingSizeUnit ?? '').toLowerCase()
      const drink = unit.startsWith('ml')
      // Packages say how big a serving is. For other foods, take the first measure that is a real one.
      const size = typeof food.servingSize === 'number' && food.servingSize > 0 && food.servingSize <= 5000 && (drink || unit.startsWith('g')) ? food.servingSize : null
      const measure = list(food.foodMeasures)
        .filter((m) => typeof m.gramWeight === 'number' && m.gramWeight > 0 && m.gramWeight <= 5000 && /^[\d½¼¾⅓⅔]/.test(String(m.disseminationText)))
        .sort((a, b) => Number(a.rank) - Number(b.rank))[0]
      return {
        id: `usda-${food.fdcId}`,
        from: 'usda' as const,
        name: calm(text(food.description, 60)),
        brand: title(text(food.brandName, 40) || text(food.brandOwner, 40)),
        unit: drink ? 'ml' : 'g',
        per100: { kcal: per(NUMBERS.kcal), protein: per(NUMBERS.protein), carbs: per(NUMBERS.carbs), fat: per(NUMBERS.fat), fiber: per(NUMBERS.fiber), sugar: per(NUMBERS.sugar), sodium: per(NUMBERS.sodium) },
        serving: size ?? (measure ? Number(measure.gramWeight) : null),
        pack: null,
        measure: nameOf(size ? food.householdServingFullText : measure?.disseminationText),
      } satisfies OnlineFood
    }),
    most,
  )
}
