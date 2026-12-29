import { useSyncExternalStore } from 'react'
import { call } from './api.ts'
import { accountsConnected, type User } from './auth.ts'
import { cleanName, nameProblem, TAKEN } from './names.ts'

export type Profile = { name: string; photo: string | null } // the photo is a small JPEG written as text
// "loading": not confirmed online yet. "needs_name": the name from sign-up is taken or not allowed.
type State = { profile: Profile; status: 'loading' | 'ready' | 'needs_name' }

let state: State = { profile: { name: '', photo: null }, status: 'loading' }
let user: User | null = null
const listeners = new Set<() => void>()

function publish(next: State) {
  state = next
  listeners.forEach((l) => l())
}

export function useProfile(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

// A copy stays on this device, so your name and photo are there right away and without internet
const cacheKey = () => `lin.profile.${user?.id}`
function keep(profile: Profile) {
  try {
    localStorage.setItem(cacheKey(), JSON.stringify(profile))
  } catch {
    // Storage is full or blocked: it just loads from the internet next time
  }
  publish({ profile, status: 'ready' })
}

export function openProfile(next: User) {
  user = next
  let saved: Profile | null = null
  try {
    saved = JSON.parse(localStorage.getItem(cacheKey()) ?? 'null')
  } catch {
    // Unreadable: load it again
  }
  publish({ profile: saved ?? { name: next.name, photo: null }, status: saved || !accountsConnected ? 'ready' : 'loading' })
  // Not straight away: Supabase can get stuck when it is called while it is still announcing the login
  if (accountsConnected) setTimeout(loadProfile, 0)
}

export async function loadProfile() {
  const asked = user
  if (!asked || !accountsConnected) return
  try {
    const [mine] = await call<Profile[]>('my_profile')
    if (user !== asked) return
    if (mine) return keep(mine)
    // First time here: use the name from sign-up
    const name = cleanName(asked.name)
    const result = nameProblem(name) ? 'invalid' : await call<string>('save_name', { wanted: name })
    if (user !== asked) return
    if (result === 'saved') keep({ name, photo: null })
    else publish({ profile: { name, photo: null }, status: 'needs_name' })
  } catch {
    // No connection: keep showing what this device has
  }
}

export async function changeName(typed: string) {
  const name = cleanName(typed)
  const problem = nameProblem(name)
  if (problem) throw new Error(problem)
  if (accountsConnected) {
    const result = await call<string>('save_name', { wanted: name })
    if (result !== 'saved') throw new Error(result === 'taken' ? TAKEN : 'That name can’t be used. Try another one.')
  }
  keep({ ...state.profile, name })
}

export async function changePhoto(photo: string | null) {
  if (accountsConnected) await call('save_photo', { picture: photo })
  keep({ ...state.profile, photo })
}
