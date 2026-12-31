import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { usePoweredBy } from '../lib/askAi.ts'
import { settle } from '../lib/motion.ts'
import type { PhotoMode } from '../lib/readFood.ts'
import type { WidgetId } from '../lib/store.ts'
import { useModal } from '../lib/useModal.ts'
import { AskIcon, CaloriesIcon, ChevronLeft, ChevronRight, DietIcon, FeelIcon, MoonIcon, Plus, ProteinIcon, ScaleIcon, SearchIcon, ShoeIcon, StepsIcon, WaterIcon, WorkoutIcon } from './Icons.tsx'
import { PhotoTiles } from './PhotoTiles.tsx'
import './LogMenu.css'

type Props = { anchor: RefObject<HTMLButtonElement | null>; onClose: () => void; onPick: (id: WidgetId) => void; onFood: () => void; onPhoto: (mode: PhotoMode, file: File) => void; onBarcode: () => void; onOnline: () => void; onCardio: () => void; onWeigh: (() => void) | null; onFeel: (() => void) | null; onAsk: (() => void) | null; about: string | null }

type Key = { name: string; icon: ReactNode; onClick: () => void }
type Part = 'activity' | 'diet'
const TITLE: Record<Part, string> = { activity: 'Log Activity', diet: 'Log Diet' }

// Grows out of the + button (the anchor), which turns into the close button
export function LogMenu({ open, ...props }: Props & { open: boolean }) {
  return <AnimatePresence>{open && <Menu {...props} />}</AnimatePresence>
}

const WIDTH = 358
const EDGE = 16
const PADDING = 12 // the same as in LogMenu.css

function Menu({ anchor, onClose, onPick, onFood, onPhoto, onBarcode, onOnline, onCardio, onWeigh, onFeel, onAsk, about }: Props) {
  const host = useRef<HTMLDialogElement>(null)
  const [from, setFrom] = useState(() => anchor.current!.getBoundingClientRect())
  useModal(host)
  // Follows the + button when the phone turns. It must not close here: the camera can turn the phone too, and the photo would be lost.
  useEffect(() => {
    const follow = () => anchor.current && setFrom(anchor.current.getBoundingClientRect())
    addEventListener('resize', follow)
    return () => removeEventListener('resize', follow)
  }, [anchor])

  const [part, setPart] = useState<Part | null>(null)
  const pick = (id: WidgetId, name: string, icon: ReactNode): Key => ({ name, icon, onClick: () => onPick(id) })
  const keys: Record<Part, Key[]> = {
    activity: [
      pick('muscles', 'Workout', <WorkoutIcon />),
      { name: 'Cardio', icon: <ShoeIcon />, onClick: onCardio },
      pick('steps', 'Steps', <StepsIcon />),
      pick('sleep', 'Sleep', <MoonIcon />),
      ...(onWeigh ? [{ name: 'Weigh in', icon: <ScaleIcon />, onClick: onWeigh }] : []),
      ...(onFeel ? [{ name: 'How I feel', icon: <FeelIcon />, onClick: onFeel }] : []),
    ],
    diet: [pick('water', 'Water', <WaterIcon />), pick('calories', 'Calories', <CaloriesIcon />), pick('protein', 'Protein', <ProteinIcon />)],
  }

  // The menu grows and shrinks with what is in it. Focus goes along: to Back, or to the row you came from.
  const inside = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number>()
  const [came, setCame] = useState<Part | null>(null)
  useLayoutEffect(() => {
    setHeight(inside.current!.offsetHeight + PADDING * 2)
    if (part || came) inside.current!.querySelector<HTMLElement>(part ? '[aria-label="Back"]' : `[data-part="${came}"]`)?.focus({ preventScroll: true })
  }, [part, came])
  const go = (to: Part | null) => {
    setCame(part)
    setPart(to)
  }
  const poweredBy = usePoweredBy()
  const page = document.documentElement.clientWidth
  const width = Math.min(WIDTH, page - EDGE * 2)
  const middle = from.left + from.width / 2
  const left = Math.min(Math.max(EDGE, middle - width / 2), page - EDGE - width)

  return (
    <motion.dialog
      ref={host}
      className="sheet-host"
      aria-label="Log"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <motion.div className="sheet-dim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
      <motion.div
        className="log-menu"
        style={{ left, width, bottom: window.innerHeight - from.top + 16, transformOrigin: `${middle - left}px calc(100% + 40px)` }}
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: 1, opacity: 1, height }}
        exit={{ scale: 0.2, opacity: 0 }}
        transition={{ ...settle, duration: 0.34, opacity: { duration: 0.16 } }}
      >
        <motion.div ref={inside} key={part ?? 'start'} className="log-part" initial={came || part ? { opacity: 0, x: part ? 18 : -18 } : false} animate={{ opacity: 1, x: 0 }} transition={settle}>
          {part && (
            <div className="log-top">
              <button type="button" className="round" aria-label="Back" onClick={() => go(null)}>
                <ChevronLeft />
              </button>
              <h2>{TITLE[part]}</h2>
            </div>
          )}
          {about && (
            <p className="log-about">
              Adding to <b>{about}</b>
            </p>
          )}
          {part === null && (
            <div className="log-start">
              <Door part="activity" name={TITLE.activity} about="Workouts, cardio, steps, sleep" icon={<WorkoutIcon />} onClick={() => go('activity')} />
              <Door part="diet" name={TITLE.diet} about="Photo, barcode, online search, water" icon={<DietIcon />} onClick={() => go('diet')} />
              {onAsk && <Door name="Ask LinAI" about={poweredBy} icon={<AskIcon />} onClick={onAsk} />}
            </div>
          )}
          {part === 'diet' && <PhotoTiles onPhoto={onPhoto} onBarcode={onBarcode} onOnline={onOnline} />}
          {part && (
            <div className="log-keys">
              {part === 'diet' && (
                <button type="button" className="key dark wide" onClick={onFood}>
                  <SearchIcon />
                  Search or type food
                </button>
              )}
              {keys[part].map(({ name, icon, onClick }, i, all) => (
                <button key={name} type="button" className={all.length % 2 && i === all.length - 1 ? 'key dark wide' : 'key dark'} onClick={onClick}>
                  {icon}
                  {name}
                </button>
              ))}
            </div>
          )}
        </motion.div>
      </motion.div>
      <button type="button" className="add log-close" aria-label="Close" onClick={onClose} style={{ left: from.left, top: from.top, width: from.width, height: from.height }}>
        <motion.span initial={{ rotate: 0 }} animate={{ rotate: 45 }} exit={{ rotate: 0 }} transition={settle}>
          <Plus />
        </motion.span>
      </button>
    </motion.dialog>
  )
}

function Door({ part, name, about, icon, onClick }: { part?: Part; name: string; about: string; icon: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="key dark log-door" data-part={part} onClick={onClick}>
      {icon}
      <span>
        {name}
        <small>{about}</small>
      </span>
      <ChevronRight />
    </button>
  )
}
