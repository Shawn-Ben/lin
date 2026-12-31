import { AnimatePresence, motion } from 'motion/react'
import { createPortal } from 'react-dom'
import { settle } from '../lib/motion.ts'
import { hideToast, useToast, type Toast } from '../lib/toast.ts'
import './ui.css'

export function ToastHost() {
  const { toast, place } = useToast()
  return (
    <>
      <Message toast={place ? null : toast} />
      {place && createPortal(<Message toast={toast} />, place)}
    </>
  )
}

// Swipe it down when it is in the way
function Message({ toast }: { toast: Toast | null }) {
  return (
    <div role="status">
      <AnimatePresence mode="popLayout">
        {toast && (
          <motion.div
            key={toast.id}
            className="toast"
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={settle}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 1 }}
            onDragEnd={(_, { offset, velocity }) => (offset.y > 24 || velocity.y > 300) && hideToast()}
          >
            <span>{toast.text}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  hideToast()
                  toast.undo?.()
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
