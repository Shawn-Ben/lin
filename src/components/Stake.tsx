import { AnimatePresence, motion } from 'motion/react'
import { useMemo } from 'react'
import { fromKey, MONTHS, type DateKey } from '../lib/dates.ts'
import { settle } from '../lib/motion.ts'
import { stakeFor } from '../lib/progress.ts'
import { IN_A_ROW, type Stake } from '../lib/stake.ts'
import type { Data } from '../lib/store.ts'
import { Dots } from './Dots.tsx'
import { Flame } from './Icons.tsx'
import './Stake.css'

// On Home and Workout for the last two days on which XP can still be kept. Any goal makes it slide away.
export function AtStake({ data, today }: { data: Data; today: DateKey }) {
  const { risk } = useMemo(() => stakeFor(data, today), [data, today])
  return (
    <AnimatePresence initial={false}>
      {risk && (
        <motion.section className="stake" aria-labelledby="stake-title" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={settle}>
          <div className="stake-card">
            <div>
              <h2 id="stake-title">Keep your {risk.amount} XP</h2>
              <p>{risk.last === today ? 'Today is the last day. Reach any one goal and nothing happens.' : 'It’s been 6 days without a goal. Reach any one by tomorrow night and nothing happens.'}</p>
            </div>
            <Dots text={String(risk.amount)} />
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}

const dayName = (day: DateKey) => `${MONTHS[fromKey(day).getMonth()]} ${fromKey(day).getDate()}`

// In the level card, until half of what was lost is back
export function Redemption({ redeem }: { redeem: Stake['redeem'] }) {
  if (!redeem) return null
  const { loss, done } = redeem
  return (
    <div className="redeem" role="group" aria-labelledby="redeem-title">
      <h3 id="redeem-title">Redemption streak</h3>
      <p className="redeem-flames">
        <span className="sr-only">
          {done} of {IN_A_ROW} days
        </span>
        {Array.from({ length: IN_A_ROW }, (_, i) => (
          <motion.span key={`${i} ${i < done}`} className={i < done ? 'on' : undefined} initial={{ scale: i < done ? 0.5 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.6 }}>
            <Flame lit={i < done} size={24} />
          </motion.span>
        ))}
      </p>
      <p>
        Reach a goal {IN_A_ROW} days in a row and <b>{loss.back} XP</b> come back. You lost {loss.lost} on {dayName(loss.day)}, after a week without one.
      </p>
    </div>
  )
}
