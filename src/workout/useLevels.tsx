import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { BodyFigure } from '../body/BodyFigure.tsx'
import { Dots } from '../components/Dots.tsx'
import { ChevronRight, Target, Turn } from '../components/Icons.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { Redemption } from '../components/Stake.tsx'
import { Ticks } from '../components/Ticks.tsx'
import { HIDDEN, MUSCLES, type Muscle } from '../engine/exercises.ts'
import { RANKS } from '../engine/levels.ts'
import { weeklySets } from '../engine/volume.ts'
import type { DateKey } from '../lib/dates.ts'
import { calm, settle } from '../lib/motion.ts'
import { show } from '../lib/number.ts'
import { answersOf, figureOf, isRested, levelsOf, restOf, stakeFor } from '../lib/progress.ts'
import { setsThisWeek, type Data } from '../lib/store.ts'
import { LevelProgress, Parts } from './Parts.tsx'
import { list, title } from './words.ts'
import './levels.css'

type View = 'levels' | 'rest'
const BEHIND = ['back', 'triceps', 'hamstrings', 'glutes', 'calves', 'rear'] // muscles, and one single muscle, that show best from the back
const IN_FRONT = ['chest', 'biceps', 'quads', 'core', 'front']
type Props = { data: Data; today: DateKey; onRanks: () => void; onCompare: () => void; onWeigh: (() => void) | null }

const lastTrained = (ago: number | null) => (ago === null ? 'Not trained yet' : ago === 0 ? 'Trained today' : ago === 1 ? 'Trained yesterday' : `Last trained ${ago} days ago`)

// Your level on a body you can turn and tap, and every muscle in a list. Two parts of the page that work together: tapping a muscle shows it on the body.
export function useLevels({ data, today, onRanks, onCompare, onWeigh }: Props) {
  const [view, setView] = useState<View>('levels')
  const [back, setBack] = useState(false)
  const [picked, setPicked] = useState<Muscle | null>(null)
  const [single, setSingle] = useState<string | null>(null) // one muscle inside the picked group

  const levels = useMemo(() => levelsOf(data, today), [data, today])
  const rest = useMemo(() => restOf(data, today), [data, today])
  const { redeem } = useMemo(() => stakeFor(data, today), [data, today])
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
  const card = (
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
            <LevelProgress level={shown} />
            <p className="level-note">
              {lastTrained(rest[picked])}. {show(sets[picked])} {sets[picked] === 1 ? 'set' : 'sets'} this week.
            </p>
          </>
        ) : view === 'levels' ? (
          <>
            <LevelProgress level={shown} />
            <p className="level-note">Tap a muscle to see it on its own, or drag to turn.</p>
          </>
        ) : (
          <p className="level-note tall">
            {resting.length === 0 ? (
              'Every muscle is rested. Train whatever you like today.'
            ) : (
              <>
                Give these a break: <b>{list(resting)}</b>. A muscle usually needs about 2 days after training. The glowing ones are ready.
              </>
            )}
          </p>
        )}
      </div>
      <AnimatePresence initial={false}>
        {picked && (
          <motion.div key="parts" className="parts-fold" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={settle}>
            <Parts data={data} today={today} group={picked} week={week} single={single} onPick={(one) => pick(picked, one === single ? null : one)} />
          </motion.div>
        )}
      </AnimatePresence>
      <Redemption redeem={redeem} />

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
  )
  const muscles = (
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
  )
  return { card, muscles, picked: picked && { muscle: picked, part: single }, letGo: () => pick(null) }
}
