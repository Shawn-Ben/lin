import { useEffect, useRef } from 'react'
import { Minus, Plus } from './Icons.tsx'
import './Stepper.css'

type Props = { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (n: number) => void }

// Tap to change by one step, hold to keep going
export function Stepper({ label, value, min, max, step, unit, onChange }: Props) {
  const now = useRef(value)
  const timer = useRef(0)
  useEffect(() => {
    now.current = value
  }, [value])
  useEffect(() => () => clearTimeout(timer.current), [])

  const change = (by: number) => {
    const next = Math.min(max, Math.max(min, Math.round((now.current + by) / step) * step))
    if (next !== now.current) onChange((now.current = next))
  }
  const hold = (by: number) => {
    const again = () => {
      change(by)
      timer.current = window.setTimeout(again, 80)
    }
    timer.current = window.setTimeout(again, 420)
  }
  const stop = () => clearTimeout(timer.current)
  const holding = (by: number) => ({
    onClick: () => change(by),
    onPointerDown: () => hold(by),
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
  })

  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="legend">{label}</span>
      <button type="button" className="key dark small" aria-label={`Lower ${label.toLowerCase()}`} disabled={value <= min} {...holding(-step)}>
        <Minus />
      </button>
      <output>
        {value.toLocaleString('en-US')} <small>{unit}</small>
      </output>
      <button type="button" className="key dark small" aria-label={`Raise ${label.toLowerCase()}`} disabled={value >= max} {...holding(step)}>
        <Plus />
      </button>
    </div>
  )
}
