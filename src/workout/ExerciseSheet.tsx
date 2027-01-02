import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, ChevronRight, Close, Plus, SwapIcon } from '../components/Icons.tsx'
import { NumberField } from '../components/NumberField.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { PARTS, type Exercise } from '../engine/exercises.ts'
import { DETAILS } from '../engine/training.ts'
import type { DateKey } from '../lib/dates.ts'
import { allExercises, exerciseOf, isTimed, MOST_OWN, ownExercise } from '../lib/exercises.ts'
import { isNewBest } from '../lib/history.ts'
import { newId } from '../lib/id.ts'
import { settle } from '../lib/motion.ts'
import { levelsOf } from '../lib/progress.ts'
import { describeDay } from '../lib/repeat.ts'
import { minutes, startRest, stopRest } from '../lib/restTimer.ts'
import { dayOf, getState, lastTime, saveSets, setData, type Data, type DoneSet, type Routine } from '../lib/store.ts'
import { hurts, nextFor } from '../lib/suggest.ts'
import { showToast } from '../lib/toast.ts'
import { takeBack } from '../lib/undo.ts'
import { ExerciseOptions } from './ExerciseOptions.tsx'
import { FORM, STOP } from './form.ts'
import { OwnForm } from './OwnForm.tsx'
import { ExerciseProgress } from './Progress.tsx'
import { rankUpBetween, type RankUp } from './rankUp.ts'
import { RestBar } from './RestBar.tsx'
import { nextIn, routineOf, standIn, swapIn, swapOn } from './routines.ts'
import { SwapList } from './SwapList.tsx'
import { WarmUp } from './WarmUp.tsx'
import { amountOf, describeNext, describeSets, list, partName, title } from './words.ts'
import './workout.css'

const EFFORT = { easy: 5, hard: 8, max: 10 } // RPE. Only 7 and up counts as a hard set (spec section 3.1)
type Effort = keyof typeof EFFORT
const effortOf = (rpe: number): Effort => (rpe < 7 ? 'easy' : rpe < 10 ? 'hard' : 'max')

// null means a new one. `pick` is the suggestion that was tapped, with how many sets to start with.
// `routine` is the saved workout you are going through: its next exercise comes when this one is saved. `place` is the exercise
// whose turn it is there. That is another one than `pick` when you swapped it today.
export type WorkoutTask = { exercise: string | null; pick?: string; sets?: number; routine?: string; place?: string }
// `about` names the day when it isn't today
type Props = { data: Data; day: DateKey; about?: string; onClose: () => void; onNext: (task: WorkoutTask) => void; onRankUp: (up: RankUp) => void }

// What the sheet shows on top of the sets: making or changing your own exercise, how one went so far, or what to do instead
type Side = { show: 'own'; id: string | null } | { show: 'progress'; id: string } | { show: 'swap' } | null

export function ExerciseSheet({ task, ...props }: Props & { task: WorkoutTask | null }) {
  const [side, setSide] = useState<Side>(null)
  const heading = !side ? (task?.exercise ? 'Edit exercise' : routineOf(props.data, task?.routine)?.name || 'Add exercise') : side.show === 'progress' ? (exerciseOf(side.id)?.name ?? 'Progress') : side.show === 'swap' ? 'Swap exercise' : side.id ? 'Change exercise' : 'Your own exercise'
  const routine = routineOf(props.data, task?.routine)
  const close = () => {
    setSide(null)
    props.onClose()
  }
  return (
    <Sheet open={task !== null} title={heading} about={side ? undefined : props.about} onClose={close} onBack={side ? () => setSide(null) : undefined}>
      <Form key={`${props.day} ${task?.exercise ?? task?.pick ?? 'new'}`} start={task?.exercise ?? null} pick={task?.pick} place={task?.place} sets={task?.sets} routine={routine} {...props} onClose={close} side={side} onSide={setSide} />
    </Sheet>
  )
}

type Row = { id: string; kg: number | null; reps: number | null; done?: boolean }
const toRow = ({ kg, reps }: { kg: number | null; reps: number | null }): Row => ({ id: newId(), kg, reps })

type FormProps = Props & { start: string | null; pick?: string; place?: string; sets?: number; routine?: Routine; side: Side; onSide: (side: Side) => void }

function Form({ start, pick: picked, place: turn, sets = 1, routine, data, day, about, onClose, onNext, onRankUp, side, onSide }: FormProps) {
  const doneOn = (id: string) => dayOf(data, day).sets.filter((s) => s.exercise === id)
  const rowsFor = (id: string): Row[] => {
    const done = doneOn(id)
    if (done.length) return done.map((s) => ({ ...toRow(s), done: true }))
    if (routine && id === picked) return lastTime(data, id, day)?.sets.map(toRow) ?? Array.from({ length: 3 }, () => toRow({ kg: null, reps: null }))
    const next = id === picked ? nextFor(data, id, day)?.next : null
    if (id === picked) return Array.from({ length: sets }, () => toRow({ kg: next?.kg ?? null, reps: next?.reps ?? null }))
    const before = lastTime(data, id, day)?.sets[0]
    return [toRow(before ?? { kg: null, reps: null })]
  }

  const all = allExercises(data)
  const [id, setId] = useState(() => start ?? picked ?? (all.find((e) => !doneOn(e.id).length) ?? all[0]).id)
  const [place, setPlace] = useState(turn ?? picked ?? null) // whose turn it is in the saved workout
  const [planned, setPlanned] = useState(place ?? id) // what swapping starts from, also after a swap
  const [rows, setRows] = useState(() => rowsFor(id))
  const [before, setBefore] = useState(() => doneOn(id)) // the sets from before this form was opened
  const [touched, setTouched] = useState(false)
  const [live, setLive] = useState(false) // sets are being ticked off while training, instead of filled in afterwards
  const [effort, setEffort] = useState<Effort>(() => effortOf(doneOn(id)[0]?.rpe ?? EFFORT.hard))
  const [problem, setProblem] = useState<number | null>(null)
  const [hurt, setHurt] = useState(() => data.pain[id] === day)

  // An exercise this device doesn't know yet still opens, with what its sets say about it
  const found = exerciseOf(id)
  const exercise: Exercise = found ?? { id, name: id, main: before[0]?.main ?? 'core', helpers: before[0]?.helpers ?? [], part: PARTS[before[0]?.main ?? 'core'][0].id }
  const { main, helpers, name, part, helps } = exercise
  const last = lastTime(data, id, day)
  const next = before.length || about ? null : nextFor(data, id, day)?.next // no advice for a workout that is already over
  const sore = !about && hurts(data, id, day) && data.pain[id] < day
  const count = rows.length
  const left = rows.filter((r) => !r.done)
  // "lower back and biceps" for a barbell row, "triceps and shoulders (front delts)" for a bench press
  const helping = [...(helps?.[main] ? [partName(main, helps[main])] : []), ...helpers.map((m) => (helps?.[m] ? `${m} (${partName(m, helps[m])})` : m))]
  const unit = isTimed(id) ? 'Seconds' : 'Reps'
  const big = DETAILS[id]?.compound ?? helpers.length > 0
  const pause = big ? data.rest.big : data.rest.small

  const toSets = (list: Row[], how = effort) => list.map(({ kg, reps }): DoneSet => ({ exercise: id, main, helpers, rpe: EFFORT[how], kg: kg || null, reps }))
  const usable = (list: Row[]) => list.filter((r) => r.done && r.reps)

  const pick = (next: string) => {
    const done = doneOn(next)
    setId(next)
    setPlanned(next)
    setBefore(done)
    setProblem(null)
    setHurt(data.pain[next] === day)
    if (done.length) setEffort(effortOf(done[0].rpe))
    // Numbers you already typed stay, in case only the exercise was wrong
    if (done.length || !touched) {
      setRows(rowsFor(next))
      setTouched(false)
    } else setRows((list) => list.map((r) => ({ ...r, done: false })))
  }
  const change = (row: Row) => {
    setRows((list) => list.map((r) => (r.id === row.id ? row : r)))
    setTouched(true)
    setProblem(null)
  }
  // The form as it is when someone taps Undo, which can be a few seconds and a few changes later
  const formNow = useRef({ id, rows })
  useEffect(() => {
    formNow.current = { id, rows }
  })
  const putRows = (list: Row[], saved = false) => {
    if (formNow.current.id !== id) return
    formNow.current = { id, rows: list }
    setRows(list)
    if (saved) saveSets(id, toSets(usable(list)), day)
  }
  // Finished sets are saved right away, so nothing is lost when the phone locks or the app closes between sets
  const tick = (row: Row, i: number) => {
    if (!row.done && !row.reps) return setProblem(i)
    const list = rows.map((r) => (r.id === row.id ? { ...r, done: !r.done } : r))
    change({ ...row, done: !row.done })
    setLive(true)
    saveSets(id, toSets(usable(list)), day)
    if (!row.done && data.rest.on) startRest(pause)
    showToast(row.done ? `Set ${i + 1} isn’t done anymore` : `Set ${i + 1} saved`, () => {
      if (!row.done) stopRest()
      putRows(formNow.current.rows.map((r) => (r.id === row.id ? { ...r, done: row.done } : r)), true)
    })
  }
  const removeRow = (row: Row, i: number) => {
    putRows(rows.filter((r) => r.id !== row.id), live && row.done)
    showToast(`Removed set ${i + 1}`, () => putRows(formNow.current.rows.toSpliced(i, 0, row), live && row.done))
  }
  const painBefore = data.pain[id]
  const setPain = (day: DateKey | undefined) =>
    setData((d) => {
      const { [id]: _, ...rest } = d.pain
      return { ...d, pain: day ? { ...rest, [id]: day } : rest }
    })
  // It hurt on a later day than this one: that stays
  const painful = (hurt || painBefore) && !(painBefore > day)
  // Closing the form without saving keeps what was fixed after a set was ticked
  const latest = useRef<(() => void) | null>(null)
  useEffect(() => {
    latest.current = live
      ? () => {
          saveSets(id, toSets(usable(rows)), day)
          if (hurt && painful) setPain(day)
        }
      : null
  })
  useEffect(() => () => latest.current?.(), [])

  // Something else for the same muscle. Finished sets stay with the exercise they were done on, and only what is left moves over.
  const swap = (to: Exercise, always: boolean) => {
    const was = { id, place, planned, before, rows, touched, live, effort, hurt }
    const old = getState().data
    if (live) saveSets(id, toSets(usable(rows)), day)
    if (hurt && painful) setPain(day)
    const instead = routine && place
    if (instead && always) swapIn(routine, place, to.id, day)
    else if (instead) swapOn(day, place, to.id)
    const takeIt = takeBack(old)
    const next = nextFor(old, to.id, day)?.next // its own last numbers: kilos never move from one exercise to another
    setId(to.id)
    if (instead && always) {
      setPlace(to.id)
      setPlanned(to.id)
    }
    setBefore([])
    setRows(Array.from({ length: Math.max(1, left.length) }, () => toRow({ kg: next?.kg ?? null, reps: next?.reps ?? null })))
    setTouched(false)
    setLive(false)
    setProblem(null)
    setHurt(false)
    onSide(null)
    showToast(instead && always ? `${to.name} is in ${routine.name} now` : `Swapped for ${to.name.toLowerCase()}`, () => {
      takeIt()
      if (formNow.current.id !== to.id) return
      setId(was.id)
      setPlace(was.place)
      setPlanned(was.planned)
      setBefore(was.before)
      setRows(was.rows)
      setTouched(was.touched)
      setLive(was.live)
      setEffort(was.effort)
      setHurt(was.hurt)
      setProblem(null)
    })
  }
  const undo = () => {
    saveSets(id, before, day)
    if (painful) setPain(painBefore)
  }
  const finish = () => {
    latest.current = null
    setLive(false)
    const next = routine && place ? nextIn(routine, getState().data, day, place) : null
    if (next) onNext({ exercise: null, pick: standIn(getState().data, day, next), place: next, routine: routine!.id })
    else onClose()
  }
  const save = (list: Row[]) => {
    const missing = rows.findIndex((r) => list.includes(r) && !r.reps)
    if (missing >= 0) return setProblem(missing)
    const today = dayOf(data, day)
    const old: Data = { ...data, days: { ...data.days, [day]: { ...today, sets: [...today.sets.filter((s) => s.exercise !== id), ...before] } } }
    const was = levelsOf(old, getState().today)
    saveSets(id, toSets(list), day)
    if (painful) setPain(hurt ? day : undefined)
    const after = getState().data
    const now = levelsOf(after, getState().today)
    const xp = now.of[main].xp - was.of[main].xp
    const top = list.reduce((a, b) => ((b.kg ?? 0) - (a.kg ?? 0) || b.reps! - a.reps!) > 0 ? b : a)
    const best = isNewBest(after, id, day) && !isNewBest(old, id, day) ? `. New best: ${amountOf(id, { kg: top.kg, reps: top.reps! })}` : ''
    const gained = now.of[main].level > was.of[main].level ? `. ${title(main)} is now level ${now.of[main].level}` : !best && xp > 0 ? `. ${title(main)} +${xp} XP` : ''
    showToast(`Saved ${list.length} ${list.length === 1 ? 'set' : 'sets'} of ${name.toLowerCase()}${best}${gained}`, undo)
    finish()
    const up = rankUpBetween(was, now)
    if (up) onRankUp(up)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    save(live && left.length < count ? rows.filter((r) => r.done) : rows)
  }
  const remove = () => {
    saveSets(id, [], day)
    showToast(`Removed ${name.toLowerCase()}`, undo)
    finish()
  }

  if (side?.show === 'progress') return <ExerciseProgress exercise={side.id} data={data} today={getState().today} />
  if (side?.show === 'swap') return <SwapList from={exerciseOf(planned) ?? exercise} now={id} routine={place ? routine : undefined} place={routine ? place : null} data={data} day={day} onPick={swap} />
  if (side?.show === 'own')
    return (
      <OwnForm
        id={side.id}
        data={data}
        onDone={(made) => {
          onSide(null)
          if (made !== id && start === null) pick(made ?? all.find((e) => e.id !== side.id)!.id)
        }}
        onUndone={(made) => formNow.current.id === made && pick(id)}
      />
    )

  const training = live && left.length > 0 && left.length < count
  const canSwap = start === null && !about && !before.length && left.length > 0
  return (
    <form className="sets-form" onSubmit={submit} noValidate>
      {routine && place && (
        <p className="routine-now">
          Exercise {routine.exercises.indexOf(place) + 1} of {routine.exercises.length}
          {!live && (
            <button type="button" className="link" onClick={finish}>
              Skip this one
            </button>
          )}
        </p>
      )}
      <div className="exercise-pick">
        <label className="field">
          <span>Exercise</span>
          <select value={id} onChange={(e) => pick(e.target.value)} disabled={start !== null || live}>
            <ExerciseOptions list={all} also={exercise} />
          </select>
        </label>
        <div className="pick-more">
          {ownExercise(id) && !ownExercise(id)!.gone ? (
            <button type="button" className="link" onClick={() => onSide({ show: 'own', id })}>
              Change this exercise
            </button>
          ) : (
            start === null &&
            !live &&
            data.own.length < MOST_OWN && (
              <button type="button" className="link" onClick={() => onSide({ show: 'own', id: null })}>
                Not in the list? Add your own
              </button>
            )
          )}
          {canSwap && (
            <button type="button" className="key dark small" aria-label={`Swap ${name.toLowerCase()} for something similar`} onClick={() => onSide({ show: 'swap' })}>
              <SwapIcon /> Swap
            </button>
          )}
        </div>
      </div>
      {last && (
        <button type="button" className="last-time" onClick={() => onSide({ show: 'progress', id })}>
          <span>
            Last time, {describeDay(last.day, day)}
            <strong>{describeSets(id, last.sets)}</strong>
          </span>
          <span className="last-more">
            Progress <ChevronRight />
          </span>
        </button>
      )}
      {sore ? (
        <p className="note">
          This one hurt you {describeDay(data.pain[id], day).toLowerCase()}. Tap Swap for another one that works the same muscle, and see a doctor or physio if it keeps hurting.
        </p>
      ) : (
        next && (
          <div className="next-load">
            <p>
              Try <strong>{describeNext(id, next)}</strong>.
            </p>
            {left.some((r) => r.kg !== next.kg || r.reps !== next.reps) && (
              <button type="button" className="key dark small" onClick={() => setRows((list) => list.map((r) => (r.done ? r : { ...r, kg: next.kg, reps: next.reps })))}>
                Fill in
              </button>
            )}
          </div>
        )
      )}
      {FORM[id] && <Tips id={id} />}
      {big && !about && !live && !before.length && (
        <WarmUp key={id} exercise={id} day={day} kg={rows[0].kg} reps={rows[0].reps} warm={dayOf(data, day).sets.some((s) => s.main === main)} pause={data.rest.on ? pause : null} />
      )}

      <div>
        <div className={about ? 'set-row set-head' : 'set-row set-head live'} aria-hidden="true">
          <span>{about ? 'Set' : 'Done'}</span>
          <span>Weight (kg)</span>
          <span>{unit}</span>
        </div>
        <ol className="set-rows" key={id}>
          <AnimatePresence initial={false}>
            {rows.map((r, i) => (
              <motion.li key={r.id} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={settle}>
                <div className={about ? 'set-row' : 'set-row live'}>
                  {about ? (
                    <b aria-hidden="true">{i + 1}</b>
                  ) : (
                    <button type="button" className="set-tick" aria-pressed={r.done ?? false} aria-label={`Set ${i + 1} done`} onClick={() => tick(r, i)}>
                      {r.done ? <Check /> : i + 1}
                    </button>
                  )}
                  <NumberField hideLabel label={`Set ${i + 1} weight in kg, empty for bodyweight`} placeholder="Body" value={r.kg} max={500} onChange={(kg) => change({ ...r, kg })} />
                  <NumberField hideLabel whole label={`Set ${i + 1} ${unit.toLowerCase()}`} value={r.reps} max={isTimed(id) ? 3600 : 200} invalid={problem === i} onChange={(reps) => change({ ...r, reps })} />
                  <button
                    type="button"
                    className="round"
                    aria-label={`Remove set ${i + 1}`}
                    disabled={count === 1}
                    onClick={() => removeRow(r, i)}
                  >
                    <Close />
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
        <p className="problem" role="alert">
          {problem !== null && `Enter the ${unit.toLowerCase()} for set ${problem + 1}.`}
        </p>
        <button
          type="button"
          className="key dark block"
          disabled={count >= 20}
          onClick={() => {
            setRows([...rows, toRow(rows[count - 1])])
            setTouched(true)
          }}
        >
          <Plus /> Add set
        </button>
      </div>
      {!about && (
        <div className="rest-place">
          <RestBar />
          {!live && (
            <p className="note">
              {data.rest.on ? `Training now? Tap the number when a set is done. It’s saved, and a ${minutes(pause)} rest starts.` : 'Training now? Tap the number when a set is done, and it’s saved.'}
            </p>
          )}
        </div>
      )}

      <div className="field">
        <span>How hard were they?</span>
        <Segmented
          label="Effort"
          value={effort}
          onChange={setEffort}
          options={[
            { id: 'easy', label: 'Easy' },
            { id: 'hard', label: 'Hard' },
            { id: 'max', label: 'All out' },
          ]}
        />
      </div>
      <p className="note">
        {effort === 'easy'
          ? 'Easy sets don’t count toward your weekly total. A hard set leaves you 3 reps or fewer from failure.'
          : `Counts as ${count} for ${main} (${partName(main, part)})${helping.length ? `, and ${count / 2} for ${list(helping)}` : ''}.`}
      </p>
      <label className="ask-tick">
        <input type="checkbox" checked={hurt} onChange={(e) => setHurt(e.target.checked)} />
        <span>It hurt</span>
      </label>
      {hurt && <p className="note">Stop this one for now.{canSwap && ' You can swap it at the top.'} Lin leaves it out of its suggestions for 2 weeks. If it hurts sharply or doesn’t go away, see a doctor or physio.</p>}
      <div className="food-actions">
        <button type="submit" className="key block">
          {training ? `Save the ${count - left.length} finished ${count - left.length === 1 ? 'set' : 'sets'}` : 'Save exercise'}
        </button>
        {training && (
          <button type="button" className="key dark block" onClick={() => save(rows)}>
            Save all {count} sets
          </button>
        )}
        {before.length > 0 && (
          <button type="button" className="link danger" onClick={remove}>
            Remove from {about ? 'this day' : 'today'}
          </button>
        )}
      </div>
    </form>
  )
}

function Tips({ id }: { id: string }) {
  const { setUp, brace, lower, range, lift } = FORM[id]
  const parts = isTimed(id)
    ? [['Set up', setUp], ['Brace', brace], ['Position', range], ['Hold', lift], ['Stop if', STOP]]
    : [['Set up', setUp], ['Brace', brace], ['Lower', lower], ['Range', range], ['Lift', lift], ['Stop if', STOP]]
  return (
    <details className="tips" key={id}>
      <summary>How to do it</summary>
      <dl>
        {parts.map(([name, tip]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{tip}</dd>
          </div>
        ))}
      </dl>
      <p className="note">General tips. Lin can’t see you, so ask a coach if something feels off.</p>
    </details>
  )
}
