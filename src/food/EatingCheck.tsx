import { useState } from 'react'
import type { DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import { setData, setTarget, type Data } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import { easierGoal, maintainNow, pausePlan, shouldAskEating } from '../lib/treats.ts'
import './treat.css'

// Asked privately after two very big unplanned meals in two weeks (formulas.md section 9.2). It describes, it never diagnoses.
export function EatingCheck({ data, today }: { data: Data; today: DateKey }) {
  const [said, setSaid] = useState<'yes' | 'no' | null>(null)
  if (!said && !shouldAskEating(data, today)) return null
  const easier = easierGoal(data)
  const done = () => setSaid(null)

  if (said === 'yes')
    return (
      <section className="eating-ask" aria-labelledby="eating-title">
        <h2 id="eating-title">Thank you for being honest</h2>
        <p>This happens to a lot of people, and it isn’t about willpower. Talking to a doctor, a counsellor or someone you trust really helps.</p>
        <p>Lin has stopped your weight plan, the weigh-ins and the treat meals. There’s nothing to make up for, so eat your next meal like normal. You can change this in your profile, under your answers.</p>
        <div>
          <button type="button" className="key" onClick={done}>
            Okay
          </button>
        </div>
      </section>
    )
  if (said === 'no')
    return (
      <section className="eating-ask" aria-labelledby="eating-title">
        <h2 id="eating-title">Good to know</h2>
        <p>
          {easier
            ? `Big meals sometimes mean the daily goal is too strict. ${show(easier, 0)} kcal a day would be easier to keep up.`
            : 'One meal does not undo your progress. Carry on with your normal plan.'}
        </p>
        <div>
          {easier && (
            <button
              type="button"
              className="key"
              onClick={() => {
                undoable(`Your daily goal is now ${show(easier, 0)} kcal`, () => {
                  setTarget('kcal', easier)
                  setData((d) => ({ ...d, tuned: { day: today, from: data.targets.kcal, to: easier, scale: d.tuned?.scale ?? 1, seen: true } }))
                })
                done()
              }}
            >
              Use {show(easier, 0)}
            </button>
          )}
          <button type="button" className={easier ? 'key dark' : 'key'} onClick={done}>
            {easier ? 'Keep my goal' : 'Okay'}
          </button>
        </div>
      </section>
    )
  return (
    <section className="eating-ask" aria-labelledby="eating-title">
      <h2 id="eating-title">A question, just for you</h2>
      <p>You had a few very big meals lately. Did it feel like you couldn’t stop? Your answer is private, and friends never see it.</p>
      <div>
        <button
          type="button"
          className="key dark"
          onClick={() => {
            const stop = () => {
              maintainNow(data)
              pausePlan(today)
            }
            undoable('Your answer is saved', stop, { also: done })
            setSaid('yes')
          }}
        >
          Yes, it did
        </button>
        <button
          type="button"
          className="key dark"
          onClick={() => {
            undoable('Your answer is saved', () => setData((d) => ({ ...d, eatingAsked: today })), { also: done })
            setSaid('no')
          }}
        >
          No, just hungry
        </button>
      </div>
    </section>
  )
}
