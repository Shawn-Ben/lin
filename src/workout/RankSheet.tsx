import { useMemo } from 'react'
import { Segmented } from '../components/Segmented.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { RANKS } from '../engine/levels.ts'
import type { DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import { figureOf, levelsOf, usesWeight } from '../lib/progress.ts'
import { AT_STAKE, IN_A_ROW } from '../lib/stake.ts'
import { setData, type Data } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import './levels.css'

export function RankSheet({ open, data, today, onClose }: { open: boolean; data: Data; today: DateKey; onClose: () => void }) {
  return (
    <Sheet open={open} title="Levels and ranks" onClose={onClose}>
      <Ranks data={data} today={today} />
    </Sheet>
  )
}

function Ranks({ data, today }: { data: Data; today: DateKey }) {
  const { overall } = useMemo(() => levelsOf(data, today), [data, today])
  return (
    <>
      <div className="rank-how">
        <p>
          A hard set gives the main muscle <b>10 XP</b> and each helping muscle <b>5</b>. An easy set gives 2 and 1.
        </p>
        <p>After 20 hard sets a week a muscle stops earning, because more than that mostly makes it harder to recover. Rest days cost nothing, and neither does your weight.</p>
        <p>Your overall level is the average of all 10 muscle groups. Specific muscles, like your rear delts, count toward their group.</p>
        {usesWeight(data) && (
          <p>
            After {IN_A_ROW} days in a row with a goal, you have a streak to lose: a whole week without one takes <b>{AT_STAKE} XP</b> off your overall level. Your muscles keep theirs. Reach a goal {IN_A_ROW} days in a row again and half of it comes back.
          </p>
        )}
      </div>
      <div className="field">
        <span>Body to show</span>
        <Segmented
          label="Body to show"
          value={figureOf(data).sex}
          onChange={(figure) => undoable(`Showing a ${figure} body`, () => setData((d) => ({ ...d, figure })), { steps: 'figure' })}
          options={[
            { id: 'male', label: 'Male' },
            { id: 'female', label: 'Female' },
          ]}
        />
      </div>
      <ol className="ranks">
        {RANKS.map((r, i) => {
          const next = RANKS[i + 1]?.from
          return (
            <li key={r.name} className={i === overall.rank ? 'now' : i < overall.rank ? 'past' : undefined} aria-current={i === overall.rank || undefined}>
              <b>{r.name}</b>
              <span>{next ? `Level ${show(r.from)} to ${show(next - 1)}` : `Level ${show(r.from)} and up`}</span>
            </li>
          )
        })}
      </ol>
    </>
  )
}
