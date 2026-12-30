import { AnimatePresence, motion, useDragControls, type PanInfo } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { project, settle } from '../lib/motion.ts'
import { useModal } from '../lib/useModal.ts'
import { ChevronLeft, Close } from './Icons.tsx'
import './ui.css'

// `about` is a second line under the title. A new `step` starts at the top again.
type Props = { title: string; about?: string; step?: string; onClose: () => void; onBack?: () => void; children: ReactNode }

// Slides up from the bottom. Close it with the button, Esc, a tap outside, or by dragging it down.
export function Sheet({ open, ...props }: Props & { open: boolean }) {
  return <AnimatePresence>{open && <OpenSheet {...props} />}</AnimatePresence>
}

function OpenSheet({ title, about, step, onClose, onBack, children }: Props) {
  const host = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const drag = useDragControls()
  const titleId = useId()

  useModal(host)

  // Lift the sheet above the iPhone keyboard
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const lift = () => {
      const covered = Math.max(0, window.innerHeight - view.height - view.offsetTop)
      host.current?.style.setProperty('--keyboard', `${covered}px`)
    }
    lift()
    view.addEventListener('resize', lift)
    view.addEventListener('scroll', lift)
    return () => {
      view.removeEventListener('resize', lift)
      view.removeEventListener('scroll', lift)
    }
  }, [])

  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0
  }, [step])

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const height = panel.current?.offsetHeight ?? 1
    if (info.offset.y + project(info.velocity.y) > height / 2) onClose()
  }

  return (
    <motion.dialog
      ref={host}
      className="sheet-host"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <motion.div className="sheet-dim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />
      <motion.div
        ref={panel}
        className="sheet"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={settle}
        drag="y"
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.05, bottom: 1 }}
        onDragEnd={onDragEnd}
      >
        <div className="sheet-top" onPointerDown={(e) => drag.start(e)}>
          {onBack && (
            <button type="button" className="round" aria-label="Back" onPointerDown={(e) => e.stopPropagation()} onClick={onBack}>
              <ChevronLeft />
            </button>
          )}
          <h2 id={titleId}>
            {title}
            {about && <small>{about}</small>}
          </h2>
          <button type="button" className="round" aria-label="Close" onPointerDown={(e) => e.stopPropagation()} onClick={onClose}>
            <Close />
          </button>
        </div>
        <div ref={body} className="sheet-body">{children}</div>
      </motion.div>
    </motion.dialog>
  )
}
