import { AnimatePresence, motion } from 'motion/react'
import { Plus } from '../components/Icons.tsx'
import { addDays, type DateKey } from '../lib/dates.ts'
import { settle } from '../lib/motion.ts'
import { openDay } from '../lib/page.ts'
import { usesWeight } from '../lib/progress.ts'
import { describeDay } from '../lib/repeat.ts'
import { dayOf, exercisesOf, type Data, type WidgetId } from '../lib/store.ts'
import { Card } from '../widgets/cards.tsx'
import type { WorkoutTask } from '../workout/ExerciseSheet.tsx'
import { LevelCard } from '../workout/LevelCard.tsx'
import { TrainToday } from '../workout/TrainToday.tsx'
import { WeekGoal } from '../workout/WeekGoal.tsx'
import { WeighInCard, type WeighTask } from '../workout/WeighIn.tsx'
import { describeSets, exerciseOf } from '../workout/words.ts'
import './pages.css'

type Props = { data: Data; today: DateKey; onLog: (id: WidgetId) => void; onExercise: (task: WorkoutTask) => void; onRanks: () => void; onWeigh: (task: WeighTask) => void }

export function Workout({ data, today, onLog, onExercise, onRanks, onWeigh }: Props) {
  const done = exercisesOf(dayOf(data, today))
  const recent = Object.keys(data.days)
    .filter((d) => d < today && exercisesOf(data.days[d]).length)
    .sort()
    .slice(-6)
    .reverse()
  const cards = { data, today, editing: false, onOpen: onLog, onLog }

  return (
    <>
      <WeighInCard data={data} today={today} onWeigh={() => onWeigh('log')} />
      <LevelCard data={data} today={today} onRanks={onRanks} onCompare={() => onWeigh('compare')} onWeigh={usesWeight(data) ? () => onWeigh('log') : null}>
        <TrainToday data={data} today={today} onExercise={onExercise} />
        <section className="section" aria-labelledby="today-title">
          <h2 id="today-title">Today</h2>
          {done.length === 0 && <p className="empty">No exercises yet. Add the first one and it stays here while you train.</p>}
          <ul className="rows">
            <AnimatePresence initial={false}>
              {done.map(({ exercise, sets }) => (
                <motion.li key={exercise} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={settle}>
                  <button type="button" className="row" onClick={() => onExercise({ exercise })}>
                    <span>
                      <b>{exerciseOf(exercise)?.name ?? exercise}</b>
                      <small>{describeSets(exercise, sets)}</small>
                    </span>
                    <strong>
                      {sets.length} {sets.length === 1 ? 'set' : 'sets'}
                    </strong>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <button type="button" className={`key block${done.length ? ' dark' : ''}`} onClick={() => onExercise({ exercise: null })}>
            <Plus /> Add exercise
          </button>
          <button type="button" className="link forgot" onClick={() => openDay(addDays(today, -1))}>
            Forgot a workout yesterday?
          </button>
        </section>
      </LevelCard>

      <WeekGoal data={data} today={today} />

      <div className="page-cards">
        <Card id="muscles" size="large" {...cards} />
        <Card id="workout" size="wide" {...cards} />
        <Card id="steps" size="wide" {...cards} />
        {usesWeight(data) && <Card id="weight" size="wide" {...cards} />}
      </div>

      {recent.length > 0 && (
        <section className="section" aria-labelledby="recent-title">
          <h2 id="recent-title">Recent workouts</h2>
          <ul className="rows plain">
            {recent.map((day) => {
              const list = exercisesOf(data.days[day])
              return (
                <li key={day}>
                  <details>
                    <summary className="row">
                      <span>
                        <b>{describeDay(day, today)}</b>
                        <small>{list.map((e) => exerciseOf(e.exercise)?.name ?? e.exercise).join(', ')}</small>
                      </span>
                      <strong>{list.reduce((n, e) => n + e.sets.length, 0)} sets</strong>
                    </summary>
                    <ul>
                      {list.map((e) => (
                        <li key={e.exercise}>
                          {exerciseOf(e.exercise)?.name ?? e.exercise}
                          <small>{describeSets(e.exercise, e.sets)}</small>
                        </li>
                      ))}
                    </ul>
                    <button type="button" className="link forgot" onClick={() => openDay(day)}>
                      Fix this day
                    </button>
                  </details>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </>
  )
}
