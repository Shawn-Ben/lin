// A color theme is two colors, a main one and an accent, like in Bukas. Every color of the app gets the hue of one of them, or something in between,
// and keeps exactly how bright it is. Contrast only depends on brightness, so text that reads well in Lin's own colors reads well in every theme.

type Role =
  | 'page' // surfaces and lines: a little of the main color
  | 'text' // even less of it
  | number // glowing things: 0 = the accent, 1 = the main color
  | null // red stays red
// name: [light mode, dark mode, role]. The same list as in src/index.css (colors.test.ts compares them).
export const COLORS = {
  bg: ['#efedeb', '#000000', 'page'],
  surface: ['#f9f7f6', '#171311', 'page'],
  raised: ['#ffffff', '#29231f', 'page'],
  card: ['#ffffff', '#1a1310', 'page'],
  dock: ['#fffcfa', '#171311', 'page'],
  field: ['#ffffff', '#0d0b0a', 'page'],
  lift: ['#ffffff', '#342d29', 'page'],
  'lift-edge': ['#cbbfb6', '#14100e', 'page'],
  stage: ['#ffffff', '#0e0a08', 'page'],
  'stage-low': ['#f6dfd0', '#1d120c', 0.8],
  line: ['#ddd3cc', '#4a423d', 'page'],
  hair: ['#e2dad4', '#2c2521', 'page'],
  'field-line': ['#8b7d74', '#857a73', 'page'],
  off: ['#94877e', '#5d534d', 'page'],
  grip: ['#b8aca4', '#6d635d', 'page'],
  pale: ['#dccfc7', '#57483f', 'page'],
  ink: ['#1b1310', '#ffffff', 'text'],
  'ink-soft': ['#665951', '#c6bdb7', 'text'],
  faint: ['#8b7d74', '#8b807a', 'text'],
  fainter: ['#a3968d', '#75695f', 'text'],
  hint: ['#786b63', '#9d928b', 'text'],
  'on-tile': ['#4a3f39', '#e6ddd7', 'text'],
  'on-card-soft': ['#4d3427', '#f1e4dc', 1],
  'on-ember': ['#3f2417', '#f8e9e0', 1],
  picked: ['#2b211c', '#f7f3f0', 'page'],
  'on-picked': ['#ffffff', '#14100e', 'text'],
  'picked-edge': ['#0d0806', '#a2978f', 'page'],
  accent: ['#ad3c08', '#ffab7d', 0],
  'accent-strong': ['#7a2c08', '#ffd9c4', 0],
  'on-accent': ['#ffffff', '#1a0a03', 0],
  ember: ['#bd420b', '#ff7a38', 0],
  glow: ['#e9570d', '#ff7a38', 0],
  'on-glow': ['#1a0a03', '#1a0a03', 0],
  'on-tone': ['#ffffff', '#2b0f05', 0],
  spark: ['#ff7a38', '#ff7a38', 0],
  'spark-soft': ['#ff9156', '#ff9156', 0],
  'fill-strong': ['#b84a16', '#b84a16', 0],
  on: ['#d4541a', '#d4541a', 0],
  'tile-edge': ['#c4622c', '#4a1a08', 0.6],
  'deep-low': ['#5a2412', '#5a2412', 1],
  'deep-high': ['#a8420f', '#a8420f', 0.5],
  e1: ['#f4681f', '#f0a878', 0],
  e2: ['#ff7f3a', '#d9713a', 0],
  e3: ['#ff8f50', '#b84a16', 0.2],
  e4: ['#ffab7a', '#9c3a10', 0.45],
  e5: ['#ffcfb1', '#6b220c', 0.75],
  e6: ['#ffe7d8', '#40160a', 0.95],
  e7: ['#fff3ec', '#2f130b', 1],
  shade: ['#46230f', '#46230f', 1],
  rim: ['#783c1e', '#783c1e', 1],
  dusk: ['#2d1b11', '#2d1b11', 1],
  gleam: ['#ffe2d2', '#ffe2d2', 0.6],
  bad: ['#b3261e', '#ff9d8f', null],
} satisfies Record<string, [light: string, dark: string, role: Role]>
export type ColorName = keyof typeof COLORS
export type Pair = { main: string; accent: string }

const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x))
const linear = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
const toHex = (rgb: number[]) => `#${rgb.map((x) => Math.round(255 * (x <= 0.0031308 ? 12.92 * clamp(x) : 1.055 * clamp(x) ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('')}`
const light = ([r, g, b]: number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b
export const luminance = (hex: string) => light(linear(hex))
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

// OKLab, where equal steps look equal (bottosson.github.io/posts/oklab)
type Lab = [lightness: number, a: number, b: number]
function toLab(hex: string): Lab {
  const [r, g, b] = linear(hex)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
function fromLab([lightness, a, b]: Lab) {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
}

// The color with this tint that is exactly this bright. When a screen can't show that much color at that brightness, it takes some color out.
function bright(target: number, a: number, b: number) {
  for (let much = 1; ; much = much > 0.05 ? much - 0.05 : 0) {
    let low = 0
    let high = 1
    for (let i = 0; i < 22; i++) {
      const middle = (low + high) / 2
      if (light(fromLab([middle, a * much, b * much])) < target) low = middle
      else high = middle
    }
    const rgb = fromLab([(low + high) / 2, a * much, b * much])
    if (much === 0 || rgb.every((x) => x > -0.0008 && x < 1.0008)) return toHex(rgb)
  }
}

const strength = ([, a, b]: Lab) => Math.hypot(a, b)
const EMBER = strength(toLab('#ff7a38'))
const DARK_PAGE = 0.0024 // how bright a colored page is in dark mode: black can't have a color, so it is lifted a little

// One color of the app in a theme
export function recolor(name: ColorName, pair: Pair, dark: boolean) {
  const [day, night, role] = COLORS[name] as [string, string, Role]
  return tint(dark ? night : day, role, pair, dark, dark && name === 'bg' ? DARK_PAGE : undefined)
}
// The same for a color that isn't in the list, like those of the 3D body
export function tint(own: string, role: Role, { main, accent }: Pair, dark: boolean, brightness?: number) {
  if (role === null) return own
  const from = toLab(main)
  const to = toLab(accent)
  const target = brightness ?? luminance(own)
  if (role === 'page' || role === 'text') {
    if (target > 0.97 || strength(from) < 0.004) return target > 0.97 ? own : bright(target, 0, 0)
    // Pale and dark surfaces can hold different amounts of color before they get loud
    const most = role === 'text' ? 0.022 : dark ? 0.045 : 0.03
    const much = (Math.min(strength(from) * 0.6, most) / strength(from)) * (dark && role === 'page' ? clamp(target * 90, 0.55) : 1)
    return bright(target, from[1] * much, from[2] * much)
  }
  // The same share of color as the ember has at this spot, in the hue between the two
  const share = Math.min(1.15, strength(toLab(own)) / EMBER)
  const part = (from: Lab, to: Lab, i: 1 | 2) => to[i] + (from[i] - to[i]) * role
  return bright(target, part(from, to, 1) * share, part(from, to, 2) * share)
}

const BLACK = '#140d09'
// Every color of a theme for one mode
export function palette(pair: Pair, dark: boolean) {
  const all = Object.fromEntries((Object.keys(COLORS) as ColorName[]).map((name) => [name, recolor(name, pair, dark)])) as Record<ColorName, string>
  // The big + button gets your exact accent, if it stands out from the page and black or white reads well on it
  const on = contrast(BLACK, pair.accent) >= 4.5 ? BLACK : contrast('#ffffff', pair.accent) >= 4.5 ? '#ffffff' : null
  if (on && contrast(pair.accent, all.bg) >= (dark ? 2.4 : 1.6)) {
    all.glow = pair.accent.toLowerCase()
    all['on-glow'] = on
  }
  return all
}
