import { expect, test } from 'vitest'
import { EXERCISES, MUSCLES, type Muscle } from '../engine/exercises.ts'
import { AT_HOME, SPARE } from '../engine/training.ts'
import { flatten, unflatten } from './flat.ts'
import { daysFor, FEW, fillDay, fillSplit, minutesOf, overdone, OWN_KINDS, SPLIT_IDS, SPLITS, splitFor, tiredFor, turnOf } from './split.ts'
import { emptyData, type Data, type Day, type Gear, type Routine, type Split } from './store.ts'

const TODAY = '2027-01-08' // a Friday
const by = (id: string) => EXERCISES.find((e) => e.id === id)!
const did = (...ids: string[]): Day => ({ kcal: 0, protein: 0, foods: [], water: 0, steps: 0, workout: 0, sleep: 0, weight: null, closed: [], sets: ids.map((id) => ({ exercise: id, main: by(id).main, helpers: by(id).helpers, kg: 20, reps: 10, rpe: 8 })) })
const A: Routine = { id: 'a', name: 'Push', exercises: ['barbell_bench_press', 'overhead_press', 'cable_pushdown', 'dumbbell_lateral_raise'] }
const B: Routine = { id: 'b', name: 'Pull', exercises: ['lat_pulldown', 'seated_cable_row', 'hammer_curl', 'rear_delt_fly'] }
const C: Routine = { id: 'c', name: 'Legs', exercises: ['leg_press', 'romanian_deadlift', 'hip_thrust', 'standing_calf_raise'] }
const plan: Split = { id: 'ppl', since: '2027-01-01', workouts: [A, B, C] }
const on = (days: Data['days'], split: Split | null = plan): Data => ({ ...emptyData(), split, days })
const up = (data: Data) => turnOf(data, TODAY)?.now.name

test('the workouts take turns, whatever day it is', () => {
  expect(turnOf(on({}, null), TODAY)).toBeNull()
  expect(up(on({}))).toBe('Push')
  expect(up(on({ '2027-01-02': did(...A.exercises) }))).toBe('Pull')
  // five days without a workout skip nothing
  expect(up(on({ '2027-01-01': did(...A.exercises), '2027-01-02': did(...B.exercises) }))).toBe('Legs')
  const round = on({ '2027-01-01': did(...A.exercises), '2027-01-02': did(...B.exercises), '2027-01-04': did(...C.exercises) })
  expect(up(round)).toBe('Push')
  expect(turnOf(round, TODAY)!.round).toEqual([])
  // what was done before the plan started doesn't count
  expect(up(on({ '2026-12-31': did(...A.exercises) }))).toBe('Push')
})

test('half of a workout counts, less comes up again', () => {
  expect(up(on({ '2027-01-06': did('barbell_bench_press') }))).toBe('Push')
  expect(up(on({ '2027-01-06': did('barbell_bench_press', 'cable_pushdown') }))).toBe('Pull')
  expect(up(on({ '2027-01-06': did('plank', 'side_plank') }))).toBe('Push')
})

test('a workout logged without the plan counts too, and the plan goes on after it', () => {
  const legs = on({ '2027-01-06': did('leg_press', 'hip_thrust') })
  expect(turnOf(legs, TODAY)).toMatchObject({ now: A, round: [] })
  const now = turnOf(on({ '2027-01-06': did(...A.exercises), [TODAY]: did('leg_press', 'hip_thrust') }), TODAY)!
  expect(now).toMatchObject({ now: C, done: 2, next: A, round: [0] })
})

test('you can pick another one for today', () => {
  const data = on({ '2027-01-06': did(...A.exercises), [TODAY]: { ...did(), turn: 'c' } })
  expect(turnOf(data, TODAY)).toMatchObject({ now: C, done: 0, next: A, round: [0] })
  // tomorrow goes on after it when it was done, and as before when it wasn't
  expect(turnOf(data, '2027-01-09')!.now).toBe(B)
  expect(turnOf({ ...data, days: { ...data.days, [TODAY]: { ...did(...C.exercises), turn: 'c' } } }, '2027-01-09')!.now).toBe(A)
  expect(turnOf({ ...data, days: { [TODAY]: { ...did(), turn: 'gone' } } }, TODAY)!.now).toBe(A)
})

test('with the same exercises in two workouts, it was the one whose turn it was', () => {
  const twice = { ...plan, workouts: [A, B, { ...A, id: 'a2', name: 'Push 2' }] }
  expect(up(on({ '2027-01-02': did(...A.exercises), '2027-01-03': did(...B.exercises) }, twice))).toBe('Push 2')
  expect(up(on({ '2027-01-02': did(...A.exercises), '2027-01-03': did(...B.exercises), '2027-01-04': did(...A.exercises) }, twice))).toBe('Push')
})

test('a swapped exercise counts as its own', () => {
  const day = { ...did('machine_chest_press', 'cable_pushdown'), swaps: { barbell_bench_press: 'machine_chest_press' } }
  expect(up(on({ '2027-01-06': day }))).toBe('Pull')
})

test('every plan gets real workouts, without doubles and without anything you can’t do', () => {
  for (const gear of ['gym', 'dumbbells', 'none'] as Gear[])
    for (const id of SPLIT_IDS) {
      const all = fillSplit(emptyData(), TODAY, id, gear)
      expect(all.map((w) => w.name)).toEqual(SPLITS[id].workouts.map(([n]) => n))
      for (const w of all) {
        expect(w.exercises.length, `${id} ${w.name} ${gear}`).toBeGreaterThan(0)
        expect(w.exercises.length).toBeLessThanOrEqual(6)
        expect(new Set(w.exercises).size).toBe(w.exercises.length)
        if (gear === 'gym') expect(w.exercises.length, `${id} ${w.name}`).toBeGreaterThanOrEqual(5)
      }
    }
  for (const [name, kind] of OWN_KINDS) expect(fillDay(emptyData(), TODAY, kind).length, name).toBeGreaterThanOrEqual(FEW)
})

test('in a gym no plan leaves a muscle out', () => {
  for (const id of SPLIT_IDS) {
    const hit = new Set<Muscle>(fillSplit(emptyData(), TODAY, id).flatMap((w) => w.exercises.flatMap((e) => [by(e).main, ...by(e).helpers])))
    expect(MUSCLES.filter((m) => !hit.has(m)), id).toEqual([])
  }
})

test('the exercises follow what hurts, what you know and what you want to build', () => {
  const chest = (d: Data) => fillDay(d, TODAY, 'push').filter((e) => by(e).main === 'chest')
  const base = emptyData()
  const first = chest(base)
  expect(chest({ ...base, pain: { [first[0]]: '2027-01-05' } })).not.toContain(first[0])
  expect(chest({ ...base, days: { '2027-01-05': did('machine_chest_press') } })).toContain('machine_chest_press')
  // hard ones only for who knows them already
  expect(fillDay(base, TODAY, 'legs')).not.toContain('barbell_back_squat')
  expect(fillDay({ ...base, days: { '2027-01-05': did('barbell_back_squat') } }, TODAY, 'legs')).toContain('barbell_back_squat')
  const wants = { ...base, answers: { muscles: ['chest'] } as Data['answers'] }
  expect(chest(wants).length).toBeGreaterThan(first.length)
  // the second upper day isn't a copy of the first
  const [a, , b] = fillSplit(base, TODAY, 'upper_lower')
  expect(a.exercises.filter((e) => b.exercises.includes(e)).length).toBeLessThanOrEqual(2)
})

test('Lin picks the plan that fits the days and the gear', () => {
  const pick = (trainDays: number, gear: Gear = 'gym') => splitFor({ ...emptyData(), trainDays, gear }, TODAY)
  expect([1, 2, 3, 4, 5, 6, 7].map((n) => pick(n))).toEqual(['full', 'full', 'full', 'upper_lower', 'ppl_ul', 'ppl', 'ppl'])
  expect(pick(6, 'none')).toBe('ppl') // there is enough to do at home too
  // most of it hurts: workouts that are too short, so full body
  const sore = Object.fromEntries(EXERCISES.filter((e) => e.main !== 'quads' && e.main !== 'chest').map((e) => [e.id, TODAY]))
  expect(splitFor({ ...emptyData(), trainDays: 6, pain: sore }, TODAY)).toBe('full')
  expect([1, 2, 3, 4].map((n) => daysFor('full', n))).toEqual([2, 2, 3, 3])
  expect([3, 4, 5, 6].map((n) => daysFor('ppl', n))).toEqual([3, 3, 6, 6])
  expect(daysFor('own', 5)).toBe(5)
})

test('no plan trains a muscle too much, except six days a week', () => {
  for (const id of SPLIT_IDS) for (const n of SPLITS[id].days) expect(overdone(emptyData(), fillSplit({ ...emptyData(), trainDays: n }, TODAY, id), n), `${id} ${n}`).toEqual(id === 'ppl' && n === 6 ? ['shoulders'] : [])
  // six days a week: shorter workouts
  expect(fillSplit({ ...emptyData(), trainDays: 6 }, TODAY, 'ppl').map((w) => w.exercises.length)).toEqual([5, 5, 5])
})

test('at home there is enough for every workout, and nothing silly', () => {
  for (const gear of ['dumbbells', 'none'] as Gear[])
    for (const id of SPLIT_IDS) {
      const all = fillSplit(emptyData(), TODAY, id, gear)
      for (const w of all) expect(w.exercises.length, `${id} ${w.name} ${gear}`).toBeGreaterThanOrEqual(5)
      const hit = new Set<Muscle>(all.flatMap((w) => w.exercises.flatMap((e) => [by(e).main, ...by(e).helpers])))
      expect(MUSCLES.filter((m) => !hit.has(m)), `${id} ${gear}`).toEqual([])
    }
  expect(fillDay(emptyData(), TODAY, 'pull', 'dumbbells')[0]).toBe('dumbbell_row')
  expect(fillDay(emptyData(), TODAY, 'pull', 'none')).toContain('backpack_row')
  // with gear, bodyweight exercises wait until there is nothing better, and things from home stay at home
  for (const kind of ['push', 'pull', 'legs', 'upper', 'arms'] as const) expect(fillDay(emptyData(), TODAY, kind).filter((e) => SPARE.includes(e) || AT_HOME.includes(e)), kind).toEqual([])
})

test('says so when most of a workout trained hard yesterday', () => {
  expect(tiredFor(on({ '2027-01-07': did('barbell_bench_press', 'overhead_press') }), TODAY, A)).toEqual(['chest', 'shoulders', 'triceps'])
  expect(tiredFor(on({ '2027-01-06': did('barbell_bench_press') }), TODAY, A)).toEqual([])
  expect(tiredFor(on({ '2027-01-07': did('leg_press') }), TODAY, A)).toEqual([])
})

test('about how long it takes', () => {
  // 2 big lifts and 2 small ones, 3 sets each: 6 × 165 + 6 × 135 seconds
  expect(minutesOf(on({}), A.exercises, TODAY)).toBe(30)
  expect(minutesOf(on({}), [], TODAY)).toBe(5)
})

test('a plan and a picked workout survive syncing, and nonsense doesn’t', () => {
  const data = on({ [TODAY]: { ...did('plank'), turn: 'c' } })
  const back = unflatten(flatten(data))
  expect(back.split).toEqual(plan)
  expect(back.days[TODAY].turn).toBe('c')
  expect(flatten(emptyData())).toEqual({})
  for (const split of [5, 'x', {}, { since: '2027-01-01', workouts: [] }, { since: '2027-01-01', workouts: [{ id: 'a', exercises: [] }] }]) expect(unflatten({ 'set/split': split }).split).toBeNull()
})
