import { AnimatePresence, motion } from 'motion/react'
import { useMemo } from 'react'
import { Segmented } from '../components/Segmented.tsx'
import { BODYWEIGHT, MOST_EXERCISES } from '../engine/training.ts'
import type { DateKey } from '../lib/dates.ts'
import { isTimed, ownExercise } from '../lib/exercises.ts'
import { settle } from '../lib/motion.ts'
import { setData, type Data, type Gear } from '../lib/store.ts'
import { suggest, type Pick } from '../lib/suggest.ts'
import type { WorkoutTask } from './ExerciseSheet.tsx'
import { amountOf, describeNext, fullPart, list } from './words.ts'

export function TrainToday({ data, today, onExercise }: { data: Data; today: DateKey; onExercise: (task: WorkoutTask) => void }) {
  const { picks, muscles, done, resting } = useMemo(() => suggest(data, today), [data, today])
  return (
    <section className="section" aria-labelledby="train-title">
      <h2 id="train-title">What to train</h2>
      <p className="train-why">
        {resting && !done
          ? 'Every muscle did hard sets in the last 2 days. Rest today, or go for a walk.'
          : done >= MOST_EXERCISES
            ? 'That’s a full workout. Eat some protein and rest.'
            : picks.length === 0
              ? done || data.gear === 'gym'
                ? 'You have enough hard sets for this week. Rest counts too.'
                : 'Nothing that fits today. Try the gym list, or rest.'
              : `${done ? 'Next up' : 'Rested and ready'}: ${list(muscles)}.`}
      </p>
      <Segmented<Gear>
        label="What you can use"
        value={data.gear}
        onChange={(gear) => setData((d) => ({ ...d, gear }))}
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
