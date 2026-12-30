import { expect, test } from 'vitest'
import spec from '../../engine_spec.json'
import { EXERCISES } from './exercises.ts'
import { FORM } from '../workout/form.ts'
import { BODYWEIGHT, DETAILS, nextLoad, TIMED, WITH_DUMBBELLS, WITHOUT_GEAR } from './training.ts'

test('the approved example: 60 kg × 8 with 3 left becomes 60 kg × 9', () => {
  expect(nextLoad({ kg: 60, reps: 8, rpe: 7 }, null, false)).toEqual({ kg: 60, reps: 9, why: 'rep' })
})
test('two reps over the goal: a little heavier', () => {
  expect(nextLoad({ kg: 50, reps: 10, rpe: 8 }, null, true)).toEqual({ kg: 52.5, reps: 8, why: 'heavier' })
})
test('never more than 5% heavier, unless the next step of a small weight is earned with reps', () => {
  expect(nextLoad({ kg: 100, reps: 12, rpe: 5 }, null, false).kg).toBe(105)
  expect(nextLoad({ kg: 10, reps: 9, rpe: 8 }, null, false)).toEqual({ kg: 10, reps: 10, why: 'rep' })
  expect(nextLoad({ kg: 10, reps: 12, rpe: 8 }, null, false)).toEqual({ kg: 11, reps: 8, why: 'heavier' })
})
test('someone new who only felt strong has to feel it twice', () => {
  const easy = { kg: 100, reps: 8, rpe: 5 }
  expect(nextLoad(easy, null, true)).toEqual({ kg: 100, reps: 9, why: 'rep' })
  expect(nextLoad(easy, easy, true).why).toBe('heavier')
  expect(nextLoad(easy, null, false).why).toBe('heavier')
})
test('missed once: a bit lighter. Missed twice: 10% lighter', () => {
  const missed = { kg: 100, reps: 8, rpe: 10 }
  expect(nextLoad(missed, null, false)).toEqual({ kg: 92.5, reps: 8, why: 'lighter' })
  expect(nextLoad(missed, missed, false)).toEqual({ kg: 90, reps: 8, why: 'rebuild' })
})
test('bodyweight only adds reps', () => {
  expect(nextLoad({ kg: null, reps: 12, rpe: 8 }, null, false)).toEqual({ kg: null, reps: 13, why: 'rep' })
})
test('details are the same as in the approved list', () => {
  const items = spec.lookups.exercises.items
  expect(items.map((e) => e.id)).toEqual(EXERCISES.map((e) => e.id))
  for (const e of items) expect(DETAILS[e.id]).toEqual({ compound: e.jointType === 'compound', stretched: e.hardestPosition === 'lengthened', level: e.level })
  for (const id of [...WITH_DUMBBELLS, ...WITHOUT_GEAR, ...BODYWEIGHT, ...TIMED]) expect(DETAILS[id]).toBeDefined()
  expect(Object.keys(FORM)).toEqual(items.map((e) => e.id)) // everyone gets form tips
})
