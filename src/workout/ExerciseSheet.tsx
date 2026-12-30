import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Close, Plus } from '../components/Icons.tsx'
import { NumberField } from '../components/NumberField.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { EXERCISES, MUSCLES } from '../engine/exercises.ts'
import { newId } from '../lib/id.ts'
import { settle } from '../lib/motion.ts'
import { describeDay } from '../lib/repeat.ts'
import type { DateKey } from '../lib/dates.ts'
import { levelsOf } from '../lib/progress.ts'
import { dayOf, getState, lastTime, saveSets, setData, type Data, type DoneSet } from '../lib/store.ts'
import { hurts, nextFor } from '../lib/suggest.ts'
import { showToast } from '../lib/toast.ts'
import { FORM, STOP } from './form.ts'
import { rankUpBetween, type RankUp } from './rankUp.ts'
import { describeNext, describeSets, exerciseOf, isTimed, title } from './words.ts'
import './workout.css'

const EFFORT = { easy: 5, hard: 8, max: 10 } // RPE. Only 7 and up counts as a hard set (spec section 3.1)
type Effort = keyof typeof EFFORT
const effortOf = (rpe: number): Effort => (rpe < 7 ? 'easy' : rpe < 10 ? 'hard' : 'max')

// null means a new one. `pick` is the suggestion that was tapped, with how many sets to start with.
export type WorkoutTask = { exercise: string | null; pick?: string; sets?: number }
// `about` names the day when it isn't today
type Props = { data: Data; day: DateKey; about?: string; onClose: () => void; onRankUp: (up: RankUp) => void }

export function ExerciseSheet({ task, ...props }: Props & { task: WorkoutTask | null }) {
  return (
    <Sheet open={task !== null} title={task?.exercise ? 'Edit exercise' : 'Add exercise'} about={props.about} onClose={props.onClose}>
      <Form key={`${props.day} ${task?.exercise ?? task?.pick ?? 'new'}`} start={task?.exercise ?? null} pick={task?.pick} sets={task?.sets} {...props} />
    </Sheet>
  )
}

type Row = { id: string; kg: number | null; reps: number | null }
const toRow = ({ kg, reps }: { kg: number | null; reps: number | null }): Row => ({ id: newId(), kg, reps })

function Form({ start, pick: picked, sets = 1, data, day, about, onClose, onRankUp }: Props & { start: string | null; pick?: string; sets?: number }) {
  const doneOn = (id: string) => dayOf(data, day).sets.filter((s) => s.exercise === id)
  const rowsFor = (id: string): Row[] => {
    const done = doneOn(id)
    if (done.length) return done.map(toRow)
    const next = id === picked ? nextFor(data, id, day)?.next : null
    if (id === picked) return Array.from({ length: sets }, () => toRow({ kg: next?.kg ?? null, reps: next?.reps ?? null }))
    const before = lastTime(data, id, day)?.sets[0]
    return [toRow(before ?? { kg: null, reps: null })]
  }

  const [id, setId] = useState(() => start ?? picked ?? (EXERCISES.find((e) => !doneOn(e.id).length) ?? EXERCISES[0]).id)
  const [rows, setRows] = useState(() => rowsFor(id))
  const [touched, setTouched] = useState(false)
  const [effort, setEffort] = useState<Effort>(() => effortOf(doneOn(id)[0]?.rpe ?? EFFORT.hard))
  const [problem, setProblem] = useState<number | null>(null)
  const [hurt, setHurt] = useState(() => data.pain[id] === day)

  const { main, helpers, name } = exerciseOf(id)!
  const before = doneOn(id)
  const last = lastTime(data, id, day)
  const next = before.length || about ? null : nextFor(data, id, day)?.next // no advice for a workout that is already over
  const sore = !about && hurts(data, id, day) && data.pain[id] < day
  const count = rows.length
  const unit = isTimed(id) ? 'Seconds' : 'Reps'

  const pick = (next: string) => {
    const done = doneOn(next)
    setId(next)
    setProblem(null)
    setHurt(data.pain[next] === day)
    if (done.length) setEffort(effortOf(done[0].rpe))
    // Numbers you already typed stay, in case only the exercise was wrong
    if (done.length || !touched) {
      setRows(rowsFor(next))
      setTouched(false)
    }
  }
  const change = (row: Row) => {
    setRows((all) => all.map((r) => (r.id === row.id ? row : r)))
    setTouched(true)
    setProblem(null)
  }
  const painBefore = data.pain[id]
  const setPain = (day: DateKey | undefined) =>
    setData((d) => {
      const { [id]: _, ...rest } = d.pain
      return { ...d, pain: day ? { ...rest, [id]: day } : rest }
    })
  // It hurt on a later day than this one: that stays
  const painful = (hurt || painBefore) && !(painBefore > day)
  const undo = () => {
    saveSets(id, before, day)
    if (painful) setPain(painBefore)
  }
  const save = (e: FormEvent) => {
    e.preventDefault()
    const missing = rows.findIndex((r) => !r.reps)
    if (missing >= 0) return setProblem(missing)
    const was = levelsOf(data)
    saveSets(id, rows.map(({ kg, reps }): DoneSet => ({ exercise: id, main, helpers, rpe: EFFORT[effort], kg: kg || null, reps })), day)
    if (painful) setPain(hurt ? day : undefined)
    const now = levelsOf(getState().data)
    const xp = now.of[main].xp - was.of[main].xp
    const gained = now.of[main].level > was.of[main].level ? `. ${title(main)} is now level ${now.of[main].level}` : xp > 0 ? `. ${title(main)} +${xp} XP` : ''
    showToast(`Saved ${count} ${count === 1 ? 'set' : 'sets'} of ${name.toLowerCase()}${gained}`, undo)
    onClose()
    const up = rankUpBetween(was, now)
    if (up) onRankUp(up)
  }
  const remove = () => {
    saveSets(id, [], day)
    showToast(`Removed ${name.toLowerCase()}`, undo)
    onClose()
  }

  return (
    <form className="sets-form" onSubmit={save} noValidate>
      <label className="field">
        <span>Exercise</span>
        <select value={id} onChange={(e) => pick(e.target.value)} disabled={start !== null}>
          {MUSCLES.map((m) => (
            <optgroup key={m} label={m[0].toUpperCase() + m.slice(1)}>
              {EXERCISES.filter((e) => e.main === m).map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {last && (
        <p className="note">
          Last time, {describeDay(last.day, day)}: <strong>{describeSets(id, last.sets)}</strong>
        </p>
      )}
      {sore ? (
        <p className="note">
          This one hurt you {describeDay(data.pain[id], day).toLowerCase()}. Pick another exercise for the same muscle, and see a doctor or physio if it keeps hurting.
        </p>
      ) : (
        next && (
          <div className="next-load">
            <p>
              Try <strong>{describeNext(id, next)}</strong>.
            </p>
            {rows.some((r) => r.kg !== next.kg || r.reps !== next.reps) && (
              <button type="button" className="key dark small" onClick={() => setRows((all) => all.map((r) => ({ ...r, kg: next.kg, reps: next.reps })))}>
                Fill in
              </button>
            )}
          </div>
        )
      )}
      <Tips id={id} />

      <div>
        <div className="set-row set-head" aria-hidden="true">
          <span>Set</span>
          <span>Weight (kg)</span>
          <span>{unit}</span>
        </div>
        <ol className="set-rows" key={id}>
          <AnimatePresence initial={false}>
            {rows.map((r, i) => (
              <motion.li key={r.id} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={settle}>
                <div className="set-row">
                  <b aria-hidden="true">{i + 1}</b>
                  <NumberField hideLabel label={`Set ${i + 1} weight in kg, empty for bodyweight`} placeholder="Body" value={r.kg} max={500} onChange={(kg) => change({ ...r, kg })} />
                  <NumberField hideLabel whole label={`Set ${i + 1} ${unit.toLowerCase()}`} value={r.reps} max={isTimed(id) ? 3600 : 200} invalid={problem === i} onChange={(reps) => change({ ...r, reps })} />
                  <button type="button" className="round" aria-label={`Remove set ${i + 1}`} disabled={count === 1} onClick={() => setRows((all) => all.filter((x) => x.id !== r.id))}>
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
          : `Counts as ${count} for ${main}${helpers.length ? ` and ${count / 2} for ${helpers.join(' and ')}` : ''}.`}
      </p>
      <label className="ask-tick">
        <input type="checkbox" checked={hurt} onChange={(e) => setHurt(e.target.checked)} />
        <span>It hurt</span>
      </label>
      {hurt && <p className="note">Stop this one for now. Lin leaves it out of its suggestions for 2 weeks. If it hurts sharply or doesn’t go away, see a doctor or physio.</p>}
      <div className="food-actions">
        <button type="submit" className="key block">
          Save exercise
        </button>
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
