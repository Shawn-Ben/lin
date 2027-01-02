import { useState } from 'react'
import { Segmented } from '../components/Segmented.tsx'
import type { Exercise } from '../engine/exercises.ts'
import type { DateKey } from '../lib/dates.ts'
import type { Data, Gear, Routine } from '../lib/store.ts'
import { swapsFor, type Fit, type Swap } from '../lib/swap.ts'
import { adviceOn, fullPart, list, partName } from './words.ts'

type Props = {
  from: Exercise // the one that was planned
  now: string // the one in the form, which may already be a swap
  routine: Routine | undefined
  place: string | null // the exercise of the saved workout whose turn it is
  data: Data
  day: DateKey
  onPick: (to: Exercise, always: boolean) => void
}

// For when a machine is taken, or something isn't there
export function SwapList({ from, now, routine, place, data, day, onPick }: Props) {
  const [gear, setGear] = useState<Gear>(data.gear) // only for this list; "What to train" keeps its own
  const [always, setAlways] = useState(false)
  const { swaps, sore } = swapsFor(data, from, day, gear, [now, ...(routine?.exercises.filter((e) => e !== place) ?? [])])
  const title: Record<Fit, string> = {
    part: from.id === now ? `Works your ${partName(from.main, from.part)} too` : `Works your ${partName(from.main, from.part)}`,
    muscle: `Another part of your ${from.main}`,
    helper: `Helps your ${from.main}, so sets count half`,
  }
  return (
    <div className="swap-list">
      <Segmented<Gear>
        label="What you can use"
        value={gear}
        onChange={setGear}
        options={[
          { id: 'gym', label: 'Gym' },
          { id: 'dumbbells', label: 'Dumbbells' },
          { id: 'none', label: 'No gear' },
        ]}
      />
      {routine && swaps.length > 0 && (
        <label className="ask-tick">
          <input type="checkbox" checked={always} onChange={(e) => setAlways(e.target.checked)} />
          <span>
            Change it in {routine.name} from now on
            <small>{always ? 'Staying with one exercise for about 6 weeks makes it easier to see progress.' : 'Otherwise it’s only for today.'}</small>
          </span>
        </label>
      )}
      {(['part', 'muscle', 'helper'] as const).map((fit) => {
        const some = swaps.filter((s) => s.fit === fit)
        return (
          some.length > 0 && (
            <section key={fit} aria-labelledby={`swap-${fit}`}>
              <h3 id={`swap-${fit}`}>{title[fit]}</h3>
              <ul className="rows">
                {some.map((s) => (
                  <li key={s.exercise.id}>
                    <Row swap={s} usual={s.exercise.id === place} onPick={() => onPick(s.exercise, always)} />
                  </li>
                ))}
              </ul>
            </section>
          )
        )
      })}
      {swaps.length === 0 && <p className="note">Nothing else works your {from.main} with that. Pick something else above, or go back and add your own exercise.</p>}
      {sore.length > 0 && <p className="note">Left out because it hurt you lately: {list(sore.map((e) => e.name.toLowerCase()))}.</p>}
    </div>
  )
}

function Row({ swap: { exercise, fit, hard, next, last }, usual, onPick }: { swap: Swap; usual: boolean; onPick: () => void }) {
  return (
    <button type="button" className="row" onClick={onPick}>
      <span>
        <b>{exercise.name}</b>
        {fit !== 'part' && <small>{fullPart(exercise.main, exercise.part)}</small>}
        <small>{hard ? 'Harder to learn, so start light or ask a coach' : adviceOn(exercise.id, next, last)}</small>
      </span>
      {usual && <strong className="swap-usual">Your usual</strong>}
    </button>
  )
}
