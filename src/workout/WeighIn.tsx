import { useMemo, useState, type FormEvent } from 'react'
import { BodyFigure } from '../body/BodyFigure.tsx'
import { NumberField } from '../components/NumberField.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { loses } from '../engine/aims.ts'
import type { DateKey } from '../lib/dates.ts'
import { asksGoal } from '../lib/newPlan.ts'
import { show } from '../lib/number.ts'
import { answersOf, comparisons, figureOf, levelsOf, nextSaturday, usesWeight, weighInDue, type WeighIn } from '../lib/progress.ts'
import { describeDay } from '../lib/repeat.ts'
import { dayOf, latestWeight, logToday, setData, type Data } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import { AimForm, PlanChanged, type Changed } from './GoalCheck.tsx'
import './levels.css'

// Shown on Home and Workout from Saturday until it's done, skipped, or Monday
export function WeighInCard({ data, today, onWeigh }: { data: Data; today: DateKey; onWeigh: () => void }) {
  const saturday = weighInDue(data, today)
  if (!saturday) return null
  return (
    <section className="weigh-card" aria-labelledby="weigh-title">
      <h2 id="weigh-title">{saturday === today ? 'Saturday weigh-in' : 'You missed Saturday’s weigh-in'}</h2>
      <p>{saturday === today ? 'Once a week is enough to see where you’re really going.' : 'Today works just as well.'}</p>
      <div>
        <button type="button" className="key" onClick={onWeigh}>
          Weigh in
        </button>
        <button type="button" className="link" onClick={() => undoable('Skipped this week’s weigh-in', () => setData((d) => ({ ...d, weighSkip: saturday })))}>
          Skip this week
        </button>
      </div>
    </section>
  )
}

export type WeighTask = 'log' | 'aim' | 'plan' | 'compare'
const TITLES: Record<WeighTask, string> = { log: 'Weigh in', aim: 'Do you want to…', plan: 'Your plan', compare: 'Before and now' }
type Props = { data: Data; today: DateKey }

// Weigh in, then what you want now, then what that changes
export function WeighInSheet({ task, onTask, onAnswers, ...props }: Props & { task: WeighTask | null; onTask: (task: WeighTask | null) => void; onAnswers: () => void }) {
  const [shown, setShown] = useState<WeighTask>('log') // keeps its content while it slides away
  const [changed, setChanged] = useState<Changed | null>(null)
  if (task && task !== shown) setShown(task)
  const close = () => onTask(null)
  return (
    <Sheet open={task !== null} title={TITLES[shown]} onClose={() => onTask(null)}>
      {shown === 'log' && <LogForm {...props} onUndone={close} onDone={() => onTask(asksGoal(props.data) ? 'aim' : 'compare')} />}
      {shown === 'aim' && (
        <AimForm
          {...props}
          onUndone={close}
          onSkip={() => onTask('compare')}
          onDone={(c) => {
            setChanged(c)
            onTask('plan')
          }}
        />
      )}
      {shown === 'plan' && changed && <PlanChanged changed={changed} today={props.today} onChange={setChanged} onAgain={() => onTask('aim')} onCompare={() => onTask('compare')} onDone={() => onTask(null)} />}
      {shown === 'compare' && <Compare {...props} onDone={() => onTask(null)} onAnswers={onAnswers} />}
    </Sheet>
  )
}

function LogForm({ data, today, onUndone, onDone }: Props & { onUndone: () => void; onDone: () => void }) {
  const last = latestWeight(data)
  const [kg, setKg] = useState<number | null>(() => dayOf(data, today).weight)
  const [problem, setProblem] = useState('')
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!kg || kg < 25) return setProblem('Enter your weight, from 25 to 350 kg.')
    undoable('Weight saved', () => logToday(() => ({ weight: Math.round(kg * 10) / 10 })), { also: onUndone })
    onDone()
  }
  return (
    <form className="weigh-form" onSubmit={save} noValidate>
      <NumberField
        label="Weight today (kg)"
        value={kg}
        max={350}
        placeholder={last ? show(last) : undefined}
        invalid={problem !== ''}
        onChange={(n) => {
          setKg(n)
          setProblem('')
        }}
      />
      <p className="problem" role="alert">
        {problem}
      </p>
      <p className="note">Weigh yourself before breakfast in light clothes, the same way each week. A kilo up or down overnight is mostly water.</p>
      <button type="submit" className="key block">
        Save weight
      </button>
    </form>
  )
}

type Since = 'first' | 'last'
function Compare({ data, today, onDone, onAnswers }: Props & { onDone: () => void; onAnswers: () => void }) {
  const found = useMemo(() => (usesWeight(data) ? comparisons(data, today) : null), [data, today])
  const [since, setSince] = useState<Since>('first')
  const [back, setBack] = useState(false)
  const both = found?.first && found.last && found.first.day !== found.last.day
  const invite = asksGoal(data) === null && (
    <button type="button" className="link" onClick={onAnswers}>
      {answersOf(data) ? 'Answer what you skipped' : 'Answer 6 questions'}, and your food and training follow your weight
    </button>
  )
  const before = (both ? found[since] : (found?.first ?? found?.last)) ?? null

  if (!found || !before)
    return (
      <>
        <p className="note">
          {!usesWeight(data)
            ? 'Because of your answers, Lin leaves your weight out of the body. Your muscle levels still show on it.'
            : `${found ? 'That’s your first weigh-in saved. ' : ''}Weigh in twice and your body then and now show up here side by side. The next weigh-in is ${describeDay(nextSaturday(today), today)}.`}
        </p>
        <button type="button" className="key block" onClick={onDone}>
          Done
        </button>
        {invite}
      </>
    )
  const change = Math.round((found.now.kg - before.kg) * 10) / 10
  return (
    <>
      <div>
        <p className="compare-change">{change === 0 ? 'Same weight' : `${show(Math.abs(change))} kg ${change < 0 ? 'lighter' : 'heavier'}`}</p>
        <Dream data={data} now={found.now.kg} />
      </div>
      <div className="compare">
        <Then data={data} at={before} back={back} today={today} name="Before" />
        <Then data={data} at={found.now} back={back} today={today} name="Now" current />
      </div>
      {both && (
        <Segmented
          label="Compare with"
          value={since}
          onChange={setSince}
          options={[
            { id: 'first', label: 'Since the start' },
            { id: 'last', label: 'Since last time' },
          ]}
        />
      )}
      <Segmented
        label="Side of the body"
        value={back ? 'back' : 'front'}
        onChange={(side) => setBack(side === 'back')}
        options={[
          { id: 'front', label: 'Front' },
          { id: 'back', label: 'Back' },
        ]}
      />
      <p className="note">The shape is an estimate from your height and weight, so small changes are hard to see. The glow is your muscle levels on that day.</p>
      <button type="button" className="key block" onClick={onDone}>
        Done
      </button>
      {invite}
    </>
  )
}

function Then({ data, at, back, today, name, current = false }: { data: Data; at: WeighIn; back: boolean; today: DateKey; name: string; current?: boolean }) {
  const levels = useMemo(() => levelsOf(data, current ? today : at.day), [data, at.day, current, today])
  return (
    <figure>
      <div className="compare-stage">
        <BodyFigure figure={figureOf(data, at.kg)} heat={levels.heat} grow={levels.heat} back={back} label={`${name}: ${show(at.kg)} kg, level ${levels.overall.level}`} />
      </div>
      <figcaption>
        <b>{show(at.kg)} kg</b>
        <span>{describeDay(at.day, today)}</span>
        <span>Level {show(levels.overall.level)}</span>
      </figcaption>
    </figure>
  )
}

function Dream({ data, now }: { data: Data; now: number }) {
  const a = answersOf(data)
  if (!a?.dreamKg || a.aim === 'keep') return null
  const left = Math.round(Math.abs(a.dreamKg - now) * 10) / 10
  const there = left < 0.3 || (!a.aim || a.aim === 'build' ? false : loses(a.aim) ? now < a.dreamKg : now > a.dreamKg)
  return <p className="note">{there ? `You’ve reached your dream weight of ${show(a.dreamKg)} kg.` : `${show(left)} kg to go to your dream weight of ${show(a.dreamKg)} kg.`}</p>
}
