import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { MUSCLES, singleOf, SINGLES, type Muscle } from '../engine/exercises.ts'
import type { Figure } from '../lib/progress.ts'
import { useLook } from '../looks/look.ts'
import { useLight } from '../lib/theme.ts'
import { Mover } from './mover.ts'
import { loadModel } from './view.ts'
import './body.css'

type Props = {
  figure: Figure
  heat: number[] // how brightly each muscle glows
  grow: number[] // how much it stands out
  back?: boolean
  focus?: Muscle | null
  single?: string | null // the single muscle inside `focus`
  onPick?: (muscle: Muscle | null, single: string | null) => void
  onTurn?: (back: boolean) => void // after spinning it by hand
  label: string
}

export function BodyFigure(props: Props) {
  // A new canvas for each body, because a canvas can't be handed to a second one
  return <Canvas key={props.figure.sex} {...props} />
}

function Canvas({ figure: { sex, shape, tall }, heat, grow, back = false, focus = null, single = null, onPick, onTurn, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'none'>('loading')
  const [mover] = useState(() => new Mover({ shape, tall, heat, grow, back, chosen: [-1, -1], light: false, color: 'default' }))
  const lightPage = useLight()
  const { color } = useLook()

  useEffect(() => {
    let gone = false
    const el = canvas.current!
    loadModel(sex)
      .then((model) => {
        if (gone) return
        mover.open(el, model)
        setState('ready')
      })
      .catch(() => !gone && setState('none'))
    const watch = new ResizeObserver(mover.run)
    watch.observe(el)
    document.addEventListener('visibilitychange', mover.run) // iPhones can come back from the background with an empty picture
    return () => {
      gone = true
      watch.disconnect()
      document.removeEventListener('visibilitychange', mover.run)
      mover.close()
    }
  }, [sex, mover])

  useEffect(() => {
    const light = lightPage && getComputedStyle(canvas.current!).colorScheme === 'light' // the celebration stays dark
    mover.aim({ shape, tall, heat, grow, back, light, color, chosen: focus ? [MUSCLES.indexOf(focus), single ? singleOf(focus, single) : -1] : [-1, -1] })
  }, [shape, tall, heat, grow, back, focus, single, lightPage, color, mover])

  const done = (e: PointerEvent<HTMLCanvasElement>) => {
    const turned = mover.letGo(e.clientX, e.timeStamp, e.currentTarget.clientWidth)
    if (turned) return onTurn?.(turned.back)
    if (e.type !== 'pointerup' || !onPick) return
    const [group, one] = mover.pick(e.clientX, e.clientY) ?? [-1, -1]
    // The lower back lies under a sheet of tendon, which has no group of its own
    const muscle = MUSCLES[group] ?? SINGLES[one]?.muscle ?? null
    const part = SINGLES[one]?.part ?? null
    if (muscle === focus && part === single) onPick(null, null)
    else onPick(muscle, part)
  }
  const fingers = onTurn && {
    onPointerDown: (e: PointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      mover.grab(e.clientX, e.timeStamp)
    },
    onPointerMove: (e: PointerEvent<HTMLCanvasElement>) => mover.pull(e.clientX, e.timeStamp, e.currentTarget.clientWidth),
    onPointerUp: done,
    onPointerCancel: done,
  }

  return (
    <div className="figure-stage">
      <canvas ref={canvas} role="img" aria-label={label} className={state === 'ready' ? 'on' : undefined} {...fingers} />
      {state === 'none' && <p className="figure-none">The 3D body can’t be shown here. Your levels still count.</p>}
    </div>
  )
}
