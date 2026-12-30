import { AnimatePresence, motion } from 'motion/react'
import { Dots } from '../components/Dots.tsx'
import { Ticks } from '../components/Ticks.tsx'
import { settle } from '../lib/motion.ts'
import { changeRest, minutes, stopRest, useRest } from '../lib/restTimer.ts'
import './RestBar.css'

// The countdown between sets. Inside the exercise form, and above the bottom bar on every page.
export function RestBar({ floating = false }: { floating?: boolean }) {
  const rest = useRest()
  const over = rest?.left === 0
  return (
    <AnimatePresence initial={false}>
      {rest && (
        <motion.div
          className={`rest-bar${floating ? ' floating' : ''}${over ? ' over' : ''}`}
          role="group"
          aria-label="Rest timer"
          initial={floating ? { y: 60, opacity: 0 } : { height: 0, opacity: 0 }}
          animate={floating ? { y: 0, opacity: 1 } : { height: 'auto', opacity: 1 }}
          exit={floating ? { y: 60, opacity: 0 } : { height: 0, opacity: 0 }}
          transition={settle}
        >
          <div className="rest-in">
            {over ? (
              <p className="rest-over">Rest is over. Next set!</p>
            ) : (
              <div className="rest-left">
                <Dots text={minutes(rest.left)} />
                <Ticks value={rest.left / rest.length} count={24} />
              </div>
            )}
            <p className="sr-only" role="status">
              {over ? 'Rest is over' : rest.left > 0 && rest.left % 30 === 0 ? `${rest.left} seconds of rest left` : ''}
            </p>
            {!over && (
              <>
                <button type="button" className="key dark small" aria-label="15 seconds less" onClick={() => changeRest(-15)}>
                  −15
                </button>
                <button type="button" className="key dark small" aria-label="15 seconds more" onClick={() => changeRest(15)}>
                  +15
                </button>
              </>
            )}
            <button type="button" className="key small" onClick={stopRest}>
              {over ? 'Okay' : 'Skip'}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
