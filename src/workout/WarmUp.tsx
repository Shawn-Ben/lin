import { useState } from 'react'
import { Check } from '../components/Icons.tsx'
import { justTheBar, WARM_REST, warmUps } from '../engine/warmup.ts'
import type { DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import { startRest, stopRest } from '../lib/restTimer.ts'

// Which ones are done, until Lin is closed. They aren't saved, because warm-up sets count for nothing.
const ticked = new Map<string, number[]>()

type Props = { exercise: string; day: DateKey; kg: number | null; reps: number | null; warm: boolean; pause: number | null } // pause = seconds before the first real set, null when the timer is off

export function WarmUp({ exercise, day, kg, reps, warm, pause }: Props) {
  const key = `${day} ${exercise}`
  const [done, setDone] = useState(() => ticked.get(key) ?? [])
  const sets = warmUps(exercise, kg, reps, warm)
  if (!sets.length) return null
  const tick = (i: number) => {
    const now = done.includes(i) ? done.filter((x) => x !== i) : [...done, i]
    ticked.set(key, now)
    setDone(now)
    if (pause === null) return
    if (now.includes(i)) startRest(sets.every((_, x) => now.includes(x)) ? pause : WARM_REST)
    else stopRest()
  }
  const all = sets.every((_, i) => done.includes(i))
  return (
    <details className="tips warm">
      <summary>{all ? 'You’re warmed up' : `Warm up first: ${sets.length} light ${sets.length === 1 ? 'set' : 'sets'}`}</summary>
      <ol>
        {sets.map((s, i) => (
          <li key={i}>
            <button type="button" className="set-tick" aria-pressed={done.includes(i)} aria-label={`Warm-up set ${i + 1} done`} onClick={() => tick(i)}>
              {done.includes(i) ? <Check /> : i + 1}
            </button>
            <b>
              {show(s.kg, 2)} kg × {s.reps}
            </b>
            {justTheBar(exercise, s) && <small>Just the bar</small>}
          </li>
        ))}
      </ol>
      <p className="note">These get you ready for the heavy sets. They don’t count as sets and don’t give XP.</p>
    </details>
  )
}
