import { AnimatePresence, motion } from 'motion/react'
import { Plus } from '../components/Icons.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { settle } from '../lib/motion.ts'
import { emptyData, setData, type Data } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { WIDGETS } from './info.ts'
import './Library.css'

export function Library({ open, data, onClose }: { open: boolean; data: Data; onClose: () => void }) {
  const missing = WIDGETS.filter((w) => !data.layout.some((l) => l.id === w.id))
  const reset = () => {
    const before = data.layout
    setData((d) => ({ ...d, layout: emptyData().layout }))
    showToast('Layout reset', () => setData((d) => ({ ...d, layout: before })))
    onClose()
  }
  return (
    <Sheet open={open} title="Add widgets" onClose={onClose}>
      {missing.length === 0 && <p className="note">Every widget is already on your screen. Remove one with its minus button to swap it out.</p>}
      <ul className="library">
        <AnimatePresence initial={false}>
          {missing.map((w) => (
            <motion.li key={w.id} layout exit={{ opacity: 0, x: 40 }} transition={settle}>
              <div>
                <b>{w.name}</b>
                <p className="note">{w.about}</p>
              </div>
              <button type="button" className="key small" aria-label={`Add ${w.name}`} onClick={() => setData((d) => ({ ...d, layout: [...d.layout, { id: w.id, size: w.sizes[0] }] }))}>
                <Plus /> Add
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <button type="button" className="link" onClick={reset}>
        Reset to the starting layout
      </button>
    </Sheet>
  )
}
