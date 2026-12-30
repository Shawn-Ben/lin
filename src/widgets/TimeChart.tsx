import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { Segmented } from '../components/Segmented.tsx'
import { addDays, daysBetween, MONTHS, type DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import { describeDay } from '../lib/repeat.ts'
import './TimeChart.css'

type Range = '1' | '3' | '6' | '12' | 'all'
const RANGES: { id: Range; label: string }[] = [
  { id: '1', label: '1 mo' },
  { id: '3', label: '3 mo' },
  { id: '6', label: '6 mo' },
  { id: '12', label: '1 yr' },
  { id: 'all', label: 'All' },
]
const HEIGHT = 190
const PAD = { top: 14, right: 40, bottom: 26, left: 8 }

// Round steps that give 3 to 5 lines
function marks(low: number, high: number, whole: boolean): number[] {
  const steps = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000]
  const step = steps.find((s) => (high - low) / s <= 4.5 && (!whole || s >= 1)) ?? 2000
  const out = []
  for (let v = Math.ceil(low / step) * step; v <= high + 1e-9; v += step) out.push(v)
  return out
}

function months(first: DateKey, last: DateKey, room: number): { day: DateKey; label: string }[] {
  const out: { day: DateKey; label: string }[] = []
  let [y, m] = first.split('-').map(Number)
  for (;;) {
    m++
    if (m > 12) [y, m] = [y + 1, 1]
    const day = `${y}-${String(m).padStart(2, '0')}-01`
    if (day > last) break
    out.push({ day, label: m === 1 ? String(y) : MONTHS[m - 1] })
  }
  const every = Math.ceil(out.length / Math.max(1, Math.floor(room / 52)))
  return out.filter((_, i) => i % every === 0)
}

export type Point = { day: DateKey; value: number; line: number } // `line` is what the line goes through, `value` is the dot
type Props = {
  points: Point[] // in order, at least one
  today: DateKey
  unit: string
  whole?: boolean // reps and seconds have no halves
  label: string // for screen readers: "Weight from Mon, 2 Nov to Today."
  none: string // when the chosen time has no points
  least: number // the chart always covers at least this much above and below the middle, so tiny changes stay tiny
  goal?: { value: number; name: string; near: number } | null // a dashed line, when it isn't too far away to show
  start?: Range
  more?: (point: Point) => ReactNode // extra words behind the number, like "× 8"
}

// One line over months. Touch it or use the arrow keys to read any day.
export function TimeChart({ points: all, today, unit, whole = false, label, none, least, goal, start = '3', more }: Props) {
  const [range, setRange] = useState<Range>(start)
  const [at, setAt] = useState<number | null>(null)
  const [width, setWidth] = useState(320)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [])

  const points = range === 'all' ? all : all.filter((p) => p.day > addDays(today, -Math.round(Number(range) * 30.44)))
  const from = points[0]?.day ?? today
  const days = Math.max(6, daysBetween(from, today))
  const values = points.flatMap((p) => [p.value, p.line])
  const near = goal && values.length > 0 && Math.min(...values.map((v) => Math.abs(v - goal.value))) <= goal.near ? goal : null
  if (near) values.push(near.value)
  const middle = (Math.min(...values) + Math.max(...values)) / 2
  const reach = Math.max(least, (Math.max(...values) - Math.min(...values)) / 2) * 1.12
  const [low, high] = [middle - reach, middle + reach]
  const x = (day: DateKey) => PAD.left + (daysBetween(from, day) / days) * (width - PAD.left - PAD.right)
  const y = (v: number) => PAD.top + ((high - v) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom)
  const line = points.map((p) => `${x(p.day).toFixed(1)} ${y(p.line).toFixed(1)}`).join('L')

  const picked = at === null ? null : points[Math.min(at, points.length - 1)]
  const shown = picked ?? points.at(-1)
  const change = points.length > 1 ? Math.round((points.at(-1)!.line - points[0].line) * 10) / 10 : null

  const nearest = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    setAt(points.reduce((best, p, i) => (Math.abs(x(p.day) - px) < Math.abs(x(points[best].day) - px) ? i : best), 0))
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    setAt(Math.min(points.length - 1, Math.max(0, (at ?? points.length - 1) + (at === null ? 0 : step))))
  }

  return (
    <>
      <div className="time-now" aria-live="polite">
        <p>
          {shown ? show(shown.value, 2) : '–'} <small>{unit}{shown && more?.(shown)}</small>
        </p>
        <span>{shown ? (picked || !change ? describeDay(shown.day, today) : `${change > 0 ? '+' : '−'}${show(Math.abs(change))} ${unit} since ${describeDay(points[0].day, today)}`) : none}</span>
      </div>
      <div ref={box} className="time-plot">
        {points.length > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            tabIndex={0}
            aria-label={label.replace('{from}', describeDay(points[0].day, today)).replace('{to}', describeDay(points.at(-1)!.day, today))}
            onPointerDown={nearest}
            onPointerMove={nearest}
            onPointerLeave={() => setAt(null)}
            onPointerUp={(e) => e.pointerType !== 'mouse' && setAt(null)}
            onKeyDown={onKeyDown}
            onBlur={() => setAt(null)}
          >
            {marks(Math.max(0, low), high, whole).map((v) => (
              <g key={v}>
                <path className="grid-line" d={`M${PAD.left} ${y(v)}H${width - PAD.right + 4}`} />
                <text x={width - PAD.right + 10} y={y(v) + 4}>
                  {show(v)}
                </text>
              </g>
            ))}
            {months(from, today, width).map(({ day, label }) => (
              <text key={day} x={Math.min(Math.max(x(day), PAD.left + 14), width - PAD.right - 8)} y={HEIGHT - 6} textAnchor="middle">
                {label}
              </text>
            ))}
            {near && (
              <>
                <path className="goal-line" d={`M${PAD.left} ${y(near.value)}H${width - PAD.right + 4}`} />
                <text className="goal-name" x={PAD.left} y={y(near.value) + (y(near.value) > HEIGHT / 2 ? -7 : 16)}>
                  {near.name}
                </text>
              </>
            )}
            {picked && <path className="cross" d={`M${x(picked.day)} ${PAD.top}V${HEIGHT - PAD.bottom}`} />}
            <path className="time-line" d={`M${line}`} />
            {points.length <= 60 && points.map((p) => <circle key={p.day} className="time-dot" cx={x(p.day)} cy={y(p.value)} r="3" />)}
            {shown && <circle className="time-here" cx={x(shown.day)} cy={y(shown.value)} r="5.5" />}
          </svg>
        )}
      </div>
      <Segmented label="How far back" value={range} onChange={setRange} options={RANGES} />
    </>
  )
}
