import { useLayoutEffect, type RefObject } from 'react'

// <dialog> keeps focus inside, and gives it back to the button that opened it.
// It has to be a layout effect: a normal effect cleans up after the dialog has left the page, too late to give focus back.
export function useModal(ref: RefObject<HTMLDialogElement | null>) {
  useLayoutEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
    return () => {
      dialog.close()
      // Opened from the + menu, which is gone by now: go to the + button instead of nowhere
      if (document.activeElement === document.body) document.querySelector<HTMLElement>('.add')?.focus({ preventScroll: true })
    }
  }, [ref])
}
