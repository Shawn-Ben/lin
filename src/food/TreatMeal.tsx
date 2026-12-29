import { useState } from 'react'
import { ChevronRight } from '../components/Icons.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { Stepper } from '../components/Stepper.tsx'
import { fromKey, weekday, WEEKDAYS, WEEKDAYS_SHORT, type DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import { answersOf } from '../lib/progress.ts'
import { dayOf, setData, type Data } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { budget, cancelTreat, goalOn, largestTreat, nextTreat, planTreat, treatDays, treatFor, usesCalories, usualMeal } from '../lib/treats.ts'
import './treat.css'

const LITTLE = 100 // kcal. A treat smaller than this on top of a usual meal needs no plan

export function TreatMeal({ data, today }: { data: Data; today: DateKey }) {
  const [open, setOpen] = useState(false)
  if (!usesCalories(data)) return null
  const next = nextTreat(data, today)
  const now = treatFor(data, today)
  const goal = goalOn(data, today)
  const { kcal } = data.targets
  const plan = next ?? now
  const over = dayOf(data, today).kcal > goal

  return (
    <section className="section" aria-labelledby="treat-title">
      <h2 id="treat-title">Treat meal</h2>
      {plan && (
        <p className="treat-state">
          {plan.day === today
            ? `It’s today. Your goal is ${show(goal, 0)} kcal, so your ${show(plan.kcal, 0)} kcal meal already fits. Enjoy it.`
            : plan.day > today
              ? `${show(plan.kcal, 0)} kcal on ${WEEKDAYS[weekday(plan.day)]}.${goal < kcal ? ` You’re saving ${show(kcal - goal, 0)} kcal a day for it, so today’s goal is ${show(goal, 0)}.` : ''}`
              : goal < kcal
                ? `The last days of your plan are ${show(kcal - goal, 0)} kcal lower, just like you planned. Today’s goal is ${show(goal, 0)}.`
                : ''}
        </p>
      )}
      {!plan && <p className="treat-state">{over ? 'One meal does not undo your progress. Carry on with your normal plan.' : 'A big dinner coming up? Plan it, and the calories spread out over the week.'}</p>}
      {next ? (
        next.day > today && (
          <button
            type="button"
            className="link"
            onClick={() => {
              cancelTreat(next.day)
              showToast('Treat meal removed')
            }}
          >
            Remove this plan
          </button>
        )
      ) : (
        <button type="button" className="key dark block bank-open" onClick={() => setOpen(true)}>
          <span>Plan a treat meal</span>
          <ChevronRight />
        </button>
      )}
      <Sheet open={open} title="Plan a treat meal" onClose={() => setOpen(false)}>
        <Plan data={data} today={today} onDone={() => setOpen(false)} />
      </Sheet>
    </section>
  )
}

function Plan({ data, today, onDone }: { data: Data; today: DateKey; onDone: () => void }) {
  const days = treatDays(data, today)
  const big = answersOf(data)?.bigDays ?? []
  const [day, setDay] = useState(() => days.find((d) => big.includes(weekday(d))) ?? days.at(-1) ?? null)
  const [asked, setAsked] = useState(950)
  const daily = data.targets.kcal
  const usual = usualMeal(daily, data.meals)
  const most = largestTreat(daily, data.meals)
  const least = Math.ceil((usual + LITTLE) / 50) * 50

  if (!day) return <p className="note">You had one less than a week ago, so the next one can be planned from tomorrow on. Something small in between is fine too.</p>
  if (most < least)
    return (
      <>
        <p className="note">Your daily goal is close to the lowest safe amount, so there’s nothing to save up. If a big meal comes along, just enjoy it. One meal does not undo your progress.</p>
        <button type="button" className="key block" onClick={onDone}>
          Done
        </button>
      </>
    )
  const kcal = Math.min(most, Math.max(least, asked))
  const { treatDay, otherDays, saved } = budget(daily, data.meals, kcal)
  const name = WEEKDAYS[weekday(day)]
  return (
    <div className="treat-plan">
      <fieldset className="days">
        <legend>When is it?</legend>
        <div>
          {days.map((d) => (
            <button key={d} type="button" className="day-key treat-day" aria-pressed={d === day} aria-label={`${WEEKDAYS[weekday(d)]} ${fromKey(d).getDate()}`} onClick={() => setDay(d)}>
              {WEEKDAYS_SHORT[weekday(d)]}
              <small>{fromKey(d).getDate()}</small>
            </button>
          ))}
        </div>
      </fieldset>
      <Stepper label="How big" value={kcal} unit="kcal" min={least} max={most} step={50} onChange={setAsked} />
      <Stepper label="Meals a day" value={data.meals} unit="meals" min={3} max={6} step={1} onChange={(meals) => setData((d) => ({ ...d, meals }))} />
      <dl className="treat-sum">
        <div>
          <dt>{name}</dt>
          <dd>
            {show(treatDay, 0)} <small>kcal</small>
          </dd>
        </div>
        <div>
          <dt>The other 6 days</dt>
          <dd>
            {show(otherDays, 0)} <small>kcal</small>
          </dd>
        </div>
      </dl>
      <p className="note">
        That’s {show(saved, 0)} kcal less on the other days, and the week adds up to the same. A planned treat may help you stick with it. A usual meal for you is about {show(Math.round(usual / 10) * 10, 0)} kcal.
      </p>
      <button
        type="button"
        className="key block"
        onClick={() => {
          planTreat(day, kcal, today)
          showToast(`Planned for ${name}`, () => cancelTreat(day))
          onDone()
        }}
      >
        Plan it for {name}
      </button>
    </div>
  )
}
