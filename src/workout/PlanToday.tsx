import { AnimatePresence, motion } from 'motion/react'
import { useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react'
import { Check } from '../components/Icons.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { PARTS, type Exercise } from '../engine/exercises.ts'
import type { DateKey } from '../lib/dates.ts'
import { exerciseOf } from '../lib/exercises.ts'
import { settle } from '../lib/motion.ts'
import { minutesOf, setsOf, takeTurn, tiredFor, type Turn } from '../lib/split.ts'
import { dayOf, type Data, type Routine } from '../lib/store.ts'
import { hurts, isHard, nextFor } from '../lib/suggest.ts'
import { undoable } from '../lib/undo.ts'
import type { CardioTask } from './Cardio.tsx'
import type { WorkoutTask } from './ExerciseSheet.tsx'
import { CardioRow } from './CardioRow.tsx'
import { nextIn, standIn } from './routines.ts'
import { adviceOn, describeSets, fullPart, list } from './words.ts'
import './plan.css'

type Props = { data: Data; today: DateKey; turn: Turn; onExercise: (task: WorkoutTask) => void; onCardio: (task: CardioTask) => void; onPlan: () => void }

// Today's workout from your plan, in the place of what Lin would suggest
export function PlanToday({ data, today, turn: { at, now, done, next, round }, onExercise, onCardio, onPlan }: Props) {
  const all = data.split!.workouts
  const first = nextIn(now, data, today)
  const start = (place: string): WorkoutTask => ({ exercise: null, pick: standIn(data, today, place), place, routine: now.id })
  const tired = useMemo(() => (done ? [] : tiredFor(data, today, now)), [data, today, now, done])
  // What is there now: the exercise itself, or what you swapped it for
  const shown = (place: string) => [place, standIn(data, today, place)].find((e) => dayOf(data, today).sets.some((s) => s.exercise === e)) ?? standIn(data, today, place)
  const count = now.exercises.length
  const about = `${count} ${count === 1 ? 'exercise' : 'exercises'}, about ${minutesOf(data, now.exercises.map((e) => standIn(data, today, e)), today)} minutes.`
  // With many workouts the row slides, so bring today's into view
  const line = useRef<HTMLDivElement>(null)
  const seen = useRef(false)
  useLayoutEffect(() => {
    const row = line.current
    const tab = row?.querySelectorAll<HTMLElement>('[role=radio]')[at]
    if (row && tab && row.scrollWidth > row.clientWidth) {
      const [r, t] = [row.getBoundingClientRect(), tab.getBoundingClientRect()]
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
      row.scrollTo({ left: row.scrollLeft + t.left - r.left - (r.width - t.width) / 2, behavior: seen.current && !calm ? 'smooth' : 'auto' })
    }
    seen.current = true
  }, [at, all.length])
  const then = all.length > 1 ? ` ${next.name} comes after that.` : ''
  return (
    <section className="section" aria-labelledby="train-title">
      <div className="section-top">
        <h2 id="train-title">What to train</h2>
        <button type="button" className="key dark small" onClick={onPlan}>
          Your plan
        </button>
      </div>
      {all.length > 1 && (
        <div ref={line} className={all.length > 5 ? 'plan-line many' : 'plan-line'}>
          <Segmented
            label="Today’s workout"
            value={now.id}
            onChange={(id) => id !== now.id && undoable(`${all.find((w) => w.id === id)!.name} is up today`, () => takeTurn(today, id), { steps: 'turn' })}
            options={all.map((w, i) => ({ id: w.id, label: tabLabel(w, i === at ? done : round.includes(i) ? w.exercises.length : 0), icon: <Tab name={w.name} count={w.exercises.length} on={i === at ? done : round.includes(i) ? w.exercises.length : 0} /> }))}
          />
        </div>
      )}
      <h3 className="plan-now">{now.name}</h3>
      <p className="train-why">
        {!first
          ? `All done. Eat some protein and rest.${all.length > 1 ? ` ${next.name} comes next, whatever day that is.` : ''}`
          : done
            ? `${done} of ${count} done.${then}`
            : tired.length
              ? `You trained your ${list(tired)} yesterday. You can rest today: ${now.name} stays next in line.`
              : about + then}
      </p>
      <ul className="rows">
        <AnimatePresence initial={false} mode="popLayout">
          {now.exercises.map((place) => (
            <motion.li key={`${now.id} ${place}`} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={settle}>
              <ExerciseRow data={data} today={today} id={shown(place)} onOpen={onExercise} task={start(place)} />
            </motion.li>
          ))}
          <CardioRow key="move" data={data} today={today} onCardio={onCardio} />
        </AnimatePresence>
      </ul>
      {first && (
        <button type="button" className="key block" onClick={() => onExercise(start(first))}>
          {done ? 'Go on with' : 'Start'} {now.name}
        </button>
      )}
    </section>
  )
}

const tabLabel = (w: Routine, done: number) => (done ? `${w.name}, ${done} of ${w.exercises.length} done` : w.name)

// One tick for every exercise, lit when it's done
function Tab({ name, count, on }: { name: string; count: number; on: number }) {
  return (
    <span className="plan-tab">
      <span className="plan-ticks">
        {Array.from({ length: count }, (_, i) => (
          <i key={i} className={i < on ? 'on' : undefined} style={{ '--i': i } as CSSProperties} />
        ))}
      </span>
      <span className="plan-name">{name}</span>
    </span>
  )
}

// `helps` = why it's in the list, when it mainly trains another muscle
export function ExerciseRow({ data, today, id, task, helps, onOpen }: { data: Data; today: DateKey; id: string; task: WorkoutTask; helps?: string; onOpen: (task: WorkoutTask) => void }) {
  const day = dayOf(data, today)
  const sets = day.sets.filter((s) => s.exercise === id)
  const known = nextFor(data, id, today)
  const e: Exercise | undefined = exerciseOf(id)
  const count = sets.length || setsOf(data, id, today)
  return (
    <button type="button" className="row" onClick={() => onOpen(sets.length ? { exercise: id } : task)}>
      <span>
        <b>{e?.name ?? id}</b>
        {e && PARTS[e.main].some((p) => p.id === e.part) && <small>{fullPart(e.main, e.part)}{helps && `, and also your ${helps}`}</small>}
        <small>{sets.length ? describeSets(id, sets) : hurts(data, id, today) ? 'It hurt you lately. Open it and tap Swap' : e && isHard(data, e, today) ? 'Harder to learn, so start light or ask a coach' : adviceOn(id, known?.next ?? null, known?.last ?? null)}</small>
      </span>
      <strong className={sets.length ? 'plan-done' : undefined}>
        {sets.length > 0 && <Check />}
        {count} {count === 1 ? 'set' : 'sets'}
      </strong>
    </button>
  )
}
