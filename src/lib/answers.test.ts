import { expect, test } from 'vitest'
import { aimFits, canPlan, deadline, dreamProblem, monthAfter, planFor, rangeOf, toFoods, type Answers } from './answers.ts'

const ME: Omit<Answers, 'day' | 'planned'> = { sex: 'male', age: 20, cm: 170, kg: 70, activity: 'light', care: false, bigDays: [5], foods: ['Pork'], dreamKg: 65, muscles: [], aim: 'lose' }

test('"by the end of the year" moves to next year when this one is almost over', () => {
  expect(deadline('2026-12-30')).toEqual({ year: 2027, weeks: 52 })
  expect(deadline('2027-01-04')).toEqual({ year: 2027, weeks: 51 })
  expect(deadline('2027-11-20')).toEqual({ year: 2028, weeks: 58 })
})
test('BMI ranges follow the number on screen', () => {
  expect([18.44, 18.46, 24.94, 24.96, 29.96].map((n) => rangeOf(n * 4, 200))).toEqual(['under', 'usual', 'usual', 'over', 'high'])
})
test('a dream weight can’t be underweight, unless it is a step up', () => {
  expect(dreamProblem(60, 170, 50)).toMatch(/53\.5 kg/)
  expect(dreamProblem(60, 170, 54)).toBeNull()
  expect(dreamProblem(45, 170, 50)).toBeNull()
  expect(dreamProblem(60, 170, null)).toMatch(/Enter/)
})
test('goals have to match the dream weight', () => {
  expect([aimFits('lose', 70, 65), aimFits('gain', 70, 65), aimFits('lose_build', 70, 75), aimFits('keep', 70, 65), aimFits('lose', 70, 70)]).toEqual([true, false, false, true, false])
})
test('no calorie plan under 18 or with a condition', () => {
  expect(canPlan({ age: 17, care: false })).toBe(false)
  expect(planFor({ ...ME, age: 17 }, '2026-12-30')).toBeNull()
  expect(planFor({ ...ME, care: true }, '2026-12-30')).toBeNull()
})
test('plans per goal', () => {
  const stay = planFor({ ...ME, aim: 'keep' }, '2026-12-30')!
  const lose = planFor(ME, '2026-12-30')!
  const gain = planFor({ ...ME, dreamKg: 74, aim: 'gain_build' }, '2026-12-30')!
  expect(lose.kcal).toBeLessThan(stay.kcal)
  expect(gain.kcal).toBeGreaterThan(stay.kcal)
  expect(planFor({ ...ME, aim: 'build' }, '2026-12-30')!.kcal).toBe(stay.kcal)
})
test('foods from the AI are cleaned', () => {
  expect(toFoods(['tofu', '  <b>Bangus</b> ', 7, '', '🍕', 'x'.repeat(99)])).toEqual(['Tofu', 'BBangusb', 'X' + 'x'.repeat(39)])
  expect(toFoods('nope')).toEqual([])
})
test('dates', () => expect(monthAfter('2026-12-30', 45)).toBe('Nov 2027'))
