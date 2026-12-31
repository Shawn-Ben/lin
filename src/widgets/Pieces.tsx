import { animate, AnimatePresence, motion, useMotionValue } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { Minus, Plus, Resize } from '../components/Icons.tsx'
import { add, hide, move, shownOn, type Arranged, type Size } from '../lib/arrange.ts'
import { calm, drop, settle } from '../lib/motion.ts'
import { arrangedOn, emptyData, setData, type Data, type PageId } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import { SIZE_NAME } from './info.ts'
import { Library } from './Library.tsx'
import type { Piece } from './piece.tsx'
import './Pieces.css'

const HOLD_MS = 380 // press and hold to start arranging
const HOLD_MS_EDITING = 130 // shorter once arranging, but still long enough to scroll past
const SLOP = 9
const NOT_HERE = '.frame-tool, .round, input, textarea, select, canvas, [data-no-hold]' // pressing long on these means something else

type Props = { page: PageId; pieces: Piece[]; data: Data; editing: boolean; onEdit: (on: boolean) => void }

// The movable part of a page. Hold any piece to arrange: drag to move, tap the minus to remove, the corner to resize.
export function Pieces({ page, pieces, data, editing, onEdit }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const slots = useRef(new Map<string, HTMLElement>())
  const [draft, setDraft] = useState<string[] | null>(null) // the order while a piece is in the air
  const [library, setLibrary] = useState(false)
  const [said, setSaid] = useState('')

  const saved = arrangedOn(data, page)
  const known = new Map(pieces.map((p) => [p.id, p]))
  const shown = shownOn(pieces, saved)
  const order = draft ?? shown.map((s) => s.id)
  const size = new Map(shown.map((s) => [s.id, s.size]))
  const now: Arranged = { order, hidden: saved?.hidden ?? [], sizes: saved?.sizes ?? {} }
  const visible = order.filter((id) => known.get(id)!.body)

  const save = (next: Arranged, text: string, steps?: string) => undoable(text, () => setData((d) => ({ ...d, pages: { ...d.pages, [page]: next } })), { steps })

  const seen = () => visible.filter((id) => slots.current.get(id)?.offsetHeight) // some have nothing to show right now

  const latest = useRef(order)
  useLayoutEffect(() => {
    latest.current = order
  })

  // Arranging makes the lists short, so everything fits on the screen. What you look at must not jump away meanwhile.
  const anchor = useRef<{ id: string; top: number } | null>(null)
  const edit = (on: boolean, id = seen().find((v) => slots.current.get(v)!.getBoundingClientRect().bottom > 60)) => {
    if (id) anchor.current = { id, top: slots.current.get(id)!.getBoundingClientRect().top }
    onEdit(on)
  }
  useLayoutEffect(() => {
    const was = anchor.current
    anchor.current = null
    const slot = was && slots.current.get(was.id)
    if (slot) scrollBy({ top: slot.getBoundingClientRect().top - was.top, behavior: 'instant' })
  }, [editing])

  // Stops the page from scrolling under a piece that is being dragged on a touch screen
  const dragging = useRef(false)
  useEffect(() => {
    const el = host.current!
    const block = (e: TouchEvent) => dragging.current && e.preventDefault()
    el.addEventListener('touchmove', block, { passive: false })
    return () => el.removeEventListener('touchmove', block)
  }, [])

  // Trades places once the finger is past the middle of another piece
  const onDrag = (id: string, px: number, py: number) => {
    const list = latest.current
    const from = list.indexOf(id)
    const grid = host.current!.getBoundingClientRect()
    const me = slots.current.get(id)!
    for (const [other, slot] of slots.current) {
      const to = list.indexOf(other)
      if (other === id || to < 0) continue
      const [left, top, w, h] = [grid.left + slot.offsetLeft, grid.top + slot.offsetTop, slot.offsetWidth, slot.offsetHeight]
      if (px < left - 6 || px > left + w + 6 || py < top - 6 || py > top + h + 6) continue
      const beside = Math.abs(slot.offsetTop - me.offsetTop) < 8
      const [at, middle] = beside ? [px, left + w / 2] : [py, top + h / 2]
      if (to > from ? at < middle : at > middle) return
      latest.current = move(list, from, to)
      return setDraft(latest.current)
    }
  }
  const onDrop = (id: string) => {
    if (draft || latest.current !== order) save({ ...now, order: latest.current }, `Moved ${known.get(id)!.name}`, `move ${page} ${id}`)
    setDraft(null)
  }

  const onKeyDown = (e: KeyboardEvent, id: string) => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
    if (!step || e.target !== e.currentTarget) return
    e.preventDefault()
    const list = seen()
    const to = list.indexOf(id) + step
    if (to < 0 || to >= list.length) return
    save({ ...now, order: move(order, order.indexOf(id), order.indexOf(list[to])) }, `Moved ${known.get(id)!.name}`, `move ${page} ${id}`)
    setSaid(`${known.get(id)!.name} moved to place ${to + 1} of ${list.length}`)
  }
  const remove = (id: string) => save(hide(now, id), `Removed ${known.get(id)!.name}`)
  const resize = (id: string) => {
    const { sizes, name } = known.get(id)!
    const next = sizes![(sizes!.indexOf(size.get(id)!) + 1) % sizes!.length]
    save({ ...now, sizes: { ...now.sizes, [id]: next } }, `${name} is now ${SIZE_NAME[next].toLowerCase()}`, `size ${page} ${id}`)
    setSaid(`${name} is now ${SIZE_NAME[next].toLowerCase()}`)
  }

  return (
    <>
      {visible.length === 0 && (
        <div className="grid-empty">
          <p>This page is empty. Pick what you want to see here.</p>
          <button type="button" className="key" onClick={() => setLibrary(true)}>
            <Plus /> Add widgets
          </button>
        </div>
      )}
      <p className="sr-only" role="status">
        {said}
      </p>
      <div ref={host} className={editing ? 'grid editing' : 'grid'} onContextMenu={(e) => (e.nativeEvent as PointerEvent).pointerType !== 'mouse' && !(e.target as Element).closest('input, textarea') && e.preventDefault()}>
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((id) => {
            const { name, body, sizes } = known.get(id)!
            const is = size.get(id) ?? null
            return (
              <Slot
                key={id}
                id={id}
                name={name}
                size={is}
                editing={editing}
                dragging={dragging}
                slots={slots}
                onStart={() => !editing && edit(true, id)}
                onDrag={(px, py) => onDrag(id, px, py)}
                onDrop={() => onDrop(id)}
                onKeyDown={(e) => onKeyDown(e, id)}
                tools={
                  <>
                    <button type="button" className="frame-tool remove" aria-label={`Remove ${name}`} onClick={() => remove(id)}>
                      <span>
                        <Minus />
                      </span>
                    </button>
                    {is && sizes!.length > 1 && (
                      <button type="button" className="frame-tool resize" aria-label={`Change size of ${name}, now ${SIZE_NAME[is].toLowerCase()}`} onClick={() => resize(id)}>
                        <span>
                          <Resize />
                        </span>
                      </button>
                    )}
                  </>
                }
              >
                {typeof body === 'function' ? body(is!, editing) : body}
              </Slot>
            )
          })}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {editing && (
          <motion.div className="edit-bar" initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }} transition={settle}>
            <button type="button" className="key dark" onClick={() => setLibrary(true)}>
              <Plus /> Add widgets
            </button>
            <button type="button" className="key" onClick={() => edit(false)}>
              Done
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <Library
        open={library}
        missing={pieces.filter((p) => !order.includes(p.id))}
        onAdd={(id) => save(add(now, id), `Added ${known.get(id)!.name}`)}
        onReset={
          saved
            ? () => {
                undoable('Layout reset', () => setData((d) => ({ ...d, pages: { ...d.pages, [page]: undefined }, layout: page === 'home' ? emptyData().layout : d.layout })))
                setLibrary(false)
              }
            : null
        }
        onClose={() => setLibrary(false)}
      />
    </>
  )
}

type SlotProps = {
  id: string
  name: string
  size: Size | null
  editing: boolean
  dragging: { current: boolean }
  slots: { current: Map<string, HTMLElement> }
  onStart: () => void
  onDrag: (px: number, py: number) => void
  onDrop: () => void
  onKeyDown: (e: KeyboardEvent) => void
  tools: ReactNode
  children: ReactNode
  ref?: React.Ref<HTMLDivElement>
}

// The slot is the place on the page, the frame in it is what you pick up. While it is in the air, the frame stays under your finger wherever its slot goes.
function Slot({ id, name, size, editing, dragging, slots, onStart, onDrag, onDrop, onKeyDown, tools, children, ref }: SlotProps) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const scale = useMotionValue(1)
  const [held, setHeld] = useState(false)
  const slot = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const air = useRef<{ x: number; y: number; grabX: number; grabY: number } | null>(null)
  const live = useRef({ onDrag, onDrop })

  const place = () => {
    const now = air.current
    if (!now) return
    const at = slot.current!.getBoundingClientRect()
    x.set(now.x - Math.min(now.grabX, at.width - 20) - at.left)
    y.set(now.y - Math.min(now.grabY, at.height - 20) - at.top)
  }
  useLayoutEffect(() => {
    live.current = { onDrag, onDrop }
    place()
  })
  useLayoutEffect(() => {
    const all = slots.current
    all.set(id, slot.current!)
    return () => void all.delete(id)
  }, [id, slots])

  const press = (down: ReactPointerEvent<HTMLDivElement>) => {
    if (down.button !== 0 || !down.isPrimary || dragging.current) return
    if ((down.target as Element).closest(NOT_HERE)) return
    const from = { x: down.clientX, y: down.clientY }
    let point = from
    let trail = [{ ...from, t: down.timeStamp }]
    let next = 0

    const follow = () => {
      air.current = { ...air.current!, ...point }
      place()
      live.current.onDrag(point.x, point.y)
    }
    // Scrolls the page when a piece is held near the top or bottom of the screen
    const edge = () => {
      next = requestAnimationFrame(edge)
      const near = Math.min(0, point.y - 90) + Math.max(0, point.y - (window.innerHeight - 110))
      if (near) {
        window.scrollBy(0, near / 9)
        follow()
      } else place() // the page may have moved under the finger
    }
    const lift = () => {
      dragging.current = true
      x.stop()
      y.stop()
      const at = frame.current!.getBoundingClientRect()
      air.current = { ...point, grabX: point.x - at.left, grabY: point.y - at.top }
      try {
        frame.current!.setPointerCapture(down.pointerId)
      } catch {
        // The finger already left the screen
      }
      getSelection()?.removeAllRanges()
      setHeld(true)
      onStart()
      navigator.vibrate?.(10) // Android only; iPhones ignore it
      animate(scale, 1.03, drop)
      next = requestAnimationFrame(edge)
    }
    const timer = window.setTimeout(lift, editing ? HOLD_MS_EDITING : HOLD_MS)

    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== down.pointerId) return
      point = { x: e.clientX, y: e.clientY }
      if (!air.current) {
        if (Math.hypot(point.x - from.x, point.y - from.y) < SLOP) return
        // A mouse never scrolls by dragging, so while arranging it can pick up right away
        if (editing && e.pointerType === 'mouse') {
          clearTimeout(timer)
          lift()
        } else return end()
      }
      trail = [...trail.filter((p) => e.timeStamp - p.t < 90), { ...point, t: e.timeStamp }]
      follow()
    }
    const end = () => {
      clearTimeout(timer)
      cancelAnimationFrame(next)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      if (!air.current) return
      air.current = null
      dragging.current = false
      // The click that follows a drag must not open anything
      const swallow = (e: MouseEvent) => {
        e.stopPropagation()
        e.preventDefault()
      }
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 50)

      const first = trail[0]
      const last = trail[trail.length - 1]
      const seconds = Math.max(0.016, (last.t - first.t) / 1000)
      const land = calm() ? { duration: 0 } : drop
      animate(x, 0, { ...land, velocity: (last.x - first.x) / seconds })
      animate(y, 0, { ...land, velocity: (last.y - first.y) / seconds })
      animate(scale, 1, { ...drop, onComplete: () => setHeld(false) })
      live.current.onDrop()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  return (
    <motion.div
      ref={(el) => {
        slot.current = el
        if (typeof ref === 'function') ref(el)
        else if (ref) ref.current = el
      }}
      className={`piece ${size ?? 'list'}${held ? ' held' : ''}`}
      data-piece={id}
      layout={editing && !held && !calm() ? 'position' : false}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.86 }}
      transition={{ duration: 0.22, layout: settle }}
    >
      <motion.div
        ref={frame}
        className={held ? 'frame held' : 'frame'}
        style={{ x, y, scale }}
        onPointerDown={press}
        onKeyDown={editing ? onKeyDown : undefined}
        role={editing ? 'group' : undefined}
        tabIndex={editing ? 0 : undefined}
        aria-label={editing ? `${name}. Use the arrow keys to move it` : undefined}
      >
        <div className="frame-shadow" />
        <div className="piece-in" inert={editing}>
          {children}
        </div>
        <AnimatePresence>
          {editing && !held && (
            <motion.div key="tools" className="frame-tools" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ duration: 0.16 }}>
              {tools}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}
