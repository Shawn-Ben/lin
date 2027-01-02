import { AnimatePresence, motion } from 'motion/react'
import { useMemo } from 'react'
import { Segmented } from '../components/Segmented.tsx'
import type { DateKey } from '../lib/dates.ts'
import { settle } from '../lib/motion.ts'
import { ruleOf } from '../lib/newPlan.ts'
import { answersOf } from '../lib/progress.ts'
import { setData, type Data, type Gear } from '../lib/store.ts'
import { suggest, type Pick } from '../lib/suggest.ts'
import { undoable } from '../lib/undo.ts'
import type { CardioTask } from './Cardio.tsx'
import { CardioRow } from './CardioRow.tsx'
import type { WorkoutTask } from './ExerciseSheet.tsx'
import { WHY_TRAIN } from './planWords.ts'
import { adviceOn, fullPart, list } from './words.ts'

type Props = { data: Data; today: DateKey; onExercise: (task: WorkoutTask) => void; onCardio: (task: CardioTask) => void; onPlan: () => void }

export function TrainToday({ data, today, onExercise, onCardio, onPlan }: Props) {
  const { picks, muscles, done, most, resting } = useMemo(() => suggest(data, today), [data, today])
  const aim = ruleOf(data) && answersOf(data)!.aim
  return (
    <section className="section" aria-labelledby="train-title">
      <h2 id="train-title">What to train</h2>
      <p className="train-why">
        {resting && !done
          ? 'You trained every muscle in the last 2 days. Rest today, or go for a walk.'
          : done >= most
            ? 'That’s a full workout. Eat some protein and rest.'
            : picks.length === 0
              ? done || data.gear === 'gym'
                ? 'You have enough sets for this week. Rest counts too.'
                : 'Nothing that fits today. Try the gym list, or rest.'
              : `${done ? 'Next up' : 'Rested and ready'}: ${list(muscles)}.`}{' '}
        {aim && picks.length > 0 && !done && WHY_TRAIN[aim]}
      </p>
      <GearKeys gear={data.gear} />
      <ul className="rows">
        <AnimatePresence initial={false} mode="popLayout">
          {picks.map((p) => (
            <motion.li key={p.exercise.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={settle}>
              <Row pick={p} onExercise={onExercise} />
            </motion.li>
          ))}
          <CardioRow key="move" data={data} today={today} onCardio={onCardio} />
        </AnimatePresence>
      </ul>
      <button type="button" className="key dark block" onClick={onPlan}>
        Choose workout plan
      </button>
    </section>
  )
}

export function GearKeys({ gear }: { gear: Gear }) {
  return (
    <Segmented<Gear>
      label="What you can use"
      value={gear}
      onChange={(next) => undoable(next === 'gym' ? 'Showing gym exercises' : next === 'dumbbells' ? 'Showing dumbbell exercises' : 'Showing exercises without gear', () => setData((d) => ({ ...d, gear: next })), { steps: 'gear' })}
      options={[
        { id: 'gym', label: 'Gym' },
        { id: 'dumbbells', label: 'Dumbbells' },
        { id: 'none', label: 'No gear' },
      ]}
    />
  )
}

function Row({ pick: { exercise, sets, next, last }, onExercise }: { pick: Pick; onExercise: (task: WorkoutTask) => void }) {
  return (
    <button type="button" className="row" onClick={() => onExercise({ exercise: null, pick: exercise.id, sets })}>
      <span>
        <b>{exercise.name}</b>
        <small>{fullPart(exercise.main, exercise.part)}</small>
        <small>{adviceOn(exercise.id, next, last)}</small>
      </span>
      <strong>{sets} sets</strong>
    </button>
  )
}
