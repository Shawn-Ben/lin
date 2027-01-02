import { expect, test } from 'vitest'
import { cutOut, fit, fromSlider, MAX_ZOOM, resist, smallest, toSlider, zoomAt, type Box } from './crop.ts'
import { cheersFor, newCheers, sortFriends, streakNow, type Person } from './friends.ts'
import { cleanName, nameProblem } from './names.ts'

test('names follow the same rules as the database', () => {
  expect(cleanName('  Ana   Marie ')).toBe('Ana Marie')
  expect(cleanName('Nin\u0303o')).toBe('Niño')
  for (const good of ['Shawn', 'Ana Marie', "O'Neil", 'j.r_9-x', '42', 'Niño', 'a'.repeat(24)]) expect(nameProblem(good), good).toBe(null)
  for (const bad of ['', 'a', 'a'.repeat(25), 'Ѕhawn', 'Sh\u200bawn', '<b>', '...', 'Shawn.', 'a  b', 'hi\n']) expect(nameProblem(bad), bad).not.toBe(null)
})

const person = (name: string, streak: number, closed_on: string | null, state: Person['state'] = 'friend'): Person => ({ id: name, name, photo: null, streak, closed_on, state, cheered_me: null, cheered_by_me: null })

test('a friend’s streak ends when they miss a day', () => {
  expect(streakNow(person('a', 5, '2026-12-30'), '2026-12-30')).toEqual({ days: 5, lit: true })
  expect(streakNow(person('a', 5, '2026-12-29'), '2026-12-30')).toEqual({ days: 5, lit: false })
  expect(streakNow(person('a', 5, '2026-12-28'), '2026-12-30')).toEqual({ days: 0, lit: false })
  expect(streakNow(person('a', 5, '2026-12-31'), '2026-12-31')).toEqual({ days: 5, lit: true })
  expect(streakNow(person('a', 0, null), '2026-12-30')).toEqual({ days: 0, lit: false })
})

test('friends who are done today come first, and requests are left out', () => {
  const list = [person('Zed', 90, '2026-12-29'), person('Bea', 2, '2026-12-30'), person('Ana', 2, '2026-12-30'), person('Cy', 4, '2026-12-30'), person('Dee', 0, null, 'asked_me')]
  expect(sortFriends(list, '2026-12-30').map((p) => p.name)).toEqual(['Cy', 'Ana', 'Bea', 'Zed'])
})

test('cheers from today come first, and otherwise the ones from yesterday', () => {
  const at = (name: string, cheered_me: string | null): Person => ({ ...person(name, 3, '2026-12-30'), cheered_me })
  const time = (day: number, hour: number) => new Date(2026, 11, day, hour).toISOString() // where the phone is, not in Greenwich
  const all = [at('Ana', time(30, 7)), at('Ben', time(30, 23)), at('Cy', time(29, 20)), at('Dee', time(28, 20)), at('Eva', null)]
  expect(cheersFor(all, '2026-12-30')).toMatchObject({ from: [{ name: 'Ben' }, { name: 'Ana' }], when: 'today' })
  expect(cheersFor(all.slice(2), '2026-12-30')).toMatchObject({ from: [{ name: 'Cy' }], when: 'yesterday' })
  expect(cheersFor(all.slice(3), '2026-12-30')).toBe(null)
  expect(newCheers(all, '', '2026-12-30')).toBe(2)
  expect(newCheers(all, time(30, 7), '2026-12-30')).toBe(1)
  expect(newCheers(all, time(30, 23), '2026-12-30')).toBe(0)
})

const wide: Box = { width: 1600, height: 900, circle: 300 }
test('the circle is always full', () => {
  const low = smallest(wide)
  expect(low * 900).toBeCloseTo(300)
  for (const v of [{ x: 9999, y: 50, scale: low }, { x: -9999, y: -9999, scale: 5 }, { x: 0, y: 0, scale: 0.0001 }]) {
    const cut = cutOut(fit(v, wide), wide)
    expect(cut.x).toBeGreaterThanOrEqual(-1e-6)
    expect(cut.y).toBeGreaterThanOrEqual(-1e-6)
    expect(cut.x + cut.side).toBeLessThanOrEqual(1600 + 1e-6)
    expect(cut.y + cut.side).toBeLessThanOrEqual(900 + 1e-6)
  }
})

test('zooming keeps the point under the fingers', () => {
  const v = { x: 40, y: -20, scale: 0.5 }
  const at = (w: typeof v) => [(70 - w.x) / w.scale, (30 - w.y) / w.scale]
  expect(at(zoomAt(v, 1.3, 70, 30))[0]).toBeCloseTo(at(v)[0])
  expect(at(zoomAt(v, 1.3, 70, 30))[1]).toBeCloseTo(at(v)[1])
})

test('pulling past the edge gets harder, and a view that fits is left alone', () => {
  const ok = fit({ x: 10, y: 5, scale: 1 }, wide)
  expect(resist(ok, wide)).toEqual(ok)
  const edge = fit({ x: 9999, y: 0, scale: 1 }, wide).x
  const near = resist({ x: edge + 50, y: 0, scale: 1 }, wide).x - edge
  const far = resist({ x: edge + 500, y: 0, scale: 1 }, wide).x - edge
  expect(near).toBeGreaterThan(0)
  expect(near).toBeLessThan(50)
  expect(far).toBeLessThan(near * 10)
})

test('the size slider covers the whole range', () => {
  expect(fromSlider(0, wide)).toBeCloseTo(smallest(wide))
  expect(fromSlider(100, wide)).toBeCloseTo(smallest(wide) * MAX_ZOOM)
  expect(toSlider(fromSlider(37, wide), wide)).toBeCloseTo(37)
})
