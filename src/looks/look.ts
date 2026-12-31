import { useSyncExternalStore } from 'react'
import { calm } from '../lib/motion.ts'
import { showToast } from '../lib/toast.ts'
import { COLORS, palette, type ColorName, type Pair } from './colors.ts'
import { cleanLook, DEFAULT, faceOf, pairOf, sameLook, type Look } from './looks.ts'

// The look that is on. It stays on this device, like Dark and Light do, so a phone and a laptop can look different.
// Presets are in your account (lib/store.ts), so the same row shows up everywhere.
// The finished CSS is saved next to the choice: public/theme.js puts it on the page before anything shows.
const KEY = 'lin.look'
type Saved = Look & { face: string; css: string; page: [light: string, dark: string] }

const ALL = ':root:root, :root .party, :root .scan-view'
export const cssOf = (pair: Pair, where = ALL) => {
  const [day, night] = [palette(pair, false), palette(pair, true)]
  return `${where}{${(Object.keys(COLORS) as ColorName[]).map((name) => `--${name}:light-dark(${day[name]},${night[name]})`).join(';')}}`
}

// Every color of a theme in one mode, also for Lin's own. Kept, because the theme maker shows many at once.
const worked = new Map<string, Record<ColorName, string>>()
export function colorsOf(color: string, dark: boolean) {
  const key = `${color} ${dark}`
  const pair = pairOf(color)
  const all = worked.get(key) ?? (pair ? palette(pair, dark) : (Object.fromEntries(Object.entries(COLORS).map(([name, [day, night]]) => [name, dark ? night : day])) as Record<ColorName, string>))
  worked.set(key, all)
  return all
}

let raw: string | null = null
let look: Look = DEFAULT
function read(): Look {
  const saved = localStorage.getItem(KEY)
  if (saved === raw) return look
  raw = saved
  try {
    look = saved ? cleanLook(JSON.parse(saved)) : DEFAULT
  } catch {
    look = DEFAULT
  }
  return look
}
const listen = (heard: () => void) => {
  addEventListener('lin-look', heard)
  addEventListener('storage', heard)
  return () => {
    removeEventListener('lin-look', heard)
    removeEventListener('storage', heard)
  }
}
export const useLook = () => useSyncExternalStore(listen, read)
export const currentLook = read

const paint = () => void dispatchEvent(new Event('lin-look'))

export function setLook(change: Partial<Look>, from?: Element | null) {
  const next = cleanLook({ ...read(), ...change })
  const pair = pairOf(next.color)
  const page: Saved['page'] = pair ? [palette(pair, false).bg, palette(pair, true).bg] : [COLORS.bg[0], COLORS.bg[1]]
  const saved: Saved = { ...next, face: faceOf(next), css: pair ? cssOf(pair) : '', page }
  localStorage.setItem(KEY, JSON.stringify(saved))
  reveal(paint, from)
}

// The same with a message to undo it. `also` puts back what else changed with it, like the picture.
export function pickLook(said: string, change: Partial<Look>, from?: Element | null, also?: () => unknown) {
  const before = read()
  setLook(change, from)
  if (sameLook(before, read()) && !also) return
  showToast(said, () => {
    void also?.()
    setLook(before)
  })
}

// Back to how Lin looks for everyone
export function forgetLook() {
  localStorage.removeItem(KEY)
  localStorage.removeItem(PLAY)
  paint()
}

// The new look spreads out from where you tapped
function reveal(change: () => void, from?: Element | null) {
  if (!document.startViewTransition || calm()) return change()
  const box = from?.getBoundingClientRect()
  const [x, y] = box ? [box.left + box.width / 2, box.top + box.height / 2] : [innerWidth / 2, innerHeight / 2]
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  document.documentElement.dataset.reveal = ''
  const move = document.startViewTransition(change)
  move.ready
    .then(() => document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' }))
    .catch(() => {})
  void move.finished.finally(() => delete document.documentElement.dataset.reveal)
}

// Moving backgrounds stay still when the device asks for less motion, unless you say otherwise here
const PLAY = 'lin.look.play'
export const mayPlay = () => !calm() || localStorage.getItem(PLAY) === '1'
export function setPlay(on: boolean) {
  if (on) localStorage.setItem(PLAY, '1')
  else localStorage.removeItem(PLAY)
  paint()
}
export const usePlay = () => useSyncExternalStore(listen, mayPlay)
