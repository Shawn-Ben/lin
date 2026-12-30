import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState, type ReactNode } from 'react'
import { BodyFigure } from '../body/BodyFigure.tsx'
import { Dots } from '../components/Dots.tsx'
import { ChevronRight, Target, Turn } from '../components/Icons.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { Ticks } from '../components/Ticks.tsx'
import { EXERCISES, HIDDEN, MUSCLES, PARTS, type Muscle } from '../engine/exercises.ts'
import { RANKS, type Level } from '../engine/levels.ts'
import { partSets, weeklySets } from '../engine/volume.ts'
import type { DateKey } from '../lib/dates.ts'
import { calm, settle } from '../lib/motion.ts'
import { show } from '../lib/number.ts'
import { answersOf, figureOf, isRested, levelsOf, restOf } from '../lib/progress.ts'
import { setsThisWeek, type Data, type DoneSet, type OwnExercise } from '../lib/store.ts'
import { list, title } from './words.ts'
import './levels.css'

type View = 'levels' | 'rest'
const BEHIND = ['back', 'triceps', 'hamstrings', 'glutes', 'calves', 'rear'] // muscles, and one single muscle, that show best from the back
const IN_FRONT = ['chest', 'biceps', 'quads', 'core', 'front']
type Props = { data: Data; today: DateKey; onRanks: () => void; onCompare: () => void; onWeigh: (() => void) | null; children: ReactNode }

const lastTrained = (ago: number | null) => (ago === null ? 'Not trained yet' : ago === 0 ? 'Trained today' : ago === 1 ? 'Trained yesterday' : `Last trained ${ago} days ago`)

// Your level on a body you can turn and tap, then whatever goes in between, then every muscle in a list
export function LevelCard({ data, today, onRanks, onCompare, onWeigh, children }: Props) {
  const [view, setView] = useState<View>('levels')
  const [back, setBack] = useState(false)
  const [picked, setPicked] = useState<Muscle | null>(null)
  const [single, setSingle] = useState<string | null>(null) // one muscle inside the picked group

  const levels = useMemo(() => levelsOf(data), [data])
  const rest = useMemo(() => restOf(data, today), [data, today])
  const figure = figureOf(data)
  const heat = useMemo(() => (view === 'levels' ? levels.heat : MUSCLES.map((m) => (isRested(rest[m]) ? 0.62 : rest[m] === 1 ? 0.2 : 0))), [view, levels, rest])
  const week = setsThisWeek(data, today)
  const sets = weeklySets(week)
  const wanted = answersOf(data)?.muscles ?? []
  const order = [...MUSCLES].sort((a, b) => Number(wanted.includes(b)) - Number(wanted.includes(a)))
  const resting = MUSCLES.filter((m) => !isRested(rest[m]))

  const pick = (muscle: Muscle | null, one: string | null = null) => {
    setPicked(muscle)
    setSingle(one)
    // Turns to the side where that muscle can be seen
    if (muscle && (BEHIND.includes(muscle) || BEHIND.includes(one ?? ''))) setBack(true)
    if (muscle && (IN_FRONT.includes(muscle) || IN_FRONT.includes(one ?? ''))) setBack(false)
  }

  const shown = picked ? levels.of[picked] : levels.overall
  return (
    <>
      <section className="level-card" aria-labelledby="level-title">
        <div className="level-top">
          <button type="button" className="level-rank" onClick={onRanks}>
            <h2 id="level-title">
              {RANKS[levels.overall.rank].name}
              <span className="sr-only">, level {show(levels.overall.level)}</span>
            </h2>
            <span className="level-all">
              See all ranks <ChevronRight />
            </span>
          </button>
          <Dots text={String(levels.overall.level)} />
        </div>

        <div className="level-stage">
          <BodyFigure
            figure={figure}
            heat={heat}
            grow={levels.heat}
            back={back}
            focus={picked}
            single={single === HIDDEN ? null : single}
            onPick={(muscle, one) => (setPicked(muscle), setSingle(one))} // you can already see it, so no turning
            onTurn={setBack}
            label={`Your body seen from the ${back ? 'back' : 'front'}. ${view === 'levels' ? 'Muscles glow brighter as they level up.' : 'Rested muscles glow.'} The list below has the same information.`}
          />
          <button type="button" className="round level-turn" aria-label={back ? 'Show the front' : 'Show the back'} onClick={() => setBack(!back)}>
            <Turn />
          </button>
        </div>

        <div className="level-info" aria-live="polite">
          {picked ? (
            <>
              <p className="level-line">
                <b>{title(picked)}</b>
                <span>
                  {RANKS[shown.rank].name}, level {show(shown.level)}
                </span>
              </p>
              <Progress level={shown} />
              <p className="level-note">
                {lastTrained(rest[picked])}. {show(sets[picked])} {sets[picked] === 1 ? 'hard set' : 'hard sets'} this week.
              </p>
            </>
          ) : view === 'levels' ? (
            <>
              <Progress level={shown} />
              <p className="level-note">Tap a muscle to see it on its own, or drag to turn.</p>
            </>
          ) : (
            <p className="level-note tall">
              {resting.length === 0 ? (
                'Every muscle is rested. Train whatever you like today.'
              ) : (
                <>
                  Give these a break: <b>{list(resting)}</b>. A muscle usually needs about 2 days after hard sets. The glowing ones are ready.
                </>
              )}
            </p>
          )}
        </div>
        <AnimatePresence initial={false}>
          {picked && (
            <motion.div key="parts" className="parts-fold" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={settle}>
              <Parts group={picked} week={week} own={data.own} single={single} onPick={(one) => pick(picked, one === single ? null : one)} />
            </motion.div>
          )}
        </AnimatePresence>

        <Segmented
          label="What the glow shows"
          value={view}
          onChange={(v) => {
            setView(v)
            pick(null)
          }}
          options={[
            { id: 'levels', label: 'Levels' },
            { id: 'rest', label: 'Rested' },
          ]}
        />
        <div className="level-weigh">
          <button type="button" className="link" onClick={onCompare}>
            Before and now
          </button>
          {onWeigh && (
            <button type="button" className="link" onClick={onWeigh}>
              Weigh in
            </button>
          )}
        </div>
      </section>

      {children}

      <section className="section" aria-labelledby="muscles-title">
        <h2 id="muscles-title">Muscle levels</h2>
        <ul className="muscle-levels">
          {order.map((m) => {
            const l = levels.of[m]
            return (
              <li key={m}>
                <button
                  type="button"
                  aria-pressed={picked === m}
                  onClick={() => {
                    pick(m)
                    setView('levels')
                    document.querySelector('.level-card')?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' })
                  }}
                >
                  <b>
                    {title(m)}
                    {wanted.includes(m) && (
                      <span className="wanted" title="One you want to build">
                        <Target />
                        <span className="sr-only">, one you want to build</span>
                      </span>
                    )}
                  </b>
                  <Ticks value={l.into / l.need} count={18} />
                  <span className="muscle-rank">
                    <strong>Level {show(l.level)}</strong> {RANKS[l.rank].name}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}

// The specific muscles in a group, with this week's hard sets and what trains each one
function Parts({ group, week, own, single, onPick }: { group: Muscle; week: DoneSet[]; own: OwnExercise[]; single: string | null; onPick: (part: string) => void }) {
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

function Progress({ level }: { level: Level }) {
  return (
    <>
      <Ticks value={level.into / level.need} count={40} />
      <p className="level-xp">
        <b>{show(Math.floor(level.into), 0)}</b> of {show(level.need, 0)} XP to level {show(level.level + 1)}
      </p>
    </>
  )
}
