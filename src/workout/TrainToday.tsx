import { AnimatePresence, motion } from 'motion/react'
import { useMemo } from 'react'
import { Segmented } from '../components/Segmented.tsx'
import { gains } from '../engine/aims.ts'
import { BODYWEIGHT } from '../engine/training.ts'
import { CARDIO } from '../lib/cardio.ts'
import type { DateKey } from '../lib/dates.ts'
import { isTimed, ownExercise } from '../lib/exercises.ts'
import { settle } from '../lib/motion.ts'
import { cardioToday } from '../lib/move.ts'
import { ruleOf } from '../lib/newPlan.ts'
import { answersOf } from '../lib/progress.ts'
import { setData, type Data, type Gear } from '../lib/store.ts'
import { suggest, type Pick } from '../lib/suggest.ts'
import { undoable } from '../lib/undo.ts'
import type { CardioTask } from './Cardio.tsx'
import type { WorkoutTask } from './ExerciseSheet.tsx'
import { WHY_TRAIN } from './planWords.ts'
import { amountOf, describeNext, fullPart, list } from './words.ts'

const HOW = { walk: 'Fast enough to breathe harder, but you can still talk', run: 'An easy pace. Running counts double', ride: 'A steady pace' }

export function TrainToday({ data, today, onExercise, onCardio }: { data: Data; today: DateKey; onExercise: (task: WorkoutTask) => void; onCardio: (task: CardioTask) => void }) {
  const { picks, muscles, done, most, resting } = useMemo(() => suggest(data, today), [data, today])
  const move = useMemo(() => cardioToday(data, today), [data, today])
  const aim = ruleOf(data) && answersOf(data)!.aim
  return (
    <section className="section" aria-labelledby="train-title">
      <h2 id="train-title">What to train</h2>
      <p className="train-why">
        {resting && !done
          ? 'Every muscle did hard sets in the last 2 days. Rest today, or go for a walk.'
          : done >= most
            ? 'That’s a full workout. Eat some protein and rest.'
            : picks.length === 0
              ? done || data.gear === 'gym'
                ? 'You have enough hard sets for this week. Rest counts too.'
                : 'Nothing that fits today. Try the gym list, or rest.'
              : `${done ? 'Next up' : 'Rested and ready'}: ${list(muscles)}.`}{' '}
        {aim && picks.length > 0 && !done && WHY_TRAIN[aim]}
      </p>
      <Segmented<Gear>
        label="What you can use"
        value={data.gear}
        onChange={(gear) => undoable(gear === 'gym' ? 'Showing gym exercises' : gear === 'dumbbells' ? 'Showing dumbbell exercises' : 'Showing exercises without gear', () => setData((d) => ({ ...d, gear })), { steps: 'gear' })}
        options={[
          { id: 'gym', label: 'Gym' },
          { id: 'dumbbells', label: 'Dumbbells' },
          { id: 'none', label: 'No gear' },
        ]}
      />
      <ul className="rows">
        <AnimatePresence initial={false} mode="popLayout">
          {picks.map((p) => (
            <motion.li key={p.exercise.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={settle}>
              <Row pick={p} onExercise={onExercise} />
            </motion.li>
          ))}
          {move && (
            <motion.li key="move" layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={settle}>
              <button type="button" className="row" onClick={() => onCardio({ id: null, start: move })}>
                <span>
                  <b>{CARDIO[move.kind].name}</b>
                  <small>{aim && gains(aim) ? 'An easy pace, so you keep your energy for lifting' : HOW[move.kind]}</small>
                </span>
                <strong>{move.minutes} min</strong>
              </button>
            </motion.li>
          )}
        </AnimatePresence>
      </ul>
    </section>
  )
}

function Row({ pick: { exercise, sets, next, last }, onExercise }: { pick: Pick; onExercise: (task: WorkoutTask) => void }) {
  return (
    <button type="button" className="row" onClick={() => onExercise({ exercise: null, pick: exercise.id, sets })}>
      <span>
        <b>{exercise.name}</b>
        <small>{fullPart(exercise.main, exercise.part)}</small>
        <small>{next && last ? `Try ${describeNext(exercise.id, next)}. Last time ${amountOf(exercise.id, last)}` : isTimed(exercise.id) ? 'New for you. Hold for 20 to 30 seconds' : BODYWEIGHT.includes(exercise.id) || ownExercise(exercise.id)?.gear === 'none' ? 'New for you. Stop with 2 reps left' : 'New for you, so start light'}</small>
      </span>
      <strong>{sets} sets</strong>
    </button>
  )
}
