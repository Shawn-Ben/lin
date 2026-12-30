import { ChevronLeft, ChevronRight, Flame, Plus } from '../components/Icons.tsx'
import { PastGoals } from '../components/Goals.tsx'
import { canCopy } from '../food/recent.ts'
import { FoodList } from '../food/FoodList.tsx'
import type { FoodTask } from '../food/FoodSheet.tsx'
import { addDays, fromKey, MONTHS, weekOf, WEEKDAYS_SHORT, type DateKey } from '../lib/dates.ts'
import { exerciseOf } from '../lib/exercises.ts'
import { show } from '../lib/number.ts'
import { goTo, openDay } from '../lib/page.ts'
import { usesWeight } from '../lib/progress.ts'
import { describeDay } from '../lib/repeat.ts'
import { dayOf, exercisesOf, isClosed, type Data, type WidgetId } from '../lib/store.ts'
import { Card } from '../widgets/cards.tsx'
import { infoOf } from '../widgets/info.ts'
import { CardioRows, type CardioTask } from '../workout/Cardio.tsx'
import type { WorkoutTask } from '../workout/ExerciseSheet.tsx'
import { describeSets } from '../workout/words.ts'
import './pages.css'
import './Day.css'

type Props = { data: Data; day: DateKey; today: DateKey; onLog: (id: WidgetId) => void; onFood: (task: FoodTask) => void; onExercise: (task: WorkoutTask) => void; onCardio: (task: CardioTask) => void }

// An earlier day, to add what you forgot or fix what is wrong
export function Day({ data, day, today, onLog, onFood, onExercise, onCardio }: Props) {
  const log = dayOf(data, day)
  const done = exercisesOf(log)
  const cards = { data, today: day, editing: false, onOpen: onLog, onLog }
  return (
    <>
      <Week data={data} day={day} today={today} />
      <div className="page-cards two">
        <Card id="calories" size="small" {...cards} />
        <Card id="protein" size="small" {...cards} />
      </div>
      <section className="section" aria-labelledby="day-food">
        <h2 id="day-food">Food</h2>
        <FoodList key={day} past day={log} onOpen={(food) => onFood({ kind: 'edit', food })} />
        <button type="button" className="key dark block" onClick={() => onFood({ kind: 'new' })}>
          <Plus /> Add food
        </button>
        {canCopy(data, day) && (
          <div className="section-links">
            <button type="button" className="link" onClick={() => onFood({ kind: 'copy' })}>
              Copy food from the day before
            </button>
          </div>
        )}
      </section>
      <section className="section" aria-labelledby="day-workout">
        <h2 id="day-workout">Workout</h2>
        {done.length === 0 && !log.cardio?.length && <p className="empty">No exercises logged on this day.</p>}
        <ul className="rows">
          {done.map(({ exercise, sets }) => (
            <li key={exercise}>
              <button type="button" className="row" onClick={() => onExercise({ exercise })}>
                <span>
                  <b>{exerciseOf(exercise)?.name ?? exercise}</b>
                  <small>{describeSets(exercise, sets)}</small>
                </span>
                <strong>
                  {sets.length} {sets.length === 1 ? 'set' : 'sets'}
                </strong>
              </button>
            </li>
          ))}
        </ul>
        <CardioRows data={data} day={day} onOpen={onCardio} />
        <button type="button" className="key dark block" onClick={() => onExercise({ exercise: null })}>
          <Plus /> Add exercise
        </button>
        <button type="button" className="key dark block" onClick={() => onCardio({ id: null })}>
          <Plus /> Add a run, walk or ride
        </button>
      </section>
      <section className="section" aria-labelledby="day-rest">
        <h2 id="day-rest">Everything else</h2>
        <ul className="rows">
          {(['water', 'steps', 'workout', 'sleep'] as const).map((id) => {
            const { name, unit } = infoOf(id)
            return <Line key={id} name={name} about={log.closed.includes(id) ? 'Goal reached' : `Goal ${show(data.targets[id])} ${unit}`} value={log[id] ? `${show(log[id])} ${unit}` : null} onOpen={() => onLog(id)} />
          })}
          {usesWeight(data) && <Line name="Weight" about="Weigh-in" value={log.weight === null ? null : `${show(log.weight)} kg`} onOpen={() => onLog('weight')} />}
        </ul>
      </section>
      <PastGoals data={data} day={day} />
    </>
  )
}

function Line({ name, about, value, onOpen }: { name: string; about: string; value: string | null; onOpen: () => void }) {
  return (
    <li>
      <button type="button" className="row" onClick={onOpen}>
        <span>
          <b>{name}</b>
          <small>{about}</small>
        </span>
        <strong className={value ? undefined : 'none'}>{value ?? 'Add'}</strong>
      </button>
    </li>
  )
}

const short = (day: DateKey) => `${fromKey(day).getDate()} ${MONTHS[fromKey(day).getMonth()]}`

// The week around the open day. Tap another day to go there, or today to go back.
function Week({ data, day, today }: { data: Data; day: DateKey; today: DateKey }) {
  const week = weekOf(day)
  const later = addDays(day, 7)
  return (
    <section className="day-week" aria-label="Pick a day">
      <div className="day-week-top">
        <h2>
          {short(week[0])} to {short(week[6])}
        </h2>
        <button type="button" className="round" aria-label="Week before" onClick={() => openDay(addDays(day, -7))}>
          <ChevronLeft />
        </button>
        <button type="button" className="round" aria-label="Week after" disabled={week.includes(today)} onClick={() => openDay(later < today ? later : addDays(today, -1))}>
          <ChevronRight />
        </button>
      </div>
      <div className="streak-line week">
        {week.map((d, i) => {
          const lit = isClosed(data, d)
          return (
            <button
              key={d}
              type="button"
              className={`streak-day${lit ? ' lit' : ''}${d === day ? ' open' : ''}${d > today ? ' ahead' : ''}`}
              disabled={d > today}
              aria-current={d === day ? 'date' : undefined}
              aria-label={`${describeDay(d, today)}${d > today ? '' : lit ? ', goal done' : ', no goal done'}`}
              onClick={() => (d === today ? goTo('home') : openDay(d))}
            >
              <span className="flame">
                <Flame lit={lit} size={28} />
              </span>
              <b>{WEEKDAYS_SHORT[i]}</b>
            </button>
          )
        })}
      </div>
      <p>{isClosed(data, day) ? 'You reached a goal, so this day counts for your streak.' : 'No goal reached yet. Reach one and this day counts for your streak.'}</p>
    </section>
  )
}
