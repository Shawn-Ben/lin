import { Ticks } from '../components/Ticks.tsx'
import { EXERCISES, HIDDEN, PARTS, type Muscle } from '../engine/exercises.ts'
import type { Level } from '../engine/levels.ts'
import { partSets } from '../engine/volume.ts'
import { show } from '../lib/number.ts'
import type { DateKey } from '../lib/dates.ts'
import type { Data, DoneSet } from '../lib/store.ts'
import { exercisesFor } from '../lib/suggest.ts'

const NAMES = 3 // tapping the muscle shows the rest

// The specific muscles in a group, with this week's sets and what trains each one with the gear you have
export function Parts({ data, today, group, week, single, onPick }: { data: Data; today: DateKey; group: Muscle; week: DoneSet[]; single: string | null; onPick: (part: string) => void }) {
  const { of, loose } = partSets(week, group, [...EXERCISES, ...data.own])
  const names = (part: string) => exercisesFor(data, today, group, part).filter((e) => e.main === group).slice(0, NAMES).map((e) => e.name).join(', ')
  return (
    <>
      <h3 className="sr-only">Muscles in this group</h3>
      <ul className="parts">
        {PARTS[group].map((p) => (
          <li key={p.id} className={of[p.id] ? 'on' : undefined}>
            <button type="button" aria-pressed={single === p.id} onClick={() => onPick(p.id)}>
              <span>
                <b>{p.name}</b> {p.note && <i>{p.note}</i>}
                <small>{names(p.id)}</small>
                {single === p.id && p.id === HIDDEN && <small>It lies under the other muscles, so it can’t light up on the body.</small>}
              </span>
              <strong>
                {show(of[p.id])} <span>{of[p.id] === 1 ? 'set' : 'sets'}</span>
              </strong>
            </button>
          </li>
        ))}
      </ul>
      {loose > 0 && <p className="level-note">Plus {show(loose)} from exercises that mainly train another muscle.</p>}
    </>
  )
}

export function LevelProgress({ level }: { level: Level }) {
  return (
    <>
      <Ticks value={level.into / level.need} count={40} />
      <p className="level-xp">
        <b>{show(Math.floor(level.into), 0)}</b> of {show(level.need, 0)} XP to level {show(level.level + 1)}
      </p>
    </>
  )
}
