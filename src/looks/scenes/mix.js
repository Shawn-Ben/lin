// The color helpers from Bukas that its scenes use
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const hexOf = (c) => '#' + c.map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('')
const lum = (h) => rgbOf(h).map((x) => ((x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0)
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
export const mixHex = (a, b, k) => {
  const [x, y] = [rgbOf(a), rgbOf(b)]
  return hexOf(x.map((v, i) => v + (y[i] - v) * k))
}
// hue 0-360, the rest 0-1
export function toHsl(hex) {
  const [r, g, b] = rgbOf(hex).map((x) => x / 255)
  const top = Math.max(r, g, b)
  const d = top - Math.min(r, g, b)
  const h = !d ? 0 : top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4
  const l = top - d / 2
  return [h * 60, l <= 0 || l >= 1 ? 0 : (top - l) / Math.min(l, 1 - l), l]
}
export const hsl = (h, s, l) => {
  const a = clamp(s) * Math.min(clamp(l), 1 - clamp(l))
  return hexOf([0, 8, 4].map((n) => 255 * (clamp(l) - a * Math.max(-1, Math.min(((n + (((h % 360) + 360) % 360) / 30) % 12) - 3, 9 - ((n + (((h % 360) + 360) % 360) / 30) % 12), 1)))))
}
// Lighter or darker, same hue, until it stands out enough from `on`
export function fit(hex, on, least) {
  if (ratio(hex, on) >= least) return hex
  const [h, s, l] = toHsl(hex)
  const go = (way) => {
    for (let x = l; x >= 0 && x <= 1; x += way * 0.01) if (ratio(hsl(h, s, x), on) >= least) return [hsl(h, s, x), Math.abs(x - l)]
    return null
  }
  const found = [go(1), go(-1)].filter(Boolean).sort((a, b) => a[1] - b[1])[0]
  return found ? found[0] : ratio('#ffffff', on) >= ratio('#111111', on) ? '#ffffff' : '#111111'
}
