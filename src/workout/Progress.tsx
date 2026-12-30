import { useMemo, useState } from 'react'
import { ChevronRight } from '../components/Icons.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { addDays, type DateKey } from '../lib/dates.ts'
import { exerciseOf } from '../lib/exercises.ts'
import { bestsOf, histories, historyOf, type History, type Measure, type Session } from '../lib/history.ts'
import { show } from '../lib/number.ts'
import { describeDay } from '../lib/repeat.ts'
import type { Data } from '../lib/store.ts'
import { TimeChart } from '../widgets/TimeChart.tsx'
import { amountOf, describeSets } from './words.ts'
import './Progress.css'

type Props = { data: Data; today: DateKey }
const UNIT: Record<Measure, string> = { kg: 'kg', reps: 'reps', seconds: 'seconds' }
const LEAST: Record<Measure, number> = { kg: 5, reps: 3, seconds: 10 }
const best = (exercise: string, { top }: Session) => amountOf(exercise, { kg: top.kg, reps: top.reps! })

// Every exercise you logged, with a small line of where it is going
export function ProgressList({ data, today, onOpen }: Props & { onOpen: (exercise: string) => void }) {
  const [all, setAll] = useState(false)
  const list = useMemo(() => histories(data, today), [data, today])
  if (!list.length) return null
  const shown = all ? list : list.slice(0, 4)
  return (
    <section className="section" aria-labelledby="progress-title">
      <h2 id="progress-title">Your progress</h2>
      <ul className="rows">
        {shown.map((h) => (
          <li key={h.exercise}>
            <button type="button" className="row" onClick={() => onOpen(h.exercise)}>
              <span>
                <b>{exerciseOf(h.exercise)!.name}</b>
                <small>Best: {best(h.exercise, bestsOf(h).top)}</small>
              </span>
              <Spark history={h} />
              <ChevronRight />
            </button>
          </li>
        ))}
      </ul>
      {list.length > 4 && (
        <button type="button" className="link forgot" onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : `Show all ${list.length}`}
        </button>
      )}
    </section>
  )
}

const [W, H, EDGE] = [68, 30, 4]
function Spark({ history: { sessions } }: { history: History }) {
  const last = sessions.slice(-12).map((s) => s.best)
  const [low, high] = [Math.min(...last), Math.max(...last)]
  const x = (i: number) => (last.length === 1 ? W - EDGE : EDGE + (i / (last.length - 1)) * (W - EDGE * 2))
  const y = (v: number) => (high === low ? H / 2 : EDGE + ((high - v) / (high - low)) * (H - EDGE * 2))
  return (
    <svg className="mini-line" width={W} height={H} aria-hidden="true">
      <path d={`M${last.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}`} />
      <circle cx={x(last.length - 1)} cy={y(last.at(-1)!)} r="3.5" />
    </svg>
  )
}

export function ProgressSheet({ exercise, data, today, onClose }: Props & { exercise: string | null; onClose: () => void }) {
  const [shown, setShown] = useState(exercise) // keeps its content while it slides away
  if (exercise && exercise !== shown) setShown(exercise)
  return (
    <Sheet open={exercise !== null} title={(shown && exerciseOf(shown)?.name) || 'Progress'} onClose={onClose}>
      {shown && <ExerciseProgress exercise={shown} data={data} today={today} />}
    </Sheet>
  )
}

export function ExerciseProgress({ exercise, data, today }: Props & { exercise: string }) {
  const history = useMemo(() => historyOf(data, exercise, today), [data, exercise, today])
  const points = useMemo(() => history?.sessions.map((s) => ({ day: s.day, value: s.best, line: s.best, reps: s.top.reps! })) ?? [], [history])
  if (!history) return <p className="note">Your line starts with the first set you save.</p>
  const { measure, sessions } = history
  const { top, total, max } = bestsOf(history)
  const unit = UNIT[measure]
  const on = (day: DateKey) => describeDay(day, today)
  return (
    <div className="time-chart">
      <TimeChart
        points={points}
        today={today}
        unit={unit}
        whole={measure !== 'kg'}
        label={`${measure === 'kg' ? 'Heaviest set' : measure === 'reps' ? 'Most reps in a set' : 'Longest hold'} from {from} to {to}. Every workout is in the list below.`}
        none="No workouts in this time"
        least={LEAST[measure]}
        start={sessions.at(-1)!.day > addDays(today, -91) ? '3' : 'all'}
        more={measure === 'kg' ? (p) => ` × ${points.find((s) => s.day === p.day)!.reps}` : undefined}
      />
      <h3>Personal bests</h3>
      <dl className="bests">
        <div>
          <dt>
            {measure === 'kg' ? 'Heaviest set' : measure === 'reps' ? 'Most reps in a set' : 'Longest hold'}
            <small>{on(top.day)}</small>
          </dt>
          <dd>{best(exercise, top)}</dd>
        </div>
        <div>
          <dt>
            {measure === 'kg' ? 'Most lifted in one workout' : 'Most in one workout'}
            <small>{on(total.day)}</small>
          </dt>
          <dd>
            {show(total.amount, 0)} {unit}
          </dd>
        </div>
        {max && (
          <div>
            <dt>
              Heaviest single lift, estimated
              <small>{on(max.day)}</small>
            </dt>
            <dd>{show(max.kg, 0)} kg</dd>
          </div>
        )}
      </dl>
      {max && <p className="note">The estimate comes from your hard sets of 10 reps or fewer. It’s a guess, so don’t test it without a spotter.</p>}
      <details className="tips">
        <summary>All workouts</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Sets</th>
            </tr>
          </thead>
          <tbody>
            {sessions.toReversed().map((s) => (
              <tr key={s.day}>
                <td>{on(s.day)}</td>
                <td>{describeSets(exercise, s.sets)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
