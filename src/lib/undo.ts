import { changed, flatten, unflatten } from './flat.ts'
import { getState, setData, type Data } from './store.ts'
import { currentToast, hideToast, showToast } from './toast.ts'

// Puts back exactly what changed between `before` and `after`. Whatever else was logged since, here or on another device, stays.
export function takeBack(before: Data, after: Data = getState().data): () => void {
  const paths = changed(before, after)
  return () => {
    const was = flatten(before)
    setData((now) => {
      const flat = flatten(now)
      for (const path of paths) {
        if (path in was) flat[path] = was[path]
        else delete flat[path]
      }
      return { ...unflatten(flat), sample: now.sample }
    })
  }
}

let first: Data | null = null // how it was before the first step

// `steps` turns many quick taps on one control into a single undo. `also` puts the screen back, when it shows more than the data.
type More = { steps?: string; also?: () => void }

// Makes a change and shows a message with Undo. Everything in the app that saves something goes through here, or through showToast
// with its own way back.
export function undoable(text: string, change: () => void, { steps, also }: More = {}) {
  const now = getState().data
  const before = steps && first && currentToast()?.steps === steps ? first : now
  change()
  const { data } = getState()
  if (data === now) return
  first = steps ? before : null
  if (!changed(before, data).length) return steps ? hideToast() : showToast(text) // back to where it started, so there is nothing to undo
  const back = takeBack(before, data)
  const undo = () => {
    back()
    also?.()
  }
  showToast(text, undo, steps)
}

// For what is saved online: takes a moment, and can fail without internet
export const undoOnline = (back: () => Promise<unknown>) => () =>
  void back().then(
    () => showToast('Undone'),
    (e: Error) => showToast(e.message),
  )
