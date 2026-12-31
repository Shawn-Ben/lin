import { closeFix, undoFix } from '../lib/correct.ts'
import { show } from '../lib/number.ts'
import type { Data } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import './levels.css'

// Shown once after the calorie goal corrected itself
export function GoalFixed({ data }: { data: Data }) {
  const fix = data.tuned
  if (!fix || fix.seen) return null
  const less = fix.to < fix.from
  return (
    <section className="weigh-card" aria-labelledby="fixed-title">
      <h2 id="fixed-title">Your calorie goal is now {show(fix.to, 0)}</h2>
      <p>
        Your weigh-ins and food logs say you {less ? 'burn a little less' : 'burn a little more'} than Lin first guessed, so your goal went {less ? 'down' : 'up'} by {show(Math.abs(fix.to - fix.from), 0)} kcal a day.
      </p>
      <div>
        <button type="button" className="key" onClick={() => undoable(`Your goal is ${show(fix.to, 0)} kcal`, closeFix)}>
          Got it
        </button>
        <button type="button" className="link" onClick={() => undoable(`Back to ${show(fix.from, 0)} kcal`, () => undoFix(fix))}>
          Go back to {show(fix.from, 0)}
        </button>
      </div>
    </section>
  )
}
