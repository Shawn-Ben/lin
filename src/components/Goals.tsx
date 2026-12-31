import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { daysInMonth, MONTHS, toKey, WEEKDAYS, WEEKDAYS_SHORT, type DateKey } from '../lib/dates.ts'
import { newId, timeOf } from '../lib/id.ts'
import { settle } from '../lib/motion.ts'
import { describeDay, describeRepeat, isDue, nextDue, type Goal, type Repeat } from '../lib/repeat.ts'
import { isTicked, removeGoal, saveGoal, toggleGoal, type Data } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import { Check, Close, Plus } from './Icons.tsx'
import { Segmented } from './Segmented.tsx'
import { Sheet } from './Sheet.tsx'
import './Goals.css'

const short = (title: string) => `“${title.length > 22 ? `${title.slice(0, 20)}…` : title}”`
const tick = (goal: Goal, ticked: boolean, day?: DateKey) => undoable(`${short(goal.title)} ${ticked ? 'unticked' : 'done'}`, () => toggleGoal(goal, day), { steps: `goal ${goal.id} ${day}` })

export function Goals({ data, today }: { data: Data; today: DateKey }) {
  const [editing, setEditing] = useState<Goal | 'new' | null>(null)
  // Keeps the form's content while the sheet slides away
  const [form, setForm] = useState<{ goal: Goal | null; key: number }>({ goal: null, key: 0 })
  const open = (goal: Goal | 'new') => {
    setForm((f) => ({ goal: goal === 'new' ? null : goal, key: f.key + 1 }))
    setEditing(goal)
  }

  const due = data.goals.filter((g) => isDue(g.repeat, today))
  const later = data.goals
    .filter((g) => !due.includes(g))
    .map((g) => ({ goal: g, next: nextDue(g.repeat, today)! }))
    .sort((a, b) => a.next.localeCompare(b.next))

  return (
    <section className="goals" aria-labelledby="goals-title">
      <div className="goals-top">
        <h2 id="goals-title">Goals</h2>
        <button type="button" className="key dark small" onClick={() => open('new')}>
          <Plus /> Add goal
        </button>
      </div>
      {data.goals.length === 0 && <p className="empty">Add something you want to repeat, like stretching or meal prep. Finishing one lights today’s flame.</p>}
      <ul>
        <AnimatePresence initial={false}>
          {due.map((g) => (
            <Row key={g.id} goal={g} note={describeRepeat(g.repeat)} ticked={isTicked(data, g, today)} onOpen={() => open(g)} />
          ))}
        </AnimatePresence>
      </ul>
      {later.length > 0 && (
        <>
          <h3>Coming up</h3>
          <ul>
            <AnimatePresence initial={false}>
              {later.map(({ goal, next }) => (
                <Row key={goal.id} goal={goal} note={`${describeDay(next, today)}. ${describeRepeat(goal.repeat)}`} onOpen={() => open(goal)} />
              ))}
            </AnimatePresence>
          </ul>
        </>
      )}
      <Sheet open={editing !== null} title={form.goal ? 'Edit goal' : 'New goal'} onClose={() => setEditing(null)}>
        <GoalForm key={form.key} goal={form.goal} onClose={() => setEditing(null)} />
      </Sheet>
    </section>
  )
}

function Row({ goal, note, ticked, onOpen }: { goal: Goal; note: string; ticked?: boolean; onOpen: () => void }) {
  return (
    <motion.li layout className={ticked ? 'goal done' : 'goal'} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }} transition={settle}>
      {ticked !== undefined && (
        <button type="button" className="goal-tick" role="checkbox" aria-checked={ticked} aria-label={goal.title} onClick={() => tick(goal, ticked)}>
          <span>
            <Check />
          </span>
        </button>
      )}
      <button type="button" className="goal-text" aria-label={`Edit ${goal.title}. ${note}`} onClick={onOpen}>
        <b>{goal.title}</b>
        <small>{note}</small>
      </button>
    </motion.li>
  )
}

// Ticks for an earlier day. Goals that were made after it are left out.
export function PastGoals({ data, day }: { data: Data; day: DateKey }) {
  const goals = data.goals.filter((g) => isTicked(data, g, day) || (isDue(g.repeat, day) && !(toKey(new Date(timeOf(g.id))) > day)))
  if (!goals.length) return null
  return (
    <section className="goals past" aria-labelledby="goals-title">
      <h2 id="goals-title">Goals</h2>
      <ul>
        {goals.map((g) => {
          const ticked = isTicked(data, g, day)
          return (
            <li key={g.id} className={ticked ? 'goal done' : 'goal'}>
              <button type="button" className="goal-line" role="checkbox" aria-checked={ticked} onClick={() => tick(g, ticked, day)}>
                <span className="goal-tick">
                  <span>
                    <Check />
                  </span>
                </span>
                <span className="goal-text">
                  <b>{g.title}</b>
                  <small>{describeRepeat(g.repeat)}</small>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

type Every = Repeat['every']

function GoalForm({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const start = goal?.repeat
  const [title, setTitle] = useState(goal?.title ?? '')
  const [every, setEvery] = useState<Every>(start?.every ?? 'day')
  const [week, setWeek] = useState<number[]>(start?.every === 'week' ? start.on : [])
  const [month, setMonth] = useState<number[]>(start?.every === 'month' ? start.on : [])
  const [year, setYear] = useState<string[]>(start?.every === 'year' ? start.on : [])
  const [problem, setProblem] = useState('')

  const repeat: Repeat =
    every === 'day' ? { every } : every === 'week' ? { every, on: week } : every === 'month' ? { every, on: month } : { every, on: year }
  const flip = (list: number[], n: number) => (list.includes(n) ? list.filter((x) => x !== n) : [...list, n])

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!title.trim()) {
      setProblem('Give your goal a name.')
      e.currentTarget.querySelector('input')?.focus()
      return
    }
    undoable(goal ? 'Goal saved' : 'Goal added', () => saveGoal({ id: goal?.id ?? newId(), title: title.trim(), repeat }))
    onClose()
  }
  const remove = () => {
    undoable(`Deleted ${short(goal!.title)}`, () => removeGoal(goal!.id))
    onClose()
  }

  return (
    <form className="goal-form" onSubmit={submit} noValidate>
      <label className="field">
        <span>Goal</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} autoComplete="off" aria-invalid={Boolean(problem && !title.trim()) || undefined} />
      </label>
      <p className="problem" role="alert">
        {title.trim() ? '' : problem}
      </p>
      <div className="field">
        <span>Repeats</span>
        <Segmented<Every>
          label="Repeats"
          value={every}
          onChange={setEvery}
          options={[
            { id: 'day', label: 'Daily' },
            { id: 'week', label: 'Weekly' },
            { id: 'month', label: 'Monthly' },
            { id: 'year', label: 'Yearly' },
          ]}
        />
      </div>
      {every === 'week' && (
        <div className="field">
          <span>On these days, or none for any day</span>
          <div className="day-keys">
            {WEEKDAYS.map((d, i) => (
              <button key={d} type="button" className="key dark" aria-pressed={week.includes(i)} aria-label={d} onClick={() => setWeek((w) => flip(w, i))}>
                {WEEKDAYS_SHORT[i]}
              </button>
            ))}
          </div>
        </div>
      )}
      {every === 'month' && (
        <div className="field">
          <span>On these dates, or none for any day</span>
          <div className="day-keys">
            {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" className="key dark" aria-pressed={month.includes(n)} onClick={() => setMonth((m) => flip(m, n))}>
                {n}
              </button>
            ))}
          </div>
          {month.some((n) => n > 28) && <p className="note">In shorter months, this falls on the last day.</p>}
        </div>
      )}
      {every === 'year' && <YearDates dates={year} onChange={setYear} />}
      <p className="repeat-says" aria-live="polite">
        {describeRepeat(repeat)}
      </p>
      <div className="goal-actions">
        <button type="submit" className="key block">
          {goal ? 'Save goal' : 'Add goal'}
        </button>
        {goal && (
          <button type="button" className="link" onClick={remove}>
            Delete goal
          </button>
        )}
      </div>
    </form>
  )
}

function YearDates({ dates, onChange }: { dates: string[]; onChange: (change: (dates: string[]) => string[]) => void }) {
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [day, setDay] = useState(() => new Date().getDate())
  const last = daysInMonth(2028, month) // a leap year, so Feb 29 can be picked
  const pad = (n: number) => String(n).padStart(2, '0')
  const add = () => {
    const date = `${pad(month)}-${pad(Math.min(day, last))}`
    onChange((list) => (list.includes(date) ? list : [...list, date].sort()))
  }
  return (
    <div className="field">
      <span>On these dates, or none for any day</span>
      <div className="date-add">
        <select className="box" aria-label="Month" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
          {MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        <select className="box" aria-label="Day" value={Math.min(day, last)} onChange={(e) => setDay(Number(e.target.value))}>
          {Array.from({ length: last }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
        <button type="button" className="key dark small" onClick={add}>
          Add date
        </button>
      </div>
      {dates.length > 0 && (
        <ul className="date-list">
          {dates.map((d) => {
            const name = `${MONTHS[Number(d.slice(0, 2)) - 1]} ${Number(d.slice(3))}`
            return (
              <li key={d}>
                <button type="button" aria-label={`Remove ${name}`} onClick={() => onChange((list) => list.filter((x) => x !== d))}>
                  {name} <Close />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
