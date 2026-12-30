import { memo, type CSSProperties, type ReactNode } from 'react'
import { Count } from '../components/Count.tsx'
import { Dots } from '../components/Dots.tsx'
import { Plus } from '../components/Icons.tsx'
import { Ticks } from '../components/Ticks.tsx'
import { MUSCLES } from '../engine/exercises.ts'
import { energyShares, NUTRIENT, total } from '../engine/food.ts'
import { weeklySets } from '../engine/volume.ts'
import { addDays, fromKey, MONTHS, weekday, WEEKDAYS, WEEKDAYS_SHORT, type DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import type { Size } from '../lib/arrange.ts'
import { dayOf, setData, setsThisWeek, type Data, type WidgetId } from '../lib/store.ts'
import { goalOn } from '../lib/treats.ts'
import { weightTrend } from '../lib/weight.ts'
import { infoOf } from './info.ts'
import { logWater } from './water.ts'
import './cards.css'

type Props = { id: WidgetId; size: Size; data: Data; today: DateKey; editing: boolean; onOpen: (id: WidgetId) => void; onLog: (id: WidgetId) => void }

const text = (n: number) => show(n)

export const Card = memo(function Card(props: Props) {
  const { id, size, data, today, editing, onOpen, onLog } = props
  const info = infoOf(id)
  const day = dayOf(data, today)
  const goal = info.target && (info.target === 'kcal' ? goalOn(data, today) : data.targets[info.target])
  const share = goal ? day[info.target!] / goal : 0

  let heat = Math.min(1, share)
  let summary = info.target ? `${text(day[info.target])} of ${text(goal!)} ${info.unit}` : ''
  let body: ReactNode
  if (id === 'calories') body = <Calories {...props} share={share} />
  else if (id === 'nutrition') {
    const sum = total(day.foods.map((f) => f.nutrition))
    heat = Math.min(1, day.kcal / goalOn(data, today))
    summary = MACROS.map((k) => `${NUTRIENT[k].name.toLowerCase()} ${text(sum[k] ?? 0)} g`).join(', ')
    body = <Macros sum={sum} size={size} />
  } else if (id === 'weight') {
    const points = weightTrend((d) => dayOf(data, d).weight, today)
    const last = points[points.length - 1]
    summary = last ? `${last.kg} kg` : 'No weigh-ins yet'
    body = <Weight points={points} size={size} />
  } else if (id === 'muscles') {
    const sets = weeklySets(setsThisWeek(data, today))
    heat = MUSCLES.reduce((sum, m) => sum + Math.min(1, sets[m] / 10), 0) / MUSCLES.length
    const grown = MUSCLES.filter((m) => sets[m] >= 10).length
    summary = `${grown} of ${MUSCLES.length} muscles at 10 sets or more this week`
    body = <Muscles sets={sets} grown={grown} size={size} />
  } else if (id === 'sleep' && size === 'wide') body = <Nights data={data} today={today} />
  else body = <Meter {...props} share={share} />

  // The glow warms up quickly at first, so the first glass of water already shows
  const glow = heat ** 0.6
  return (
    <article className={`card ${id} ${size}`} style={{ '--heat': glow } as CSSProperties}>
      <button type="button" className="card-open" aria-label={`${info.name}: ${summary}`} disabled={editing} onClick={() => onOpen(id)} />
      <div className="card-in">
        <div className="card-top">
          <h3>{id === 'calories' && size === 'small' ? 'Calories' : info.name}</h3>
          {id === 'calories' && size === 'large' && !editing && <span className="date">{shortDate(today)}</span>}
          {!editing && (
            <button type="button" className="round" aria-label={id === 'water' ? `Add a ${data.glass} ml glass of water` : id === 'muscles' ? 'Log an exercise' : id === 'nutrition' ? 'Add food' : `Log ${info.name.toLowerCase()}`} onClick={() => (id === 'water' ? logWater(data.glass) : onLog(id))}>
              <Plus />
            </button>
          )}
        </div>
        {body}
      </div>
    </article>
  )
})

const shortDate = (day: DateKey) => `${WEEKDAYS[weekday(day)].slice(0, 3)}, ${fromKey(day).getDate()} ${MONTHS[fromKey(day).getMonth()]}`

function Meter({ id, size, data, today, share }: Props & { share: number }) {
  const info = infoOf(id)
  const now = dayOf(data, today)[info.target!]
  const target = data.targets[info.target!]
  const number = (
    <p className="figure">
      <Count value={now} digits={now % 1 ? 1 : 0} />
      <small>{info.unit}</small>
    </p>
  )
  if (size === 'small')
    return (
      <>
        {number}
        <p className="sub">{share >= 1 ? 'Goal reached' : `of ${text(target)}`}</p>
        <Ticks value={share} count={16} />
      </>
    )
  return (
    <>
      <div className="pair">
        {number}
        <p className="sub">{share >= 1 ? 'Goal reached' : `${text(target - now)} to go`}</p>
      </div>
      <Ticks value={share} count={40} />
    </>
  )
}

function Calories({ size, data, today, editing, share }: Props & { share: number }) {
  const { kcal } = dayOf(data, today)
  const goal = goalOn(data, today)
  const left = goal - kcal
  const percent = data.caloriesAs === 'percent'
  const rest = <p className="sub">{left >= 0 ? 'Left today' : 'Over today'}</p>
  if (size === 'small')
    return (
      <>
        <p className="figure">
          <Count value={kcal} />
          <small>kcal</small>
        </p>
        <p className="sub">of {text(goal)}</p>
        <Ticks value={share} count={16} />
      </>
    )
  const big = (
    <button
      type="button"
      className="big-dots"
      disabled={editing}
      aria-label={percent ? `${(share * 100).toFixed(share < 1 ? 1 : 0)} percent of today's calories. Show kcal instead` : `${kcal} kcal eaten. Show percent instead`}
      onClick={() => setData((d) => ({ ...d, caloriesAs: percent ? 'kcal' : 'percent' }))}
    >
      <Dots text={percent ? (share * 100).toFixed(share < 1 ? 1 : 0) : String(kcal)} />
      <span aria-hidden="true">{percent ? '%' : 'kcal'}</span>
    </button>
  )
  if (size === 'wide')
    return (
      <>
        <div className="pair">
          {big}
          <div>
            <p className="figure">
              <Count value={Math.abs(left)} />
              <small>kcal</small>
            </p>
            {rest}
          </div>
        </div>
        <Ticks value={share} count={40} />
      </>
    )
  return (
    <>
      {big}
      <div className="pair">
        <div>
          <p className="figure">
            <Count value={kcal} />
            <small>kcal</small>
          </p>
          <p className="sub">Eaten</p>
        </div>
        <div>
          <p className="figure">
            <Count value={Math.abs(left)} />
            <small>kcal</small>
          </p>
          {rest}
        </div>
      </div>
      <Ticks value={share} count={42} />
    </>
  )
}

const MACROS = ['protein', 'carbs', 'fat'] as const

// The bar shows how much of today's energy came from each one
function Macros({ sum, size }: { sum: ReturnType<typeof total>; size: Size }) {
  const shares = energyShares(sum)
  return (
    <div className="macros">
      <dl>
        {MACROS.map((k) => (
          <div key={k} className={k}>
            <dt>{NUTRIENT[k].name}</dt>
            <dd className={size === 'wide' ? 'figure' : undefined}>
              <Count value={Math.round(sum[k] ?? 0)} />
              <small>g</small>
            </dd>
          </div>
        ))}
      </dl>
      <div className="split" aria-hidden="true">
        {MACROS.map((k) => (
          <i key={k} className={k} style={{ flexGrow: shares[k] }} />
        ))}
      </div>
    </div>
  )
}

function Muscles({ sets, grown, size }: { sets: ReturnType<typeof weeklySets>; grown: number; size: Size }) {
  if (size === 'small')
    return (
      <>
        <p className="figure">
          <Count value={grown} />
          <small>of {MUSCLES.length} muscles</small>
        </p>
        <p className="sub">at 10+ sets</p>
        <Ticks value={grown / MUSCLES.length} count={MUSCLES.length} each />
      </>
    )
  return (
    <ul className="muscle-list">
      {MUSCLES.map((m) => (
        <li key={m}>
          <span>{m[0].toUpperCase() + m.slice(1)}</span>
          <b>{text(sets[m])}</b>
          {/* One tick is one set */}
          <Ticks value={sets[m] / 10} count={10} each />
        </li>
      ))}
    </ul>
  )
}

function Nights({ data, today }: { data: Data; today: DateKey }) {
  const now = dayOf(data, today).sleep
  const nights = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  return (
    <div className="pair">
      <div>
        <p className="figure">
          <Count value={now} digits={now % 1 ? 1 : 0} />
          <small>h</small>
        </p>
        <p className="sub">Goal {text(data.targets.sleep)} h</p>
      </div>
      <div className="nights" aria-hidden="true">
        {nights.map((d) => (
          <span key={d} className={d === today ? 'now' : undefined}>
            <i style={{ '--h': Math.min(1, dayOf(data, d).sleep / 10) } as CSSProperties} />
            {WEEKDAYS_SHORT[weekday(d)]}
          </span>
        ))}
      </div>
    </div>
  )
}

function Weight({ points, size }: { points: ReturnType<typeof weightTrend>; size: Size }) {
  if (points.length === 0) return <p className="sub" style={{ margin: 'auto 0', whiteSpace: 'normal' }}>Add your weight to start the line.</p>
  const last = points[points.length - 1]
  const change = last.trend - points[0].trend
  const days = Math.round((fromKey(last.day).getTime() - fromKey(points[0].day).getTime()) / 86_400_000)
  const figure = (
    <p className="figure">
      <Count value={last.kg} digits={1} />
      <small>kg</small>
    </p>
  )
  const about = days < 7 ? 'Trend after 7 days' : `${change < 0 ? '−' : '+'}${Math.abs(change).toFixed(1)} kg in ${days} days`
  if (size === 'small')
    return (
      <>
        {figure}
        <p className="sub">{about}</p>
      </>
    )

  const all = points.flatMap((p) => [p.kg, p.trend])
  const low = Math.min(...all)
  const span = Math.max(1, Math.max(...all) - low)
  const x = (p: (typeof points)[number]) => (days ? ((fromKey(p.day).getTime() - fromKey(points[0].day).getTime()) / 86_400_000 / days) * 300 : 300)
  const y = (kg: number) => 46 - ((kg - low) / span) * 42
  return (
    <>
      <svg className="trend" viewBox="0 0 300 50" preserveAspectRatio="none" aria-hidden="true">
        {points.map((p) => (
          <path key={p.day} className="dot" d={`M${x(p)} ${y(p.kg)}h0`} />
        ))}
        <path d={`M${points.map((p) => `${x(p).toFixed(1)} ${y(p.trend).toFixed(1)}`).join('L')}`} />
        <path className="last" d={`M${x(last)} ${y(last.trend)}h0`} />
      </svg>
      <div className="pair">
        {figure}
        <p className="sub">{about}</p>
      </div>
    </>
  )
}
