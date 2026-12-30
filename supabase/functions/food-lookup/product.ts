// Turns a product from Open Food Facts into the one shape Lin uses for every food (formulas.md 10.3). A missing number is null, never 0.
const NUTRIENTS = ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'sodium'] as const
export type Product = {
  name: string
  brand: string
  unit: 'g' | 'ml'
  per100: Record<(typeof NUTRIENTS)[number], number | null>
  serving: number | null // g or ml in one serving
  pack: number | null // g or ml in the whole package
}

const text = (v: unknown, most: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, most) : '')
const number = (v: unknown) => {
  const n = typeof v === 'string' && v.trim() ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) ? n : null
}
const size = (v: unknown) => {
  const n = number(v)
  return n && n > 0 && n <= 5000 ? n : null
}
const by = (n: number | null, times: number) => (n === null ? null : Math.round(n * times * 100) / 100)

export function toProduct(found: Record<string, unknown>): Product {
  const n = (found.nutriments ?? {}) as Record<string, unknown>
  const per = (name: string) => number(n[`${name}_100g`])
  const drink = found.nutrition_data_per === '100ml' || [found.serving_quantity_unit, found.product_quantity_unit].includes('ml')
  return {
    name: text(found.product_name_en, 60) || text(found.product_name, 60),
    brand: text(typeof found.brands === 'string' ? found.brands.split(',')[0] : '', 40),
    unit: drink ? 'ml' : 'g',
    per100: {
      kcal: per('energy-kcal') ?? by(per('energy-kj') ?? per('energy'), 1 / 4.184),
      protein: per('proteins'),
      carbs: per('carbohydrates'),
      fat: per('fat'),
      fiber: per('fiber'),
      sugar: per('sugars'),
      sodium: by(per('sodium'), 1000) ?? by(per('salt'), 400), // listed in grams. Salt is 40% sodium.
    },
    serving: size(found.serving_quantity),
    pack: size(found.product_quantity),
  }
}

// The last digit of a barcode is worked out from the others, so a misread one is noticed
export function isBarcode(code: string): boolean {
  if (!/^\d{8}(\d{5,6})?$/.test(code)) return false
  const sum = [...code].reverse().reduce((total, d, i) => total + Number(d) * (i % 2 ? 3 : 1), 0)
  return sum % 10 === 0
}
