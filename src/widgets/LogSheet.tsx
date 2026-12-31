import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Sheet } from '../components/Sheet.tsx'
import { Stepper } from '../components/Stepper.tsx'
import { NOTHING } from '../engine/food.ts'
import type { DateKey } from '../lib/dates.ts'
import { newId } from '../lib/id.ts'
import { asksGoal } from '../lib/newPlan.ts'
import { parseNumber, show } from '../lib/number.ts'
import { cardioMinutes, dayOf, logOn, setData, setFoods, setTarget, type Data, type Day, type TargetId, type WidgetId } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { undoable } from '../lib/undo.ts'
import { goalOn } from '../lib/treats.ts'
import { infoOf } from './info.ts'
import { logWater } from './water.ts'
import { WeightChart } from './WeightChart.tsx'
import './LogSheet.css'

// Calories stop at 1,200, the floor in the approved spec
const TARGET_RANGE: Record<TargetId, { min: number; max: number; step: number }> = {
  kcal: { min: 1200, max: 6000, step: 50 },
  protein: { min: 40, max: 300, step: 5 },
  water: { min: 1000, max: 6000, step: 250 },
  steps: { min: 1000, max: 40000, step: 500 },
  workout: { min: 5, max: 240, step: 5 },
  sleep: { min: 5, max: 12, step: 0.5 },
}

// `about` names the day when it isn't today
type Props = { id: WidgetId | null; data: Data; day: DateKey; about?: string; onClose: () => void; onMore: () => void; onWeighed: () => void; onUnweighed: () => void }

export function LogSheet({ id, data, day, about, onClose, onMore, onWeighed, onUnweighed }: Props) {
  // Remembers the last widget so the sheet keeps its content while it slides away
  const [shown, setShown] = useState<WidgetId>('calories')
  if (id && id !== shown) setShown(id)
  const info = infoOf(shown)
  const target = info.target
  return (
    <Sheet open={id !== null} title={info.name} about={about} onClose={onClose}>
      {shown === 'weight' && !about && <WeightChart data={data} today={day} />}
      {about && !EATEN.includes(shown) ? <Fix key={`${shown} ${day}`} id={shown} data={data} day={day} onClose={onClose} /> : <Form id={shown} data={data} day={day} about={about} onClose={onClose} onMore={onMore} onWeighed={onWeighed} onUnweighed={onUnweighed} />}
      {target && !about && (
        <div className="sheet-goal">
          <Stepper label="Daily goal" value={data.targets[target]} unit={info.unit} {...TARGET_RANGE[target]} onChange={(n) => undoable(`Daily goal: ${show(n)} ${info.unit}`.trim(), () => setTarget(target, n), { steps: `target ${target}` })} />
          {target === 'water' && (
            <>
              <Stepper label="Your glass" value={data.glass} unit="ml" min={50} max={1000} step={10} onChange={(glass) => undoable(`Your glass is ${glass} ml`, () => setData((d) => ({ ...d, glass })), { steps: 'glass' })} />
              <p className="note">The + on the water card adds one glass.</p>
            </>
          )}
          {target === 'kcal' && goalOn(data, day) !== data.targets.kcal && <p className="note">Today it’s {show(goalOn(data, day), 0)} kcal, because of your planned treat meal.</p>}
          {(target === 'kcal' || target === 'protein') && <p className="note">{typeof data.answers === 'object' && data.answers?.planned ? 'Worked out from your answers. Change it here any time.' : 'A starting number. Answer the 6 questions in your profile to get your own.'}</p>}
        </div>
      )}
    </Sheet>
  )
}

// These add to the food list, on any day
const EATEN: WidgetId[] = ['calories', 'protein']

// On an earlier day you set the whole number, so a mistake can be made smaller as well as bigger
const TOTAL = {
  water: { label: 'Water that day (ml)', max: 10000, zero: true },
  steps: { label: 'Steps that day', max: 150000, zero: true },
  workout: { label: 'Minutes of exercise that day', max: 600, zero: true },
  sleep: { label: 'Hours slept the night before', max: 24, zero: true },
  weight: { label: 'Weight that day (kg)', min: 25, max: 350 },
}
type TotalId = keyof typeof TOTAL

function Fix({ id, data, day, onClose }: Pick<Props, 'data' | 'day' | 'onClose'> & { id: WidgetId }) {
  const now = dayOf(data, day)
  if (!(id in TOTAL)) return null
  const key = id as TotalId
  const least = key === 'workout' ? cardioMinutes(now) : 0 // the runs, walks and rides of that day are already in it
  const save = (value: number | null, said: string) => {
    const before = now[key]
    logOn(day, () => ({ [key]: value }))
    showToast(said, () => logOn(day, () => ({ [key]: before })))
    onClose()
  }
  return (
    <Amounts fields={[{ name: key, start: now[key] ?? 0, ...TOTAL[key], ...(least ? { min: least } : {}) }]} action="Save" onSubmit={([n]) => save(key === 'weight' || key === 'sleep' ? Math.round(n! * 10) / 10 : Math.round(n!), `${infoOf(id).name} saved`)}>
      {least > 0 && <p className="note">{least} of these are from your cardio. To change those, tap them under Workout.</p>}
      {key === 'weight' && now.weight !== null && (
        <button type="button" className="link danger" onClick={() => save(null, 'Weigh-in removed')}>
          Remove this weigh-in
        </button>
      )}
    </Amounts>
  )
}

function Form({ id, data, day: on, about, onClose, onMore, onWeighed, onUnweighed }: Props & { id: WidgetId }) {
  const day = dayOf(data, on)

  // Goes into the day's food list too, so it can be fixed or deleted there
  const eat = (kcal: number | null, protein: number | null, said: string) => {
    const food = { id: newId(), name: 'Quick add', amount: null, unit: 'g', nutrition: { ...NOTHING, kcal, protein }, source: 'typed' } as const
    setFoods((foods) => [...foods, food], on)
    showToast(about ? `${said} to ${about.replace(/^Y/, 'y')}` : said, () => setFoods((foods) => foods.filter((f) => f.id !== food.id), on))
    onClose()
  }
  const exercise = (minutes: number) => {
    logOn(on, (d) => ({ workout: d.workout + minutes }))
    showToast(`Added ${minutes} minutes`, () => logOn(on, (d) => ({ workout: Math.max(0, d.workout - minutes) })))
    onClose()
  }
  const set = (change: Partial<Day>, said: string) => {
    const before = Object.fromEntries(Object.keys(change).map((k) => [k, day[k as keyof Day]])) as Partial<Day>
    logOn(on, () => change)
    showToast(said, () => logOn(on, () => before))
    onClose()
  }
  // Asks what they want now, like after a weigh-in anywhere else.
  const weigh = (weight: number) => {
    undoable('Weight saved', () => logOn(on, () => ({ weight: Math.round(weight * 10) / 10 })), { also: onUnweighed })
    onWeighed()
  }
  const water = (ml: number) => {
    logWater(ml)
    onClose()
  }

  if (id === 'water')
    return (
      <>
        <Quick amounts={[1, 2, 3].map((n) => n * data.glass)} unit="ml" onPick={water} />
        <Amounts fields={[{ name: 'ml', label: 'Another amount (ml)', max: 3000 }]} action="Add water" onSubmit={([ml]) => water(ml!)} />
      </>
    )
  if (id === 'protein')
    return (
      <>
        <Quick amounts={[10, 20, 30, 40]} unit="g" onPick={(g) => eat(null, g, `Added ${g} g of protein`)} />
        <Amounts fields={[{ name: 'g', label: 'Another amount (g)', max: 250 }]} action="Add protein" onSubmit={([g]) => eat(null, g!, `Added ${g} g of protein`)} />
      </>
    )
  if (id === 'workout')
    return (
      <>
        <Quick amounts={[10, 20, 30, 45]} unit="min" onPick={exercise} />
        <Amounts fields={[{ name: 'min', label: 'Another amount (minutes)', max: 600 }]} action="Add minutes" onSubmit={([m]) => exercise(m!)} />
      </>
    )
  if (id === 'calories')
    return (
      <Amounts
        fields={[
          { name: 'kcal', label: 'Calories (kcal)', max: 5000 },
          { name: 'protein', label: 'Protein (g), if you know it', max: 250, optional: true },
        ]}
        action="Add food"
        onSubmit={([kcal, protein]) => eat(kcal!, protein, `Added ${kcal!.toLocaleString('en-US')} kcal`)}
      >
        <button type="button" className="link" onClick={onMore}>
          Add a name, carbs, fat and more
        </button>
      </Amounts>
    )
  if (id === 'steps')
    return (
      <Amounts fields={[{ name: 'steps', label: 'Steps so far today', max: 150000, start: day.steps, zero: true }]} action="Save steps" onSubmit={([steps]) => set({ steps: Math.round(steps!) }, 'Steps saved')}>
        <p className="note">Websites can’t read Apple Health, so copy today’s total from the Fitness app.</p>
      </Amounts>
    )
  if (id === 'sleep')
    return <Amounts fields={[{ name: 'hours', label: 'Hours slept last night', max: 24, start: day.sleep, zero: true }]} action="Save sleep" onSubmit={([sleep]) => set({ sleep: sleep! }, 'Sleep saved')} />
  return (
      <Amounts fields={[{ name: 'kg', label: 'Weight today (kg)', min: 25, max: 350, start: day.weight ?? 0 }]} action="Save weight" onSubmit={([weight]) => (asksGoal(data) ? weigh(weight!) : set({ weight: weight! }, 'Weight saved'))}>
        <p className="note">Daily ups and downs are mostly water and food. The line shows your 7-day average.</p>
      </Amounts>
    )
}

function Quick({ amounts, unit, onPick }: { amounts: number[]; unit: string; onPick: (n: number) => void }) {
  return (
    <div className="quick">
      {amounts.map((n) => (
        <button key={n} type="button" className="key dark" aria-label={`Add ${n} ${unit}`} onClick={() => onPick(n)}>
          <span>
            {n} <small>{unit}</small>
          </span>
        </button>
      ))}
    </div>
  )
}

type Amount = { name: string; label: string; min?: number; max: number; start?: number; optional?: boolean; zero?: boolean }

function Amounts({ fields, action, onSubmit, children }: { fields: Amount[]; action: string; onSubmit: (values: (number | null)[]) => void; children?: ReactNode }) {
  const [text, setText] = useState(() => fields.map((f) => (f.start ? String(f.start) : '')))
  const [problem, setProblem] = useState<{ i: number; text: string } | null>(null)
  const problemId = useId()

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const values = text.map((t) => (t.trim() === '' ? null : (parseNumber(t) ?? NaN)))
    const i = values.findIndex((v, k) => {
      const f = fields[k]
      if (v === null) return !f.optional
      return !Number.isFinite(v) || v < (f.min ?? 0) || v > f.max || (v === 0 && !f.zero && !f.optional)
    })
    if (i < 0) return onSubmit(values)
    const { min, max, zero } = fields[i]
    setProblem({ i, text: `Enter a number from ${min ?? (zero ? 0 : 1)} to ${max.toLocaleString('en-US')}.` })
    ;(e.currentTarget.elements.namedItem(fields[i].name) as HTMLInputElement).focus()
  }

  return (
    <form className="amounts" onSubmit={submit} noValidate>
      {fields.map((f, i) => (
        <label className="field" key={f.name}>
          <span>{f.label}</span>
          <input
            name={f.name}
            inputMode="decimal"
            autoComplete="off"
            maxLength={7}
            value={text[i]}
            onChange={(e) => setText(text.map((t, k) => (k === i ? e.target.value : t)))}
            aria-invalid={problem?.i === i || undefined}
            aria-describedby={problem?.i === i ? problemId : undefined}
          />
        </label>
      ))}
      <p className="problem" id={problemId} role="alert">
        {problem?.text}
      </p>
      {children}
      <button type="submit" className="key block">
        {action}
      </button>
    </form>
  )
}
