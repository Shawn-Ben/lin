import type { CSSProperties } from 'react'
import './ui.css'

// The wide tick marks where you are now. With `each`, every tick is one whole thing (such as a set), so all stay the same width.
export function Ticks({ value, count, each = false }: { value: number; count: number; each?: boolean }) {
  const exact = Math.min(count, Math.max(0, value * count))
  const filled = value > 0 && !each ? Math.max(1, Math.floor(exact)) : Math.floor(exact)
  const name = (i: number) => {
    if (i < filled) return !each && i === filled - 1 && value < 1 ? 'on now' : 'on'
    return each && i === filled && exact > filled ? 'half' : undefined
  }
  return (
    <div className="ticks" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className={name(i)} style={{ '--i': i } as CSSProperties} />
      ))}
    </div>
  )
}
