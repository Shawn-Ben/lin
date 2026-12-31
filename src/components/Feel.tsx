import { useState, type FormEvent } from 'react'
import type { DateKey } from '../lib/dates.ts'
import { startFrom, tipsFor, tiredForWeeks, type Tip } from '../lib/feel.ts'
import { newId } from '../lib/id.ts'
import { dayOf, logToday, setData, type Data, type Feeling } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import { Segmented } from './Segmented.tsx'
import { Sheet } from './Sheet.tsx'
import { Stepper } from './Stepper.tsx'
import './Feel.css'

export type FeelTask = { feeling: Exclude<Feeling, 'good'> | null } // null = still has to choose
type Props = { data: Data; today: DateKey }

const FEELINGS: { id: Feeling; name: string }[] = [
  { id: 'good', name: 'Good' },
  { id: 'sleepy', name: 'Sleepy' },
  { id: 'low', name: 'Low energy' },
]

function saveFeeling(feeling: Feeling, change: { sleep?: number } = {}) {
  const now = new Date()
  const feel = { id: newId(), feeling, at: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` }
  logToday((day) => ({ ...change, feels: [...(day.feels ?? []), feel] }))
}

function Choices({ onPick }: { onPick: (feeling: Exclude<Feeling, 'good'>) => void }) {
  return (
    <div className="feel-keys">
      {FEELINGS.map(({ id, name }) => (
        <button key={id} type="button" className="key dark" onClick={() => (id === 'good' ? undoable('Good to hear', () => saveFeeling('good')) : onPick(id))}>
          {name}
        </button>
      ))}
    </div>
  )
}

// On Home until it's answered once that day. After that it's in the + menu.
export function FeelCard({ data, today, onFeel }: Props & { onFeel: (task: FeelTask) => void }) {
  if (dayOf(data, today).feels?.length) return null
  return (
    <section className="feel-card" aria-labelledby="feel-title">
      <h2 id="feel-title">How are you feeling?</h2>
      <Choices onPick={(feeling) => onFeel({ feeling })} />
    </section>
  )
}

export function FeelSheet({ task, onTask, ...props }: Props & { task: FeelTask | null; onTask: (task: FeelTask | null) => void }) {
  const [shown, setShown] = useState<FeelTask>({ feeling: null }) // keeps its content while it slides away
  if (task && task !== shown) setShown(task)
  const close = () => onTask(null)
  return (
    <Sheet open={task !== null} title={shown.feeling === null ? 'How are you feeling?' : shown.feeling === 'sleepy' ? 'Feeling sleepy' : 'Low energy'} onClose={close}>
      {shown.feeling === null ? (
        <div onClick={(e) => (e.target as HTMLElement).closest('button')?.textContent === 'Good' && close()}>
          <Choices onPick={(feeling) => onTask({ feeling })} />
        </div>
      ) : (
        <Check key={shown.feeling} feeling={shown.feeling} {...props} onDone={close} />
      )}
    </Sheet>
  )
}

type YesNo = 'yes' | 'no'
const YES_NO: { id: YesNo; label: string }[] = [
  { id: 'no', label: 'No' },
  { id: 'yes', label: 'Yes' },
]

function Check({ data, today, feeling, onDone }: Props & { feeling: Exclude<Feeling, 'good'>; onDone: () => void }) {
  const [start] = useState(() => startFrom(data, today))
  const [danger, setDanger] = useState(false)
  const [diabetes, setDiabetes] = useState<YesNo>(data.diabetes ? 'yes' : 'no')
  const [sleep, setSleep] = useState(start.sleep || 7)
  const [ate, setAte] = useState<YesNo>(start.ateLately ? 'yes' : 'no')
  const [bedtime, setBedtime] = useState(data.bedtime)
  const [tips, setTips] = useState<Tip[] | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const now = new Date()
    setTips(tipsFor({ feeling, danger, diabetes: diabetes === 'yes', sleep, ateLately: ate === 'yes', hour: now.getHours() + now.getMinutes() / 60, bedtime, adult: start.adult, care: start.care }))
    const save = () => {
      saveFeeling(feeling, danger ? {} : { sleep })
      if (!danger) setData((d) => ({ ...d, diabetes: diabetes === 'yes', bedtime }))
    }
    undoable('Your answers are saved', save, { also: () => setTips(null) })
  }

  if (tips)
    return (
      <div className="feel-tips" role="status">
        <ul>
          {tips.map((t) => (
            <li key={t.title}>
              <h3>{t.title}</h3>
              <p>{t.text}</p>
            </li>
          ))}
          {!danger && tiredForWeeks(data, today) && (
            <li>
              <h3>See a doctor about this</h3>
              <p>You’ve been tired on most days for two weeks. That’s worth a check-up, because many causes are easy to find and treat.</p>
            </li>
          )}
        </ul>
        <p className="note">General tips, not medical advice.</p>
        <button type="button" className="key block" onClick={onDone}>
          Done
        </button>
      </div>
    )
  return (
    <form className="feel-form" onSubmit={submit}>
      <label className="ask-tick">
        <input type="checkbox" checked={danger} onChange={(e) => setDanger(e.target.checked)} />
        <span>
          Something feels wrong
          <small>Fainting, chest pain, confusion or trouble breathing</small>
        </span>
      </label>
      {!danger && (
        <>
          <Stepper label="Slept last night" value={sleep} unit="h" min={0.5} max={14} step={0.5} onChange={setSleep} />
          <div className="feel-ask">
            <p>Did you eat in the last 3 hours?</p>
            <Segmented label="Did you eat in the last 3 hours?" value={ate} onChange={setAte} options={YES_NO} />
          </div>
          <div className="feel-ask">
            <p>Do you take medicine for diabetes?</p>
            <Segmented label="Do you take medicine for diabetes?" value={diabetes} onChange={setDiabetes} options={YES_NO} />
          </div>
          <label className="field">
            <span>When do you go to bed?</span>
            <input type="time" value={bedtime} onChange={(e) => e.target.value && setBedtime(e.target.value)} />
          </label>
        </>
      )}
      <button type="submit" className="key block">
        Show me what may help
      </button>
    </form>
  )
}
