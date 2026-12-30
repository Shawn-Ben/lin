import { expect, test } from 'vitest'
import { isBarcode, longCode, readCode, toReading } from './barcode.ts'
import { toProduct } from '../../supabase/functions/food-lookup/product.ts'

test('a barcode with one wrong or swapped number is noticed', () => {
  for (const good of ['5449000000996', '3017620422003', '96385074']) expect(isBarcode(good)).toBe(true)
  for (const bad of ['5449000000995', '5449000009096', '544900000099', '', 'abc', '12345678901234567']) expect(isBarcode(bad)).toBe(false)
})

test('codes are read the way they are printed', () => {
  expect(readCode('5 449000 000996')).toBe('5449000000996')
  expect(readCode('036000291452')).toBe('0036000291452') // 12 digits: the first 0 is left off
  expect(readCode('5449000000995')).toBe(null)
  expect(longCode('04252614')).toBe('0042100005264') // the short code on small cans
  expect(readCode('04252614')).toBe('0042100005264')
})

const cola = { product_name: 'Coca-Cola  Original', brands: 'Coca-Cola, Coke', serving_quantity: '330', serving_quantity_unit: 'ml', product_quantity: 1320, nutriments: { 'energy-kj_100g': 180, proteins_100g: 0, carbohydrates_100g: 10.6, fat_100g: 0, sugars_100g: 10.6, salt_100g: 0.01 } }
test('a product becomes one serving, with kcal from kJ and sodium from salt', () => {
  const food = toProduct(cola)
  expect(food).toMatchObject({ name: 'Coca-Cola Original', brand: 'Coca-Cola', unit: 'ml', serving: 330, pack: 1320, per100: { kcal: 43.02, fiber: null, sodium: 4 } })
  const { foods, servings } = toReading(food)
  expect(foods[0]).toMatchObject({ name: 'Coca-Cola Original', amount: 330, unit: 'ml', source: 'barcode', nutrition: { fiber: null } })
  expect(foods[0].nutrition.carbs).toBeCloseTo(34.98)
  expect(servings).toBe(4)
})

test('without a serving it is 100 g, and strange numbers are left empty', () => {
  const { foods, servings } = toReading(toProduct({ product_name: '', brands: 'Ferrero', nutriments: { 'energy-kcal_100g': 'lots', proteins_100g: -30, fat_100g: 30.9 }, serving_quantity: 0 }))
  expect(foods[0]).toMatchObject({ name: 'Ferrero', amount: 100, unit: 'g', nutrition: { kcal: null, protein: null, fat: 30.9 } })
  expect(servings).toBe(null)
  expect(toReading(toProduct({})).foods[0].name).toBe('Packaged food')
})
