import { useSyncExternalStore } from 'react'

export type Toast = { id: number; text: string; undo?: () => void }

let toast: Toast | null = null
let timer = 0
let count = 0
const listeners = new Set<() => void>()

export function showToast(text: string, undo?: () => void) {
  clearTimeout(timer)
  toast = { id: ++count, text, undo }
  timer = window.setTimeout(hideToast, undo ? 6000 : 4000)
  listeners.forEach((l) => l())
}

export function hideToast() {
  clearTimeout(timer)
  toast = null
  listeners.forEach((l) => l())
}

export function useToast() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => toast,
  )
}
