import { Ticks } from '../components/Ticks.tsx'
import { EXERCISES, HIDDEN, PARTS, type Muscle } from '../engine/exercises.ts'
import type { Level } from '../engine/levels.ts'
import { partSets } from '../engine/volume.ts'
import { show } from '../lib/number.ts'
import type { DoneSet, OwnExercise } from '../lib/store.ts'

// The specific muscles in a group, with this week's hard sets and what trains each one
export function Parts({ group, week, own, single, onPick }: { group: Muscle; week: DoneSet[]; own: OwnExercise[]; single: string | null; onPick: (part: string) => void }) {
  const { of, loose } = partSets(week, group, [...EXERCISES, ...own])
  const listed = [...EXERCISES, ...own.filter((e) => !e.gone)]
  return (
    <>
      <h3 className="sr-only">Muscles in this group</h3>
      <ul className="parts">
        {PARTS[group].map((p) => (
          <li key={p.id} className={of[p.id] ? 'on' : undefined}>
            <button type="button" aria-pressed={single === p.id} onClick={() => onPick(p.id)}>
              <span>
                <b>{p.name}</b> {p.note && <i>{p.note}</i>}
                <small>{listed.filter((e) => e.main === group && e.part === p.id).map((e) => e.name).join(', ')}</small>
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
