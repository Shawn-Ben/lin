// Springs for the whole app. Bounce is kept for things you flick or drop.
export const settle = { type: 'spring', bounce: 0, duration: 0.42 } as const
export const drop = { type: 'spring', bounce: 0.22, duration: 0.45 } as const
// A row that leaves a list: gone quickly, and a fast tap can't open it anymore
export const leave = { opacity: 0, pointerEvents: 'none', transition: { duration: 0.12 } } as const

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Where a flick would come to rest (Apple's scroll slowdown)
export const project = (velocity: number, rate = 0.99) => ((velocity / 1000) * rate) / (1 - rate)
