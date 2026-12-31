import { useSyncExternalStore } from 'react'

// `steps` names a control you tap again and again. Its message stays in place and only the text changes.
export type Toast = { id: number; text: string; undo?: () => void; steps?: string }
type State = { toast: Toast | null; place: HTMLElement | null } // place: inside the sheet that is open, because a message on the page would be behind it

let state: State = { toast: null, place: null }
let timer = 0
let count = 0
const places: HTMLElement[] = []
const listeners = new Set<() => void>()

function publish(next: Partial<State>) {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

export function showToast(text: string, undo?: () => void, steps?: string) {
  clearTimeout(timer)
  timer = window.setTimeout(hideToast, undo ? 8000 : 4000)
  publish({ toast: { id: steps && steps === state.toast?.steps ? state.toast.id : ++count, text, undo, steps } })
}

export function hideToast() {
  clearTimeout(timer)
  publish({ toast: null })
}

// A sheet calls this while it is open. The newest one gets the messages.
export function holdToasts(place: HTMLElement) {
  places.push(place)
  publish({ place })
  return () => {
    places.splice(places.indexOf(place), 1)
    publish({ place: places.at(-1) ?? null })
  }
}

export const currentToast = () => state.toast

export function useToast() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}
