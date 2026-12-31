import { expect, test } from 'vitest'
import type { Answers } from './answers.ts'
import { addDays } from './dates.ts'
import { dayOf, emptyData, type Data } from './store.ts'
import { lastCoffee, proteinGap, supplementsFor } from './supplements.ts'

const T = '2027-01-08'
const answers: Answers = { sex: 'male', age: 20, cm: 170, kg: 70, activity: 'light', care: false, bigDays: [], foods: [], dreamKg: 65, muscles: [], aim: 'lose', day: '2026-12-01', planned: true }
const data = (change: Partial<Answers>, protein: number[] = []): Data => ({
  ...emptyData(),
  answers: { ...answers, ...change },
  targets: { ...emptyData().targets, protein: 120 },
  days: Object.fromEntries(protein.map((g, i) => [addDays(T, -i - 1), { ...dayOf(emptyData(), 'x'), protein: g }])),
})
const tips = (d: Data) => { const f = supplementsFor(d, T); return f.state === 'ok' ? f.tips : f.state }

test('the approved example: losing weight at 70 kg and 30 g short of protein', () => {
  expect(tips(data({}, [90, 90, 90]))).toMatchObject([{ name: 'Protein powder', dose: 'About 30 g of protein a day' }, { name: 'Caffeine', dose: 'About 210 mg, 30 to 60 minutes before training' }])
})

test('nobody under 18, or who needs a doctor, gets a suggestion', () => {
  expect(tips(data({ age: 17 }))).toBe('doctor')
  expect(tips(data({ care: true }))).toBe('doctor')
  expect(tips(data({ care: true, cm: null }))).toBe('doctor')
  expect(tips(emptyData())).toBe('unknown')
  expect([tips(data({ age: null })), tips(data({ aim: null }))]).toEqual(['unknown', 'unknown']) // skipped
  expect(tips({ ...emptyData(), answers: 'later' })).toBe('unknown')
})

test('each goal gets its own list, and caffeine never goes over 400 mg', () => {
  const names = (aim: Answers['aim']) => (tips(data({ aim })) as { name: string }[]).map((t) => t.name)
  expect(names('build')).toEqual(['Protein powder', 'Creatine monohydrate', 'HMB', 'Essential amino acids'])
  expect(names('gain')).toEqual(['Protein powder', 'Creatine monohydrate', 'Mass gainer'])
  expect(names('keep')).toEqual([])
  expect((tips(data({ kg: 180 })) as { dose: string }[])[1].dose).toMatch(/^About 400 mg/)
})

test('protein powder is only for a real gap', () => {
  expect(proteinGap(data({}, [100, 100]), T)).toBe(null)
  expect(tips(data({}, [150, 118, 120]))).toMatchObject([{ dose: 'You don’t need it' }, {}])
  expect([lastCoffee('23:00'), lastCoffee('01:30')]).toEqual(['15:00', '17:30'])
})
