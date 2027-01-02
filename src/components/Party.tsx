import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { DateKey } from '../lib/dates.ts'
import { calm } from '../lib/motion.ts'
import { stakeFor } from '../lib/progress.ts'
import { IN_A_ROW } from '../lib/stake.ts'
import { isClosed, setData, streakOf, type Data } from '../lib/store.ts'
import { useModal } from '../lib/useModal.ts'
import { Dots } from './Dots.tsx'
import { WeekFlames } from './Streak.tsx'

// Shown once a day, right after the first goal is finished
export function Party({ data, today, paused }: { data: Data; today: DateKey; paused: boolean }) {
  const [open, setOpen] = useState(false)
  const due = isClosed(data, today) && data.celebrated !== today && !paused
  useEffect(() => {
    if (!due) return
    // A short wait, so you first see the widget itself light up
    const timer = setTimeout(() => {
      setOpen(true)
      setData((d) => ({ ...d, celebrated: today }))
    }, 900)
    return () => clearTimeout(timer)
  }, [due, today])
  return <AnimatePresence>{open && <Card data={data} today={today} onClose={() => setOpen(false)} />}</AnimatePresence>
}

const SPARKS = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.12
  const reach = 130 + (i % 4) * 34
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, color: ['var(--ember)', 'color-mix(in srgb, var(--ember) 57%, #fff)', '#fff'][i % 3] }
})

function Card({ data, today, onClose }: { data: Data; today: DateKey; onClose: () => void }) {
  const [count, setCount] = useState(0)
  const streak = streakOf(data, today)
  const { redeem, losses } = stakeFor(data, today)
  const won = losses.find((l) => l.wonBack === today)
  const left = redeem ? IN_A_ROW - redeem.done : 0
  // Starts at yesterday's number so the dots visibly change to the new one
  useEffect(() => {
    const timer = setTimeout(() => setCount(streak), 380)
    return () => clearTimeout(timer)
  }, [streak])

  return (
    <PartyBox onClose={onClose}>
      <div className="big">
        <Dots text={String(count || Math.max(0, streak - 1))} />
      </div>
      <h2 id="party-title">{streak === 1 ? 'Your streak starts today' : `${streak} days in a row`}</h2>
      <p>
        {won
          ? `Redemption streak done: ${won.back} XP are back.`
          : redeem
            ? `You finished a goal, so today counts. ${left} more ${left === 1 ? 'day' : 'days'} in a row and ${redeem.loss.back} XP come back.`
            : 'You finished a goal, so today counts. One goal tomorrow keeps it going.'}
      </p>
      <WeekFlames data={data} today={today} />
    </PartyBox>
  )
}

// The card with sparks, also used for a new rank. Its heading needs the id "party-title".
export function PartyBox({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useModal(ref)
  return (
    <motion.dialog
      ref={ref}
      className="party"
      aria-labelledby="party-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <motion.div className="party-card card" style={{ '--heat': 1 } as CSSProperties} initial={{ scale: 0.86, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }}>
        {!calm() &&
          SPARKS.map((s, i) => (
            <motion.i key={i} className="spark" style={{ '--c': s.color } as CSSProperties} initial={{ x: 0, y: 0, opacity: 0, scale: 1 }} animate={{ x: s.x, y: [0, s.y, s.y + 60], opacity: [0, 1, 0], scale: [1, 1, 0.3] }} transition={{ duration: 1.1, delay: 0.36, ease: 'easeOut' }} />
          ))}
        {children}
        <button type="button" className="key block" onClick={onClose}>
          Continue
        </button>
      </motion.div>
    </motion.dialog>
  )
}
