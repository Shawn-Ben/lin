import { calm } from '../lib/motion.ts'
import { goTo, readPage } from '../lib/page.ts'
import { getState, setData, type WidgetId } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { nameOf, pageOf, putBack, type ListId } from './places.ts'

// Brings you to a card or list on whatever page it is, puts it back when you had removed it, and lights it up for a moment
export function showPiece(id: ListId | WidgetId) {
  const here = readPage()
  const { data } = getState()
  let page = pageOf(data, id, here === 'food-bank' || here === 'day' ? undefined : here)
  if (!page) {
    const { pages, layout } = data
    page = putBack(data, id).page
    setData((d) => putBack(d, id).data)
    showToast(`Added ${nameOf(id)}`, () => setData((d) => ({ ...d, pages, layout })))
  }
  if (page !== here) goTo(page)

  // The page needs a moment to appear
  let tries = 40
  const look = () => {
    const piece = document.querySelector<HTMLElement>(`[data-piece="${id}"]`)
    if (!piece && tries--) return requestAnimationFrame(look)
    if (!piece?.offsetHeight) return showToast(`Nothing in ${nameOf(id)} yet`)
    piece.scrollIntoView({ block: piece.offsetHeight > innerHeight * 0.6 ? 'start' : 'center', behavior: calm() || page !== here ? 'instant' : 'smooth' })
    piece.classList.add('found')
    piece.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
    setTimeout(() => piece.classList.remove('found'), 1700)
  }
  requestAnimationFrame(look)
}
