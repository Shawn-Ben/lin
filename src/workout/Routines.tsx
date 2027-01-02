import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { ArrowUp, Close, Plus } from '../components/Icons.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { move } from '../lib/arrange.ts'
import type { DateKey } from '../lib/dates.ts'
import { allExercises, exerciseOf } from '../lib/exercises.ts'
import { settle } from '../lib/motion.ts'
import type { Data, Routine } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import { ExerciseOptions } from './ExerciseOptions.tsx'
import type { WorkoutTask } from './ExerciseSheet.tsx'
import { doneIn, dropRoutine, LONGEST_ROUTINE, MOST_EXERCISES, MOST_ROUTINES, nextIn, putRoutine, routineProblem, standIn } from './routines.ts'
import './workout.css'

export type RoutineTask = { routine: Routine | null; exercises?: string[] } // null = a new one, maybe with exercises already in it

const names = (r: Routine) => r.exercises.map((e) => exerciseOf(e)?.name ?? e).join(', ')

// Workouts you do often. Start goes through the exercises one by one, with the weights from last time.
export function RoutineList({ data, today, onExercise, onTask }: { data: Data; today: DateKey; onExercise: (task: WorkoutTask) => void; onTask: (task: RoutineTask) => void }) {
  return (
    <section className="section" aria-labelledby="routines-title">
      <div className="section-top">
        <h2 id="routines-title">Saved workouts</h2>
        {data.routines.length < MOST_ROUTINES && (
          <button type="button" className="key dark small" onClick={() => onTask({ routine: null })}>
            <Plus /> New
          </button>
        )}
      </div>
      {data.routines.length === 0 && <p className="empty">Put exercises together that you often do, like push day. Start fills in your weights from last time.</p>}
      <ul className="rows">
        <AnimatePresence initial={false}>
          {data.routines.map((r) => {
            const next = nextIn(r, data, today)
            const done = doneIn(r, data, today)
            return (
              <motion.li key={r.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={settle}>
                <div className="routine-row">
                  <button type="button" className="row" onClick={() => onTask({ routine: r })}>
                    <span>
                      <b>{r.name}</b>
                      <small>{done ? `${done} of ${r.exercises.length} done today` : names(r)}</small>
                    </span>
                  </button>
                  {next ? (
                    <button type="button" className={done ? 'key small' : 'key dark small'} aria-label={`${done ? 'Go on with' : 'Start'} ${r.name}`} onClick={() => onExercise({ exercise: null, pick: standIn(data, today, next), place: next, routine: r.id })}>
                      {done ? 'Go on' : 'Start'}
                    </button>
                  ) : (
                    <small className="routine-done">Done</small>
                  )}
                </div>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
    </section>
  )
}

export function RoutineSheet({ task, data, onClose }: { task: RoutineTask | null; data: Data; onClose: () => void }) {
  // Keeps the form's content while the sheet slides away
  const [form, setForm] = useState<{ task: RoutineTask | null; key: number }>({ task: null, key: 0 })
  if (task && task !== form.task) setForm({ task, key: form.key + 1 })
  const routine = form.task?.routine ?? null
  const save = (name: string, exercises: string[]) => {
    undoable(routine ? 'Changes saved' : `${name} saved`, () => putRoutine({ id: routine?.id, name, exercises }))
    onClose()
  }
  const drop = () => {
    undoable(`Deleted ${routine!.name}`, () => dropRoutine(routine!.id))
    onClose()
  }
  return (
    <Sheet open={task !== null} title={routine ? 'Edit workout' : 'New workout'} onClose={onClose}>
      {form.task && (
        <RoutineForm
          key={form.key}
          routine={routine}
          exercises={form.task.exercises}
          data={data}
          others={data.routines.filter((r) => r.id !== routine?.id)}
          onSave={save}
          drop={routine ? { label: 'Delete this workout', onDrop: drop } : undefined}
        />
      )}
    </Sheet>
  )
}

// `others` can't have the same name. `drop` = the way to get rid of it
type FormProps = { routine: Routine | null; exercises?: string[]; data: Data; others: Routine[]; onSave: (name: string, exercises: string[]) => void; drop?: { label: string; onDrop: () => void } }

export function RoutineForm({ routine, exercises = [], data, others, onSave, drop }: FormProps) {
  const [name, setName] = useState(routine?.name ?? '')
  const [list, setList] = useState(routine?.exercises ?? exercises.slice(0, MOST_EXERCISES))
  const [problem, setProblem] = useState('')
  const left = allExercises(data).filter((e) => !list.includes(e.id))
  const change = (next: string[]) => {
    setList(next)
    setProblem('')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const called = name.replace(/\s+/g, ' ').trim()
    const wrong = routineProblem(called, list, others)
    if (wrong) return setProblem(wrong)
    onSave(called, list)
  }
  return (
    <form className="food-form" onSubmit={submit} noValidate>
      <label className="field">
        <span>Name</span>
        <input
          value={name}
          maxLength={LONGEST_ROUTINE}
          placeholder="Push day"
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="done"
          onChange={(e) => {
            setName(e.target.value)
            setProblem('')
          }}
        />
      </label>
      {list.length > 0 && (
        <ol className="routine-exercises" aria-label="Exercises in this workout">
          <AnimatePresence initial={false}>
            {list.map((id, i) => {
              const called = exerciseOf(id)?.name ?? id
              return (
                <motion.li key={id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={settle}>
                  <span>{called}</span>
                  <button type="button" className="round" aria-label={`Move ${called} up`} disabled={i === 0} onClick={() => change(move(list, i, i - 1))}>
                    <ArrowUp />
                  </button>
                  <button type="button" className="round down" aria-label={`Move ${called} down`} disabled={i === list.length - 1} onClick={() => change(move(list, i, i + 1))}>
                    <ArrowUp />
                  </button>
                  <button type="button" className="round" aria-label={`Remove ${called}`} onClick={() => change(list.filter((x) => x !== id))}>
                    <Close />
                  </button>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ol>
      )}
      {list.length < MOST_EXERCISES && (
        <label className="field">
          <span>Add an exercise</span>
          <select value="" onChange={(e) => e.target.value && change([...list, e.target.value])}>
            <option value="">Choose one</option>
            <ExerciseOptions list={left} />
          </select>
        </label>
      )}
      <p className="problem" role="alert">
        {problem}
      </p>
      <div className="food-actions">
        <button type="submit" className="key block">
          {routine ? 'Save changes' : 'Save workout'}
        </button>
        {drop && (
          <button type="button" className="link danger" onClick={drop.onDrop}>
            {drop.label}
          </button>
        )}
      </div>
    </form>
  )
}
