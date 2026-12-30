import { expect, test } from 'vitest'
import { add, hide, move, shownOn, type Arranged, type Kind } from './arrange.ts'

const KINDS: Kind[] = [
  { id: 'calories', sizes: ['large', 'wide', 'small'], size: 'wide', start: true },
  { id: 'eaten', start: true },
  { id: 'recipes', start: true },
  { id: 'water', sizes: ['small', 'wide'] },
]
const ids = (a?: Arranged) => shownOn(KINDS, a).map((s) => s.id)
const FRESH: Arranged = { order: ['calories', 'eaten', 'recipes'], hidden: [], sizes: {} }

test('a fresh page has the usual pieces, with their first size', () => {
  expect(shownOn(KINDS)).toEqual([
    { id: 'calories', size: 'wide' },
    { id: 'eaten', size: null },
    { id: 'recipes', size: null },
  ])
})
test('keeps your order, and leaves out what you removed', () => {
  expect(ids({ order: ['recipes', 'calories'], hidden: ['eaten'], sizes: {} })).toEqual(['recipes', 'calories'])
  expect(ids(hide(FRESH, 'eaten'))).toEqual(['calories', 'recipes'])
  expect(ids({ order: [], hidden: ['calories', 'eaten', 'recipes'], sizes: {} })).toEqual([])
})
test('adds a removed piece, or a card from another page, at the end', () => {
  expect(ids(add(hide(FRESH, 'calories'), 'calories'))).toEqual(['eaten', 'recipes', 'calories'])
  expect(ids(add(FRESH, 'water'))).toEqual(['calories', 'eaten', 'recipes', 'water'])
})
test('something new in the app goes to its usual place in your order', () => {
  expect(ids({ order: ['eaten', 'calories'], hidden: [], sizes: {} })).toEqual(['eaten', 'recipes', 'calories']) // after "eaten", like on a fresh page
  expect(ids({ order: ['recipes', 'eaten'], hidden: [], sizes: {} })).toEqual(['calories', 'recipes', 'eaten'])
})
test('ignores names it doesn’t know, doubles, and sizes a card doesn’t have', () => {
  expect(ids({ order: ['eaten', 'gone', 'eaten', 'recipes', 'calories'], hidden: ['gone'], sizes: {} })).toEqual(['eaten', 'recipes', 'calories'])
  expect(shownOn(KINDS, { ...FRESH, order: ['water', ...FRESH.order], sizes: { water: 'large', calories: 'small' } }).slice(0, 2)).toEqual([
    { id: 'water', size: 'small' },
    { id: 'calories', size: 'small' },
  ])
})
test('moves without touching the list it got', () => {
  const list = ['a', 'b', 'c']
  expect(move(list, 0, 2)).toEqual(['b', 'c', 'a'])
  expect(list).toEqual(['a', 'b', 'c'])
})
