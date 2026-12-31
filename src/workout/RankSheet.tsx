import { useMemo } from 'react'
import { Segmented } from '../components/Segmented.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { RANKS } from '../engine/levels.ts'
import { show } from '../lib/number.ts'
import { figureOf, levelsOf } from '../lib/progress.ts'
import { setData, type Data } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import './levels.css'

export function RankSheet({ open, data, onClose }: { open: boolean; data: Data; onClose: () => void }) {
  return (
    <Sheet open={open} title="Levels and ranks" onClose={onClose}>
      <Ranks data={data} />
    </Sheet>
  )
}

function Ranks({ data }: { data: Data }) {
  const { overall } = useMemo(() => levelsOf(data), [data])
  return (
    <>
      <div className="rank-how">
        <p>
          A hard set gives the main muscle <b>10 XP</b> and each helping muscle <b>5</b>. An easy set gives 2 and 1.
        </p>
        <p>After 20 hard sets a week a muscle stops earning, because more than that mostly makes it harder to recover. Rest days cost nothing, and neither does your weight.</p>
        <p>Your overall level is the average of all 10 muscle groups. Specific muscles, like your rear delts, count toward their group.</p>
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
