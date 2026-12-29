import { animate, motion, useMotionValue, useMotionValueEvent, type AnimationPlaybackControls } from 'motion/react'
import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { cutOut, fit, fromSlider, resist, smallest, toSlider, zoomAt, type Box, type View } from '../lib/crop.ts'
import { settle } from '../lib/motion.ts'
import { cutPhoto } from '../lib/photo.ts'
import { Minus, Plus } from './Icons.tsx'
import './Cropper.css'

type Point = { x: number; y: number }
const EDGE = 22 // between the circle and the side of the frame
const NUDGE: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

type Props = { photo: HTMLCanvasElement; busy: boolean; problem: string; onSave: (picture: string) => void; onCancel: () => void }

// Move the photo with one finger, resize it with two. On a laptop: drag, scroll, the slider or the arrow keys.
export function Cropper({ photo, busy, problem, onSave, onCancel }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const [circle, setCircle] = useState(0)
  const [zoom, setZoom] = useState(1)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const scale = useMotionValue(1)
  const box: Box = { width: photo.width, height: photo.height, circle: circle || 1 }
  const size = toSlider(zoom, box)

  const running = useRef<AnimationPlaybackControls[]>([])
  const fingers = useRef(new Map<number, Point>())
  const from = useRef({ view: { x: 0, y: 0, scale: 1 }, middle: { x: 0, y: 0 }, apart: 1 })

  const now = (): View => ({ x: x.get(), y: y.get(), scale: scale.get() })
  const put = (v: View) => {
    running.current.forEach((a) => a.stop())
    running.current = []
    x.set(v.x)
    y.set(v.y)
    scale.set(v.scale)
  }
  const glide = (v: View) => {
    running.current.forEach((a) => a.stop())
    running.current = [animate(x, v.x, settle), animate(y, v.y, settle), animate(scale, v.scale, settle)]
  }
  useMotionValueEvent(scale, 'change', setZoom)

  const showPhoto = useCallback((el: HTMLDivElement | null) => el?.replaceChildren(photo), [photo])

  // The circle follows the width of the frame, for example when the phone turns
  useLayoutEffect(() => {
    const el = frame.current!
    let before = 0
    const measure = () => {
      const next = el.clientWidth - EDGE * 2
      if (next === before) return
      const b = { width: photo.width, height: photo.height, circle: next }
      const v = now()
      put(before ? fit({ x: (v.x * next) / before, y: (v.y * next) / before, scale: (v.scale * next) / before }, b) : { x: 0, y: 0, scale: smallest(b) })
      setCircle(next)
      before = next
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo])

  const toMiddle = (p: { clientX: number; clientY: number }): Point => {
    const r = frame.current!.getBoundingClientRect()
    return { x: p.clientX - r.left - r.width / 2, y: p.clientY - r.top - r.height / 2 }
  }
  const measureFingers = () => {
    const [a, b] = [...fingers.current.values()]
    return b ? { middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, apart: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) } : { middle: a, apart: 1 }
  }
  // Starts again from what is on screen whenever a finger is added or lifted, so nothing jumps
  const grab = () => (from.current = { view: now(), ...measureFingers() })

  const down = (e: PointerEvent) => {
    if (busy || fingers.current.size === 2) return
    e.currentTarget.setPointerCapture(e.pointerId)
    fingers.current.set(e.pointerId, toMiddle(e))
    put(now())
    grab()
  }
  const move = (e: PointerEvent) => {
    if (!fingers.current.has(e.pointerId)) return
    fingers.current.set(e.pointerId, toMiddle(e))
    const { view, middle, apart } = from.current
    const f = measureFingers()
    const next = zoomAt(view, (view.scale * f.apart) / apart, middle.x, middle.y)
    put(resist({ ...next, x: next.x + f.middle.x - middle.x, y: next.y + f.middle.y - middle.y }, box))
  }
  const up = (e: PointerEvent) => {
    if (!fingers.current.delete(e.pointerId)) return
    if (fingers.current.size) grab()
    else glide(fit(now(), box))
  }

  // React listens to the wheel in a way that can't stop the sheet from scrolling, so this is added by hand
  useLayoutEffect(() => {
    const el = frame.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const p = toMiddle(e)
      const v = now()
      const b = { width: photo.width, height: photo.height, circle: el.clientWidth - EDGE * 2 }
      const aim = fit({ x: 0, y: 0, scale: v.scale * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)) }, b).scale
      put(fit(zoomAt(v, aim, p.x, p.y), b))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo])

  const key = (e: KeyboardEvent) => {
    const way = NUDGE[e.key]
    if (!way || busy) return
    e.preventDefault()
    const v = now()
    put(fit({ ...v, x: v.x + way[0] * 12, y: v.y + way[1] * 12 }, box))
  }

  const slide = (value: number) => put(fit(zoomAt(now(), fromSlider(value, box), 0, 0), box))

  return (
    <div className="crop">
      <div
        ref={frame}
        className="crop-frame"
        tabIndex={0}
        role="group"
        aria-label="Your photo. Move it with the arrow keys."
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
      >
        <motion.div ref={showPhoto} className="crop-photo" style={{ x, y, scale, width: photo.width, height: photo.height, marginLeft: -photo.width / 2, marginTop: -photo.height / 2 }} />
        <span className="crop-circle" style={{ inset: EDGE }} />
      </div>

      <div className="crop-size">
        <button type="button" className="round" aria-label="Smaller" disabled={busy} onClick={() => glide(fit(zoomAt(now(), fromSlider(size - 12, box), 0, 0), box))}>
          <Minus />
        </button>
        <input type="range" aria-label="Photo size" min="0" max="100" step="0.5" value={size} disabled={busy} style={{ '--at': `${size}%` } as React.CSSProperties} onChange={(e) => slide(Number(e.target.value))} />
        <button type="button" className="round" aria-label="Bigger" disabled={busy} onClick={() => glide(fit(zoomAt(now(), fromSlider(size + 12, box), 0, 0), box))}>
          <Plus />
        </button>
      </div>

      <p className="note">Drag to move it. Pinch or use the slider to resize it.</p>
      <p className="problem" role="alert">
        {problem}
      </p>
      <div className="crop-keys">
        <button type="button" className="key dark" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="key" disabled={busy} onClick={() => onSave(cutPhoto(photo, cutOut(fit(now(), box), box)))}>
          {busy ? 'Saving…' : 'Use photo'}
        </button>
      </div>
    </div>
  )
}
