import { AnimatePresence } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { BodyFigure } from '../body/BodyFigure.tsx'
import { PartyBox } from '../components/Party.tsx'
import { MUSCLES } from '../engine/exercises.ts'
import { RANKS } from '../engine/levels.ts'
import type { DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import { figureOf, levelsOf } from '../lib/progress.ts'
import type { Data } from '../lib/store.ts'
import type { RankUp } from './rankUp.ts'
import { list, title } from './words.ts'
import './levels.css'

export function RankUpCard({ up, data, today, onClose }: { up: RankUp | null; data: Data; today: DateKey; onClose: () => void }) {
  // Waits until the exercise sheet has slid away
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!up) return
    const timer = setTimeout(() => setReady(true), 450)
    return () => {
      clearTimeout(timer)
      setReady(false)
    }
  }, [up])
  return <AnimatePresence>{up && ready && <Card up={up} data={data} today={today} onClose={onClose} />}</AnimatePresence>
}

const BEHIND = ['back', 'triceps', 'hamstrings', 'glutes', 'calves']

function Card({ up, data, today, onClose }: { up: RankUp; data: Data; today: DateKey; onClose: () => void }) {
  const levels = useMemo(() => levelsOf(data, today), [data, today])
  const lit = [up.who, ...up.also]
  // Only what just moved up glows
  const heat = up.who === 'overall' ? levels.heat : MUSCLES.map((m) => (lit.includes(m) ? 0.75 : 0))
  const next = RANKS[up.level.rank + 1]
  const rank = RANKS[up.level.rank].name
  return (
    <PartyBox onClose={onClose}>
      <div className="rank-up-stage">
        <BodyFigure figure={figureOf(data)} heat={heat} grow={levels.heat} back={BEHIND.includes(up.who)} label="" />
      </div>
      <h2 id="party-title">{up.who === 'overall' ? `You’re ${rank} now` : `${title(up.who)} reached ${rank}`}</h2>
      <p>
        {up.also.length > 0 && `${title(list(up.also))} moved up too. `}Level {show(up.level.level)}.{next && ` ${next.name} starts at level ${show(next.from)}.`}
      </p>
    </PartyBox>
  )
}
