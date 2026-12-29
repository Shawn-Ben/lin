import { expect, test } from 'vitest'
import { bmi, bodyFat, forecast, kgAt, maintenance, profileOf, stayPlan, weightPlan, type Body } from './plan.ts'

// Answers from the calculator the spec was checked with. The first three are the worked examples in formulas.md section 5.3.
// prettier-ignore
const CASES = [
  {"input": {"sex": "male", "kg": 70, "cm": 170, "age": 20, "activity": "light", "goal": 65, "weeks": 12}, "tdee": 2685, "bf": 17.8, "profile": "novice", "asked": 2190, "flags": [], "kcal": 2190, "weeks": 12, "protein": 168},
  {"input": {"sex": "female", "kg": 60, "cm": 160, "age": 21, "activity": "sedentary", "goal": 50, "weeks": 9}, "tdee": 2001, "bf": 27.0, "profile": "novice", "asked": 785, "flags": ["INTAKE_BELOW_FLOOR", "DEFICIT_OVER_CAP", "RATE_OVER_CAP"], "kcal": 1610, "weeks": 45, "protein": 136},
  {"input": {"sex": "male", "kg": 80, "cm": 175, "age": 20, "activity": "light", "goal": 70, "weeks": 9}, "tdee": 2896, "bf": 20.6, "profile": "novice_high_bf", "asked": 1608, "flags": ["DEFICIT_OVER_CAP", "RATE_OVER_CAP"], "kcal": 2180, "weeks": 20, "protein": 192},
  {"input": {"sex": "female", "kg": 85, "cm": 163, "age": 35, "activity": "light", "goal": 70, "weeks": 34}, "tdee": 2468, "bf": 41.4, "profile": "novice_high_bf", "asked": 1701, "flags": ["DEFICIT_OVER_CAP"], "kcal": 1860, "weeks": 48, "protein": 154},
  {"input": {"sex": "female", "kg": 70, "cm": 158, "age": 65, "activity": "sedentary", "goal": 62, "weeks": 17}, "tdee": 1802, "bf": 40.3, "profile": "older", "asked": 1147, "flags": ["INTAKE_BELOW_FLOOR", "DEFICIT_OVER_CAP", "RATE_OVER_CAP"], "kcal": 1540, "weeks": 61, "protein": 126},
  {"input": {"sex": "male", "kg": 120, "cm": 178, "age": 40, "activity": "active", "goal": 85, "weeks": 52}, "tdee": 3706, "bf": 37.3, "profile": "novice_high_bf", "asked": 2310, "flags": ["DEFICIT_OVER_CAP"], "kcal": 2780, "weeks": null, "protein": 233},
  {"input": {"sex": "male", "kg": 64, "cm": 175, "age": 19, "activity": "light", "goal": 60, "weeks": 30}, "tdee": 2646, "bf": 12.1, "profile": "novice", "asked": 2447, "flags": [], "kcal": 2450, "weeks": 30, "protein": 128},
  {"input": {"sex": "female", "kg": 52, "cm": 165, "age": 24, "activity": "very_active", "goal": 50.5, "weeks": 52}, "tdee": 2540, "bf": 19.2, "profile": "lean", "asked": 2469, "flags": [], "kcal": 2470, "weeks": 52, "protein": 113},
]

for (const c of CASES) {
  const { goal, weeks, ...body } = c.input
  test(`${body.sex}, ${body.age}, ${body.kg} kg to ${goal} kg in ${weeks} weeks`, () => {
    const b = body as Body
    const plan = weightPlan(b, goal, weeks)
    expect(Math.abs(maintenance(b) - c.tdee)).toBeLessThan(1)
    expect(Math.round(bodyFat(b) * 10) / 10).toBe(c.bf)
    expect(profileOf(b)).toBe(c.profile)
    expect(Math.abs(Math.round(plan.asked) - c.asked)).toBeLessThanOrEqual(1)
    expect(plan.flags.filter((f) => f !== 'PROJECTED_VERY_LEAN' && f !== 'TARGET_BEYOND_104_WEEKS')).toEqual(c.flags)
    expect([plan.kcal, plan.weeks, plan.protein]).toEqual([c.kcal, c.weeks, c.protein])
  })
}

const MAN: Body = { sex: 'male', age: 20, cm: 170, kg: 60, activity: 'light' }
test('gaining stays within 10% extra calories and 0.5% a week', () => {
  const plan = weightPlan(MAN, 72, 12)
  expect(plan.flags).toContain('SURPLUS_OVER_CAP')
  expect(plan.kcal).toBeLessThanOrEqual(maintenance(MAN) * 1.1)
  expect(plan.weeks === null || plan.weeks > 12).toBe(true)
  expect(plan.protein).toBe(96)
  expect(weightPlan(MAN, 61, 52).flags).toEqual([])
})
test('staying the same means eating what you burn', () => {
  expect(stayPlan(MAN).kcal).toBe(Math.round(maintenance(MAN) / 10) * 10)
  expect(forecast(MAN, maintenance(MAN), 365).at(-1)!.kg).toBeCloseTo(60, 3)
})
test('no plan goes under 1,200 kcal', () => {
  for (const kg of [45, 60, 90, 140])
    for (const sex of ['male', 'female'] as const) {
      const b: Body = { sex, age: 45, cm: 155, kg, activity: 'sedentary' }
      expect(weightPlan(b, kg * 0.7, 8).kcal).toBeGreaterThanOrEqual(1200)
    }
})
test('BMI and back', () => {
  expect(bmi(70, 175)).toBeCloseTo(22.86, 2)
  expect(kgAt(18.5, 160)).toBeCloseTo(47.36, 2)
})
