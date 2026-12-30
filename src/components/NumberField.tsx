import { useState } from 'react'
import { parseNumber } from '../lib/number.ts'

type Props = {
  label: string
  value: number | null
  max: number
  onChange: (n: number | null) => void
  whole?: boolean
  needed?: boolean // clearing it keeps the last number, which comes back when you leave the field
  hideLabel?: boolean
  placeholder?: string
  invalid?: boolean
  places?: number // how many digits after the point
}

export function NumberField({ label, value, max, onChange, whole, needed, hideLabel, placeholder, invalid, places = 1 }: Props) {
  const [typing, setTyping] = useState<string | null>(null) // exactly what was typed, only while the field is in use
  const saved = value === null ? '' : String(Number(value.toFixed(whole ? 0 : places)))
  const change = (raw: string) => {
    const text = raw.replace(/[^\d.,]/g, '')
    const n = parseNumber(text)
    if (n !== null && n > max) return
    setTyping(text)
    if (!needed || n) onChange(n)
  }
  return (
    <label className="field">
      <span className={hideLabel ? 'sr-only' : undefined}>{label}</span>
      <input
        inputMode={whole ? 'numeric' : 'decimal'}
        autoComplete="off"
        maxLength={7}
        placeholder={placeholder}
        value={typing ?? saved}
        onFocus={() => setTyping(saved)}
        onBlur={() => setTyping(null)}
        onChange={(e) => change(e.target.value)}
        aria-invalid={invalid || undefined}
      />
    </label>
  )
}
