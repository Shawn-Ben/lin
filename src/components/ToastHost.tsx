import { AnimatePresence, motion } from 'motion/react'
import { settle } from '../lib/motion.ts'
import { hideToast, useToast } from '../lib/toast.ts'
import './ui.css'

export function ToastHost() {
  const toast = useToast()
  return (
    <div role="status">
      <AnimatePresence mode="popLayout">
        {toast && (
          <motion.div key={toast.id} className="toast" initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }} transition={settle}>
            <span>{toast.text}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  toast.undo?.()
                  hideToast()
                }}
              >
                Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
