import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { accountsConnected } from '../lib/auth.ts'
import type { DateKey } from '../lib/dates.ts'
import { useFoodBank } from '../lib/foodBank.ts'
import { settle } from '../lib/motion.ts'
import { searchAll, type Go } from '../lib/search.ts'
import type { Data, PageId } from '../lib/store.ts'
import { ChevronRight, Close, SearchIcon } from './Icons.tsx'
import './Find.css'

const FIRST = 4 // of each kind, until you ask for more
const MOST = 40

type Props = { data: Data; today: DateKey; here?: PageId; onGo: (go: Go) => void; onOpen: () => void; children: ReactNode }

// The round search button beside the arrange button. It grows into a field over the title (its children), and looks through all of Lin.
export function Find({ data, today, here, onGo, onOpen, children }: Props) {
  const [open, setOpen] = useState(false)
  const { foods, problem } = useFoodBank({ on: open })
  const [typed, setTyped] = useState('')
  const [more, setMore] = useState<string[]>([]) // the kinds that show everything
  const field = useRef<HTMLInputElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  const words = typed.trim()
  const found = useMemo(() => (open ? searchAll(words, { data, today, foods, account: accountsConnected, here }) : []), [open, words, data, today, foods, here])
  const count = found.reduce((n, f) => n + f.hits.length, 0)

  const start = () => {
    onOpen()
    // Right away, inside the tap: an iPhone only brings up the keyboard then
    flushSync(() => setOpen(true))
    field.current!.focus()
  }
  const close = (back = true) => {
    setOpen(false)
    setTyped('')
    setMore([])
    if (back) requestAnimationFrame(() => button.current?.focus({ preventScroll: true }))
  }

  // Keeps the results above the keyboard
  useEffect(() => {
    const view = window.visualViewport
    if (!open || !view) return
    const fit = () => panel.current?.style.setProperty('--room', `${view.offsetTop + view.height}px`)
    fit()
    view.addEventListener('resize', fit)
    view.addEventListener('scroll', fit)
    return () => {
      view.removeEventListener('resize', fit)
      view.removeEventListener('scroll', fit)
    }
  }, [open, words])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      return close()
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key] ?? (e.key === 'Enter' && e.target === field.current ? 1 : 0)
    if (!step) return
    const stops = [field.current!, ...panel.current!.querySelectorAll('button')]
    const to = stops[stops.indexOf(e.target as HTMLElement as HTMLInputElement) + step]
    e.preventDefault()
    to?.focus()
  }

  return (
    <div className={open ? 'find open' : 'find'} onKeyDown={open ? onKeyDown : undefined}>
      <div className="find-title" inert={open}>
        {children}
      </div>
      <div className="find-field" role="search">
        <button ref={button} type="button" className="round" aria-label="Search Lin" aria-expanded={open} tabIndex={open ? -1 : undefined} onClick={() => (open ? field.current!.focus() : start())}>
          <SearchIcon />
        </button>
        <input
          ref={field}
          type="search"
          aria-label="Search Lin"
          placeholder="Search Lin"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={60}
          inert={!open}
          value={typed}
          onChange={(e) => {
            setTyped(e.target.value)
            setMore([])
          }}
        />
        <button type="button" className="find-close" aria-label="Close the search" inert={!open} onClick={() => close()}>
          <Close />
        </button>
      </div>

      <AnimatePresence>{open && <motion.div key="shade" className="find-shade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => close()} />}</AnimatePresence>
      <div ref={panel} className="find-under">
        <AnimatePresence>
          {open && words && (
            <motion.div key="panel" className="find-panel" initial={{ opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={settle}>
              <p className="sr-only" role="status">
                {count === 1 ? '1 result' : `${count} results`}
              </p>
              {count === 0 && <p className="note">{foods || !accountsConnected ? `Nothing in Lin called “${words}”.` : (problem ?? 'Loading the Food Bank…')}</p>}
              {found.map(({ title, hits }) => {
                const all = more.includes(title)
                return (
                  <section key={title} aria-label={title}>
                    <h2>{title}</h2>
                    <ul>
                      {hits.slice(0, all ? MOST : FIRST).map((hit) => (
                        <li key={hit.key}>
                          <button
                            type="button"
                            className="row"
                            onClick={() => {
                              close(false)
                              onGo(hit.go)
                            }}
                          >
                            <span>
                              <b>{hit.name}</b>
                              <small className="cut">{hit.note}</small>
                            </span>
                            <ChevronRight />
                          </button>
                        </li>
                      ))}
                    </ul>
                    {!all && hits.length > FIRST && (
                      <button type="button" className="link" onClick={() => setMore([...more, title])}>
                        {hits.length > MOST ? `Show the best ${MOST}` : `Show all ${hits.length}`}
                      </button>
                    )}
                  </section>
                )
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
