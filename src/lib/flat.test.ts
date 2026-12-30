import { expect, test } from 'vitest'
import { NOTHING } from '../engine/food.ts'
import { toPreset } from '../looks/looks.ts'
import { changed, firstTimes, flatten, unflatten } from './flat.ts'
import { sampleData } from './sample.ts'
import { emptyData, type Data, type Food } from './store.ts'

const egg = (id: string): Food => ({ id, name: 'Egg', amount: 50, unit: 'g', nutrition: { ...NOTHING, kcal: 72, protein: 6.3 }, source: 'typed' })
const D = '2026-12-31'
const day = (change: object): Data => ({ ...emptyData(), days: { [D]: { kcal: 0, protein: 0, foods: [], water: 0, steps: 0, workout: 0, sleep: 0, weight: null, sets: [], closed: [], ...change } } })

test('taking logs apart and putting them back together changes nothing', () => {
  const data = { ...sampleData(), sample: false, done: { 'sample-3': ['week 2026-12-28'] }, trainWeeks: ['2026-12-28'], trainDays: 4, weighAsk: false, gear: 'none' as const, treats: { '2027-01-02': { kcal: 950, from: '2026-12-30' } }, pain: { leg_press: '2026-12-30' }, tuned: { day: '2026-12-28', from: 2200, to: 2100, scale: 0.95, seen: false } }
  data.dishes = [{ id: 'd1', name: 'Adobo', servings: 6, cooked: 1500, parts: [egg('p1')] }]
  data.routines = [{ id: 'r1', name: 'Push day', exercises: ['push_up', 'chest_dip'] }]
  data.looks = [toPreset({ name: 'Night', at: 1 }, 'l1')]
  data.pages = { diet: { order: ['water', 'eaten'], hidden: ['treat'], sizes: { water: 'small' } } }
  Object.assign(data, { glass: 330, askNumbers: true, atHome: ['Egg, whole'] })
  data.days[Object.keys(data.days)[0]].feels = [{ id: 'a1', feeling: 'sleepy', at: '15:30' }]
  expect(unflatten(JSON.parse(JSON.stringify(flatten(data))))).toEqual(data)
  expect(flatten(emptyData())).toEqual({})
})

test('two devices can each add a food, and calories typed in on top are kept', () => {
  const phone = flatten(day({ foods: [egg('a')], kcal: 172, protein: 6.3 })) // 100 typed in
  const laptop = flatten(day({ foods: [egg('b')], kcal: 72, protein: 6.3, water: 500 }))
  expect(unflatten({ ...phone, ...laptop }).days[D]).toMatchObject({ kcal: 244, protein: 12.6, water: 500, foods: [{ id: 'a' }, { id: 'b' }] })
})

test('only what changed is sent, and going back to the start counts as a change', () => {
  const before = day({ water: 500, steps: 100 })
  expect(changed(before, before)).toEqual([])
  expect(changed(before, day({ water: 750, steps: 100 }))).toEqual([`day/${D}/water`])
  expect(changed(before, day({ steps: 100 }))).toEqual([`day/${D}/water`])
  expect(changed(before, { ...before, trainDays: 5 })).toEqual(['set/trainDays'])
})

test('old logs count from their own day', () => {
  expect(firstTimes(day({ water: 500 }))).toEqual({ [`day/${D}/water`]: new Date(2026, 11, 31).getTime() })
})

test('things this version does not know are skipped', () => {
  expect(unflatten({ 'set/future': 1, 'moon/1': 2, [`day/${D}/mood`]: 3, [`day/${D}/water`]: 'lots', [`day/${D}/food/x`]: { id: 'x' }, 'dish/x': { id: 'x', servings: 0, parts: [] } }).days[D]).toMatchObject({ water: 0, foods: [] })
})

const run = (id: string, minutes: number) => ({ id, kind: 'run' as const, seconds: minutes * 60, km: 5 })
const own = { id: 'own-1', name: 'Landmine press', main: 'shoulders' as const, part: 'front', helpers: ['triceps' as const], gear: 'gym' as const, timed: false }
const { id: _, ...food } = egg('a')

test('cardio, your own exercises, saved meals and their settings come back the same', () => {
  const data: Data = { ...day({ cardio: [run('a', 30)], workout: 40 }), own: [own], saved: [{ id: 'm1', name: 'Usual breakfast', foods: [food] }], rest: { on: false, big: 180, small: 60 }, streakRemind: false, streakTime: '21:15' }
  const flat = JSON.parse(JSON.stringify(flatten(data)))
  expect(flat).toMatchObject({ [`day/${D}/workout`]: 10, [`day/${D}/cardio/a`]: { km: 5 }, 'own/own-1': own, 'set/streakTime': '21:15' })
  expect(unflatten(flat)).toEqual(data)
})

test('two devices can each add a run, and the minutes add up', () => {
  const phone = flatten(day({ cardio: [run('a', 30)], workout: 40 }))
  const laptop = flatten(day({ cardio: [run('b', 20)], workout: 20 }))
  expect(unflatten({ ...phone, ...laptop }).days[D]).toMatchObject({ workout: 60, cardio: [{ id: 'a' }, { id: 'b' }] })
})

test('an exercise for a muscle this version does not know is skipped', () => {
  expect(unflatten({ 'own/x': { ...own, part: 'nowhere' }, 'meal/y': { id: 'y' } })).toMatchObject({ own: [], saved: [] })
})
