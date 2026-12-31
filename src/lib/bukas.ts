import { useSyncExternalStore } from 'react'
import { BUKAS } from './bukasConfig.ts'
import { dayInBukas, doneDays, idOf, markOf, settleTick, wantedTasks, type Tick, type Wanted } from './bukasTasks.ts'
import type { DateKey } from './dates.ts'
import { getState, isTicked, toggleGoal, watchChanges } from './store.ts'

// Puts Lin's workouts, weigh-in and goals in Bukas, the task manager, and keeps ticked goals the same on both sides.
// The Bukas login stays on this device. The password is only used once, to log in, and is never saved.
type Link = {
  uid: string
  name: string
  refresh: string
  sent: Record<string, { mark: string; gone?: boolean }> // what Bukas has. "gone" = deleted over there, so leave it that way
  ticks: Record<string, Tick>
}
export type BukasState = { name: string | null; status: 'ok' | 'busy' | 'failed' | 'again' } // "again": the login ended

const HOME = `projects/${BUKAS.project}/databases/(default)/documents`
const FIRESTORE = `https://firestore.googleapis.com/v1/${HOME}`

let user: string | null = null
let link: Link | null = null
let state: BukasState = { name: null, status: 'ok' }
let pass: { token: string; until: number } | null = null
let running: Promise<void> | null = null
let soon: ReturnType<typeof setTimeout> | undefined
let stop = () => {}
const listeners = new Set<() => void>()

function publish(status: BukasState['status']) {
  const name = link?.name ?? null
  if (state.name === name && state.status === status) return
  state = { name, status }
  listeners.forEach((l) => l())
}
export const useBukas = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )

const storageKey = () => `lin.bukas.${user}`
function saveLink() {
  try {
    if (link) localStorage.setItem(storageKey(), JSON.stringify(link))
    else localStorage.removeItem(storageKey())
  } catch {
    // Storage is full: the login lasts until the app is closed
  }
}

// ---- Firebase, without its big library ----
class Refused extends Error {
  code: string
  constructor(code: string) {
    super(code)
    this.code = code
  }
}
async function ask(url: string, body: unknown, token?: string) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  })
  const answer = await res.json().catch(() => null)
  if (!res.ok) throw new Refused(String((Array.isArray(answer) ? answer[0] : answer)?.error?.message ?? res.status))
  return answer
}

async function token(): Promise<string> {
  if (pass && pass.until > Date.now()) return pass.token
  const answer = await ask(`https://securetoken.googleapis.com/v1/token?key=${BUKAS.key}`, { grant_type: 'refresh_token', refresh_token: link!.refresh })
  pass = { token: answer.id_token, until: Date.now() + (Number(answer.expires_in) - 120) * 1000 }
  if (link && answer.refresh_token !== link.refresh) {
    link.refresh = answer.refresh_token
    saveLink()
  }
  return pass.token
}

type Value = { stringValue: string } | { integerValue: string } | { booleanValue: boolean } | { nullValue: null } | { arrayValue: { values?: Value[] } }
const wrap = (v: unknown): Value =>
  v === null ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'number' ? { integerValue: String(Math.round(v)) } : typeof v === 'boolean' ? { booleanValue: v } : { arrayValue: { values: (v as unknown[]).map(wrap) } }
const wrapAll = (o: object) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, wrap(v)]))

export async function connectBukas(typed: string, password: string) {
  const name = typed.trim()
  const key = name.toLowerCase()
  if (!name || !password) throw new Error('Enter your Bukas username and password.')
  try {
    // Bukas keeps a hidden address for each username
    const found = await fetch(`${FIRESTORE}/usernames/${encodeURIComponent(key)}?key=${BUKAS.key}`, { signal: AbortSignal.timeout(20_000) })
    const email = found.ok ? (await found.json())?.fields?.login?.stringValue : null
    const answer = await ask(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${BUKAS.key}`, { email: email ?? `${key}@users.doo.app`, password, returnSecureToken: true })
    pass = { token: answer.idToken, until: Date.now() + (Number(answer.expiresIn) - 120) * 1000 }
    link = { uid: answer.localId, name, refresh: answer.refreshToken, sent: {}, ticks: {} }
  } catch (e) {
    const code = e instanceof Refused ? e.code : ''
    if (/INVALID|EMAIL_NOT_FOUND|MISSING/.test(code)) throw new Error('That username and password don’t match a Bukas account.')
    if (/TOO_MANY/.test(code)) throw new Error('Too many tries. Wait a few minutes, then try again.')
    if (/USER_DISABLED/.test(code)) throw new Error('That Bukas account is turned off.')
    throw new Error(navigator.onLine ? 'Couldn’t reach Bukas. Try again in a moment.' : 'No connection. Check your internet and try again.')
  }
  saveLink()
  publish('busy')
  await syncBukas()
}

// Gives back how to connect again without the password. The login for that is only kept until the message with Undo is gone.
export async function disconnectBukas(removeTasks: boolean): Promise<() => Promise<void>> {
  if (removeTasks && link) {
    const ids = Object.keys(link.sent).filter((id) => !link!.sent[id].gone)
    await commit(ids.map((id) => ({ delete: docOf(id) })))
  }
  const [who, was] = [user, link]
  link = null
  pass = null
  saveLink()
  publish('ok')
  return async () => {
    if (!was || user !== who) throw new Error('Connect Bukas again in Settings.')
    // The tasks that were removed are made again, and the ones you deleted in Bukas stay away
    link = removeTasks ? { ...was, sent: Object.fromEntries(Object.entries(was.sent).filter(([, s]) => s.gone)) } : was
    saveLink()
    publish('busy')
    await syncBukas()
  }
}

// ---- syncing ----
const docOf = (id: string) => `${HOME}/users/${link!.uid}/tasks/${id}`
const commit = async (writes: unknown[]) => {
  if (writes.length) await ask(`${FIRESTORE}:commit`, { writes }, await token())
}

type Found = { doneOn: DateKey[]; doneFrom: string; done: boolean }
async function look(ids: string[]): Promise<Map<string, Found>> {
  if (!ids.length) return new Map()
  const rows: { found?: { name: string; fields: Record<string, { stringValue?: string; booleanValue?: boolean; arrayValue?: { values?: { stringValue: string }[] } }> } }[] = await ask(`${FIRESTORE}:batchGet`, { documents: ids.map(docOf) }, await token())
  return new Map(
    rows.flatMap(({ found }) =>
      found ? [[found.name.split('/').at(-1)!, { doneOn: found.fields.doneOn?.arrayValue?.values?.map((v) => v.stringValue) ?? [], doneFrom: found.fields.doneFrom?.stringValue ?? '', done: found.fields.done?.booleanValue ?? false }] as const] : [],
    ),
  )
}
const isDone = (t: Found, day: DateKey) => t.done || t.doneOn.includes(day) || (t.doneFrom !== '' && day >= t.doneFrom)

const whole = (task: Wanted, doneOn: DateKey[]) => {
  const now = Date.now()
  return { location: '', every: null, priority: '', escalate: false, event: '', eventName: '', eventColor: '', notes: 'From Lin', subs: [], links: [], files: [], created: now, updated: now, done: false, doneOn, doneFrom: '', doneTs: 0, archived: false, ...task }
}
// The parts Lin decides. Notes, priority and folder stay the way they were set in Bukas.
const OURS = ['name', 'type', 'cat', 'time', 'dur', 'due', 'repeat', 'days', 'dates', 'until', 'updated']

export const syncBukas = (): Promise<void> => (running ??= run().finally(() => (running = null)))

async function run() {
  const mine = link
  if (!mine) return
  try {
    const { data, today } = getState()
    if (data.sample) return
    const wanted = wantedTasks(data, today)
    const there = await look([...new Set([...wanted.map((t) => t.id), ...Object.keys(mine.sent)])])
    if (link !== mine) return
    const writes: unknown[] = []
    const sent: Link['sent'] = {}
    const ticks: Link['ticks'] = {}
    for (const task of wanted) {
      const mark = markOf(task)
      const before = mine.sent[task.id]
      const now = there.get(task.id)
      const done = doneDays(data, today, task.id)
      if (!now) {
        // Deleted in Bukas: it only comes back when it is changed in Lin
        if (before?.mark === mark) sent[task.id] = { mark, gone: true }
        else {
          sent[task.id] = { mark }
          writes.push({ update: { name: docOf(task.id), fields: wrapAll(whole(task, done)) } })
        }
        continue
      }
      sent[task.id] = { mark }
      if (before && before.mark !== mark) {
        const fields = wrapAll({ ...task, updated: Date.now() })
        writes.push({ update: { name: docOf(task.id), fields: Object.fromEntries(OURS.map((k) => [k, fields[k]])) }, updateMask: { fieldPaths: OURS }, currentDocument: { exists: true } })
      }
      const goal = data.goals.find((g) => idOf(g) === task.id)
      const day = goal && dayInBukas(goal.repeat, today)
      const missing = done.filter((d) => d !== day && !isDone(now, d))
      if (goal && day) {
        const on = settleTick(mine.ticks[goal.id], day, isTicked(data, goal, today), isDone(now, day))
        if (on && !isDone(now, day)) missing.push(day)
        if (!on && now.doneOn.includes(day)) writes.push(transform(task.id, 'removeAllFromArray', [day]))
        if (on !== isTicked(getState().data, goal, today)) toggleGoal(goal)
        ticks[goal.id] = { day, on }
      }
      if (missing.length) writes.push(transform(task.id, 'appendMissingElements', missing))
    }
    for (const id of Object.keys(mine.sent)) if (!sent[id] && there.has(id)) writes.push({ delete: docOf(id) })
    await commit(writes)
    if (link !== mine) return
    // Only now that Bukas has it, so a failed try starts over from the same point
    mine.sent = sent
    mine.ticks = ticks
    saveLink()
    publish('ok')
  } catch (e) {
    if (link !== mine) return
    // A changed password or a removed account ends the login
    const ended = e instanceof Refused && /TOKEN_EXPIRED|USER_|INVALID_REFRESH_TOKEN|INVALID_GRANT/.test(e.code)
    pass = null
    publish(ended ? 'again' : 'failed')
  }
}
const transform = (id: string, how: 'appendMissingElements' | 'removeAllFromArray', days: DateKey[]) => ({
  transform: { document: docOf(id), fieldTransforms: [{ fieldPath: 'doneOn', [how]: { values: days.map(wrap) } }] },
  currentDocument: { exists: true },
})

export function openBukas(id: string) {
  closeBukas()
  user = id
  try {
    link = JSON.parse(localStorage.getItem(storageKey()) ?? 'null')
  } catch {
    link = null
  }
  publish('ok')
  const visible = () => document.visibilityState === 'visible' && void syncBukas()
  const changes = watchChanges(() => {
    if (!link) return
    clearTimeout(soon)
    soon = setTimeout(syncBukas, 2500)
  })
  const first = setTimeout(syncBukas, 4000) // after Lin's own sync had time to bring in the newest
  const timer = setInterval(visible, 60_000)
  document.addEventListener('visibilitychange', visible)
  addEventListener('online', visible)
  stop = () => {
    changes()
    clearTimeout(first)
    clearTimeout(soon)
    clearInterval(timer)
    document.removeEventListener('visibilitychange', visible)
    removeEventListener('online', visible)
  }
}

export function closeBukas() {
  stop()
  stop = () => {}
  user = null
  link = null
  pass = null
  publish('ok')
}
