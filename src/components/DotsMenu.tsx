import { AnimatePresence, motion } from 'motion/react'
import { useRef, type ReactNode } from 'react'
import { settle } from '../lib/motion.ts'
import { useModal } from '../lib/useModal.ts'
import { More } from './Icons.tsx'
import './DotsMenu.css'

export type DotsItem = { name: string; icon: ReactNode; bad?: boolean; onPick: () => void }
export type DotsOpen = { name: string; at: DOMRect; items: DotsItem[]; note?: string }

// The three dots at the end of a row
export function DotsButton({ name, onOpen }: { name: string; onOpen: (at: DOMRect) => void }) {
  return (
    <button type="button" className="dots-key" aria-label={`More for ${name}`} aria-haspopup="dialog" onClick={(e) => onOpen(e.currentTarget.getBoundingClientRect())}>
      <More />
    </button>
  )
}

export function DotsMenu({ open, onClose }: { open: DotsOpen | null; onClose: () => void }) {
  return <AnimatePresence>{open && <Menu key={open.name} {...open} onClose={onClose} />}</AnimatePresence>
}

const WIDTH = 256
const ROW = 57
const NOTE = 86

// Grows out of the three dots, upward when there is no room below
function Menu({ name, at, items, note, onClose }: DotsOpen & { onClose: () => void }) {
  const host = useRef<HTMLDialogElement>(null)
  useModal(host)
  const up = at.bottom + items.length * ROW + (note ? NOTE : 0) > innerHeight - 20
  const right = Math.max(16, document.documentElement.clientWidth - at.right)
  return (
    <motion.dialog
      ref={host}
      className="sheet-host"
      aria-label={name}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <motion.div className="sheet-dim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
      <motion.div
        className="bank-menu"
        style={{ right, width: WIDTH, ...(up ? { bottom: innerHeight - at.top + 4 } : { top: at.bottom + 4 }), transformOrigin: `calc(100% - 22px) ${up ? 'calc(100% + 20px)' : '-20px'}` }}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.3, opacity: 0 }}
        transition={{ ...settle, duration: 0.3, opacity: { duration: 0.14 } }}
      >
        {items.map((item) => (
          <button
            key={item.name}
            type="button"
            className={item.bad ? 'bad' : undefined}
            onClick={() => {
              onClose()
              item.onPick()
            }}
          >
            {item.icon} {item.name}
          </button>
        ))}
        {note && <p>{note}</p>}
      </motion.div>
    </motion.dialog>
  )
}
