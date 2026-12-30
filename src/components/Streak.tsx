import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { describeDay } from '../lib/repeat.ts'
import { addDays, monthOf, weekday, weekOf, WEEKDAYS_SHORT, type DateKey } from '../lib/dates.ts'
import { settle } from '../lib/motion.ts'
import { openDay } from '../lib/page.ts'
import { dayOf, isClosed, setData, streakOf, type Data, type StreakView } from '../lib/store.ts'
import { WIDGETS } from '../widgets/info.ts'
import { Count } from './Count.tsx'
import { Flame, MonthIcon, RowIcon, WeekIcon } from './Icons.tsx'
import { Segmented } from './Segmented.tsx'
import './Streak.css'

const VIEWS = [
  { id: 'week', label: 'This week', icon: <WeekIcon /> },
  { id: 'row', label: 'Swipe through the month', icon: <RowIcon /> },
  { id: 'month', label: 'Whole month', icon: <MonthIcon /> },
] satisfies { id: StreakView; label: string; icon: unknown }[]

export function Streak({ data, today }: { data: Data; today: DateKey }) {
  const count = streakOf(data, today)
  const done = isClosed(data, today)
  return (
    <section className="streak" aria-label="Activity streak">
      <div className="streak-top">
        <p className="streak-count">
          <motion.span className={count ? 'flame' : 'flame out'} key={String(done)} initial={{ scale: 0.5, rotate: -14 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.6 }}>
            <Flame lit={count > 0} size={28} />
          </motion.span>
          {count ? (
            <span>
              <Count value={count} />
              -day streak
            </span>
          ) : (
            <span>Start a streak</span>
          )}
        </p>
        <Segmented label="Streak view" options={VIEWS} value={data.streakView} onChange={(streakView) => setData((d) => ({ ...d, streakView }))} />
      </div>
      <Days data={data} today={today} view={data.streakView} />
      <div className="streak-next">
        <p>{done ? 'Today is lit. See you tomorrow.' : <Closest data={data} today={today} />}</p>
        <button type="button" className="link" onClick={() => openDay(addDays(today, -1))}>
          Earlier days
        </button>
      </div>
    </section>
  )
}

// Points at the goal that needs the least effort to keep the streak alive. Sleep is left out: you can't do more of it on demand.
function Closest({ data, today }: { data: Data; today: DateKey }) {
  const day = dayOf(data, today)
  const [best] = WIDGETS.flatMap((w) => (w.streak && w.target && w.target !== 'sleep' ? [{ w, left: data.targets[w.target] - day[w.target], part: day[w.target] / data.targets[w.target] }] : [])).sort((a, b) => b.part - a.part)
  if (best.part === 0) return <>Finish any one goal to light today.</>
  return (
    <>
      Closest to lighting today: <strong>{best.w.left(best.left)}</strong>
    </>
  )
}

function Days({ data, today, view }: { data: Data; today: DateKey; view: StreakView }) {
  const line = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | 'auto'>('auto')

  useLayoutEffect(() => {
    if (view === 'row') {
      const now = line.current?.querySelector<HTMLElement>('.today')
      if (now) line.current!.scrollLeft = now.offsetLeft - line.current!.clientWidth / 2 + now.offsetWidth / 2
    }
  }, [view, today])

  useEffect(() => {
    const el = inner.current!
    const watch = new ResizeObserver(() => setHeight(el.offsetHeight))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const days = view === 'week' ? weekOf(today) : monthOf(today)
  return (
    <motion.div className="streak-days" animate={{ height }} initial={false} transition={settle}>
      <div ref={inner}>
        <LayoutGroup id="streak">
          <motion.div ref={line} className={`streak-line ${view}`} layoutScroll={view === 'row'} tabIndex={view === 'row' ? 0 : undefined} role="list" aria-label={view === 'week' ? 'This week' : 'This month'}>
            {view === 'month' &&
              WEEKDAYS_SHORT.map((d) => (
                <span key={d} className="streak-head" aria-hidden="true">
                  {d}
                </span>
              ))}
            <AnimatePresence initial={false} mode="popLayout">
              {days.map((day, i) => (
                <motion.div
                  key={day}
                  layout="position"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.12 } }}
                  transition={settle}
                  style={view === 'month' && i === 0 ? { gridColumnStart: weekday(day) + 1 } : undefined}
                  {...dayProps(data, day, today)}
                >
                  <span className="flame">
                    <Flame lit={isClosed(data, day)} size={view === 'month' ? 24 : 28} />
                  </span>
                  <b aria-hidden="true">{view === 'week' ? WEEKDAYS_SHORT[i] : Number(day.slice(8))}</b>
                  {day < today && <button type="button" aria-label={`Open ${describeDay(day, today)}`} onClick={() => openDay(day)} />}
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </LayoutGroup>
      </div>
    </motion.div>
  )
}

function dayProps(data: Data, day: DateKey, today: DateKey) {
  const lit = isClosed(data, day)
  return {
    className: `streak-day${lit ? ' lit' : ''}${day === today ? ' today' : ''}${day > today ? ' ahead' : ''}`,
    role: 'listitem',
    'aria-label': `${describeDay(day, today)}, ${lit ? 'goal done' : day > today ? 'still to come' : day === today ? 'not done yet' : 'no goal done'}`,
  }
}

export function WeekFlames({ data, today }: { data: Data; today: DateKey }) {
  return (
    <div className="streak-line week" role="list" aria-label="This week">
      {weekOf(today).map((day, i) => (
        <div key={day} {...dayProps(data, day, today)}>
          <span className="flame">
            <Flame lit={isClosed(data, day)} size={26} />
          </span>
          <b aria-hidden="true">{WEEKDAYS_SHORT[i]}</b>
        </div>
      ))}
    </div>
  )
}
