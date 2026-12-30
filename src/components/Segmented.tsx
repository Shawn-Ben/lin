import { motion } from 'motion/react'
import { useId, type KeyboardEvent, type ReactNode } from 'react'
import { settle } from '../lib/motion.ts'

type Option<T extends string> = { id: T; label: string; icon?: ReactNode }

// One choice out of a few, with a pill that slides to it. Arrow keys work too.
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: Option<T>[]
  value: T
  onChange: (id: T) => void
}) {
  const pill = useId()
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const i = (options.findIndex((o) => o.id === value) + step + options.length) % options.length
    onChange(options[i].id)
    ;(e.currentTarget.children[i] as HTMLElement).focus()
  }
  return (
    <div className="segmented" role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((o, i) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={o.id === value}
          aria-label={o.icon ? o.label : undefined}
          title={o.icon ? o.label : undefined}
          tabIndex={o.id === value || (i === 0 && !options.some((x) => x.id === value)) ? 0 : -1} // with nothing chosen yet, Tab still gets you in
          onClick={() => onChange(o.id)}
        >
          {o.id === value && <motion.span layoutId={pill} className="pill" transition={settle} />}
          <span className="on-top">{o.icon ?? o.label}</span>
        </button>
      ))}
    </div>
  )
}
