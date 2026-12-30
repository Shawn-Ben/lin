import { useMemo } from 'react'
import { checkGoal } from '../lib/correct.ts'
import { daysBetween, type DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import { answersOf } from '../lib/progress.ts'
import { describeDay } from '../lib/repeat.ts'
import { dayOf, type Data } from '../lib/store.ts'
import { weightTrend } from '../lib/weight.ts'
import { TimeChart } from './TimeChart.tsx'

// Your weight over months, with a smooth line through the weigh-ins
export function WeightChart({ data, today }: { data: Data; today: DateKey }) {
  const all = useMemo(() => {
    const first = Object.keys(data.days).filter((d) => data.days[d].weight !== null && d <= today).sort()[0]
    return first ? weightTrend((d) => dayOf(data, d).weight, today, daysBetween(first, today) + 1) : []
  }, [data, today])
  const points = useMemo(() => all.map((p) => ({ day: p.day, value: p.kg, line: p.trend })), [all])
  const check = useMemo(() => checkGoal(data, today), [data, today])

  if (all.length === 0) return <p className="note">Your line starts with your first weigh-in.</p>
  const dream = answersOf(data)?.dreamKg ?? null

  return (
    <div className="time-chart">
      <TimeChart
        points={points}
        today={today}
        unit="kg"
        label="Weight from {from} to {to}. Every weigh-in is in the list below."
        none="No weigh-ins in this time"
        least={1}
        goal={dream === null ? null : { value: dream, name: 'Dream weight', near: 10 }}
      />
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
