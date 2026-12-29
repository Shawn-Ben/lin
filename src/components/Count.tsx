import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect } from 'react'
import { calm } from '../lib/motion.ts'

// A number that rolls to its new value
export function Count({ value, digits = 0 }: { value: number; digits?: number }) {
  const current = useMotionValue(value)
  const text = useTransform(current, (n) =>
    n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }),
  )
  useEffect(() => {
    if (calm()) return current.set(value)
    const run = animate(current, value, { type: 'spring', bounce: 0, duration: 0.7 })
    return () => run.stop()
  }, [current, value])
  return <motion.span className="count">{text}</motion.span>
}
