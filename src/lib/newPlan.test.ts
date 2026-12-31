import { beforeEach, expect, test } from 'vitest'
import { AIM_RULES, type Aim } from '../engine/aims.ts'
import { maintenance, type Body } from '../engine/plan.ts'
import { AIMS, planFor, type Answers } from './answers.ts'
import { checkGoal } from './correct.ts'
import { addDays, weekOf, type DateKey } from './dates.ts'
import { flatten, unflatten } from './flat.ts'
import { mealIdeas } from './meals.ts'
import { cardioToday, cardioWeek } from './move.ts'
import { asksGoal, autoOf, beforePlan, needsDream, newDreamProblem, planAfter, steadyKg, takePlan, tooLight, undoPlan } from './newPlan.ts'
import { emptyData, getState, logOn, logToday, setData, setTarget, setTrainDays, type Cardio, type Data, type Day } from './store.ts'
import { suggest } from './suggest.ts'
import { story } from '../workout/planWords.ts'
import type { BankFood, FoodType } from './foodBank.ts'

const { today } = getState()
const ago = (n: number) => addDays(today, -n)
const blank: Day = { kcal: 0, protein: 0, foods: [], water: 0, steps: 0, workout: 0, sleep: 0, weight: null, sets: [], closed: [] }
const ME = { sex: 'male', age: 20, cm: 170, kg: 70, activity: 'light', care: false, bigDays: [], foods: [], dreamKg: 65, muscles: [], aim: 'lose', day: ago(10), planned: true } satisfies Answers as Answers & Body & { aim: Aim }

// Someone who answered the questions before goals had their own rules
function person(a: Partial<Answers> = {}, change: Partial<Data> = {}, weights: Record<number, number> = { 0: 70 }): Data {
  const answers = { ...ME, ...a }
  const plan = planFor({ ...answers, aim: answers.aim === 'lose_build' ? 'lose' : answers.aim === 'gain_build' ? 'gain' : answers.aim }, answers.day)
  const days = Object.fromEntries(Object.entries(weights).map(([n, weight]) => [ago(Number(n)), { ...blank, weight }]))
  return { ...emptyData(), answers, days, targets: { ...emptyData().targets, ...(plan && answers.planned ? { kcal: plan.kcal, protein: plan.protein } : {}) }, ...change }
}
const live = (data: Data) => {
  setData(() => data)
  return data
}
const pick = (aim: Aim, dreamKg: number | null = null) => {
  const next = planAfter(getState().data, aim, dreamKg, today)!
  const before = beforePlan()
  takePlan(next)
  return { next, before, data: getState().data }
}
beforeEach(() => setData(emptyData))

test('every goal gives its own calories, protein, steps and workouts', () => {
  const burns = maintenance({ ...ME, kg: 70 })
  const seen = Object.fromEntries(
    AIMS.map(({ id }) => {
      live(person())
      const { targets, trainDays } = pick(id, id === 'gain' || id === 'gain_build' ? 76 : null).data
      return [id, { ...targets, trainDays }]
    }),
  )
  expect(seen.lose.kcal).toBeLessThan(burns - 100)
  expect(seen.lose_build.kcal).toBeLessThan(burns - 100)
  expect(Math.abs(seen.keep.kcal - burns)).toBeLessThan(6)
  expect(Math.abs(seen.build.kcal - burns)).toBeLessThan(6)
  for (const id of ['gain', 'gain_build']) {
    expect(seen[id].kcal).toBeGreaterThan(burns + 50)
    expect(seen[id].kcal).toBeLessThanOrEqual(burns * 1.1)
  }
  expect([seen.keep.protein, seen.gain.protein, seen.build.protein, seen.gain_build.protein]).toEqual([112, 112, 140, 140])
  expect(seen.lose_build.protein).toBeGreaterThan(seen.lose.protein)
  expect(AIMS.map(({ id }) => seen[id].steps)).toEqual([10000, 10000, 8000, 8000, 8000, 8000])
  expect(AIMS.map(({ id }) => seen[id].trainDays)).toEqual([3, 3, 3, 3, 4, 4])
})
test('losing weight while building muscle never cuts more than 500 kcal, or the middle of its range', () => {
  for (const kg of [60, 70, 90, 130])
    for (const sex of ['male', 'female'] as const)
      for (const age of [20, 45, 66]) {
        const a = { ...ME, sex, age, kg, dreamKg: kg * 0.8, aim: 'lose_build' as const }
        const both = planFor(a, today)!
        const lose = planFor({ ...a, aim: 'lose' }, today)!
        expect(maintenance(a) - both.kcal).toBeLessThanOrEqual(505)
        expect(both.kcal).toBeGreaterThanOrEqual(Math.min(lose.kcal, 1200))
        expect(both.kcal).toBeGreaterThanOrEqual(lose.kcal)
      }
})
test('the same goal: noise from the scale changes nothing, and a real change goes 200 at a time', () => {
  live(person({ aim: 'keep' }, {}, { 0: 70.8, 1: 69.6, 2: 70.1 }))
  const { data } = pick('keep')
  expect(data.targets.kcal).toBe(person({ aim: 'keep' }).targets.kcal)
  live(person({ aim: 'keep' }, {}, { 0: 90 }))
  const { next } = pick('keep')
  expect(next.plan.kcal - person({ aim: 'keep' }).targets.kcal).toBeGreaterThan(250)
  expect(getState().data.targets.kcal).toBe(person({ aim: 'keep' }).targets.kcal + 200)
  expect(pick('keep').data.targets.kcal).toBe(next.plan.kcal) // the next weigh-in gets there
})
test('numbers set by hand stay until you take the new one', () => {
  live(person())
  setTarget('kcal', 2000)
  setTarget('steps', 6000)
  setTrainDays(5)
  const { next, data } = pick('gain_build', 76)
  expect([data.targets.kcal, data.targets.steps, data.trainDays]).toEqual([2000, 6000, 5])
  expect(data.targets.protein).toBe(140)
  expect(next.changes.filter((c) => c.own).map((c) => c.id)).toEqual(['kcal', 'steps', 'trainDays'])
  takePlan(next, ['kcal'])
  expect(getState().data.targets).toMatchObject({ kcal: next.plan.kcal, steps: 6000 })
  // From now on that one is Lin's again
  expect(planAfter(getState().data, 'keep', null, today)!.changes.filter((c) => c.own).map((c) => c.id)).toEqual(['steps', 'trainDays'])
})
test('"keep my own numbers" from the first questions still counts as your own', () => {
  live(person({ planned: false }))
  expect(pick('keep').data.targets).toMatchObject({ kcal: 2000, protein: 100 })
  expect((getState().data.answers as Answers).planned).toBe(false)
})
test('undo brings everything back', () => {
  const start = live(person())
  const { before } = pick('gain_build', 76)
  expect(getState().data.targets.kcal).not.toBe(start.targets.kcal)
  undoPlan(before)
  const { answers, auto, tuned, targets, trainDays } = getState().data
  expect({ answers, auto, tuned, targets, trainDays }).toEqual({ answers: start.answers, auto: start.auto, tuned: start.tuned, targets: start.targets, trainDays: start.trainDays })
})
test('a day and a week that were already reached stay reached', () => {
  const set = { exercise: 'push_up', main: 'chest' as const, helpers: [], rpe: 8, kg: null, reps: 10 }
  const week = weekOf(today)
  const start = person({ aim: 'keep' })
  live({ ...start, trainDays: 1, auto: { ...autoOf(start), trainDays: 1 } })
  logToday(() => ({ steps: 8200, sets: [set] }))
  expect([getState().data.days[today].closed, getState().data.trainWeeks]).toEqual([['steps'], [week[0]]])
  const { before } = pick('lose', 65)
  expect(getState().data.targets.steps).toBe(10000)
  expect(getState().data.days[today].closed.length).toBe(1)
  expect(getState().data.trainWeeks).toEqual([week[0]])
  logToday((d) => ({ water: d.water + 250, sets: [...d.sets, set] })) // and after logging more
  expect(getState().data.days[today].closed.length).toBe(1)
  expect(getState().data.trainWeeks).toEqual([week[0]])
  undoPlan(before)
  expect(getState().data.days[today].closed).toEqual(['steps'])
})
test('raising the workout goal by hand still unticks the week, and one more workout isn’t enough', () => {
  const set = { exercise: 'push_up', main: 'chest' as const, helpers: [], rpe: 8, kg: null, reps: 10 }
  const start = person({ aim: 'keep' })
  live({ ...start, trainDays: 1 })
  const [first, second, third] = weekOf(today)
  for (const d of [first, second]) logOn(d, () => ({ sets: [set] }))
  expect(getState().data.trainWeeks).toEqual([first])
  setTrainDays(5)
  expect(getState().data.trainWeeks).toEqual([])
  logOn(third, () => ({ sets: [set] }))
  expect(getState().data.trainWeeks).toEqual([])
})
test('a day that wasn’t reached isn’t given away', () => {
  live(person({ aim: 'keep' }))
  logToday(() => ({ steps: 7000 }))
  pick('lose', 65)
  expect(getState().data.days[today].closed).toEqual([])
})
test('undo also takes back a day and a week that only the new plan had reached', () => {
  const set = { exercise: 'push_up', main: 'chest' as const, helpers: [], rpe: 8, kg: null, reps: 10 }
  const start = person({ aim: 'gain_build', dreamKg: 76 })
  const auto = { ...autoOf(start), steps: 10000, trainDays: 5 }
  const others = weekOf(today).filter((d) => d !== today).slice(0, 3)
  live({ ...start, auto, trainDays: 5, targets: { ...start.targets, steps: 10000 }, days: { ...start.days, ...Object.fromEntries(others.map((d) => [d, { ...blank, sets: [set] }])) } })
  logToday(() => ({ steps: 8500 }))
  expect([getState().data.days[today].closed, getState().data.trainWeeks]).toEqual([[], []])
  const { before, data } = pick('keep')
  expect([data.days[today].closed, data.trainWeeks]).toEqual([['steps'], [weekOf(today)[0]]])
  undoPlan(before)
  expect([getState().data.days[today].closed, getState().data.trainWeeks]).toEqual([[], []])
})
test('the plan uses the average of the last 7 days', () => {
  expect(steadyKg(person({}, {}, { 0: 71, 3: 70, 6: 69.4, 7: 80 }), today)).toBe(70.1)
  expect(steadyKg(person({}, {}, { 20: 75, 30: 80 }), today)).toBe(75)
  expect(steadyKg(person({}, {}, {}), today)).toBeNull()
})
test('a dream weight that no longer fits is asked again', () => {
  expect([needsDream('gain', 70, 65), needsDream('lose', 70, 65), needsDream('lose', 65.2, 65), needsDream('keep', 70, 65), needsDream('build', 70, 65), needsDream('gain', 70, null)]).toEqual([true, false, true, false, false, true])
  expect(newDreamProblem(ME, 'gain', 70, 69)).toMatch(/70\.5 kg or more/)
  expect(newDreamProblem(ME, 'lose', 70, 71)).toMatch(/69\.5 kg or less/)
  expect(newDreamProblem(ME, 'lose', 70, 45)).toMatch(/underweight/)
  expect(newDreamProblem(ME, 'lose', 70, null)).toMatch(/Enter/)
  expect(newDreamProblem(ME, 'gain', 70, 75)).toBeNull()
  expect([tooLight(ME, 53.8), tooLight(ME, 60)]).toEqual([true, false])
})
test('not asked under 18, with a health reason, or before the questions', () => {
  expect([asksGoal(person()), asksGoal(person({ age: 17 })), asksGoal(person({ care: true })), asksGoal(emptyData())]).toEqual([true, false, false, null])
  expect(planAfter(person({ age: 17 }), 'lose', 65, today)).toBeNull()
})
test('answering every week doesn’t stop the scale from correcting the calories', () => {
  const start = person({ day: ago(35) }, {}, {})
  const { kcal } = start.targets
  const days: Data['days'] = Object.fromEntries(Array.from({ length: 36 }, (_, i) => [ago(35 - i), { ...blank, kcal, weight: i % 7 === 0 ? 70 : null }])) // eats less, but the weight stays the same
  live({ ...start, days })
  for (let i = 0; i < 3; i++) pick('lose')
  const check = checkGoal(getState().data, today)
  expect(check && 'fix' in check && check.fix.scale < 1).toBe(true)
})
test('what Lin worked out goes to your other devices', () => {
  live(person())
  const { data } = pick('gain_build', 76)
  const there = unflatten(flatten(data))
  expect([there.auto, there.targets, there.trainDays, there.answers]).toEqual([data.auto, data.targets, data.trainDays, data.answers])
})

// ---- training and moving ----
test('workouts are shorter for losing and bigger for building', () => {
  const of = (aim: Aim) => suggest(person({ aim }), today).picks
  expect([of('lose').length, of('keep').length, of('lose_build').length, of('gain_build').length]).toEqual([4, 4, 5, 5])
  expect(of('lose').every((p) => p.sets === 3)).toBe(true)
  expect(of('gain_build').filter((p) => p.sets === 4).length).toBe(2)
  for (const { id } of AIMS) expect(of(id).reduce((n, p) => n + p.sets, 0)).toBeLessThanOrEqual(17) // about 45 minutes
})
test('without a plan, training stays the way it was', () => {
  for (const data of [emptyData(), person({ age: 16, aim: 'lose' }), person({ care: true, aim: 'gain_build' })]) {
    expect(suggest(data, today).picks.map((p) => p.sets)).toEqual([3, 3, 3, 3, 3])
    expect([cardioWeek(data, today), cardioToday(data, today)]).toEqual([null, null])
  }
})
const MONDAY = '2027-01-04'
const move = (kind: Cardio['kind'], minutes: number): Cardio => ({ id: `${kind}${minutes}`, kind, seconds: minutes * 60, km: null })
const moved = (aim: Aim, days: Record<DateKey, Cardio[]>) => ({ ...person({ aim }), days: Object.fromEntries(Object.entries(days).map(([d, cardio]) => [d, { ...blank, cardio }])) })
test('cardio is spread over the days that are left', () => {
  expect(cardioToday(moved('lose', {}), MONDAY)).toEqual({ kind: 'walk', minutes: 40 }) // 250 / 7
  expect(cardioToday(moved('keep', {}), MONDAY)).toEqual({ kind: 'walk', minutes: 25 })
  expect(cardioToday(moved('lose', {}), '2027-01-10')).toEqual({ kind: 'walk', minutes: 45 }) // never everything on Sunday
  expect(cardioToday(moved('keep', { [MONDAY]: [move('walk', 30)] }), MONDAY)).toBeNull() // done for today
  expect(cardioToday(moved('keep', { [MONDAY]: [move('ride', 160)] }), '2027-01-05')).toBeNull() // done for the week
  expect(AIMS.map(({ id }) => AIM_RULES[id].cardio >= 150)).not.toContain(false) // the least for good health
})
test('running counts double, and Lin suggests what you usually do', () => {
  const data = moved('lose', { '2027-01-01': [move('run', 20)], '2027-01-02': [move('run', 20)], [MONDAY]: [move('run', 10)] })
  expect(cardioWeek(data, MONDAY)).toEqual({ goal: 250, done: 20 })
  expect(cardioToday(data, MONDAY)).toEqual({ kind: 'run', minutes: 10 })
  expect(cardioToday({ ...data, answers: { ...ME, aim: 'gain', dreamKg: 75 } }, '2027-01-05')?.kind).toBe('walk')
})

const food = (name: string, type: FoodType, kcal: number, protein: number, fat: number): BankFood => ({ id: name, name, type, serving: '1', amount: 100, unit: 'g', kcal, protein, carbs: 10, fat, fiber: 1, sugar: 1, sodium: 1, vitamins: [], starter: true })
const bank = [food('Chicken breast', 'Meat', 165, 31, 4), food('Beef ribs', 'Meat', 290, 24, 24), food('Tilapia', 'Seafood', 111, 23, 2), food('Tofu', 'Legumes', 181, 22, 11), food('White rice', 'Rice', 205, 4, 0), food('Broccoli', 'Vegetable', 27, 2, 0), food('Okra', 'Vegetable', 19, 2, 0)]
test('meal ideas: more vegetables for losing, more calories in less food for gaining', () => {
  const ideas = (kcal: number, aim?: Aim) => Array.from({ length: 6 }, (_, turn) => mealIdeas(bank, { slot: 'main', kcal, protein: 35, likes: [], turn, aim })).flat()
  const greens = (list: ReturnType<typeof ideas>) => list.reduce((n, i) => n + i.parts[2].servings, 0) / list.length
  expect(greens(ideas(500, 'lose'))).toBeGreaterThan(greens(ideas(500)))
  expect(greens(ideas(500, 'lose'))).toBeGreaterThan(1.8)
  for (const i of ideas(500, 'lose')) expect(Math.abs(i.nutrition.kcal! - 500)).toBeLessThan(130)
  const grams = (list: ReturnType<typeof ideas>) => list.reduce((n, i) => n + i.parts.reduce((g, p) => g + p.food.amount! * p.servings, 0) / i.nutrition.kcal!, 0) / list.length
  expect(grams(ideas(900, 'gain'))).toBeLessThan(grams(ideas(900, 'lose')))
  for (const i of ideas(900, 'gain')) expect(i.nutrition.kcal!).toBeGreaterThan(600)
})

test('skipped answers', () => {
  const data = (change: Partial<Answers>): Data => ({ ...emptyData(), answers: { ...ME, ...change } })
  // Without a height there is no plan, and Lin may invite you to finish. Under 18 it never does.
  expect([asksGoal(data({ cm: null })), asksGoal(data({ dreamKg: null, aim: null })), asksGoal(data({ cm: null, age: 16 })), asksGoal(data({ cm: null, care: true }))]).toEqual([null, true, false, false])
  // Without a goal, training stays as usual
  expect(cardioWeek(data({ aim: null }), today)).toBe(null)
  expect(suggest(data({ aim: null }), today).most).toBe(suggest(emptyData(), today).most)
  // The next weigh-in asks for the dream weight that was skipped, and keeping your weight doesn't make one up
  expect([needsDream('lose', 70, null), needsDream('keep', 70, null)]).toEqual([true, false])
  expect(planAfter(data({ dreamKg: null, aim: null }), 'keep', null, today)!.answers.dreamKg).toBe(null)
  expect(planAfter(data({ dreamKg: null, aim: null }), 'lose', 65, today)!.answers).toMatchObject({ aim: 'lose', dreamKg: 65 })
  // Every goal has something to say, with and without a dream weight
  for (const { id } of [{ id: null }, ...AIMS]) expect(story({ dreamKg: null, kg: 70 }, planFor({ ...ME, aim: id, dreamKg: null }, today)!, today)).toMatch(/stay about the same/)
  // They survive syncing
  const there = unflatten(flatten(data({ cm: null, aim: null })))
  expect(there.answers).toEqual({ ...ME, cm: null, aim: null })
})
