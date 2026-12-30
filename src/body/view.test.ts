import { expect, it } from 'vitest'
import { HIDDEN, MUSCLES, SINGLES } from '../engine/exercises.ts'
import { readModel } from './view.ts'

const { readFileSync } = await import('node:fs' as string) // the app's own code has no types for Node

// The body files store places in the lists of exercises.ts, so a changed list needs new files (model/make_body.py)
it.each(['male', 'female'])('the %s body matches the muscle list', (sex) => {
  const file = readFileSync(new URL(`../../public/body-${sex}.bin`, import.meta.url))
  const m = readModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer)
  const seen = new Map<number, number>()
  const wrong = new Set<string>()
  m.single.forEach((s, i) => {
    seen.set(s, (seen.get(s) ?? 0) + 1)
    const group = MUSCLES[m.muscle[i]]
    // Pale points have no group. Only the lower back has those, under its sheet of tendon
    if (s !== 255 && SINGLES[s]?.muscle !== group && !(group === undefined && SINGLES[s]?.part === 'lower back')) wrong.add(`${group}: ${SINGLES[s]?.part}`)
  })
  expect([...wrong]).toEqual([])
  expect(SINGLES.filter((_, i) => (seen.get(i) ?? 0) < 40).map((s) => s.part)).toEqual([HIDDEN])
})
