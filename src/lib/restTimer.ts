import { useEffect, useState, useSyncExternalStore } from 'react'

// The break between two sets. It remembers when the break ends instead of counting seconds, so it is still right
// after the phone was locked. A website can't make a sound while the phone is locked, so the screen stays on meanwhile.
type Rest = { ends: number; length: number } // length in seconds, for the bar
const KEY = 'lin.rest'
const OVER = 45_000 // how long "Rest is over" stays

const read = (): Rest | null => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Rest | null
    return saved && saved.ends > Date.now() - OVER ? saved : null
  } catch {
    return null
  }
}
let rest: Rest | null = null
let loaded = false
let alarm: ReturnType<typeof setTimeout> | undefined
let sound: AudioContext | null = null
let awake: { release: () => Promise<void> } | null = null
const listeners = new Set<() => void>()

function set(next: Rest | null) {
  rest = next
  loaded = true
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    // Storage is full: the timer still works until the app is closed
  }
  clearTimeout(alarm)
  if (next && next.ends > Date.now()) alarm = setTimeout(ring, next.ends - Date.now())
  listeners.forEach((l) => l())
}

function ring() {
  // The phone was asleep and woke up much later: no sound for something that is long over
  if (rest && Date.now() - rest.ends < 5000) {
    navigator.vibrate?.([180, 90, 180])
    beep()
  }
  void letSleep()
  listeners.forEach((l) => l())
}

function beep() {
  if (!sound || sound.state !== 'running') return
  for (const [i, hz] of [660, 880].entries()) {
    const at = sound.currentTime + i * 0.16
    const tone = sound.createOscillator()
    const volume = sound.createGain()
    tone.frequency.value = hz
    volume.gain.setValueAtTime(0, at)
    volume.gain.linearRampToValueAtTime(0.3, at + 0.015)
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.3)
    tone.connect(volume).connect(sound.destination)
    tone.start(at)
    tone.stop(at + 0.32)
  }
}

async function stayAwake() {
  if (awake || !('wakeLock' in navigator)) return
  try {
    awake = await navigator.wakeLock.request('screen')
  } catch {
    // Low battery, or not allowed here: the timer works without it
  }
}
async function letSleep() {
  const lock = awake
  awake = null
  await lock?.release().catch(() => {})
}

// Call this right from a tap: phones only allow sound that starts with one
export function startRest(seconds: number) {
  try {
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'ambient' // plays along with your music instead of stopping it
    sound ??= new AudioContext()
    void sound.resume()
  } catch {
    // No sound on this device
  }
  set({ ends: Date.now() + seconds * 1000, length: seconds })
  void stayAwake()
}
export function changeRest(by: number) {
  if (!rest) return
  const ends = Math.max(Date.now(), rest.ends) + by * 1000
  if (ends <= Date.now()) return stopRest()
  set({ ends, length: Math.max(rest.length, Math.ceil((ends - Date.now()) / 1000)) })
  void stayAwake()
}
export function stopRest() {
  set(null)
  void letSleep()
}

export type Resting = { left: number; length: number } // seconds; 0 left = the break is over

export function useRest(): Resting | null {
  const now = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => {
      if (!loaded) {
        loaded = true
        rest = read()
        if (rest && rest.ends > Date.now()) alarm = setTimeout(ring, rest.ends - Date.now())
      }
      return rest
    },
  )
  const [at, setAt] = useState(() => Date.now()) // up to a quarter of a second old, or older when no break was running
  useEffect(() => {
    if (!now) return
    const look = () => {
      if (Date.now() - now.ends > OVER) stopRest()
      else setAt(Date.now())
    }
    const timer = setInterval(look, 250)
    const back = () => {
      if (document.visibilityState !== 'visible') return
      look()
      if (now.ends > Date.now()) void stayAwake() // the phone lets go of it when you leave the app
    }
    document.addEventListener('visibilitychange', back)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', back)
    }
  }, [now])
  return now && { left: Math.min(now.length, Math.max(0, Math.ceil((now.ends - at) / 1000))), length: now.length }
}

export const minutes = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
