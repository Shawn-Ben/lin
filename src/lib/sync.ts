import { useSyncExternalStore } from 'react'
import { clearIfGone } from './account.ts'
import { call, NoConnection } from './api.ts'
import { changed, firstTimes, flatten, unflatten } from './flat.ts'
import { getState, recount, replaceData, watchEdits, type Data } from './store.ts'

// Keeps everything you log the same on all your devices. Each change is saved here first and sent when there is internet,
// so the app never has to wait. When two devices changed the same thing, the newest change wins.

// Raise this when flat.ts learns new things. An older version skips what it doesn't know, so after an update everything is read once more.
const FORMAT = 5

type Meta = {
  format?: number
  since: number | null // how far this device has read; null = never synced
  last: number // the newest change time seen, so a slow clock can't make a new change look old
  pending: Record<string, number> // changes that still have to be sent -> when they were made
}
export type SyncState = {
  status: 'first' | 'ok' | 'failed' // "first": this device hasn't heard from your account yet
  waiting: number // changes not sent yet
  at: number | null // when it last worked
}
type Answer = { rows: { path: string; value: unknown; at: number }[]; more: boolean; since: number }

const EVERY = 20_000
const LONGEST = 19_000 // the database takes 20,000 bytes for one thing

let user: string | null = null
let meta: Meta = { since: null, last: 0, pending: {} }
let state: SyncState = { status: 'first', waiting: 0, at: null }
let running: Promise<void> | null = null
let soon: ReturnType<typeof setTimeout> | undefined
let stop = () => {}
const listeners = new Set<() => void>()

function publish(change: Partial<SyncState>) {
  const next = { ...state, ...change, waiting: Object.keys(meta.pending).length }
  if (next.status === state.status && next.waiting === state.waiting && next.at === state.at) return
  state = next
  listeners.forEach((l) => l())
}

export function useSync(): SyncState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

const metaKey = () => `lin.sync.${user}`
function readMeta(): Meta | null {
  try {
    const saved = JSON.parse(localStorage.getItem(metaKey()) ?? 'null') as Meta | null
    return saved && typeof saved.pending === 'object' ? saved : null
  } catch {
    return null
  }
}
function saveMeta() {
  try {
    localStorage.setItem(metaKey(), JSON.stringify(meta))
  } catch {
    // Storage is full: after a restart this device reads everything again
  }
}

function noteEdit(before: Data, after: Data) {
  const paths = changed(before, after)
  if (!paths.length) return
  meta.last = Math.max(Date.now(), meta.last + 1)
  for (const path of paths) meta.pending[path] = meta.last
  saveMeta()
  publish({})
  clearTimeout(soon)
  soon = setTimeout(syncNow, 1200) // a few quick taps go out together
}

// `found` tells whether this device already had logs of this account
export function startSync(id: string, found: boolean) {
  stopSync()
  user = id
  // Without the logs, what was read before is gone too, so everything has to be read again
  meta = (found && readMeta()) || { format: FORMAT, since: null, last: 0, pending: found ? firstTimes(getState().data) : {} }
  if (meta.format !== FORMAT) meta = { ...meta, format: FORMAT, since: meta.since === null ? null : 0 }
  saveMeta()
  state = { status: meta.since === null ? 'first' : 'ok', waiting: Object.keys(meta.pending).length, at: null }
  listeners.forEach((l) => l())
  watchEdits(noteEdit)

  const visible = () => document.visibilityState === 'visible' && void syncNow()
  const left = () => (document.visibilityState === 'visible' || Object.keys(meta.pending).length ? void syncNow() : undefined)
  const otherTab = (e: StorageEvent) => {
    if (e.key === metaKey()) meta = readMeta() ?? meta
  }
  const timer = setInterval(visible, EVERY)
  document.addEventListener('visibilitychange', left)
  addEventListener('online', visible)
  addEventListener('storage', otherTab)
  // Not straight away: Supabase can get stuck when it is called while it is still announcing the login
  const first = setTimeout(syncNow, 0)
  stop = () => {
    clearInterval(timer)
    clearTimeout(first)
    clearTimeout(soon)
    document.removeEventListener('visibilitychange', left)
    removeEventListener('online', visible)
    removeEventListener('storage', otherTab)
    watchEdits(null)
  }
}

export function stopSync() {
  stop()
  stop = () => {}
  user = null
}

// Only one try at a time. When someone asks during a try that fails, like when the internet comes back, it tries once more right after.
let asked = false
export function syncNow(): Promise<void> {
  if (running) asked = true
  else running = keepTrying().finally(() => (running = null))
  return running
}
async function keepTrying() {
  do asked = false
  while (!(await run()) && asked)
}

// Returns false when it should be tried again
async function run(): Promise<boolean> {
  const mine = user
  if (!mine) return true
  try {
    for (;;) {
      const sending = Object.entries(meta.pending).slice(0, 400)
      const flat = sending.length ? flatten(getState().data) : {}
      const changes = sending.map(([path, at]) => ({ path, value: flat[path] ?? null, at })).filter((c) => new Blob([JSON.stringify(c.value)]).size < LONGEST)
      const answer = await call<Answer>('sync_entries', { changes, since: meta.since ?? 0 })
      if (user !== mine) return true
      // The numbers only go up, so a lower one means the logs are gone
      if (answer.since < (meta.since ?? 0) && (await clearIfGone(mine))) return true
      receive(answer, sending)
      if (!answer.more && !Object.keys(meta.pending).length) break
    }
    publish({ status: 'ok', at: Date.now() })
    return true
  } catch (e) {
    if (user !== mine) return true
    publish({ status: 'failed' })
    return !(e instanceof NoConnection) && (await clearIfGone(mine)) // without internet there is nobody to ask
  }
}

function receive({ rows, since }: Answer, sent: [string, number][]) {
  // Something that was changed again while this was on its way is still waiting
  for (const [path, at] of sent) if (meta.pending[path] === at) delete meta.pending[path]
  const fresh = rows.filter((r) => !(r.path in meta.pending))
  meta.since = since
  let saved = true
  if (fresh.length) {
    const flat = flatten(getState().data)
    for (const { path, value, at } of fresh) {
      if (value === null) delete flat[path]
      else flat[path] = value
      meta.last = Math.max(meta.last, at)
    }
    saved = replaceData(unflatten(flat))
  }
  if (saved) saveMeta()
  const days = new Set(fresh.flatMap(({ path }) => (path.startsWith('day/') ? [path.split('/', 2)[1]] : [])))
  if (days.size) recount([...days])
  publish({})
}
