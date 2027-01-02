import { useSyncExternalStore } from 'react'
import { call } from './api.ts'
import { addDays, toKey, type DateKey } from './dates.ts'
import { userKey } from './store.ts'

export type Person = {
  id: string
  name: string
  photo: string | null
  streak: number | null // only for friends
  closed_on: DateKey | null // the last day they reached a goal
  state: 'friend' | 'asked_me' | 'asked_by_me'
  cheered_me: string | null // the moment of their last cheer, if it was in the last few days
  cheered_by_me: DateKey | null // the day of your last cheer for them
}
type State = { people: Person[] | null; problem: string | null; seen: string } // people is null until the first answer; seen = the last cheer you saw

let state: State = { people: null, problem: null, seen: '' }
let latest = 0
const listeners = new Set<() => void>()

function publish(next: State) {
  state = next
  listeners.forEach((l) => l())
}

export function useFriends(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

export function forgetFriends() {
  latest++
  publish({ people: null, problem: null, seen: '' })
}

export async function loadFriends() {
  const mine = ++latest // an older, slower answer must not replace a newer one
  try {
    const people = await call<Person[]>('my_people')
    if (mine === latest) publish({ people, problem: null, seen: localStorage.getItem(userKey('cheers') ?? '') ?? '' })
  } catch (error) {
    if (mine === latest) publish({ ...state, problem: (error as Error).message })
  }
}

const SAID: Record<string, string> = {
  already: 'You’re already friends.',
  waiting: 'You already asked. They still need to accept.',
  yourself: 'That’s you. Type a friend’s name.',
  not_found: 'Nobody has that exact name. Check the spelling with your friend.',
  too_many: 'You have 30 requests waiting. Take one back first.',
  blocked: 'You blocked this person. Unblock them in Settings first.',
  no_name: 'Choose your own name first, so your friend knows who is asking.',
}

// Returns what to tell the person and how to undo it, or throws the reason it didn't work
export async function addFriend(name: string): Promise<{ said: string; back: () => Promise<void> }> {
  const result = await call<string>('add_friend', { wanted: name })
  if (SAID[result]) throw new Error(SAID[result])
  await loadFriends()
  const person = state.people?.find((p) => p.name.toLowerCase() === name.toLowerCase())
  const back = () => (!person ? Promise.reject(new Error('It can’t be undone right now. Check the list below.')) : result === 'friends' ? undoFriend(person) : removeFriend(person))
  return { said: result === 'friends' ? `You and ${name} are friends now.` : `Request sent to ${name}.`, back }
}

export async function answerFriend(person: Person, yes: boolean) {
  await call('answer_friend', { who: person.id, yes })
  await loadFriends()
}

export async function removeFriend(person: Person) {
  await call('remove_friend', { who: person.id })
  await loadFriends()
}

// Takes back your last answer, removal or block. The database remembers it for a minute.
export async function undoFriend(person: Person) {
  const done = await call<boolean>('undo_friend', { who: person.id })
  await loadFriends()
  if (!done) throw new Error('It’s too late to undo that.')
}

export type Blocked = { id: string; name: string }
export const blockedPeople = () => call<Blocked[]>('my_blocked')
export const unblock = (id: string) => call<void>('unblock_person', { who: id })
export const blockAgain = (id: string) => call<void>('block_person', { who: id })
export async function blockPerson(person: Person) {
  await blockAgain(person.id)
  await loadFriends()
}

// A streak only counts while it is alive: a goal was reached today or yesterday
export function streakNow(person: Person, today: DateKey): { days: number; lit: boolean } {
  const last = person.closed_on ?? ''
  return { days: last >= addDays(today, -1) ? (person.streak ?? 0) : 0, lit: last >= today }
}

// People who reached a goal today first, then the longest streaks
export function sortFriends(people: Person[], today: DateKey): Person[] {
  const rank = (p: Person) => {
    const { days, lit } = streakNow(p, today)
    return (lit ? 1e6 : 0) + days
  }
  return people.filter((p) => p.state === 'friend').sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name))
}

let shared = ''
// Friends only get the length of your streak and its last day, never what you logged
export function shareStreak(days: number, lastDay: DateKey) {
  const now = `${days} ${lastDay}`
  if (!days || now === shared) return
  shared = now
  call('share_streak', { days, last_day: lastDay }).catch(() => (shared = ''))
}

// ---- cheers ----
const putCheer = (id: string, cheered_by_me: DateKey | null) => publish({ ...state, people: state.people?.map((p) => (p.id === id ? { ...p, cheered_by_me } : p)) ?? null })

// One tap, once a day for each friend. The key goes in right away, and comes back out when it didn't work.
export async function cheer(person: Person, today: DateKey) {
  latest++ // a list that is still on its way doesn't know about this cheer yet
  const was = state.people?.find((p) => p.id === person.id)?.cheered_by_me ?? null
  putCheer(person.id, today)
  try {
    if ((await call<string>('cheer', { who: person.id, on_day: today })) === 'not_friends') {
      void loadFriends()
      throw new Error(`You and ${person.name} aren’t friends anymore.`)
    }
  } catch (error) {
    putCheer(person.id, was)
    throw error
  }
}
export async function takeBackCheer(person: Person, today: DateKey) {
  latest++
  putCheer(person.id, null)
  try {
    await call('uncheer', { who: person.id, on_day: today })
  } catch (error) {
    putCheer(person.id, today)
    throw error
  }
}

// Who cheered you on today. Early in the day, when nobody did yet, the ones from yesterday are still nice to see.
export function cheersFor(people: Person[], today: DateKey): { from: Person[]; when: 'today' | 'yesterday' } | null {
  const on = (day: DateKey) => people.filter((p) => p.cheered_me && toKey(new Date(p.cheered_me)) === day).sort((a, b) => (a.cheered_me! < b.cheered_me! ? 1 : -1))
  const now = on(today)
  if (now.length) return { from: now, when: 'today' }
  const before = on(addDays(today, -1))
  return before.length ? { from: before, when: 'yesterday' } : null
}
export const newCheers = (people: Person[], seen: string, today: DateKey) => cheersFor(people, today)?.from.filter((p) => p.cheered_me! > seen).length ?? 0

// Looking at the Friends page is enough. Each device remembers it for itself.
export function seeCheers() {
  const last = (state.people ?? []).reduce((max, p) => ((p.cheered_me ?? '') > max ? p.cheered_me! : max), state.seen)
  if (last === state.seen) return
  const key = userKey('cheers')
  if (key) localStorage.setItem(key, last)
  publish({ ...state, seen: last })
}
