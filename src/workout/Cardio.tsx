import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Plus } from '../components/Icons.tsx'
import { NumberField } from '../components/NumberField.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { Ticks } from '../components/Ticks.tsx'
import { beaten, CARDIO, cardioBests, clock, describe, entries, hours, KINDS, kmPerHour, speedOf, weekTotals } from '../lib/cardio.ts'
import type { DateKey } from '../lib/dates.ts'
import { newId } from '../lib/id.ts'
import { settle } from '../lib/motion.ts'
import { cardioWeek, type Move } from '../lib/move.ts'
import { show } from '../lib/number.ts'
import { describeDay } from '../lib/repeat.ts'
import { dayOf, setCardio, type Cardio, type CardioKind, type Data } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import './Progress.css'
import './Cardio.css'

export type CardioTask = { id: string | null; start?: Move } // null = a new one, that can start with what Lin suggested

// The runs, walks and rides of one day
export function CardioRows({ data, day, onOpen }: { data: Data; day: DateKey; onOpen: (task: CardioTask) => void }) {
  return (
    <ul className="rows">
      <AnimatePresence initial={false}>
        {(dayOf(data, day).cardio ?? []).map((c) => (
          <motion.li key={c.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={settle}>
            <button type="button" className="row" onClick={() => onOpen({ id: c.id })}>
              <span>
                <b>{CARDIO[c.kind].name}</b>
                <small>{[clock(c.seconds), speedOf(c)].filter(Boolean).join(', ')}</small>
              </span>
              <strong>{c.km ? `${show(c.km, 2)} km` : hours(c.seconds)}</strong>
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}

export function CardioSection({ data, today, onOpen }: { data: Data; today: DateKey; onOpen: (task: CardioTask) => void }) {
  const week = weekTotals(data, today)
  const bests = cardioBests(entries(data, today))
  const goal = cardioWeek(data, today)
  const on = (day: DateKey) => describeDay(day, today)
  return (
    <section className="section cardio" aria-labelledby="cardio-title">
      <div className="section-top">
        <h2 id="cardio-title">Cardio</h2>
        {week.times > 0 && (
          <p>
            <b>{week.km ? `${show(week.km)} km` : hours(week.seconds)}</b> this week{week.km ? ` in ${hours(week.seconds)}` : ''}
          </p>
        )}
      </div>
      {goal && (
        <div className="cardio-goal">
          <p>{goal.done >= goal.goal ? `${show(goal.done, 0)} minutes this week. You reached your ${goal.goal}.` : `${show(goal.done, 0)} of ${goal.goal} minutes this week`}</p>
          <Ticks count={36} value={goal.done / goal.goal} />
        </div>
      )}
      {!dayOf(data, today).cardio?.length && <p className="empty">Nothing today. Runs and rides count as a workout, and walks add to your exercise minutes.{goal && ' A minute of running counts as two here.'}</p>}
      <CardioRows data={data} day={today} onOpen={onOpen} />
      <button type="button" className="key dark block" onClick={() => onOpen({ id: null })}>
        <Plus /> Add a run, walk or ride
      </button>
      {bests.length > 0 && (
        <details className="tips">
          <summary>Personal bests</summary>
          {bests.map(({ kind, far, long, fast }) => (
            <dl className="bests" key={kind}>
              <div>
                <dt>
                  Longest {CARDIO[kind].name.toLowerCase()}
                  <small>{on((far ?? long).day)}</small>
                </dt>
                <dd>{far ? `${show(far.km!, 2)} km` : hours(long.seconds)}</dd>
              </div>
              {fast && (
                <div>
                  <dt>
                    Fastest {CARDIO[kind].name.toLowerCase()}
                    <small>
                      {show(fast.km!, 2)} km, {on(fast.day)}
                    </small>
                  </dt>
                  <dd>{speedOf(fast)}</dd>
                </div>
              )}
            </dl>
          ))}
        </details>
      )}
    </section>
  )
}

type Props = { data: Data; day: DateKey; about?: string; onClose: () => void }

export function CardioSheet({ task, ...props }: Props & { task: CardioTask | null }) {
  const [shown, setShown] = useState(task) // keeps its content while it slides away
  if (task && task !== shown) setShown(task)
  return (
    <Sheet open={task !== null} title={shown?.id ? 'Edit cardio' : 'Add cardio'} about={props.about} onClose={props.onClose}>
      {shown && <Form key={`${props.day} ${shown.id}`} id={shown.id} start={shown.start} {...props} />}
    </Sheet>
  )
}

function Form({ id, start, data, day, about, onClose }: Props & CardioTask) {
  const before = id ? dayOf(data, day).cardio?.find((c) => c.id === id) : undefined
  const last = entries(data, day).at(-1)
  const [kind, setKind] = useState<CardioKind>(before?.kind ?? start?.kind ?? last?.kind ?? 'run')
  const [km, setKm] = useState(before?.km ?? null)
  const [minutes, setMinutes] = useState(before ? Math.floor(before.seconds / 60) : (start?.minutes ?? null))
  const [seconds, setSeconds] = useState(before ? before.seconds % 60 || null : null)
  const [problem, setProblem] = useState('')
  const time = (minutes ?? 0) * 60 + (seconds ?? 0)
  const now = { kind, km: km || null, seconds: time }
  const speed = time ? speedOf(now) : null
  const fast = (kmPerHour(now) ?? 0) > CARDIO[kind].tooFast

  const put = (c: Cardio) => setCardio((list) => (list.some((x) => x.id === c.id) ? list.map((x) => (x.id === c.id ? c : x)) : [...list, c]), day)
  const drop = (id: string) => setCardio((list) => list.filter((c) => c.id !== id), day)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (time < 60) return setProblem('Enter how long it took. At least 1 minute.')
    const c: Cardio = { id: id ?? newId(), ...now }
    const best = beaten({ ...c, day }, entries(data, day))
    put(c)
    showToast(`${CARDIO[kind].name} saved. ${best ?? describe(c)}`, () => (before ? put(before) : drop(c.id)))
    onClose()
  }
  const remove = () => {
    drop(before!.id)
    showToast(`${CARDIO[before!.kind].name} removed`, () => put(before!))
    onClose()
  }

  return (
    <form className="sets-form" onSubmit={submit} noValidate>
      <Segmented<CardioKind> label="What did you do?" value={kind} onChange={setKind} options={KINDS.map((k) => ({ id: k, label: CARDIO[k].name }))} />
      <NumberField label="Distance in km, if you know it" places={2} value={km} max={500} onChange={setKm} />
      <div>
        <div className="two-fields">
          <NumberField
            whole
            label="Minutes"
            value={minutes}
            max={1440}
            invalid={problem !== ''}
            onChange={(n) => {
              setMinutes(n)
              setProblem('')
            }}
          />
          <NumberField
            whole
            label="Seconds"
            placeholder="0"
            value={seconds}
            max={59}
            onChange={(n) => {
              setSeconds(n)
              setProblem('')
            }}
          />
        </div>
        <p className="problem" role="alert">
          {problem}
        </p>
      </div>
      {speed && (
        <p className="pace">
          <strong>{speed}</strong>
          {fast && <small>That’s very fast. Check the distance and the time.</small>}
        </p>
      )}
      <p className="note">
        Adds {Math.round(time / 60) || 'its'} minutes to your exercise.{' '}
        {kind === 'walk' ? 'A walk doesn’t count as a workout for your week.' : `A ${kind} counts as a workout for your week.`}
      </p>
      <div className="food-actions">
        <button type="submit" className="key block">
          Save {CARDIO[kind].name.toLowerCase()}
        </button>
        {before && (
          <button type="button" className="link danger" onClick={remove}>
            Remove from {about ? 'this day' : 'today'}
          </button>
        )}
      </div>
    </form>
  )
}
