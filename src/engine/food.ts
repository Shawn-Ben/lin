// Food numbers: formulas.md sections 10.3 to 10.5. A missing value is null, never 0.
export const NUTRIENTS = ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'sodium'] as const
export type Nutrient = (typeof NUTRIENTS)[number]
export type Nutrition = Record<Nutrient, number | null>

export const NUTRIENT: Record<Nutrient, { name: string; unit: string; max: number }> = {
  kcal: { name: 'Calories', unit: 'kcal', max: 5000 },
  protein: { name: 'Protein', unit: 'g', max: 500 },
  carbs: { name: 'Carbs', unit: 'g', max: 1000 },
  fat: { name: 'Fat', unit: 'g', max: 500 },
  fiber: { name: 'Fiber', unit: 'g', max: 200 },
  sugar: { name: 'Sugar', unit: 'g', max: 1000 },
  sodium: { name: 'Sodium', unit: 'mg', max: 20000 },
}
export const NOTHING: Nutrition = { kcal: null, protein: null, carbs: null, fat: null, fiber: null, sugar: null, sodium: null }

const each = (change: (k: Nutrient) => number | null) => Object.fromEntries(NUTRIENTS.map((k) => [k, change(k)])) as Nutrition
const tenth = (n: number) => Math.round(n * 10) / 10

export const scale = (n: Nutrition, by: number): Nutrition => each((k) => (n[k] === null ? null : n[k] * by))

// Whole kcal and mg, tenths of a gram. Saved this way, so a day's total always equals its list.
export const tidy = (n: Nutrition): Nutrition => each((k) => (n[k] === null ? null : k === 'kcal' || k === 'sodium' ? Math.round(n[k]) : tenth(n[k])))

// Adds up what is known. Stays null when nothing listed it.
export const total = (list: Nutrition[]): Nutrition =>
  each((k) => {
    const known = list.flatMap((n) => (n[k] === null ? [] : [n[k]]))
    return known.length ? tenth(known.reduce((a, b) => a + b, 0)) : null
  })

// One serving of something you cooked: everything that went in, divided by the servings (formulas.md section 13.14).
// `atLeast` names the numbers that some ingredients don't list, so the real ones are higher.
export function perServing(parts: Nutrition[], servings: number): { nutrition: Nutrition; atLeast: Nutrient[] } {
  const all = total(parts)
  return { nutrition: scale(all, 1 / servings), atLeast: NUTRIENTS.filter((k) => all[k] !== null && parts.some((p) => p[k] === null)) }
}

const fromMacros = ({ protein, carbs, fat }: Nutrition) => (protein === null || carbs === null || fat === null ? null : 4 * protein + 4 * carbs + 9 * fat)

// How much of the energy from protein, carbs and fat each one gives (0 to 1)
export function energyShares(n: Nutrition): Record<'protein' | 'carbs' | 'fat', number> {
  const kcal = { protein: 4 * (n.protein ?? 0), carbs: 4 * (n.carbs ?? 0), fat: 9 * (n.fat ?? 0) }
  const all = kcal.protein + kcal.carbs + kcal.fat || 1
  return { protein: kcal.protein / all, carbs: kcal.carbs / all, fat: kcal.fat / all }
}

export type FoodProblem = 'incomplete' | 'impossible' | 'mismatch'

// `amount` is the grams or ml these numbers are for. Without it, the per 100 g limits can't be checked.
export function checkFood(found: Nutrition, amount: number | null): { nutrition: Nutrition; problem: FoodProblem | null } {
  const by = amount ? 100 / amount : 1
  const per100 = scale(found, by)
  const nutrition = each((k) => (per100[k] !== null && per100[k] < 0 && per100[k] >= -1 ? 0 : found[k]))
  nutrition.kcal ??= fromMacros(nutrition)
  const { kcal, protein, carbs, fat } = scale(nutrition, by)

  const known = [kcal, protein, carbs, fat].filter((v) => v !== null)
  if (NUTRIENTS.some((k) => (nutrition[k] ?? 0) < 0) || (amount && ((kcal ?? 0) > 900 || (protein ?? 0) + (carbs ?? 0) + (fat ?? 0) > 105))) return { nutrition, problem: 'impossible' }
  if (known.length < 4) return { nutrition, problem: 'incomplete' }
  const macros = fromMacros(nutrition)!
  const gap = Math.abs(nutrition.kcal! - macros)
  return { nutrition, problem: gap > 20 && gap > 0.2 * macros ? 'mismatch' : null }
}
