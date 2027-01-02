import { expect, test } from 'vitest'
import { emptyData, type Data, type Day } from '../lib/store.ts'
import { doneIn, nextIn, routineProblem, sameExercises, standIn } from './routines.ts'

const push = { id: 'r', name: 'Push day', exercises: ['bench', 'press', 'dip'] }
const after = (...done: string[]): Data => ({ ...emptyData(), days: { '2027-01-08': { sets: done.map((exercise) => ({ exercise })) } as Day } })
const next = (data: Data, last?: string) => nextIn(push, data, '2027-01-08', last)

test('starts at the first one and goes on where you stopped', () => {
  expect(next(after())).toBe('bench')
  expect(next(after('bench'))).toBe('press')
  expect(next(after('bench', 'dip'))).toBe('press')
  expect(doneIn(push, after('bench', 'dip', 'squat'), '2027-01-08')).toBe(2)
})
test('a skipped exercise doesn’t come right back, but does when you start again', () => {
  expect(next(after(), 'bench')).toBe('press')
  expect(next(after('press'), 'press')).toBe('dip')
  expect(next(after('press', 'dip'), 'dip')).toBeNull()
  expect(next(after('press', 'dip'))).toBe('bench')
})
test('done when everything is done', () => expect(next(after('dip', 'press', 'bench'))).toBeNull())
test('an exercise you swapped today counts as done, only on that day', () => {
  const data = after('push_up')
  data.days['2027-01-08'].swaps = { bench: 'push_up' }
  expect(standIn(data, '2027-01-08', 'bench')).toBe('push_up')
  expect(doneIn(push, data, '2027-01-08')).toBe(1)
  expect(next(data)).toBe('press')
  expect(standIn(data, '2027-01-09', 'bench')).toBe('bench')
  expect(nextIn(push, data, '2027-01-09')).toBe('bench')
})
test('needs a name of its own and an exercise', () => {
  expect(routineProblem('', ['bench'], [])).toMatch(/name/)
  expect(routineProblem('push day', ['bench'], [push])).toMatch(/already/)
  expect(routineProblem('Pull day', [], [push])).toMatch(/exercise/)
  expect(routineProblem('Pull day', ['row'], [push])).toBeNull()
  expect(sameExercises(['a', 'b'], ['b', 'a'])).toBe(true)
})
