import { useSyncExternalStore } from 'react'

const PAGES = ['home', 'workout', 'diet', 'food-bank', 'friends'] as const
export type Page = (typeof PAGES)[number]

// The page lives in the address (#diet), so the back button and back swipe work
const read = (): Page => PAGES.find((p) => location.hash === `#${p}`) ?? 'home'
const watch = (l: () => void) => {
  addEventListener('hashchange', l)
  return () => removeEventListener('hashchange', l)
}
export const usePage = () => useSyncExternalStore(watch, read)

export function goTo(page: Page) {
  if (page === read()) scrollTo({ top: 0, behavior: 'smooth' })
  else location.hash = page
}
