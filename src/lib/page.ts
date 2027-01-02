import { useSyncExternalStore } from 'react'
import { fromKey, toKey, type DateKey } from './dates.ts'

const PAGES = ['home', 'workout', 'diet', 'food-bank', 'friends', 'day'] as const
export type Page = (typeof PAGES)[number]

// The page lives in the address (#diet), so the back button and back swipe work
export const readPage = (): Page => PAGES.find((p) => location.hash.slice(1).split('/')[0] === p) ?? 'home'
const watch = (l: () => void) => {
  addEventListener('hashchange', l)
  return () => removeEventListener('hashchange', l)
}
export const usePage = () => useSyncExternalStore(watch, readPage)

export function goTo(page: Exclude<Page, 'day'>) {
  if (page === readPage()) scrollTo({ top: 0, behavior: 'smooth' })
  else location.hash = page
}

// An earlier day has its date in the address too: #day/2026-12-29
const readDay = (): DateKey | null => {
  const day = /^#day\/(\d{4}-\d\d-\d\d)$/.exec(location.hash)?.[1]
  return day && toKey(fromKey(day)) === day ? day : null
}
export function useOpenDay(today: DateKey): DateKey | null {
  const day = useSyncExternalStore(watch, readDay)
  return day && day < today ? day : null
}

let from: Exclude<Page, 'day'> = 'home'
export function openDay(day: DateKey) {
  const page = readPage()
  if (page !== 'day') {
    from = page
    location.hash = `day/${day}`
  } else location.replace(`#day/${day}`) // from one day to the next, so going back leaves all of them at once
}
export const leaveDay = () => goTo(from)

// "#recap" isn't a page: it opens last week's look back on top of Home. The notification on Sunday uses it.
export function watchRecap(open: () => void) {
  const look = () => {
    if (location.hash !== '#recap') return
    history.replaceState(null, '', '#home')
    open()
  }
  look()
  return watch(look)
}
