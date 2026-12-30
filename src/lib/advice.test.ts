import { expect, test } from 'vitest'
import { tipsFor, untilBed, type Asked } from './feel.ts'
import type { BankFood, FoodType } from './foodBank.ts'
import { mealIdeas, mealsLeft, slotAt } from './meals.ts'
import { emptyData, type Data, type Food } from './store.ts'
import { goalOn, mealsOf, shouldAskEating, treatDays } from './treats.ts'

const ask: Asked = { feeling: 'sleepy', danger: false, diabetes: false, sleep: 8, ateLately: false, hour: 13, bedtime: '23:00', adult: true, care: false }
const titles = (a: Partial<Asked>) => tipsFor({ ...ask, ...a }).map((t) => t.title)

test('danger signs: only medical help, nothing else', () => {
  expect(titles({ danger: true, sleep: 4, ateLately: true })).toEqual(['Get medical help now'])
})
test('diabetes medicine: no food tips', () => {
  expect(titles({ diabetes: true, sleep: 5 })).toEqual(['Sleep is the most likely reason', 'Check your blood sugar'])
})
test('ate lately: walk first. Not eaten: a snack', () => {
  expect(titles({ ateLately: true })[0]).toMatch(/walk/)
  expect(titles({})[0]).toMatch(/snack/)
})
test('coffee only more than 8 hours before bed, and never for someone under 18 or with a health reason', () => {
  expect(titles({ hour: 13 })).toContain('Coffee or black tea is fine now')
  expect(titles({ hour: 15.5 })).toContain('Skip the coffee')
  expect(titles({ adult: false }).join()).not.toMatch(/coffee/i)
  expect(titles({ care: true }).join()).not.toMatch(/coffee/i)
})
test('around bedtime, also after midnight, the tip is to sleep', () => {
  expect(untilBed(23.5, '23:00')).toBeCloseTo(23.5)
  expect(titles({ hour: 22 })).toEqual(['It’s about bedtime'])
  expect(titles({ hour: 0.5 })).toEqual(['It’s about bedtime'])
  expect(titles({ hour: 22, bedtime: '00:30' }).length).toBeGreaterThan(1)
})
test('never suggests foods meant for the evening', () => {
  for (const hour of [8, 13, 18]) for (const ateLately of [true, false]) expect(JSON.stringify(tipsFor({ ...ask, hour, ateLately }))).not.toMatch(/walnut|chamomile|cherry/i)
})

const food = (name: string, type: FoodType, kcal: number, protein: number): BankFood => ({ id: name, name, type, serving: '1', amount: 100, unit: 'g', kcal, protein, carbs: 10, fat: 1, fiber: 1, sugar: 1, sodium: 1, vitamins: [], starter: true })
const bank = [
  food('Pork loin, roasted', 'Meat', 178, 24), food('Chicken breast, roasted', 'Meat', 140, 26), food('Tilapia, cooked', 'Seafood', 111, 23), food('Tofu, firm', 'Legumes', 181, 22), food('Mung beans, boiled', 'Legumes', 212, 14), food('Egg, fried', 'Egg', 90, 6),
  food('White rice, cooked', 'Rice', 205, 4), food('Brown rice, cooked', 'Rice', 248, 5.5), food('Broccoli, boiled', 'Vegetable', 27, 2), food('Garlic, raw', 'Vegetable', 4, 0.2), food('Okra, boiled', 'Vegetable', 19, 1.6),
]
const wish = { slot: 'main', kcal: 500, protein: 30, likes: [] as string[], turn: 0 } as const
test('ideas are close to the calories that are left and never use pork unless it was picked', () => {
  for (let turn = 0; turn < 12; turn++) {
    const ideas = mealIdeas(bank, { ...wish, turn })
    expect(ideas).toHaveLength(3)
    for (const i of ideas) {
      expect(Math.abs(i.nutrition.kcal! - 500)).toBeLessThan(130)
      expect(i.name).not.toMatch(/Pork|garlic/)
    }
  }
  expect(mealIdeas(bank, { ...wish, likes: ['Pork'] }).every((i) => i.name.startsWith('Pork loin'))).toBe(true)
})
test('someone who only picked beans gets no meat, fish or eggs', () => {
  for (let turn = 0; turn < 6; turn++) for (const i of mealIdeas(bank, { ...wish, likes: ['Beans', 'Grains', 'Vegetables'], turn })) expect(i.name).toMatch(/^(Tofu|Mung beans)/)
})
test('the part of the day', () => {
  expect([7, 12, 15, 19, 22].map(slotAt)).toEqual(['breakfast', 'main', 'snack', 'main', 'snack'])
  expect([mealsLeft(6, 3, false), mealsLeft(12, 3, false), mealsLeft(13, 3, true), mealsLeft(23, 3, false)]).toEqual([3, 2, 1, 1])
})

const answers = { sex: 'male', age: 25, cm: 170, kg: 70, activity: 'light', care: false, bigDays: [], foods: [], dreamKg: 65, muscles: [], aim: 'lose', day: '2026-01-01', planned: true } as unknown as Data['answers']
const withTreat: Data = { ...emptyData(), answers, meals: 4, targets: { ...emptyData().targets, kcal: 2190 }, treats: { '2026-01-10': { kcal: 950, from: '2026-01-04' } } }
test('a treat week adds up to the same total', () => {
  const days = Array.from({ length: 7 }, (_, i) => goalOn(withTreat, `2026-01-${String(4 + i).padStart(2, '0')}`))
  expect(days.reduce((a, b) => a + b, 0)).toBe(2190 * 7)
  expect(goalOn(withTreat, '2026-01-11')).toBe(2190)
  expect(goalOn({ ...withTreat, answers: { ...(answers as object), care: true } as Data['answers'] }, '2026-01-10')).toBe(2190)
  expect(treatDays(withTreat, '2026-01-12')[0]).toBe('2026-01-17')
})

const ate = (hour: number, kcal: number, date = 8): Food => ({ id: new Date(2026, 0, date, hour).getTime().toString(36) + 'abcdef', name: 'x', amount: null, unit: 'g', source: 'typed', nutrition: { kcal, protein: null, carbs: null, fat: null, fiber: null, sugar: null, sodium: null } })
test('big meals only lead to a question when there were two and they weren’t planned', () => {
  const day = (foods: Food[]) => ({ kcal: 0, protein: 0, foods, water: 0, steps: 0, workout: 0, sleep: 0, weight: null, sets: [], closed: [] })
  const bigOn = (date: number) => day([ate(8, 300, date), ate(19, 700, date), { ...ate(19, 600, date), id: ate(19, 1, date).id.replace('abc', 'abd') }])
  const big = bigOn(8)
  expect(mealsOf(big.foods).map((m) => m.kcal)).toEqual([300, 1300])
  const base: Data = { ...emptyData(), answers, days: { '2026-01-08': big, '2026-01-05': bigOn(5) } }
  expect(shouldAskEating(base, '2026-01-09')).toBe(true)
  expect(shouldAskEating({ ...base, treats: { '2026-01-08': { kcal: 950, from: '2026-01-04' } } }, '2026-01-09')).toBe(false)
  expect(shouldAskEating({ ...base, eatingAsked: '2026-01-06' }, '2026-01-09')).toBe(false)
  expect(shouldAskEating({ ...base, days: { '2026-01-08': day([ate(20, 2400)]), '2026-01-05': day([ate(20, 2400, 5)]) } }, '2026-01-09')).toBe(false)
  // Filled in the next morning: nobody knows whether it was one meal
  const later = (date: number) => day([ate(8, 300, date), ate(9, 700, date + 1), ate(9, 600, date + 1)])
  expect(shouldAskEating({ ...base, days: { '2026-01-08': later(8), '2026-01-05': later(5) } }, '2026-01-09')).toBe(false)
})
