import { AnimatePresence, motion } from 'motion/react'
import { useMemo } from 'react'
import type { Muscle } from '../engine/exercises.ts'
import type { DateKey } from '../lib/dates.ts'
import { settle } from '../lib/motion.ts'
import { restOf } from '../lib/progress.ts'
import type { Data } from '../lib/store.ts'
import { exercisesFor } from '../lib/suggest.ts'
import type { WorkoutTask } from './ExerciseSheet.tsx'
import { ExerciseRow } from './PlanToday.tsx'
import { GearKeys } from './TrainToday.tsx'
import { fullPart } from './words.ts'

type Props = { data: Data; today: DateKey; muscle: Muscle; part: string | null; back: string; onBack: () => void; onExercise: (task: WorkoutTask) => void }

// In the place of "What to train" while a muscle on the body is lit
export function TrainMuscle({ data, today, muscle, part, back, onBack, onExercise }: Props) {
  const found = useMemo(() => exercisesFor(data, today, muscle, part), [data, today, muscle, part])
  const ago = useMemo(() => restOf(data, today)[muscle], [data, today, muscle])
  const name = part ? fullPart(muscle, part).toLowerCase() : muscle
  return (
    <section className="section" aria-labelledby="train-title">
      <div className="section-top">
        <h2 id="train-title">What to train</h2>
        <button type="button" className="key dark small" onClick={onBack}>
          {back}
        </button>
      </div>
      <p className="train-why" aria-live="polite">
        {found.length > 0
          ? `For your ${name}.${ago === 0 ? ` You already trained your ${muscle} today.` : ago === 1 ? ` You trained your ${muscle} yesterday, so resting is fine too.` : ''}`
          : data.gear === 'gym'
            ? `What trains your ${name} hurt you lately, so give it a rest.`
            : `Nothing for your ${name} ${data.gear === 'none' ? 'without gear' : 'with dumbbells'}. Try the gym list.`}
      </p>
      <GearKeys gear={data.gear} />
      <ul className="rows">
        <AnimatePresence initial={false} mode="popLayout">
          {found.map((e) => (
            <motion.li key={e.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={settle}>
              <ExerciseRow data={data} today={today} id={e.id} task={{ exercise: null, pick: e.id, sets: 3 }} helps={e.main === muscle ? undefined : name} onOpen={onExercise} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  )
}
