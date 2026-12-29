// x and y: how far the middle of the photo is from the middle of the circle, in screen pixels
// scale: screen pixels per photo pixel
export type View = { x: number; y: number; scale: number }
export type Box = { width: number; height: number; circle: number } // photo size in photo pixels, circle in screen pixels

export const MAX_ZOOM = 6
const clamp = (n: number, low: number, high: number) => Math.min(Math.max(n, low), high)

// The smallest size that still fills the circle
export const smallest = (b: Box) => b.circle / Math.min(b.width, b.height)

const room = (b: Box, scale: number) => ({ x: Math.max(0, (b.width * scale - b.circle) / 2), y: Math.max(0, (b.height * scale - b.circle) / 2) })

// Keeps the point under the fingers in place while the size changes
export function zoomAt(v: View, scale: number, px: number, py: number): View {
  const by = scale / v.scale
  return { scale, x: px - (px - v.x) * by, y: py - (py - v.y) * by }
}

// The nearest view with no empty space in the circle
export function fit(v: View, b: Box): View {
  const scale = clamp(v.scale, smallest(b), smallest(b) * MAX_ZOOM)
  const { x, y } = scale === v.scale ? v : zoomAt(v, scale, 0, 0)
  const most = room(b, scale)
  return { scale, x: clamp(x, -most.x, most.x), y: clamp(y, -most.y, most.y) }
}

// While dragging past an edge the photo follows less and less, like a rubber band
const stretch = (n: number, most: number, size: number) => {
  const over = Math.abs(n) - most
  return over <= 0 ? n : Math.sign(n) * (most + (over * size * 0.55) / (size + 0.55 * over))
}
export function resist(v: View, b: Box): View {
  const low = smallest(b)
  const high = low * MAX_ZOOM
  const scale = v.scale < low ? low * (v.scale / low) ** 0.35 : v.scale > high ? high * (v.scale / high) ** 0.35 : v.scale
  const held = scale === v.scale ? v : zoomAt(v, scale, 0, 0)
  const most = room(b, scale)
  return { scale, x: stretch(held.x, most.x, b.circle), y: stretch(held.y, most.y, b.circle) }
}

// The square of the photo that is inside the circle, in photo pixels
export function cutOut(v: View, b: Box) {
  const side = b.circle / v.scale
  return { x: b.width / 2 - v.x / v.scale - side / 2, y: b.height / 2 - v.y / v.scale - side / 2, side }
}

// The size slider goes from 0 to 100. Each step feels the same, because it multiplies instead of adding.
export const toSlider = (scale: number, b: Box) => clamp((Math.log(scale / smallest(b)) / Math.log(MAX_ZOOM)) * 100, 0, 100)
export const fromSlider = (value: number, b: Box) => smallest(b) * MAX_ZOOM ** (value / 100)
