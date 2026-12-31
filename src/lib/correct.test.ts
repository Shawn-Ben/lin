import { expect, test } from 'vitest'
import { forecast, type Body } from '../engine/plan.ts'
import { planFor, type Answers } from './answers.ts'
import { checkGoal, fixFor } from './correct.ts'
import { addDays } from './dates.ts'
import { emptyData, type Data, type Day } from './store.ts'
import { suggest } from './suggest.ts'

const a = { sex: 'male', age: 20, cm: 170, kg: 84, activity: 'light', care: false, bigDays: [], foods: [], dreamKg: 72, muscles: [], aim: 'lose', day: '2026-06-06', planned: true } as unknown as Answers & Body
const kcal = planFor(a, a.day)!.kcal
const blank: Day = { kcal: 0, protein: 0, foods: [], water: 0, steps: 0, workout: 0, sleep: 0, weight: null, sets: [], closed: [] }

// Someone who eats their goal every day but burns `real` times what the formula says, and weighs in on Saturdays
function person(real: number, weeks = 5, change: Partial<Data> = {}, logged = 1): { data: Data; today: string } {
  const path = forecast(a, kcal, weeks * 7, real)
  const days = Object.fromEntries(path.map((p, i) => [addDays(a.day, i), { ...blank, kcal: i % 10 < logged * 10 ? kcal : 0, weight: i % 7 === 0 ? Math.round(p.kg * 10) / 10 : null }]))
  return { data: { ...emptyData(), answers: a, targets: { ...emptyData().targets, kcal }, days, ...change }, today: addDays(a.day, weeks * 7) }
}

test('burning what the formula says: the goal stays', () => {
  const { data, today } = person(1)
  const fix = fixFor(data, today)!
  expect(fix.to).toBe(kcal)
  expect(Math.abs(fix.scale - 1)).toBeLessThan(0.02)
})
test('burning less: the goal goes down, at most 200, and never under 1,200', () => {
  const { data, today } = person(0.9)
  const fix = fixFor(data, today)!
  expect(fix.scale).toBeGreaterThan(0.93)
  expect(fix.scale).toBeLessThan(0.97)
  expect(fix.to).toBeLessThan(kcal)
  expect(kcal - fix.to).toBeLessThanOrEqual(200)
  expect(fix.to).toBeGreaterThanOrEqual(1200)
})
test('burning more: the goal goes up, at most 200', () => {
  const { data, today } = person(1.12)
  const fix = fixFor(data, today)!
  expect(fix.to).toBeGreaterThan(kcal)
  expect(fix.to - kcal).toBeLessThanOrEqual(200)
})
test('not before 4 weeks, not without food logs, not when the goal was set by hand, not under 18', () => {
  const short = person(0.9, 3)
  expect(fixFor(short.data, short.today)).toBeNull()
  expect(checkGoal(short.data, short.today)).toEqual({ need: 'time', days: 7 })
  const lazy = person(0.9, 5, {}, 0.5)
  expect(fixFor(lazy.data, lazy.today)).toBeNull()
  expect(checkGoal(lazy.data, lazy.today)).toMatchObject({ need: 'food' })
  const own = person(0.9, 5, { targets: { ...emptyData().targets, kcal: kcal + 50 } })
  expect(checkGoal(own.data, own.today)).toBeNull()
  const teen = person(0.9, 5, { answers: { ...a, age: 16 } })
  expect(checkGoal(teen.data, teen.today)).toBeNull()
})
test('after a correction it waits for four more weeks', () => {
  const { data, today } = person(0.9)
  const tuned = fixFor(data, today)!
  const next = { ...data, tuned, targets: { ...data.targets, kcal: tuned.to } }
  expect(fixFor(next, addDays(today, 7))).toBeNull()
})

test('training: at most 5 exercises, big lifts first, nothing that hurt', () => {
  const data = { ...emptyData(), answers: { ...a, aim: 'lose_build' as const } } // losing weight alone gets a shorter one
  const { picks } = suggest(data, a.day)
  expect(picks).toHaveLength(5)
  expect(picks.map((p) => p.exercise.main).filter((m) => ['biceps', 'triceps', 'calves', 'core'].includes(m))).toEqual([])
  const [first] = picks
  expect(suggest({ ...data, pain: { [first.exercise.id]: a.day } }, a.day).picks.map((p) => p.exercise.id)).not.toContain(first.exercise.id)
  expect(suggest({ ...data, pain: { [first.exercise.id]: addDays(a.day, -20) } }, a.day).picks.map((p) => p.exercise.id)).toContain(first.exercise.id)
})
