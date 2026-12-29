// Places widgets on the grid: each one takes the first gap it fits in, reading left to right, top to bottom.
export type Size = 'small' | 'wide' | 'large'
export type Placed = { x: number; y: number; w: number; h: number }
export type Item = { id: string; size: Size }

const SPAN: Record<Size, [number, number]> = { small: [1, 1], wide: [2, 1], large: [2, 2] }

export function pack(items: Item[], cols: number): { at: Record<string, Placed>; rows: number } {
  const taken = new Set<string>()
  const at: Record<string, Placed> = {}
  let rows = 0
  for (const { id, size } of items) {
    const [w, h] = SPAN[size]
    const fits = (x: number, y: number) => {
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (taken.has(`${x + i},${y + j}`)) return false
      return true
    }
    let x = 0
    let y = 0
    while (!fits(x, y)) {
      x++
      if (x + w > cols) {
        x = 0
        y++
      }
    }
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) taken.add(`${x + i},${y + j}`)
    at[id] = { x, y, w, h }
    rows = Math.max(rows, y + h)
  }
  return { at, rows }
}

export function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

// While dragging: try every position in the list and keep the one that puts the widget closest to the finger.
// `slack` keeps the current spot unless another is clearly closer, so widgets don't flicker back and forth.
export function closestOrder(items: Item[], id: string, cols: number, cx: number, cy: number, slack = 0.2): Item[] {
  const from = items.findIndex((i) => i.id === id)
  const distance = (order: Item[]) => {
    const r = pack(order, cols).at[id]
    return Math.hypot(r.x + r.w / 2 - cx, r.y + r.h / 2 - cy)
  }
  let best = items
  let bestDistance = distance(items) - slack
  for (let to = 0; to < items.length; to++) {
    if (to === from) continue
    const order = move(items, from, to)
    const d = distance(order)
    if (d < bestDistance) {
      best = order
      bestDistance = d
    }
  }
  return best
}
