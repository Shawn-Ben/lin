import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { settle } from '../lib/motion.ts'
import type { PhotoMode } from '../lib/readFood.ts'
import type { WidgetId } from '../lib/store.ts'
import { useModal } from '../lib/useModal.ts'
import { CaloriesIcon, FeelIcon, Plus, ProteinIcon, ScaleIcon, SearchIcon, WaterIcon, WorkoutIcon } from './Icons.tsx'
import { PhotoTiles } from './PhotoTiles.tsx'
import './LogMenu.css'

type Props = { anchor: RefObject<HTMLButtonElement | null>; onClose: () => void; onPick: (id: WidgetId) => void; onFood: () => void; onPhoto: (mode: PhotoMode, file: File) => void; onWeigh: (() => void) | null; onFeel: (() => void) | null; about: string | null }

const ITEMS = [
  { id: 'muscles', name: 'Workout', icon: <WorkoutIcon /> },
  { id: 'water', name: 'Water', icon: <WaterIcon /> },
  { id: 'calories', name: 'Calories', icon: <CaloriesIcon /> },
  { id: 'protein', name: 'Protein', icon: <ProteinIcon /> },
] satisfies { id: WidgetId; name: string; icon: ReactNode }[]

// Grows out of the + button (the anchor), which turns into the close button
export function LogMenu({ open, ...props }: Props & { open: boolean }) {
  return <AnimatePresence>{open && <Menu {...props} />}</AnimatePresence>
}

const WIDTH = 358
const EDGE = 16

function Menu({ anchor, onClose, onPick, onFood, onPhoto, onWeigh, onFeel, about }: Props) {
  const host = useRef<HTMLDialogElement>(null)
  const [from, setFrom] = useState(() => anchor.current!.getBoundingClientRect())
  useModal(host)
  // Follows the + button when the phone turns. It must not close here: the camera can turn the phone too, and the photo would be lost.
  useEffect(() => {
    const follow = () => anchor.current && setFrom(anchor.current.getBoundingClientRect())
    addEventListener('resize', follow)
    return () => removeEventListener('resize', follow)
  }, [anchor])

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
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.2, opacity: 0 }}
        transition={{ ...settle, duration: 0.34, opacity: { duration: 0.16 } }}
      >
        {about && (
          <p className="log-about">
            Adding to <b>{about}</b>
          </p>
        )}
        <PhotoTiles onPhoto={onPhoto} />
        <div className="log-keys">
          <button type="button" className="key dark wide" onClick={onFood}>
            <SearchIcon />
            Search or type food
          </button>
          {ITEMS.map((i) => (
            <button key={i.id} type="button" className="key dark" onClick={() => onPick(i.id)}>
              {i.icon}
              {i.name}
            </button>
          ))}
          {onWeigh && (
            <button type="button" className={onFeel ? 'key dark' : 'key dark wide'} onClick={onWeigh}>
              <ScaleIcon />
              Weigh in
            </button>
          )}
          {onFeel && (
            <button type="button" className={onWeigh ? 'key dark' : 'key dark wide'} onClick={onFeel}>
              <FeelIcon />
              How I feel
            </button>
          )}
        </div>
      </motion.div>
      <button type="button" className="add log-close" aria-label="Close" onClick={onClose} style={{ left: from.left, top: from.top, width: from.width, height: from.height }}>
        <motion.span initial={{ rotate: 0 }} animate={{ rotate: 45 }} exit={{ rotate: 0 }} transition={settle}>
          <Plus />
        </motion.span>
      </button>
    </motion.dialog>
  )
}
