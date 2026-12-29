import { animate, AnimatePresence, motion, useMotionValue } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { Minus, Resize } from '../components/Icons.tsx'
import type { DateKey } from '../lib/dates.ts'
import { calm, drop, settle } from '../lib/motion.ts'
import { closestOrder, move, pack, type Size } from '../lib/pack.ts'
import { setData, type Data, type WidgetId } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { Card } from './cards.tsx'
import { infoOf, SIZE_NAME } from './info.ts'
import './Grid.css'

const GAP = 12
const ROW = 164
const HOLD_MS = 380 // press and hold to start arranging
const HOLD_MS_EDITING = 130 // shorter once arranging, but still long enough to scroll past
const SLOP = 9

type Layout = Data['layout']
type Rect = { x: number; y: number; w: number; h: number }
type Props = { data: Data; today: DateKey; editing: boolean; onEdit: (on: boolean) => void; onOpen: (id: WidgetId) => void; onLog: (id: WidgetId) => void }

export function Grid({ data, today, editing, onEdit, onOpen, onLog }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [draft, setDraft] = useState<Layout | null>(null) // the order while a widget is in the air
  const [said, setSaid] = useState('')
  const layout = draft ?? data.layout

  useLayoutEffect(() => {
    const el = host.current!
    setWidth(el.clientWidth)
    const watch = new ResizeObserver(() => setWidth(el.clientWidth))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  // Stops the page from scrolling under a widget that is being dragged on a touch screen
  const dragging = useRef(false)
  useEffect(() => {
    const el = host.current!
    const block = (e: TouchEvent) => dragging.current && e.preventDefault()
    el.addEventListener('touchmove', block, { passive: false })
    return () => el.removeEventListener('touchmove', block)
  }, [])

  const cols = width >= 640 ? 4 : 2
  const col = (width - GAP * (cols - 1)) / cols
  const { at, rows } = pack(layout, cols)
  const rectOf = (id: string): Rect => {
    const p = at[id]
    return { x: p.x * (col + GAP), y: p.y * (ROW + GAP), w: p.w * col + (p.w - 1) * GAP, h: p.h * ROW + (p.h - 1) * GAP }
  }

  const save = (next: Layout) => setData((d) => ({ ...d, layout: next }))
  const latest = useRef(layout)
  useLayoutEffect(() => {
    latest.current = layout
  })

  const onDrag = (id: WidgetId, cx: number, cy: number) => {
    const next = closestOrder(latest.current, id, cols, cx / (col + GAP), cy / (ROW + GAP)) as Layout
    if (next !== latest.current) {
      latest.current = next
      setDraft(next)
    }
  }
  const onDrop = () => {
    save(latest.current)
    setDraft(null)
  }

  const onKeyDown = (e: KeyboardEvent, id: WidgetId) => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
    if (!step || e.target !== e.currentTarget) return
    e.preventDefault()
    const from = layout.findIndex((w) => w.id === id)
    const to = from + step
    if (to < 0 || to >= layout.length) return
    save(move(layout, from, to))
    setSaid(`${infoOf(id).name} moved to place ${to + 1} of ${layout.length}`)
  }

  const remove = (id: WidgetId) => {
    const before = data.layout
    save(before.filter((w) => w.id !== id))
    showToast(`Removed ${infoOf(id).name}`, () => save(before))
  }
  const resize = (id: WidgetId, size: Size) => {
    const { sizes, name } = infoOf(id)
    const next = sizes[(sizes.indexOf(size) + 1) % sizes.length]
    save(layout.map((w) => (w.id === id ? { ...w, size: next } : w)))
    setSaid(`${name} is now ${SIZE_NAME[next].toLowerCase()}`)
  }

  return (
    <motion.div ref={host} className={editing ? 'grid editing' : 'grid'} initial={false} animate={{ height: Math.max(0, rows * (ROW + GAP) - GAP) }} transition={settle} onContextMenu={(e) => e.preventDefault()}>
      <p className="sr-only" role="status">
        {said}
      </p>
      <AnimatePresence>
        {width > 0 &&
          layout.map(({ id, size }) => (
            <Frame
              key={id}
              name={infoOf(id).name}
              rect={rectOf(id)}
              editing={editing}
              dragging={dragging}
              onStart={() => onEdit(true)}
              onDrag={(cx, cy) => onDrag(id, cx, cy)}
              onDrop={onDrop}
              onKeyDown={(e) => onKeyDown(e, id)}
              tools={
                <>
                  <button type="button" className="frame-tool remove" aria-label={`Remove ${infoOf(id).name}`} onClick={() => remove(id)}>
                    <span>
                      <Minus />
                    </span>
                  </button>
                  <button type="button" className="frame-tool resize" aria-label={`Change size of ${infoOf(id).name}, now ${SIZE_NAME[size].toLowerCase()}`} onClick={() => resize(id, size)}>
                    <span>
                      <Resize />
                    </span>
                  </button>
                </>
              }
            >
              <Card id={id} size={size} data={data} today={today} editing={editing} onOpen={onOpen} onLog={onLog} />
            </Frame>
          ))}
      </AnimatePresence>
    </motion.div>
  )
}

type FrameProps = {
  name: string
  rect: Rect
  editing: boolean
  dragging: { current: boolean }
  onStart: () => void
  onDrag: (cx: number, cy: number) => void
  onDrop: () => void
  onKeyDown: (e: KeyboardEvent) => void
  tools: ReactNode
  children: ReactNode
}

// Holds one widget. Its position is a set of springs, so it can be grabbed or re-aimed at any moment without a jump.
function Frame({ name, rect, editing, dragging, onStart, onDrag, onDrop, onKeyDown, tools, children }: FrameProps) {
  const x = useMotionValue(rect.x)
  const y = useMotionValue(rect.y)
  const w = useMotionValue(rect.w)
  const h = useMotionValue(rect.h)
  const scale = useMotionValue(1)
  const [held, setHeld] = useState(false)
  const el = useRef<HTMLDivElement>(null)
  const inAir = useRef(false)
  const placed = useRef(rect)
  const live = useRef({ onDrag, onDrop, rect })
  useLayoutEffect(() => {
    live.current = { onDrag, onDrop, rect }
  })

  useEffect(() => {
    const before = placed.current
    placed.current = rect
    const jump = calm() ? { duration: 0 } : settle
    if (before.w !== rect.w) animate(w, rect.w, jump)
    if (before.h !== rect.h) animate(h, rect.h, jump)
    if (inAir.current) return
    if (before.x !== rect.x) animate(x, rect.x, jump)
    if (before.y !== rect.y) animate(y, rect.y, jump)
  }, [rect, x, y, w, h])

  const press = (down: ReactPointerEvent<HTMLDivElement>) => {
    if (down.button !== 0 || !down.isPrimary || dragging.current) return
    if ((down.target as Element).closest('.frame-tool, .round')) return
    const node = el.current!
    const from = { x: down.clientX, y: down.clientY }
    let point = from
    let trail = [{ ...from, t: down.timeStamp }]
    let base = { x: 0, y: 0, scroll: 0 }
    let frame = 0

    const follow = () => {
      x.set(base.x + point.x - from.x)
      y.set(base.y + point.y - from.y + window.scrollY - base.scroll)
      live.current.onDrag(x.get() + w.get() / 2, y.get() + h.get() / 2)
    }
    // Scrolls the page when a widget is held near the top or bottom of the screen
    const edge = () => {
      frame = requestAnimationFrame(edge)
      const near = Math.min(0, point.y - 90) + Math.max(0, point.y - (window.innerHeight - 110))
      if (near) {
        window.scrollBy(0, near / 9)
        follow()
      }
    }
    const lift = () => {
      inAir.current = true
      dragging.current = true
      x.stop()
      y.stop()
      base = { x: x.get(), y: y.get(), scroll: window.scrollY }
      try {
        node.setPointerCapture(down.pointerId)
      } catch {
        // The finger already left the screen
      }
      setHeld(true)
      onStart()
      navigator.vibrate?.(10) // Android only; iPhones ignore it
      animate(scale, 1.045, drop)
      frame = requestAnimationFrame(edge)
    }
    const timer = window.setTimeout(lift, editing ? HOLD_MS_EDITING : HOLD_MS)

    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== down.pointerId) return
      point = { x: e.clientX, y: e.clientY }
      if (!inAir.current) {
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
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      if (!inAir.current) return
      inAir.current = false
      dragging.current = false
      // The click that follows a drag must not open the widget
      const swallow = (e: MouseEvent) => {
        e.stopPropagation()
        e.preventDefault()
      }
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 50)

      const first = trail[0]
      const last = trail[trail.length - 1]
      const seconds = Math.max(0.016, (last.t - first.t) / 1000)
      const to = live.current.rect
      const land = calm() ? { duration: 0 } : drop
      animate(x, to.x, { ...land, velocity: (last.x - first.x) / seconds })
      animate(y, to.y, { ...land, velocity: (last.y - first.y) / seconds })
      animate(scale, 1, { ...drop, onComplete: () => setHeld(false) })
      live.current.onDrop()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  return (
    <motion.div
      ref={el}
      className={held ? 'frame held' : 'frame'}
      style={{ x, y, width: w, height: h, scale }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.86 }}
      transition={{ duration: 0.22 }}
      onPointerDown={press}
      onKeyDown={editing ? onKeyDown : undefined}
      role={editing ? 'group' : undefined}
      tabIndex={editing ? 0 : undefined}
      aria-label={editing ? `${name}. Use the arrow keys to move it` : undefined}
    >
      <div className="frame-shadow" />
      {children}
      <AnimatePresence>
        {editing && !held && (
          <motion.div key="tools" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ duration: 0.16 }} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            <div style={{ pointerEvents: 'auto' }}>{tools}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
