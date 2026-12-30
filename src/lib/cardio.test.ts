import { expect, test } from 'vitest'
import { beaten, cardioBests, clock, describe as say, hours, speedOf, weekTotals, type Entry } from './cardio.ts'
import { dayOf, emptyData, isWorkout, type Cardio, type Data } from './store.ts'

const run = (id: string, day: string, km: number | null, minutes: number): Entry => ({ id, kind: 'run', day, km, seconds: minutes * 60 })

test('times and speeds read the way people say them', () => {
  expect([clock(1710), clock(3930), clock(65)]).toEqual(['28:30', '1:05:30', '1:05'])
  expect([hours(1710), hours(3600), hours(5400)]).toEqual(['29 min', '1 h', '1 h 30 min'])
  expect(speedOf({ kind: 'run', km: 5, seconds: 1500 })).toBe('5:00 per km')
  expect(speedOf({ kind: 'ride', km: 20, seconds: 3600 })).toBe('20 km/h')
  expect(say({ kind: 'walk', km: null, seconds: 1200 })).toBe('20:00')
})

test('bests are the longest and the fastest, and a short sprint is no pace', () => {
  const all = [run('a', '2027-01-01', 5, 30), run('b', '2027-01-03', 8, 52), run('c', '2027-01-05', 0.2, 0.7), run('d', '2027-01-06', null, 90)]
  const [best] = cardioBests(all)
  expect([best.far?.id, best.fast?.id, best.long.id, best.times]).toEqual(['b', 'a', 'd', 4])
  expect(beaten(run('e', '2027-01-07', 9, 60), all)).toBe('Your longest run yet')
  expect(beaten(run('e', '2027-01-07', 3, 15), all)).toBe('Your fastest run yet')
  expect(beaten(run('e', '2027-01-07', 3, 25), all)).toBe(null)
  expect(beaten(run('e', '2027-01-07', 9, 60), [])).toBe(null)
})

const withCardio = (cardio: Cardio[]): Data => ({ ...emptyData(), days: { '2027-01-06': { ...dayOf(emptyData(), 'x'), cardio } } })
test('a run is a workout and a walk is not', () => {
  const [a, b] = [withCardio([run('a', '', 5, 30)]), withCardio([{ ...run('a', '', 5, 30), kind: 'walk' }])]
  expect([isWorkout(a.days['2027-01-06']), isWorkout(b.days['2027-01-06'])]).toEqual([true, false])
  expect(weekTotals(a, '2027-01-08')).toEqual({ times: 1, seconds: 1800, km: 5 })
  expect(weekTotals(a, '2027-01-12').times).toBe(0)
})
