import type { Pair } from './colors.ts'

// The theme maker, the same idea as in Bukas: a style, a font, a color theme and a background, each picked on its own.
// Everything is a short id, so a look fits in one small saved piece.
export type Look = { style: string; font: string; color: string; bg: string } // an empty font matches the style
export type Preset = Look & { id: string; name: string; at: number } // at: its place in the row
export const DEFAULT: Look = { style: 'lin', font: '', color: 'default', bg: 'none' }
export const LONGEST_PRESET = 24
export const MOST_PRESETS = 30

type Item = { id: string; name: string }
export const STYLES: Item[] = [
  { id: 'lin', name: 'Default' },
  { id: 'original', name: 'Original' },
  { id: 'clean', name: 'Clean' },
  { id: 'pixel', name: 'Pixelated' },
  { id: 'square', name: 'Square' },
  { id: 'fancy', name: 'Fancy' },
  { id: 'glass', name: 'Glass' },
  { id: 'brutal', name: 'Neo-brutalist' },
  { id: 'industrial', name: 'Industrial' },
  { id: 'clay', name: 'Clay' },
  { id: 'notebook', name: 'Paper notebook' },
  { id: 'terminal', name: 'Terminal' },
  { id: 'magazine', name: 'Magazine' },
  { id: 'robotic', name: 'Robotic' },
  { id: 'futuristic', name: 'Futuristic' },
  { id: 'neon', name: 'Neon Lights' },
  { id: 'gothic', name: 'Gothic' },
  { id: 'manga', name: 'Manga' },
]
const NO_FONT = ['square', 'glass'] // these two use Lin's own letters
export const FONTS: Item[] = [{ id: '', name: 'Match my style' }, ...STYLES.filter((s) => !NO_FONT.includes(s.id))]

export type ColorTheme = Item & { group: string; pair: Pair | null; scene?: string } // scene: the background that belongs to it
const color = (group: string, id: string, name: string, main: string, accent: string, scene?: string): ColorTheme => ({ id, name, group, pair: { main: `#${main}`, accent: `#${accent}` }, scene })
export const THEMES: ColorTheme[] = [
  { id: 'default', name: 'Default', group: 'Classic', pair: null },
  color('Classic', 'bukas', 'Bukas blue', '16294f', '4fb8ff'),
  color('Classic', 'cream', 'Cream', '5c4508', 'f5c94a'),
  color('Colors', 'pink', 'Pink', '5d1d38', 'f490b8'),
  color('Colors', 'green', 'Green', '23573d', '8fd68a'),
  color('Colors', 'purple', 'Purple', '3b2259', 'b48cff'),
  color('Colors', 'gray', 'Gray', '383c42', 'a9bdd6'),
  color('Colors', 'sunset', 'Sunset', '8a2f52', 'ffa25e'),
  color('Colors', 'ocean', 'Ocean', '123f66', '5cc8e8'),
  color('Colors', 'night', 'Night', '5b35b0', '8a55f0'),
  color('Colors', 'brutal', 'Neo-brutalist', '191919', 'ffd21f'),
  color('Colors', 'industrial', 'Industrial', '1d1b1a', 'e86a3c'),
  color('Gothic and ink', 'gothic', 'Gothic', '222226', 'c9c9d2'),
  color('Gothic and ink', 'cherry', 'Cherry Red', '8a0f24', 'cf1736'),
  color('Gothic and ink', 'manga', 'Manga', '121212', 'd0021b'),
  color('Scenes', 'starry', 'Twinkle stars', '2a3a8c', 'e0a83a', 'starry'),
  color('Scenes', 'sakura', 'Sakura', '6b2a3c', 'f58fb0', 'sakura'),
  color('Scenes', 'waves', 'Waves', '17505f', '5abee2', 'waves'),
  color('Scenes', 'bamboo', 'Bamboo', '2f5a2a', '8fd07a', 'bamboo'),
  color('Scenes', 'christmas', 'Christmas', '63171e', 'e8bf5a', 'christmas'),
  color('Scenes', 'hearts', 'Hearts', '6b1f3c', 'ff6f95', 'hearts'),
  color('Scenes', 'kisses', 'Kisses', '611a26', 'ff8fa3', 'kisses'),
  color('Scenes', 'sunny', 'Sunny', '6b3d08', 'ffb938', 'sunny'),
  color('Scenes', 'rainy', 'Rainy', '2f3c4c', '7fc0e8', 'rainy'),
  color('Scenes', 'moody', 'Moody', '2a2e36', '8fa6d8', 'moody'),
  color('Retro', 'retro', 'Retro arcade', '2b2d7a', 'e0384b'),
]

// dark: it paints its own night behind the page, in light mode too
export type Background = Item & { group: string; dark?: boolean }
const group = (name: string, all: [id: string, name: string, dark?: 1][]) => all.map(([id, title, dark]): Background => ({ id, name: title, group: name, dark: dark === 1 }))
export const BACKGROUNDS: Background[] = [
  { id: 'none', name: 'None', group: 'My own' },
  { id: 'photo', name: 'My picture', group: 'My own' },
  ...group('Still', [['grid', 'Grid'], ['graph', 'Graph paper'], ['dots', 'Dot grid'], ['checker', 'Checkerboard'], ['grain', 'Paper grain']]),
  ...group('Glow', [['rays', 'Light rays'], ['aurora', 'Aurora', 1], ['dither', 'Dither'], ['lava', 'Lava lamp'], ['fireflies', 'Fireflies'], ['constellations', 'Constellations'], ['binary', 'Binary', 1], ['jelly', 'Glowing jellyfish', 1], ['galaxy', 'Galaxy', 1], ['synth', 'Synthwave grid', 1]]),
  ...group('Weather and nature', [['sunny', 'Sunny'], ['rainy', 'Rainy'], ['moody', 'Moody fog'], ['clouds', 'Drifting clouds'], ['vangogh', 'Starry night', 1], ['starry', 'Twinkle stars'], ['waves', 'Water waves'], ['bamboo', 'Bamboo swaying'], ['sakura', 'Sakura petals'], ['leaves', 'Falling leaves'], ['darkwood', 'Dark Forest', 1], ['greenwood', 'Green Forest', 1], ['christmas', 'Christmas snow'], ['koi', 'Koi pond'], ['rainglass', 'Rain on window', 1]]),
  ...group('City and celebrations', [['city', 'Night city', 1], ['slums', 'The slums', 1], ['skulls', 'Gothic skulls', 1], ['xmas', 'Christmas lights'], ['lanterns', 'Sky lanterns', 1], ['fireworks', 'Fireworks']]),
  ...group('Fun', [['hearts', 'Hearts'], ['kisses', 'Kisses'], ['confetti', 'Confetti'], ['planes', 'Paper planes']]),
]

// Your own colors ride along in the id: "c-1f2c5b-daa06d", and "binary-39ff88" for the Binary background
export const GOTHIC_MAIN = '#17171a' // Custom Gothic: near black, only the accent is picked
export const ownColor = ({ main, accent }: Pair) => `c-${main.slice(1)}-${accent.slice(1)}`.toLowerCase()
export function pairOf(id: string): Pair | null {
  const own = /^c-([0-9a-f]{6})-([0-9a-f]{6})$/.exec(id)
  return own ? { main: `#${own[1]}`, accent: `#${own[2]}` } : (THEMES.find((t) => t.id === id)?.pair ?? null)
}
export const baseOf = (bg: string) => (/^binary-[0-9a-f]{6}$/.test(bg) ? 'binary' : bg)
export const binaryColor = (bg: string) => (baseOf(bg) === bg ? '' : `#${bg.slice(7)}`)

export function nameOf(what: keyof Look, id: string) {
  if (what === 'color') {
    const own = pairOf(id)
    return THEMES.find((t) => t.id === id)?.name ?? (own ? (own.main === GOTHIC_MAIN ? 'My gothic' : 'My colors') : 'Default')
  }
  const list: Item[] = what === 'style' ? STYLES : what === 'font' ? FONTS : BACKGROUNDS
  return list.find((x) => x.id === (what === 'bg' ? baseOf(id) : id))?.name ?? list[0].name
}

// Anything unknown (from a newer version, or a changed file) falls back to the default part
export function cleanLook(look: Partial<Record<keyof Look, unknown>> | null | undefined): Look {
  const known = (list: Item[], id: unknown, otherwise: string) => (typeof id === 'string' && list.some((x) => x.id === id) ? id : otherwise)
  const color = typeof look?.color === 'string' && pairOf(look.color) ? look.color : DEFAULT.color
  const bg = typeof look?.bg === 'string' && BACKGROUNDS.some((b) => b.id === baseOf(look.bg as string)) ? look.bg : DEFAULT.bg
  return { style: known(STYLES, look?.style, DEFAULT.style), font: known(FONTS, look?.font, DEFAULT.font), color, bg }
}
export const toPreset = (saved: Record<string, unknown>, id: string): Preset => ({ id, name: String(saved.name).slice(0, LONGEST_PRESET), at: Number(saved.at) || 0, ...cleanLook(saved) })
export const sameLook = (a: Look, b: Look) => a.style === b.style && a.font === b.font && a.color === b.color && a.bg === b.bg

// Which letters a look uses
export const faceOf = ({ style, font }: Look) => font || (NO_FONT.includes(style) ? 'lin' : style)
