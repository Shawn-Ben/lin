import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { ArrowUp, ChevronRight, Close } from '../components/Icons.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { move } from '../lib/arrange.ts'
import type { DateKey } from '../lib/dates.ts'
import { exerciseOf } from '../lib/exercises.ts'
import { newId } from '../lib/id.ts'
import { settle } from '../lib/motion.ts'
import { daysFor, FEW, fillDay, fillSplit, MOST_WORKOUTS, overdone, OWN_KINDS, SPLIT_IDS, SPLITS, splitFor, splitName, startSplit, stopSplit, type Kind } from '../lib/split.ts'
import { setData, type Data, type Gear, type Routine, type SplitId } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import { RoutineForm } from './Routines.tsx'
import { inPlan, putRoutine, setPlanWorkouts } from './routines.ts'
import { list } from './words.ts'
import './plan.css'

export type PlanTask = 'choose' | 'yours'
type View = { show: 'choose' } | { show: 'yours' } | { show: 'look'; id: SplitId } | { show: 'edit'; workout: string; from: 'yours' | { look: SplitId } }

const names = (w: Routine) => w.exercises.map((e) => exerciseOf(e)?.name ?? e).join(', ')
const perWeek = (days: number[]) => `${days.join(' or ')} workouts a week`

// Choose a workout plan, look at it, change it, or make your own
export function PlanSheet({ task, data, today, onClose }: { task: PlanTask | null; data: Data; today: DateKey; onClose: () => void }) {
  const [last, setLast] = useState<PlanTask | null>(null)
  const [view, setView] = useState<View>({ show: 'choose' })
  const [draft, setDraft] = useState<Routine[]>([]) // the workouts of the plan you are looking at. Nothing is saved before you start it.
  const [gear, setGear] = useState<Gear>(data.gear)
  const [aiming, setAiming] = useState(true)
  const [problem, setProblem] = useState('')
  if (task !== last) {
    setLast(task)
    if (task) setView({ show: task })
  }
  const { split } = data
  const look = (id: SplitId) => {
    setGear(data.gear)
    setDraft(id === 'own' ? (split?.workouts ?? []) : fillSplit(data, today, id))
    setAiming(true)
    setProblem('')
    setView({ show: 'look', id })
  }
  const back = view.show === 'edit' ? () => setView(view.from === 'yours' ? { show: 'yours' } : { show: 'look', id: view.from.look }) : view.show === 'look' ? () => setView({ show: 'choose' }) : view.show === 'choose' && split && task === 'yours' ? () => setView({ show: 'yours' }) : undefined

  const start = (id: SplitId) => {
    if (!draft.length) return setProblem('Add at least one workout.')
    const aim = daysFor(id, data.trainDays)
    // Your own plan can keep workouts from the one you have now. Then it goes on where you were.
    const since = split && draft.some((w) => inPlan(data, w.id)) ? split.since : today
    undoable(id === 'own' ? 'Your own plan is set' : `${splitName(id)} is your plan now`, () => {
      setData((d) => ({ ...d, gear }))
      startSplit(id, draft, since, aiming && aim !== data.trainDays ? aim : null)
    })
    onClose()
  }
  const stop = () => {
    undoable('Plan stopped. Lin suggests exercises again', stopSplit)
    onClose()
  }

  const title = { choose: 'Choose workout plan', yours: 'Your plan', look: view.show === 'look' ? splitName(view.id) : '', edit: 'Edit workout' }[view.show]
  return (
    <Sheet open={task !== null} title={title} step={view.show === 'look' ? view.id : view.show} onClose={onClose} onBack={back}>
      {view.show === 'choose' && <Choose data={data} today={today} onLook={look} />}
      {view.show === 'yours' && split && (
        <div className="plan">
          <p className="note">{split.id === 'own' ? 'Your own plan.' : `${splitName(split.id)}.`} The workouts take turns, whatever day it is. Miss a day and nothing is skipped.</p>
          <ul className="rows">
            {split.workouts.map((w) => (
              <li key={w.id}>
                <WorkoutRow workout={w} onOpen={() => setView({ show: 'edit', workout: w.id, from: 'yours' })} />
              </li>
            ))}
          </ul>
          <div className="food-actions">
            <button type="button" className="key dark block" onClick={() => setView({ show: 'choose' })}>
              Choose another plan
            </button>
            <button type="button" className="link danger" onClick={stop}>
              Stop this plan
            </button>
          </div>
        </div>
      )}
      {view.show === 'look' && (
        <Look
          id={view.id}
          data={data}
          today={today}
          draft={draft}
          gear={gear}
          aiming={aiming}
          problem={problem}
          onDraft={(next) => {
            setDraft(next)
            setProblem('')
          }}
          onGear={(g) => {
            setGear(g)
            if (view.id !== 'own') setDraft(fillSplit(data, today, view.id, g))
          }}
          onAiming={setAiming}
          onEdit={(workout) => setView({ show: 'edit', workout, from: { look: view.id } })}
          onStart={() => start(view.id)}
        />
      )}
      {view.show === 'edit' && <Edit key={view.workout} id={view.workout} workouts={view.from === 'yours' ? (split?.workouts ?? []) : draft} data={data} onDraft={view.from === 'yours' ? null : setDraft} onDone={back!} />}
    </Sheet>
  )
}

function Choose({ data, today, onLook }: { data: Data; today: DateKey; onLook: (id: SplitId) => void }) {
  const best = splitFor(data, today)
  return (
    <div className="plan">
      <p className="note">With the same number of sets, all of these build muscle about equally well. So pick the days you can keep up.</p>
      <ul className="rows">
        {[best, ...SPLIT_IDS.filter((id) => id !== best)].map((id) => (
          <li key={id}>
            <button type="button" className="row" onClick={() => onLook(id)}>
              <span>
                <b>{SPLITS[id].name}</b>
                <small>{perWeek(SPLITS[id].days)}</small>
                <small>{SPLITS[id].about}</small>
              </span>
              {data.split?.id === id ? <strong className="swap-usual">Yours now</strong> : id === best ? <strong className="swap-usual">Lin’s pick</strong> : <ChevronRight />}
            </button>
          </li>
        ))}
        <li>
          <button type="button" className="row" onClick={() => onLook('own')}>
            <span>
              <b>Make your own</b>
              <small>{data.split ? 'Start from the plan you have now' : 'Put any workouts in the order you like'}</small>
            </span>
            {data.split?.id === 'own' ? <strong className="swap-usual">Yours now</strong> : <ChevronRight />}
          </button>
        </li>
      </ul>
    </div>
  )
}

type LookProps = { id: SplitId; data: Data; today: DateKey; draft: Routine[]; gear: Gear; aiming: boolean; problem: string; onDraft: (next: Routine[]) => void; onGear: (gear: Gear) => void; onAiming: (on: boolean) => void; onEdit: (workout: string) => void; onStart: () => void }

function Look({ id, data, today, draft, gear, aiming, problem, onDraft, onGear, onAiming, onEdit, onStart }: LookProps) {
  const aim = daysFor(id, data.trainDays)
  const few = draft.filter((w) => w.exercises.length < FEW)
  const own = id === 'own'
  const week = aiming ? aim : data.trainDays
  const much = overdone(data, draft, week)
  return (
    <div className="plan">
      {own ? <p className="note">Add workouts and put them in the order you want to do them. {data.split ? 'Nothing changes before you save.' : ''}</p> : <p className="note">{SPLITS[id].about}</p>}
      <Segmented<Gear>
        label="What you can use"
        value={gear}
        onChange={onGear}
        options={[
          { id: 'gym', label: 'Gym' },
          { id: 'dumbbells', label: 'Dumbbells' },
          { id: 'none', label: 'No gear' },
        ]}
      />
      {own ? <Builder data={data} today={today} draft={draft} gear={gear} onDraft={onDraft} onEdit={onEdit} /> : (
        <ul className="rows">
          {draft.map((w) => (
            <li key={w.id}>
              <WorkoutRow workout={w} onOpen={() => onEdit(w.id)} />
            </li>
          ))}
        </ul>
      )}
      {!own && few.length > 0 && (
        <p className="note">
          Not much fits {list(few.map((w) => w.name))} {gear === 'none' ? 'without gear' : 'with what you can use'}.{id !== 'full' && ' Full body works better then.'}
        </p>
      )}
      {much.length > 0 && (
        <p className="note">
          With {week} workouts a week, your {list(much)} {much.length === 1 && !much[0].endsWith('s') ? 'gets' : 'get'} more than 20 hard sets. Skip an exercise when {much.length === 1 && !much[0].endsWith('s') ? 'it’s' : 'they’re'} still sore.
        </p>
      )}
      {!own && aim !== data.trainDays && (
        <label className="ask-tick">
          <input type="checkbox" checked={aiming} onChange={(e) => onAiming(e.target.checked)} />
          <span>
            Aim for {aim} workouts a week
            <small>Your goal is {data.trainDays} now.</small>
          </span>
        </label>
      )}
      <p className="problem" role="alert">
        {problem}
      </p>
      <button type="button" className="key block" onClick={onStart}>
        {own ? 'Save your plan' : data.split?.id === id ? 'Start it over' : data.split ? 'Switch to this plan' : 'Start this plan'}
      </button>
      {!own && <p className="note plan-after">{data.split ? 'This takes the place of your plan. ' : ''}Tap a workout to change its exercises, now or later. Your saved workouts stay as they are.</p>}
    </div>
  )
}

function Builder({ data, today, draft, gear, onDraft, onEdit }: { data: Data; today: DateKey; draft: Routine[]; gear: Gear; onDraft: (next: Routine[]) => void; onEdit: (workout: string) => void }) {
  // "Push" and then "Push 2"
  const free = (name: string) => {
    const taken = (n: string) => draft.some((w) => w.name.toLowerCase() === n.toLowerCase())
    let n = 2
    while (taken(`${name} ${n}`)) n++
    return taken(name) ? `${name} ${n}` : name
  }
  const add = (value: string) => {
    const saved = data.routines.find((r) => r.id === value)
    const [name, kind] = saved ? [saved.name, null] : OWN_KINDS.find(([, k]) => k === value)!
    onDraft([...draft, { id: newId(), name: free(name), exercises: saved?.exercises ?? fillDay(data, today, kind as Kind, gear, draft.flatMap((w) => w.exercises)) }])
  }
  const able = OWN_KINDS.filter(([, kind]) => fillDay(data, today, kind, gear).length > 0)
  return (
    <>
      {draft.length > 0 && (
        <ol className="routine-exercises" aria-label="Workouts in your plan">
          <AnimatePresence initial={false}>
            {draft.map((w, i) => (
              <motion.li key={w.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={settle}>
                <button type="button" className="plan-open" aria-label={`Change ${w.name}`} onClick={() => onEdit(w.id)}>
                  <b>{w.name}</b>
                  <small>{names(w)}</small>
                </button>
                <button type="button" className="round" aria-label={`Move ${w.name} up`} disabled={i === 0} onClick={() => onDraft(move(draft, i, i - 1))}>
                  <ArrowUp />
                </button>
                <button type="button" className="round down" aria-label={`Move ${w.name} down`} disabled={i === draft.length - 1} onClick={() => onDraft(move(draft, i, i + 1))}>
                  <ArrowUp />
                </button>
                <button type="button" className="round" aria-label={`Remove ${w.name}`} onClick={() => onDraft(draft.filter((x) => x.id !== w.id))}>
                  <Close />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
      {draft.length < MOST_WORKOUTS && (
        <label className="field">
          <span>Add a workout</span>
          <select value="" onChange={(e) => e.target.value && add(e.target.value)}>
            <option value="">Choose one</option>
            <optgroup label="Lin picks the exercises">
              {able.map(([name, kind]) => (
                <option key={kind} value={kind}>
                  {name}
                </option>
              ))}
            </optgroup>
            {data.routines.length > 0 && (
              <optgroup label="Your saved workouts">
                {data.routines.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
      )}
    </>
  )
}

function WorkoutRow({ workout, onOpen }: { workout: Routine; onOpen: () => void }) {
  return (
    <button type="button" className="row" aria-label={`Change ${workout.name}`} onClick={onOpen}>
      <span>
        <b>{workout.name}</b>
        <small>{names(workout)}</small>
      </span>
      <ChevronRight />
    </button>
  )
}

// `onDraft` = a plan that hasn't started yet, so nothing is saved
function Edit({ id, workouts, data, onDraft, onDone }: { id: string; workouts: Routine[]; data: Data; onDraft: ((next: Routine[]) => void) | null; onDone: () => void }) {
  const workout = workouts.find((w) => w.id === id)
  if (!workout) return null
  const save = (name: string, exercises: string[]) => {
    const next = { id, name, exercises }
    if (onDraft) onDraft(workouts.map((w) => (w.id === id ? next : w)))
    else undoable('Changes saved', () => putRoutine(next))
    onDone()
  }
  const drop = () => {
    const rest = workouts.filter((w) => w.id !== id)
    if (onDraft) onDraft(rest)
    else undoable(`Took ${workout.name} out of your plan`, () => setPlanWorkouts(rest))
    onDone()
  }
  return <RoutineForm routine={workout} data={data} others={workouts.filter((w) => w.id !== id)} onSave={save} drop={workouts.length > 1 ? { label: 'Take it out of the plan', onDrop: drop } : undefined} />
}
