import { checkFood, type FoodProblem, type Nutrition } from '../engine/food.ts'
import type { BankFood } from '../lib/foodBank.ts'
import { show } from '../lib/number.ts'
import type { Food } from '../lib/store.ts'

export const macros = (n: Nutrition) =>
  (['protein', 'carbs', 'fat'] as const)
    .filter((k) => n[k] !== null)
    .map((k) => `${show(n[k]!)} g ${k}`)
    .join(', ')

export const servingOf = (f: Pick<BankFood, 'serving' | 'amount' | 'unit'>) => (f.amount && f.serving !== `${f.amount} ${f.unit}` ? `${f.serving} (${show(f.amount, 0)} ${f.unit})` : f.serving)

export const problemOf = (food: Food) => checkFood(food.nutrition, food.amount).problem

export const WARNING: Record<FoodProblem, string> = {
  impossible: 'These numbers can’t be right for that amount. Check the amount first, then the numbers.',
  mismatch: 'The calories don’t match the protein, carbs and fat. That’s normal for alcohol. Otherwise, check them.',
  incomplete: 'Some numbers are missing. Fill them in if you know them, or save and they’ll show as not listed.',
}

const SOURCE: Record<Food['source'], string> = { photo: 'photo estimate', label: 'from the label', typed: 'typed in', bank: 'from the Food Bank', barcode: 'from Open Food Facts', usda: 'from USDA' }
export const sourceOf = (food: Food) => (food.homemade ? 'homemade' : (SOURCE[food.source] ?? 'logged')) // ?? = saved by a newer version of the app
