import { AnimatePresence, motion } from 'motion/react'
import { Plus } from '../components/Icons.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { settle } from '../lib/motion.ts'
import type { Piece } from './piece.tsx'
import './Library.css'

type Props = { open: boolean; missing: Piece[]; onAdd: (id: string) => void; onReset: (() => void) | null; onClose: () => void }

// What isn't on the page yet: what you removed, and cards from other pages
export function Library({ open, missing, onAdd, onReset, onClose }: Props) {
  return (
    <Sheet open={open} title="Add widgets" onClose={onClose}>
      {missing.length === 0 && <p className="note">Everything is already on this page. Remove something with its minus button to swap it out.</p>}
      <ul className="library">
        <AnimatePresence initial={false}>
          {missing.map((p) => (
            <motion.li key={p.id} layout exit={{ opacity: 0, x: 40 }} transition={settle}>
              <div>
                <b>{p.name}</b>
                <p className="note">{p.about}</p>
              </div>
              <button type="button" className="key small" aria-label={`Add ${p.name}`} onClick={() => onAdd(p.id)}>
                <Plus /> Add
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {onReset && (
        <button type="button" className="link" onClick={onReset}>
          Reset to the starting layout
        </button>
      )}
    </Sheet>
  )
}
