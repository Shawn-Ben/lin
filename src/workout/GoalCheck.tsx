import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { NumberField } from '../components/NumberField.tsx'
import { AIM_RULES, loses, type Aim } from '../engine/aims.ts'
import { AIMS } from '../lib/answers.ts'
import type { DateKey } from '../lib/dates.ts'
import { settle } from '../lib/motion.ts'
import { beforePlan, knownOf, needsDream, newDreamProblem, planAfter, steadyKg, takePlan, tooLight, undoPlan, type Before, type Change, type Next } from '../lib/newPlan.ts'
import { show } from '../lib/number.ts'
import { weighIns } from '../lib/progress.ts'
import type { AutoId, Data } from '../lib/store.ts'
import { hideToast } from '../lib/toast.ts'
import { undoable } from '../lib/undo.ts'
import { dreamAsk, story, WHY_TRAIN } from './planWords.ts'
import './levels.css'

export type Changed = { before: Before; next: Next; was: Aim | null }

// Each step starts at the top and is read out by screen readers
function Step({ children }: { children: ReactNode }) {
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    top.current?.closest('.sheet-body')?.scrollTo(0, 0)
    top.current?.focus({ preventScroll: true })
  }, [])
  return (
    <motion.div ref={top} tabIndex={-1} className="goal-step" initial={{ x: 28, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={settle}>
      {children}
    </motion.div>
  )
}

function savedLine(data: Data): string {
  const [before, now] = weighIns(data).slice(-2)
  if (!before) return ''
  if (!now) return `${show(before.kg)} kg saved.`
  const by = Math.round((now.kg - before.kg) * 10) / 10
  return `${show(now.kg)} kg saved. ${by === 0 ? 'The same as last time.' : `That’s ${show(Math.abs(by))} kg ${by < 0 ? 'lighter' : 'heavier'} than last time.`}`
}

// Asked after every weigh-in. The last answer is already picked, so keeping it takes one tap.
export function AimForm({ data, today, onDone, onSkip, onUndone }: { data: Data; today: DateKey; onDone: (changed: Changed) => void; onSkip: () => void; onUndone: () => void }) {
  const a = knownOf(data)!
  const kg = steadyKg(data, today) ?? a.kg
  const light = tooLight(a, kg)
  const [aim, setAim] = useState<Aim | null>(light && a.aim && loses(a.aim) ? null : a.aim)
  const [dreamKg, setDreamKg] = useState<number | null>(null)
  const [problem, setProblem] = useState('')
  const asks = aim !== null && needsDream(aim, kg, a.dreamKg)

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!aim) return setProblem('Choose one.')
    const wrong = asks ? newDreamProblem(a, aim, kg, dreamKg) : null
    if (wrong) return setProblem(wrong)
    const before = beforePlan(data)
    const next = planAfter(data, aim, asks ? dreamKg : null, today)
    if (!next) return onSkip()
    undoable(aim === a.aim && !asks ? 'Your goal stays the same' : 'Your plan changed', () => takePlan(next), { also: onUndone })
    onDone({ before, next, was: a.aim })
  }
  return (
    <Step>
      <form className="goal-form-steps" onSubmit={save} noValidate>
        <p className="note">
          {savedLine(data)} {light && 'Losing more would be underweight for your height, so losing is off.'}
        </p>
        <div className="aim-list">
          {AIMS.map((x) => (
            <button
              key={x.id}
              type="button"
              className="key dark"
              aria-pressed={aim === x.id}
              disabled={light && loses(x.id)}
              onClick={() => {
                setAim(x.id)
                setProblem('')
              }}
            >
              {x.name}
            </button>
          ))}
        </div>
        <AnimatePresence initial={false}>
          {asks && (
            <motion.div className="aim-dream" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={settle}>
              <div>
                <p>{dreamAsk(aim, a.aim, kg, a.dreamKg)}</p>
                <NumberField
                  label="New dream weight (kg)"
                  value={dreamKg}
                  max={300}
                  invalid={problem !== ''}
                  onChange={(n) => {
                    setDreamKg(n)
                    setProblem('')
                  }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <p className="problem" role="alert">
          {problem}
        </p>
        <button type="submit" className="key block">
          {aim !== null && aim === a.aim && !asks ? 'Keep this goal' : 'Change my plan'}
        </button>
        <button type="button" className="link" onClick={onSkip}>
          Not now
        </button>
      </form>
    </Step>
  )
}

const NAMES: Record<AutoId, { name: string; unit: string }> = {
  kcal: { name: 'Calories a day', unit: 'kcal' },
  protein: { name: 'Protein a day', unit: 'g' },
  steps: { name: 'Steps a day', unit: '' },
  trainDays: { name: 'Workouts a week', unit: '' },
}

export function PlanChanged({ changed, today, onChange, onAgain, onCompare, onDone }: { changed: Changed; today: DateKey; onChange: (changed: Changed) => void; onAgain: () => void; onCompare: () => void; onDone: () => void }) {
  const { before, next, was } = changed
  const { answers, plan, changes } = next
  const cardio = AIM_RULES[answers.aim].cardio
  const kcal = changes.find((c) => c.id === 'kcal')!
  const use = (c: Change) => {
    undoable(`${NAMES[c.id].name}: ${show(c.to, 0)}`, () => takePlan(next, [c.id]), { also: () => onChange(changed) })
    onChange({ ...changed, next: { ...next, changes: changes.map((x) => (x.id === c.id ? { ...x, own: false } : x)) } })
  }
  const cardioWas = was && AIM_RULES[was].cardio !== cardio ? AIM_RULES[was].cardio : null
  const nothing = was !== null && cardioWas === null && changes.every((c) => c.from === c.to)
  return (
    <Step>
      <p className="plan-goal">{AIMS.find((x) => x.id === answers.aim)!.name}</p>
      {nothing && <p className="note">Your numbers already fit, so nothing changes.</p>}
      <dl className="plan-rows">
        {changes.map((c) => (
          <Row key={c.id} name={NAMES[c.id].name} now={c.own ? c.from : c.to} was={c.own || c.from === c.to ? null : c.from} unit={NAMES[c.id].unit}>
            {c.own && c.from !== c.to && (
              <div className="plan-own">
                <span>You set this yourself, so it stays.</span>
                <button type="button" className="key dark small" onClick={() => use(c)}>
                  Use {show(c.to, 0)}
                </button>
              </div>
            )}
          </Row>
        ))}
        <Row name="Cardio a week" now={cardio} was={cardioWas} unit="min" />
      </dl>
      {!kcal.own && Math.abs(plan.kcal - kcal.to) < 50 && <p>{story(answers, plan, today)}</p>}
      {!kcal.own && Math.abs(plan.kcal - kcal.to) >= 50 && <p>Calories change by at most 200 at a time, so they get to {show(plan.kcal, 0)} over your next weigh-ins.</p>}
      {plan.flags.includes('PROJECTED_VERY_LEAN') && <p>At your dream weight, your body fat would be very low. You may feel and train better a few kilos above it.</p>}
      <p className="note">
        What to train: {WHY_TRAIN[answers.aim][0].toLowerCase() + WHY_TRAIN[answers.aim].slice(1)} Your meal ideas follow these numbers too. Lin plans with your average of the last 7 days, {show(answers.kg)} kg.
      </p>
      <button type="button" className="key block" onClick={onDone}>
        Done
      </button>
      <div className="plan-links">
        <button type="button" className="link" onClick={onCompare}>
          See before and now
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            undoPlan(before)
            hideToast()
            onAgain()
          }}
        >
          Undo and choose again
        </button>
      </div>
    </Step>
  )
}

function Row({ name, now, was, unit, children }: { name: string; now: number; was: number | null; unit: string; children?: ReactNode }) {
  return (
    <div className={was === null ? undefined : 'changed'}>
      <dt>
        {name}
        {was !== null && <small>Was {show(was, 0)}</small>}
      </dt>
      <dd>
        {show(now, 0)} {unit && <small>{unit}</small>}
      </dd>
      {children}
    </div>
  )
}
