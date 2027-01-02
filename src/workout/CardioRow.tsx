import { motion } from 'motion/react'
import { useMemo, type Ref } from 'react'
import { gains } from '../engine/aims.ts'
import { CARDIO } from '../lib/cardio.ts'
import type { DateKey } from '../lib/dates.ts'
import { settle } from '../lib/motion.ts'
import { cardioToday } from '../lib/move.ts'
import { ruleOf } from '../lib/newPlan.ts'
import { answersOf } from '../lib/progress.ts'
import type { Data } from '../lib/store.ts'
import type { CardioTask } from './Cardio.tsx'

const HOW = { walk: 'Fast enough to breathe harder, but you can still talk', run: 'An easy pace. Running counts double', ride: 'A steady pace' }

// The cardio that fits today, at the end of what to train
export function CardioRow({ data, today, onCardio, ref }: { data: Data; today: DateKey; onCardio: (task: CardioTask) => void; ref?: Ref<HTMLLIElement> }) {
  const move = useMemo(() => cardioToday(data, today), [data, today])
  const aim = ruleOf(data) && answersOf(data)!.aim
  if (!move) return null
  return (
    <motion.li ref={ref} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={settle}>
      <button type="button" className="row" onClick={() => onCardio({ id: null, start: move })}>
        <span>
          <b>{CARDIO[move.kind].name}</b>
          <small>{aim && gains(aim) ? 'An easy pace, so you keep your energy for lifting' : HOW[move.kind]}</small>
        </span>
        <strong>{move.minutes} min</strong>
      </button>
    </motion.li>
  )
}
