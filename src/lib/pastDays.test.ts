import { beforeEach, expect, test } from 'vitest'
import { NOTHING } from '../engine/food.ts'
import { addDays, weekOf } from './dates.ts'
import { flatten, unflatten } from './flat.ts'
import type { Goal } from './repeat.ts'
import { dayOf, emptyData, getState, logOn, openStore, saveSets, setData, setFoods, setTarget, streakOf, toggleGoal, type Day, type DoneSet, type Food } from './store.ts'

const { today } = getState()
const ago = (n: number) => addDays(today, -n)
const blank: Day = { kcal: 0, protein: 0, foods: [], water: 0, steps: 0, workout: 0, sleep: 0, weight: null, sets: [], closed: [] }
const day = (n: number) => dayOf(getState().data, ago(n))
const put = (n: number, part: Partial<Day>) => setData((d) => ({ ...d, days: { ...d.days, [ago(n)]: { ...blank, ...part } } }))
const water = (n: number, ml: number) => logOn(ago(n), (d) => ({ water: d.water + ml }))

beforeEach(() => {
  openStore('test') // forgets what earlier tests did
  setData(() => emptyData())
})

test('food goes to the day it is for, and today stays the same', () => {
  const egg: Food = { id: 'egg', name: 'Egg', amount: 50, unit: 'g', nutrition: { ...NOTHING, kcal: 72, protein: 6 }, source: 'typed' }
  setFoods((f) => [...f, egg], ago(1))
  expect(day(1)).toMatchObject({ kcal: 72, protein: 6, foods: [{ id: 'egg' }] })
  expect(day(0).foods).toEqual([])
  setFoods((f) => f.filter((x) => x.id !== 'egg'), ago(1))
  expect(day(1)).toMatchObject({ kcal: 0, protein: 0 })
})

test('filling in a missed day joins the streak back together, and undo takes it apart', () => {
  put(0, { water: 2000, closed: ['water'] })
  put(1, { water: 1500 })
  put(2, { water: 2000, closed: ['water'] })
  expect(streakOf(getState().data, today)).toBe(1)
  water(1, 500)
  expect(streakOf(getState().data, today)).toBe(3)
  water(1, -500)
  expect(day(1).closed).toEqual([])
  expect(streakOf(getState().data, today)).toBe(1)
})

test('a day that counted keeps counting when the goal is higher now', () => {
  put(3, { water: 2100, closed: ['water'] })
  setTarget('water', 3000)
  water(3, 250)
  expect(day(3).closed).toEqual(['water'])
  water(3, -250) // undo
  expect(day(3).closed).toEqual(['water'])
  logOn(ago(3), () => ({ steps: 100 })) // something else
  expect(day(3).closed).toEqual(['water'])
  logOn(ago(3), () => ({ water: 500 })) // it really was less
  expect(day(3).closed).toEqual([])
})

test('a day that didn’t count isn’t lit by a lower goal, only by its own numbers', () => {
  put(3, { water: 1800 })
  setTarget('water', 1500)
  logOn(ago(3), () => ({ steps: 100 }))
  expect(day(3).closed).toEqual([])
  water(3, 100)
  expect(day(3).closed).toEqual(['water'])
  water(3, -100) // undo
  expect(day(3).closed).toEqual([])
})

test('workouts on an earlier day count for the week they were in', () => {
  const set: DoneSet = { exercise: 'lat_pulldown', kg: 40, reps: 10, main: 'back', helpers: [], rpe: 8 }
  const week = weekOf(ago(14))
  const train = (d: string, sets = [set]) => saveSets('lat_pulldown', sets, d)
  train(week[0])
  train(week[2])
  expect(getState().data.trainWeeks).toEqual([])
  train(week[4])
  expect(getState().data.trainWeeks).toEqual([week[0]])
  setData((d) => ({ ...d, trainDays: 5 })) // a higher weekly goal from now on
  train(week[4], [set, set]) // fixing a workout doesn't change how often you trained
  train(week[6])
  train(week[6], []) // undo
  expect(getState().data.trainWeeks).toEqual([week[0]])
  train(week[4], [])
  expect(getState().data.trainWeeks).toEqual([])
})

test('goals are ticked on the day they were for', () => {
  const goal: Goal = { id: 'g1', title: 'Stretch', repeat: { every: 'day' } }
  setData((d) => ({ ...d, goals: [goal] }))
  toggleGoal(goal, ago(1))
  expect(getState().data.done.g1).toEqual([ago(1)])
  expect([day(1).closed, day(0).closed]).toEqual([['goal:g1'], []])
  toggleGoal(goal, ago(1))
  expect([getState().data.done.g1, day(1).closed]).toEqual([[], []])
})

test('a removed weigh-in and a fixed day survive syncing', () => {
  put(2, { weight: 80, water: 2000, closed: ['water'] })
  logOn(ago(2), () => ({ weight: null, water: 0 }))
  setFoods(() => [{ id: 'mabc1234x', name: 'Rice', amount: null, unit: 'g', nutrition: { ...NOTHING, kcal: 200 }, source: 'typed' }], ago(2))
  const back = unflatten(flatten(getState().data))
  expect(back.days[ago(2)]).toMatchObject({ weight: null, water: 0, kcal: 200, closed: [] })
})
