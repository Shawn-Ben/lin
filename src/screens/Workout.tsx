import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Plus } from '../components/Icons.tsx'
import { AtStake } from '../components/Stake.tsx'
import { CARDIO, describe, hours } from '../lib/cardio.ts'
import { addDays, type DateKey } from '../lib/dates.ts'
import { exerciseOf } from '../lib/exercises.ts'
import { settle } from '../lib/motion.ts'
import { openDay } from '../lib/page.ts'
import { usesWeight } from '../lib/progress.ts'
import { describeDay } from '../lib/repeat.ts'
import { turnOf } from '../lib/split.ts'
import { dayOf, exercisesOf, type Data, type WidgetId } from '../lib/store.ts'
import { cardPiece, otherCards, type Piece } from '../widgets/piece.tsx'
import { Pieces } from '../widgets/Pieces.tsx'
import { list } from '../widgets/places.ts'
import { CardioSection, type CardioTask } from '../workout/Cardio.tsx'
import type { WorkoutTask } from '../workout/ExerciseSheet.tsx'
import { PlanSheet, type PlanTask } from '../workout/PlanSheet.tsx'
import { PlanToday } from '../workout/PlanToday.tsx'
import { ProgressList } from '../workout/Progress.tsx'
import { TrainMuscle } from '../workout/TrainMuscle.tsx'
import { TrainToday } from '../workout/TrainToday.tsx'
import { RoutineList, RoutineSheet, type RoutineTask } from '../workout/Routines.tsx'
import { MOST_ROUTINES, sameExercises } from '../workout/routines.ts'
import { useLevels } from '../workout/useLevels.tsx'
import { WeekGoal } from '../workout/WeekGoal.tsx'
import { WeighInCard, type WeighTask } from '../workout/WeighIn.tsx'
import { describeSets } from '../workout/words.ts'
import './pages.css'

type Props = { data: Data; today: DateKey; editing: boolean; onEdit: (on: boolean) => void; onLog: (id: WidgetId) => void; onExercise: (task: WorkoutTask) => void; onRanks: () => void; onWeigh: (task: WeighTask) => void; onProgress: (exercise: string) => void; onCardio: (task: CardioTask) => void; onRecap: (() => void) | null }

export function Workout({ data, today, editing, onEdit, onLog, onExercise, onRanks, onWeigh, onProgress, onCardio, onRecap }: Props) {
  const [routine, setRoutine] = useState<RoutineTask | null>(null)
  const [plan, setPlan] = useState<PlanTask | null>(null)
  const turn = useMemo(() => turnOf(data, today), [data, today])
  const done = exercisesOf(dayOf(data, today))
  const recent = Object.keys(data.days)
    .filter((d) => d < today && (exercisesOf(data.days[d]).length || data.days[d].cardio?.length))
    .sort()
    .slice(-6)
    .reverse()
  const weight = usesWeight(data)
  const cards = { data, today, onLog }
  const levels = useLevels({ data, today, onRanks, onCompare: () => onWeigh('compare'), onWeigh: weight ? () => onWeigh('log') : null })

  const now = done.map((e) => e.exercise)
  const unsaved = now.length > 1 && data.routines.length < MOST_ROUTINES && ![...data.routines, ...(data.split?.workouts ?? [])].some((r) => sameExercises(r.exercises, now))
  const todayList = (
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
      {unsaved && (
        <button type="button" className="key dark block" onClick={() => setRoutine({ routine: null, exercises: now })}>
          Save as a workout
        </button>
      )}
      <button type="button" className="link forgot" onClick={() => openDay(addDays(today, -1))}>
        Forgot a workout yesterday?
      </button>
    </section>
  )
  const recentList = (
    <section className="section" aria-labelledby="recent-title">
      <h2 id="recent-title">Recent workouts</h2>
      <ul className="rows plain">
        {recent.map((day) => {
          const list = exercisesOf(data.days[day])
          const cardio = data.days[day].cardio ?? []
          const count = list.reduce((n, e) => n + e.sets.length, 0)
          return (
            <li key={day}>
              <details>
                <summary className="row">
                  <span>
                    <b>{describeDay(day, today)}</b>
                    <small>{[...list.map((e) => exerciseOf(e.exercise)?.name ?? e.exercise), ...cardio.map((c) => CARDIO[c.kind].name)].join(', ')}</small>
                  </span>
                  <strong>{count ? `${count} ${count === 1 ? 'set' : 'sets'}` : hours(cardio.reduce((n, c) => n + c.seconds, 0))}</strong>
                </summary>
                <ul>
                  {list.map((e) => (
                    <li key={e.exercise}>
                      {exerciseOf(e.exercise)?.name ?? e.exercise}
                      <small>{describeSets(e.exercise, e.sets)}</small>
                    </li>
                  ))}
                  {cardio.map((c) => (
                    <li key={c.id}>
                      {CARDIO[c.kind].name}
                      <small>{describe(c)}</small>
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
  )
  const pieces: Piece[] = [
    { ...list('level'), body: levels.card },
    {
      ...list('train'),
      body: levels.picked ? (
        <TrainMuscle data={data} today={today} {...levels.picked} back={turn ? 'Your plan' : 'Show all'} onBack={levels.letGo} onExercise={onExercise} />
      ) : turn ? (
        <PlanToday data={data} today={today} turn={turn} onExercise={onExercise} onCardio={onCardio} onPlan={() => setPlan('yours')} />
      ) : (
        <TrainToday data={data} today={today} onExercise={onExercise} onCardio={onCardio} onPlan={() => setPlan('choose')} />
      ),
    },
    { ...list('today'), body: todayList },
    { ...list('routines'), body: <RoutineList data={data} today={today} onExercise={onExercise} onTask={setRoutine} /> },
    { ...list('muscle-levels'), body: levels.muscles },
    { ...list('cardio'), body: <CardioSection data={data} today={today} onOpen={onCardio} /> },
    { ...list('week'), body: <WeekGoal data={data} today={today} onRecap={onRecap} /> },
    { ...list('progress'), body: <ProgressList data={data} today={today} onOpen={onProgress} /> },
    cardPiece('muscles', cards, 'large'),
    cardPiece('workout', cards, 'wide'),
    cardPiece('steps', cards, 'wide'),
    ...(weight ? [cardPiece('weight', cards, 'wide')] : []),
    { ...list('recent'), body: recent.length ? recentList : null },
  ]

  return (
    <>
      {!editing && <AtStake data={data} today={today} />}
      {!editing && <WeighInCard data={data} today={today} onWeigh={() => onWeigh('log')} />}
      <Pieces page="workout" pieces={[...pieces, ...otherCards(pieces, cards, weight ? [] : ['weight'])]} data={data} editing={editing} onEdit={onEdit} />
      <RoutineSheet task={routine} data={data} onClose={() => setRoutine(null)} />
      <PlanSheet task={plan} data={data} today={today} onClose={() => setPlan(null)} />
    </>
  )
}
