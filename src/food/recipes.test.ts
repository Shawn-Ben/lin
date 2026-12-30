import { expect, it } from 'vitest'
import { textOf, toQuestion } from '../../supabase/functions/ask/ask.ts'
import type { BankFood } from '../lib/foodBank.ts'
import { servingOfDish } from './dishes.ts'
import { cook, inKitchen, KITCHEN, RECIPES, toRecipes, toSend, whatToCook } from './recipes.ts'

// The starter foods, read from the database files
const files = Object.values(import.meta.glob('../../supabase/migrations/*.sql', { query: '?raw', import: 'default', eager: true })) as string[]
const row = /^\s*\(true, '((?:[^']|'')+)', '([^']+)', '((?:[^']|'')+)', ([\d.]+), '(g|ml)', ([\d.]+|null), ([\d.]+|null), ([\d.]+|null), ([\d.]+|null), ([\d.]+|null), ([\d.]+|null), ([\d.]+|null)/gm
const n = (v: string) => (v === 'null' ? null : Number(v))
const foods = files.flatMap((file) =>
  [...file.matchAll(row)].map(
    (m) => ({ id: m[1], name: m[1].replaceAll("''", "'"), type: m[2], serving: m[3], amount: Number(m[4]), unit: m[5], kcal: n(m[6]), protein: n(m[7]), carbs: n(m[8]), fat: n(m[9]), fiber: n(m[10]), sugar: n(m[11]), sodium: n(m[12]), vitamins: [], starter: true }) as BankFood,
  ),
)
const names = new Map(foods.map((f) => [f.name, f]))

it('only uses foods that are in the Food Bank', () => {
  expect(foods.length).toBe(179)
  const used = [...RECIPES.flatMap((r) => r.needs.flatMap((x) => x.any)), ...KITCHEN.flatMap((g) => g.foods)]
  expect(used.filter((name) => !names.has(name))).toEqual([])
  // Everything a recipe needs first can be ticked
  const tick = new Set(KITCHEN.flatMap((g) => g.foods))
  expect(RECIPES.flatMap((r) => r.needs.map((x) => x.any).filter((any) => !any.some((name) => tick.has(name) || name === 'Salt')).map((any) => `${r.name}: ${any[0]}`))).toEqual([])
  expect(new Set(RECIPES.map((r) => r.name)).size).toBe(RECIPES.length)
})

it('gives believable numbers for a serving', () => {
  const all = RECIPES.map((r) => {
    const { nutrition } = servingOfDish(cook(r, names, new Set())!.dish)
    return { name: r.name, ...nutrition }
  })
  for (const r of all) {
    expect(r.kcal, r.name).toBeGreaterThan(70)
    expect(r.kcal, r.name).toBeLessThan(900)
  }
})

it('puts what you can make now first, and never misses salt', () => {
  const home = ['Garlic, raw', 'White rice, cooked', 'Egg, raw', 'Olive oil', 'Eggplant (talong), raw']
  const found = whatToCook(RECIPES, foods, home)
  expect(found.filter((c) => !c.missing.length).map((c) => c.recipe.name)).toEqual(['Garlic rice with egg', 'Tortang talong'])
  expect(found[0].parts.map((p) => p.name)).toContain('Olive oil') // the oil that is there, not the usual one
  expect(found[2].missing.length).toBeGreaterThan(0)
  expect(whatToCook(RECIPES, foods, [])).toEqual([])
})

it('scales to the number of servings', () => {
  const adobo = RECIPES[0]
  const two = cook(adobo, names, new Set(), 2)!.dish
  expect(two.parts[0].amount).toBe(400)
  expect(Math.round(servingOfDish(two).nutrition.kcal!)).toBe(Math.round(servingOfDish(cook(adobo, names, new Set())!.dish).nutrition.kcal!))
})

it('says amounts the way you measure them in a kitchen', () => {
  expect(inKitchen(names.get('Soy sauce'), 80, 'g')).toBe('5 tbsp (80 g)')
  expect(inKitchen(names.get('Garlic, raw'), 24, 'g')).toBe('8 cloves (24 g)')
  expect(inKitchen(names.get('Chicken breast, raw, no skin'), 450, 'g')).toBe('450 g')
  expect(inKitchen(undefined, 5, 'g')).toBe('5 g')
})

it('checks recipes from the AI', () => {
  const sent = toSend(['Egg, raw', 'Garlic, raw'])
  expect(sent).toEqual(['Egg, raw', 'Garlic, raw', 'Salt'])
  const good = { name: ' Garlic  eggs ', serves: 2, minutes: 10, uses: [{ item: 0, amount: 100 }, { item: 1, amount: 6 }, { item: 0, amount: 50 }], steps: ['Cook them until set.', ''] }
  const [recipe] = toRecipes({ recipes: [good] }, sent)
  expect(recipe).toEqual({ name: 'Garlic eggs', serves: 2, minutes: 10, steps: ['Cook them until set.'], ai: true, needs: [{ any: ['Egg, raw'], amount: 150 }, { any: ['Garlic, raw'], amount: 6 }] })
  expect(cook(recipe, names, new Set(sent))!.missing).toEqual([])
  for (const bad of [{ ...good, uses: [{ item: 9, amount: 100 }] }, { ...good, uses: [{ item: 0, amount: -5 }] }, { ...good, serves: 0 }, { ...good, name: 4 }, { ...good, steps: [] }, null]) expect(toRecipes({ recipes: [bad] }, sent)).toEqual([])
  for (const bad of [null, {}, { recipes: 'x' }]) expect(toRecipes(bad, sent)).toEqual([])
})

it('only lets good questions through to the AI', () => {
  expect(toQuestion({ kind: 'recipes', foods: ['Egg, raw', 'Salt'] })!.request.input).toEqual([{ type: 'text', text: '0: "Egg, raw"\n1: "Salt"' }])
  const chat = toQuestion({ kind: 'chat', turns: [{ me: true, text: 'Hi' }, { me: false, text: 'Hello' }, { me: true, text: 'How much protein?' }], numbers: { protein: 40.4, proteinGoal: 120, weight: 70, name: 'x' } })!.request
  expect(chat.input).toEqual([{ type: 'text', text: 'Earlier in this chat:\nPerson: Hi\n\nYou: Hello\n\nTheir new message:\nHow much protein?' }])
  expect(chat.system_instruction).toContain('From their log: 40 g protein eaten today, 120 g protein goal.')
  expect(chat.system_instruction).not.toContain('70')
  expect(toQuestion({ kind: 'chat', turns: [{ me: true, text: 'Hi' }] })!.request.system_instruction).not.toContain('From their log')
  for (const bad of [null, {}, { kind: 'chat', turns: [] }, { kind: 'chat', turns: [{ me: false, text: 'x' }] }, { kind: 'chat', turns: [{ me: true, text: 'x'.repeat(1001) }] }, { kind: 'chat', turns: [{ me: true, text: ' ' }] }, { kind: 'recipes', foods: [] }, { kind: 'recipes', foods: [5] }, { kind: 'recipes', foods: Array(61).fill('x') }, { kind: 'other' }]) expect(toQuestion(bad)).toBeNull()
  expect(textOf({ status: 'completed', steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: ' Hi ' }] }] })).toBe('Hi')
  expect(textOf({ status: 'incomplete', steps: [{ type: 'model_output', content: [{ type: 'text', text: 'Hi' }] }] })).toBeNull()
})
