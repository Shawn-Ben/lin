import { beforeEach, expect, it, vi } from 'vitest'

const calls: { name: string; fail: (e: unknown) => void; answer: (a: unknown) => void }[] = []
vi.mock('./api.ts', () => {
  class NoConnection extends Error {}
  return { NoConnection, call: (name: string) => new Promise((answer, fail) => calls.push({ name, answer, fail })) }
})
vi.mock('./account.ts', () => ({ clearIfGone: async () => false }))
const { NoConnection } = await import('./api.ts')
const { startSync, stopSync, syncNow } = await import('./sync.ts')

const later = () => new Promise((r) => setTimeout(r, 5))
beforeEach(() => {
  stopSync()
  calls.length = 0
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} })
  vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: () => {}, removeEventListener: () => {} })
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('removeEventListener', () => {})
})

it('tries again when the internet comes back during a try that fails', async () => {
  startSync('me', false)
  const done = syncNow()
  void syncNow() // the "online" event
  await later()
  expect(calls.length).toBe(1) // never two at once
  calls[0].fail(new NoConnection())
  await later()
  expect(calls.length).toBe(2)
  calls[1].answer({ rows: [], since: 0, more: false })
  await done
  await later()
  expect(calls.length).toBe(2)
})

it('waits for the next time when nobody asked again, or when it worked', async () => {
  startSync('me', false)
  await later() // its own first try
  calls[0].fail(new NoConnection())
  await later()
  expect(calls.length).toBe(1)
  const done = syncNow()
  void syncNow()
  await later()
  calls[1].answer({ rows: [], since: 0, more: false })
  await done
  await later()
  expect(calls.length).toBe(2)
})
