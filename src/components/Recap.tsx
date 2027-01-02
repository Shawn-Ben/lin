import { useMemo, useState } from 'react'
import { WEEKDAYS, WEEKDAYS_SHORT, type DateKey } from '../lib/dates.ts'
import { exerciseOf } from '../lib/exercises.ts'
import { show } from '../lib/number.ts'
import { recapOf, recapWeeks, weekName, type Average, type Recap } from '../lib/recap.ts'
import type { Data } from '../lib/store.ts'
import { amountOf, list } from '../workout/words.ts'
import { Dots } from './Dots.tsx'
import { Check, ChevronLeft, ChevronRight } from './Icons.tsx'
import { Sheet } from './Sheet.tsx'
import '../workout/levels.css'
import './Recap.css'

const many = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`
const nameOf = (id: string) => exerciseOf(id)?.name ?? id

// On Home from Sunday until the end of Monday
export function RecapCard({ recap, onOpen }: { recap: Recap; onOpen: () => void }) {
  const { workouts, kcal, protein, weight, bests, monday } = recap
  const facts: [string, string][] = [
    ...(kcal ? [[show(Math.round(kcal.amount), 0), 'kcal a day']] : []),
    ...(protein ? [[`${show(protein.amount, 0)} g`, 'protein a day']] : []),
    ...(weight ? [[`${show(weight.kg)} kg`, weight.change === null ? 'body weight' : changed(weight.change)]] : []),
  ] as [string, string][]
  return (
    <section className="recap-card" aria-labelledby="recap-title">
      <button type="button" className="recap-open" aria-haspopup="dialog" aria-label={`Your week, ${weekName(monday)}. See everything.`} onClick={onOpen} />
      <div className="recap-top">
        <h2 id="recap-title">Your week</h2>
        <span>{weekName(monday)}</span>
      </div>
      <div className="recap-count">
        <Dots text={String(workouts)} />
        <p>
          <span className="sr-only">{workouts} </span>
          {workouts === 1 ? 'workout' : 'workouts'}
        </p>
        <Days trained={recap.trained} />
      </div>
      {facts.length > 0 && (
        <dl className="recap-facts">
          {facts.map(([number, about]) => (
            <div key={about}>
              <dd>{number}</dd>
              <dt>{about}</dt>
            </div>
          ))}
        </dl>
      )}
      <p className="recap-more">
        {bests.length ? (
          <span>
            {bests.length > 1 ? (
              `${bests.length} new personal bests`
            ) : (
              <>
                New best: {nameOf(bests[0].exercise).toLowerCase()}, <span className="whole">{amountOf(bests[0].exercise, bests[0])}</span>
              </>
            )}
          </span>
        ) : (
          <span>See the whole week</span>
        )}
        <ChevronRight />
      </p>
    </section>
  )
}

const Days = ({ trained }: { trained: boolean[] }) => (
  <span className="recap-days" aria-hidden="true">
    {trained.map((on, i) => (
      <i key={i} className={on ? 'on' : undefined} />
    ))}
  </span>
)

const changed = (kg: number) => (kg === 0 ? 'no change' : `${show(Math.abs(kg))} kg ${kg < 0 ? 'less' : 'more'}`)

// `week` is the Monday to start with; null = closed
export function RecapSheet({ week, data, today, onClose }: { week: DateKey | null; data: Data; today: DateKey; onClose: () => void }) {
  const [at, setAt] = useState<DateKey | null>(null) // keeps its content while it slides away
  const [was, setWas] = useState<DateKey | null>(null)
  if (week !== was) {
    setWas(week)
    if (week) setAt(week)
  }
  const weeks = useMemo(() => (week ? recapWeeks(data, today) : []), [week, data, today])
  const recap = useMemo(() => (at ? recapOf(data, at, today) : null), [at, data, today])
  const i = at ? weeks.indexOf(at) : -1
  return (
    <Sheet open={week !== null} title="Your week" step={at ?? ''} onClose={onClose}>
      <div className="recap-nav">
        <button type="button" className="round" aria-label="The week before" disabled={i < 0 || i >= weeks.length - 1} onClick={() => setAt(weeks[i + 1])}>
          <ChevronLeft />
        </button>
        <b role="status">{at && weekName(at)}</b>
        <button type="button" className="round" aria-label="The week after" disabled={i <= 0} onClick={() => setAt(weeks[i - 1])}>
          <ChevronRight />
        </button>
      </div>
      {recap ? <Whole recap={recap} /> : <p className="note">Nothing logged this week.</p>}
    </Sheet>
  )
}

function Whole({ recap }: { recap: Recap }) {
  const { trained, workouts, before, reached, hardSets, most, kcal, protein, proteinDays, steps, water, sleep, weight, bests, unfinished } = recap
  const more = before === null ? 0 : workouts - before
  const daily = [
    kcal && ['Calories', `${show(kcal.amount, 0)} kcal`, kcal],
    protein && ['Protein', `${show(protein.amount, 0)} g`, protein],
    water && ['Water', `${show(water.amount / 1000, 1)} L`, water],
    steps && ['Steps', show(steps.amount, 0), steps],
    sleep && ['Sleep', `${show(sleep.amount)} hours`, sleep],
  ].filter(Boolean) as [string, string, Average][]
  return (
    <div className="recap">
      <section aria-labelledby="recap-workouts">
        <h3 id="recap-workouts">Workouts</h3>
        <p className="recap-line">
          <b>{workouts ? many(workouts, 'workout') : 'No workouts'}</b>
          {before !== null && (more === 0 ? ', the same as the week before' : `, ${Math.abs(more)} ${more > 0 ? 'more' : 'fewer'} than the week before`)}.{reached && ' You reached your weekly goal.'}
        </p>
        <ul className="week-days">
          {trained.map((on, i) => (
            <li key={i} className={on ? 'on' : undefined}>
              <i aria-hidden="true">{on && <Check />}</i>
              <span aria-hidden="true">{WEEKDAYS_SHORT[i]}</span>
              <span className="sr-only">
                {WEEKDAYS[i]}: {on ? 'trained' : 'no workout'}
              </span>
            </li>
          ))}
        </ul>
        {hardSets > 0 && (
          <p className="note">
            {many(hardSets, 'hard set')}, most of them for your {list(most)}.
          </p>
        )}
      </section>
      {bests.length > 0 && (
        <section aria-labelledby="recap-bests">
          <h3 id="recap-bests">Personal bests</h3>
          <dl className="recap-list">
            {bests.map((b) => (
              <div key={b.exercise}>
                <dt>{nameOf(b.exercise)}</dt>
                <dd>{amountOf(b.exercise, b)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {daily.length > 0 && (
        <section aria-labelledby="recap-daily">
          <h3 id="recap-daily">On an average day</h3>
          <dl className="recap-list">
            {daily.map(([name, amount, { days }]) => (
              <div key={name}>
                <dt>
                  {name}
                  <small>
                    {many(days, 'day')} logged{name === 'Protein' && proteinDays > 0 && `, goal reached on ${proteinDays}`}
                  </small>
                </dt>
                <dd>{amount}</dd>
              </div>
            ))}
          </dl>
          <p className="note">Days without a log don’t count{unfinished ? ', and today isn’t over yet, so it’s left out too' : ''}.</p>
        </section>
      )}
      {weight && (
        <section aria-labelledby="recap-weight">
          <h3 id="recap-weight">Weight</h3>
          <p className="recap-line">
            <b>{show(weight.kg)} kg</b>
            {weight.change !== null && `, ${weight.change === 0 ? 'the same as' : `${changed(weight.change)} than`} ${weight.weeks === 1 ? 'the week before' : `${weight.weeks} weeks before`}`}.
          </p>
          <p className="note">The average of this week’s weigh-ins. Water and food move it up and down by a kilo or so.</p>
        </section>
      )}
    </div>
  )
}
