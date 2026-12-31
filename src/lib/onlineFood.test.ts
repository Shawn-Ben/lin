import { expect, test } from 'vitest'
import { fromOff, fromUsda, toWords } from '../../supabase/functions/food-search/search.ts'
import { draftOf, readingOf } from './onlineFood.ts'

// Shaped like real answers from December 31, 2026
const off = {
  hits: [
    { code: '1', product_name: 'พริก', product_name_en: 'LUCKY ME PANCIT CANTON', brands: ['xx:lucky-me'], serving_quantity: 60, serving_quantity_unit: 'g', nutriments: { 'energy-kcal_100g': 466.6666666, proteins_100g: 10, carbohydrates_100g: 63, fat_100g: 19 } },
    { code: '2', product_name: 'No numbers', nutriments: {} },
    { code: '3', product_name: 'Wrong calories', nutriments: { 'energy-kcal_100g': 4600, proteins_100g: 10, carbohydrates_100g: 60, fat_100g: 20 } },
    { code: '4', product_name: 'Chips', brands: 'Oishi, Other', nutriments: { 'energy-kcal_100g': 520, proteins_100g: 5, carbohydrates_100g: 60, fat_100g: 29 } },
    { code: '5', product_name: 'chips', brands: ['xx:oishi'], nutriments: { 'energy-kcal_100g': 500 } },
  ],
}
const nutrients = (o: Record<string, number>) => Object.entries(o).map(([nutrientNumber, value]) => ({ nutrientNumber, value }))
const usda = {
  foods: [
    { fdcId: 10, description: 'Oat milk', foodNutrients: nutrients({ 208: 48, 203: 0.8, 205: 5.1, 204: 2.75, 307: 42 }), foodMeasures: [{ disseminationText: 'Quantity not specified', gramWeight: 244, rank: 5 }, { disseminationText: '1 fl oz', gramWeight: 30.5, rank: 2 }, { disseminationText: '1 cup, chilled (after shaking)', gramWeight: 244, rank: 1 }] },
    { fdcId: 11, description: 'Oats, raw', foodNutrients: nutrients({ 957: 379, 203: 13 }), foodMeasures: [] },
    { fdcId: 12, description: 'OAT MILK', brandOwner: 'BIG FOODS INC.', brandName: 'OATLY', servingSize: 240, servingSizeUnit: 'MLT', householdServingFullText: '1 CUP', foodNutrients: nutrients({ 208: 50, 203: 1, 205: 6.7, 204: 2.1 }) },
    { fdcId: 13, description: 'Empty', foodNutrients: [] },
  ],
}

test('reads Open Food Facts', () => {
  const [noodles, chips, ...rest] = fromOff(off)
  expect(noodles).toMatchObject({ id: 'off-1', from: 'off', name: 'Lucky me pancit canton', brand: 'Lucky Me', serving: 60, per100: { kcal: 466.67, sugar: null } })
  expect(chips).toMatchObject({ name: 'Chips', brand: 'Oishi' })
  expect(rest.map((f) => f.name)).toEqual(['Wrong calories']) // last, and the second "chips" is the same food
})
test('reads USDA', () => {
  const [milk, branded, oats, ...rest] = fromUsda(usda)
  expect(milk).toMatchObject({ id: 'usda-10', unit: 'g', serving: 244, measure: '1 cup', per100: { kcal: 48, sodium: 42, sugar: null } })
  expect(branded).toMatchObject({ name: 'Oat milk', brand: 'Oatly', unit: 'ml', serving: 240, measure: '1 cup' })
  expect(oats).toMatchObject({ per100: { kcal: 379 }, serving: null, measure: '' })
  expect(rest).toEqual([])
})
test('broken answers give an empty list', () => {
  for (const bad of [null, {}, { hits: 'no' }, { foods: [null, 3, {}] }, { hits: [null, {}] }]) {
    expect(fromOff(bad)).toEqual([])
    expect(fromUsda(bad)).toEqual([])
  }
})
test('only sends words', () => {
  expect(toWords('  Lucky Me!  Pancit <Canton> ')).toBe('lucky me pancit canton')
  expect(toWords('ñ')).toBeNull()
  expect(toWords('?!')).toBeNull()
  expect(toWords(5)).toBeNull()
  expect(toWords('a'.repeat(200))).toHaveLength(60)
})
test('one serving to log, and one to share', () => {
  const [milk, branded, oats] = fromUsda(usda)
  expect(readingOf(milk).foods[0]).toMatchObject({ amount: 244, source: 'usda' })
  expect(readingOf(milk).foods[0].nutrition.kcal).toBeCloseTo(117, 0)
  expect(draftOf(branded)).toMatchObject({ name: 'Oatly Oat milk', serving: '1 cup', amount: 240, unit: 'ml', kcal: 120 })
  expect(draftOf(oats)).toMatchObject({ serving: '100 g', amount: 100, kcal: 379 })
  expect(readingOf(fromOff(off)[0]).foods[0].source).toBe('barcode')
})
