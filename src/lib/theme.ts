import { useSyncExternalStore } from 'react'
import { calm } from './motion.ts'

// The choice stays on this device, so a phone and a laptop can differ. public/theme.js does the painting.
export type Theme = 'dark' | 'light' | 'auto'
const KEY = 'lin.theme'

const read = (): Theme => {
  const saved = localStorage.getItem(KEY)
  return saved === 'light' || saved === 'auto' ? saved : 'dark'
}
const listen = (names: string[]) => (heard: () => void) => {
  for (const name of names) addEventListener(name, heard)
  return () => names.forEach((name) => removeEventListener(name, heard))
}
export const useTheme = () => useSyncExternalStore(listen(['lin-theme', 'storage']), read)

export function setTheme(theme: Theme) {
  localStorage.setItem(KEY, theme)
  const paint = () => void dispatchEvent(new Event('lin-theme'))
  // The old colors melt into the new ones, where the browser can do that
  if (document.startViewTransition && !calm()) document.startViewTransition(paint)
  else paint()
}

// For pictures that are drawn by code, which can't use the colors from the CSS
const watch = (heard: () => void) => {
  const observer = new MutationObserver(heard)
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}
export const useLight = () => useSyncExternalStore(watch, () => document.documentElement.dataset.theme === 'light')
