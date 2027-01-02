import { Check } from '../components/Icons.tsx'
import { Stepper } from '../components/Stepper.tsx'
import { WEEKDAYS, WEEKDAYS_SHORT, weekOf, type DateKey } from '../lib/dates.ts'
import { trainedDays, weekStreaks } from '../lib/progress.ts'
import { setTrainDays, type Data } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import './levels.css'

const weeks = (n: number) => `${n} ${n === 1 ? 'week' : 'weeks'}`

export function WeekGoal({ data, today, onRecap }: { data: Data; today: DateKey; onRecap: (() => void) | null }) {
  const done = trainedDays(data, today)
  const left = data.trainDays - done.length
  const { now, best } = weekStreaks(data, today)
  return (
    <section className="section" aria-labelledby="week-title">
      <h2 id="week-title">This week</h2>
      <div className="week-goal">
        <p className="week-count">
          <b>
            {done.length} of {data.trainDays}
          </b>{' '}
          {left <= 0 ? 'Goal reached. Anything more is a bonus.' : left === 1 ? 'One more workout to go.' : `${left} more workouts to go.`}
        </p>
        <ul className="week-days">
          {weekOf(today).map((d, i) => {
            const on = done.includes(d)
            return (
              <li key={d} className={`${on ? 'on' : ''}${d === today ? ' today' : ''}`}>
                <i aria-hidden="true">{on && <Check />}</i>
                <span aria-hidden="true">{WEEKDAYS_SHORT[i]}</span>
                <span className="sr-only">
                  {WEEKDAYS[i]}: {on ? 'trained' : 'no workout'}
                </span>
              </li>
            )
          })}
        </ul>
        <dl className="week-runs">
          <div>
            <dt>Goal reached in a row</dt>
            <dd>{weeks(now)}</dd>
          </div>
          <div>
            <dt>Your longest run</dt>
            <dd>{weeks(best)}</dd>
          </div>
        </dl>
        <Stepper label="Workouts a week" value={data.trainDays} min={1} max={7} step={1} unit="" onChange={(n) => undoable(`${n} ${n === 1 ? 'workout' : 'workouts'} a week`, () => setTrainDays(n), { steps: 'trainDays' })} />
        {onRecap && (
          <button type="button" className="link week-back" onClick={onRecap}>
            Look back on your weeks
          </button>
        )}
      </div>
    </section>
  )
}
