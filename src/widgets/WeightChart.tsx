import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Segmented } from '../components/Segmented.tsx'
import { checkGoal } from '../lib/correct.ts'
import { addDays, fromKey, MONTHS, type DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import { answersOf } from '../lib/progress.ts'
import { describeDay } from '../lib/repeat.ts'
import { dayOf, type Data } from '../lib/store.ts'
import { weightTrend } from '../lib/weight.ts'
import './WeightChart.css'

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
const NEAR = 10 // kg. A dream weight further away would squash the line flat

const time = (day: DateKey) => fromKey(day).getTime()
const count = (a: DateKey, b: DateKey) => Math.round((time(b) - time(a)) / 86_400_000)

// Round steps that give 3 to 5 lines
function marks(low: number, high: number): number[] {
  const step = [0.5, 1, 2, 5, 10, 20, 50].find((s) => (high - low) / s <= 4.5)!
  const out = []
  for (let kg = Math.ceil(low / step) * step; kg <= high + 1e-9; kg += step) out.push(kg)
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

// Your weight over months. Touch the chart or use the arrow keys to read any weigh-in.
export function WeightChart({ data, today }: { data: Data; today: DateKey }) {
  const [range, setRange] = useState<Range>('3')
  const [at, setAt] = useState<number | null>(null)
  const [width, setWidth] = useState(320)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [])

  const all = useMemo(() => {
    const first = Object.keys(data.days).filter((d) => data.days[d].weight !== null && d <= today).sort()[0]
    return first ? weightTrend((d) => dayOf(data, d).weight, today, count(first, today) + 1) : []
  }, [data, today])
  const check = useMemo(() => checkGoal(data, today), [data, today])

  if (all.length === 0) return <p className="note">Your line starts with your first weigh-in.</p>
  const points = range === 'all' ? all : all.filter((p) => p.day > addDays(today, -Math.round(Number(range) * 30.44)))
  const dream = answersOf(data)?.dreamKg ?? null

  const from = points[0]?.day ?? today
  const days = Math.max(6, count(from, today))
  const kgs = points.flatMap((p) => [p.kg, p.trend])
  const near = dream !== null && kgs.length > 0 && Math.min(...kgs.map((k) => Math.abs(k - dream))) <= NEAR
  if (near) kgs.push(dream)
  const middle = (Math.min(...kgs) + Math.max(...kgs)) / 2
  const reach = Math.max(1, (Math.max(...kgs) - Math.min(...kgs)) / 2) * 1.12
  const [low, high] = [middle - reach, middle + reach]
  const x = (day: DateKey) => PAD.left + (count(from, day) / days) * (width - PAD.left - PAD.right)
  const y = (kg: number) => PAD.top + ((high - kg) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom)
  const line = points.map((p) => `${x(p.day).toFixed(1)} ${y(p.trend).toFixed(1)}`).join('L')

  const picked = at === null ? null : points[Math.min(at, points.length - 1)]
  const shown = picked ?? points.at(-1)
  const change = points.length > 1 ? Math.round((points.at(-1)!.trend - points[0].trend) * 10) / 10 : null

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
    <div className="weight-chart">
      <div className="weight-now" aria-live="polite">
        <p>
          {shown ? show(shown.kg) : '–'} <small>kg</small>
        </p>
        <span>{shown ? (picked || !change ? describeDay(shown.day, today) : `${change > 0 ? '+' : '−'}${show(Math.abs(change))} kg since ${describeDay(points[0].day, today)}`) : 'No weigh-ins in this time'}</span>
      </div>
      <div ref={box} className="weight-plot">
        {points.length > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            tabIndex={0}
            aria-label={`Weight from ${describeDay(points[0].day, today)} to ${describeDay(points.at(-1)!.day, today)}. Every weigh-in is in the list below.`}
            onPointerDown={nearest}
            onPointerMove={nearest}
            onPointerLeave={() => setAt(null)}
            onPointerUp={(e) => e.pointerType !== 'mouse' && setAt(null)}
            onKeyDown={onKeyDown}
            onBlur={() => setAt(null)}
          >
            {marks(low, high).map((kg) => (
              <g key={kg}>
                <path className="grid-line" d={`M${PAD.left} ${y(kg)}H${width - PAD.right + 4}`} />
                <text x={width - PAD.right + 10} y={y(kg) + 4}>
                  {show(kg)}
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
                <path className="dream-line" d={`M${PAD.left} ${y(dream)}H${width - PAD.right + 4}`} />
                <text className="dream-name" x={PAD.left} y={y(dream) + (y(dream) > HEIGHT / 2 ? -7 : 16)}>
                  Dream weight
                </text>
              </>
            )}
            {picked && <path className="cross" d={`M${x(picked.day)} ${PAD.top}V${HEIGHT - PAD.bottom}`} />}
            <path className="weight-line" d={`M${line}`} />
            {points.length <= 60 && points.map((p) => <circle key={p.day} className="weigh-dot" cx={x(p.day)} cy={y(p.kg)} r="3" />)}
            {shown && <circle className="weigh-now" cx={x(shown.day)} cy={y(shown.kg)} r="5.5" />}
          </svg>
        )}
      </div>
      <Segmented label="How far back" value={range} onChange={setRange} options={RANGES} />
      {check && 'need' in check && (
        <p className="note">
          {check.need === 'time'
            ? `Keep weighing in every Saturday. In ${check.days > 13 ? `${Math.ceil(check.days / 7)} weeks` : check.days === 1 ? '1 day' : `${check.days} days`} Lin checks if your calorie goal fits you.`
            : check.need === 'weigh'
              ? 'One or two more weigh-ins, and Lin can check if your calorie goal fits you.'
              : `Log your food on ${check.days} more ${check.days === 1 ? 'day' : 'days'}, and Lin can check if your calorie goal fits you.`}
        </p>
      )}
      <details className="tips">
        <summary>All weigh-ins</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Weight</th>
            </tr>
          </thead>
          <tbody>
            {all.toReversed().map((p) => (
              <tr key={p.day}>
                <td>{describeDay(p.day, today)}</td>
                <td>{show(p.kg)} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
