import { beforeEach, expect, test, vi } from 'vitest'
import { emptyData, getState, logOn, replaceData, setData, setFoods, setTarget, type Food } from './store.ts'
import { currentToast, hideToast } from './toast.ts'
import { takeBack, undoable } from './undo.ts'

vi.stubGlobal('window', globalThis)
const day = '2026-12-31'
const food = (id: string, kcal: number): Food => ({ id, name: id, amount: 100, unit: 'g', nutrition: { kcal, protein: 1, carbs: null, fat: null, fiber: null, sugar: null, sodium: null }, source: 'typed' })
const today = () => getState().data.days[day]
beforeEach(() => {
  hideToast()
  replaceData(emptyData())
})

test('undo puts back what changed, and nothing else', () => {
  setFoods(() => [food('a', 100)], day)
  undoable('Removed a', () => setFoods((all) => all.filter((f) => f.id !== 'a'), day))
  expect(today().kcal).toBe(0)
  // Something else is logged before Undo is tapped
  setFoods((all) => [...all, food('b', 50)], day)
  logOn(day, () => ({ water: 250 }))
  currentToast()!.undo!()
  expect(today().foods.map((f) => f.id)).toEqual(['a', 'b'])
  expect(today().kcal).toBe(150)
  expect(today().water).toBe(250)
})

test('many taps on one control are one undo', () => {
  const glass = (n: number) => undoable(`${n} ml`, () => setData((d) => ({ ...d, glass: n })), { steps: 'glass' })
  glass(260)
  const { id } = currentToast()!
  glass(270)
  glass(280)
  expect(currentToast()).toMatchObject({ id, text: '280 ml' })
  currentToast()!.undo!()
  expect(getState().data.glass).toBe(250)
})

test('back at the start there is nothing to undo', () => {
  const flip = (on: boolean) => undoable('Switched', () => setData((d) => ({ ...d, weighAsk: on })), { steps: 'weighAsk' })
  flip(false)
  expect(currentToast()?.undo).toBeDefined()
  flip(true)
  expect(currentToast()).toBeNull()
  // Without steps it still says what happened
  undoable('Goal saved', () => setData((d) => ({ ...d })))
  expect(currentToast()).toMatchObject({ text: 'Goal saved', undo: undefined })
})

test('another control starts its own undo', () => {
  undoable('300 ml', () => setData((d) => ({ ...d, glass: 300 })), { steps: 'glass' })
  undoable('3000 ml', () => setTarget('water', 3000), { steps: 'target water' })
  currentToast()!.undo!()
  expect(getState().data.glass).toBe(300)
  expect(getState().data.targets.water).toBe(2000)
})

test('also puts the screen back, and keeps the sample mark', () => {
  replaceData({ ...emptyData(), sample: true })
  const also = vi.fn()
  undoable('Saved', () => setData((d) => ({ ...d, meals: 4 })), { also })
  currentToast()!.undo!()
  expect(also).toHaveBeenCalledOnce()
  expect(getState().data).toMatchObject({ meals: 3, sample: true })
  const back = takeBack(emptyData(), { ...emptyData(), meals: 6 })
  setData((d) => ({ ...d, meals: 6 }))
  back()
  expect(getState().data.meals).toBe(3)
})
