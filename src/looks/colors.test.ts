import { describe, expect, it } from 'vitest'
import css from '../index.css?raw'
import { COLORS, contrast, luminance, palette, type ColorName } from './colors.ts'
import { THEMES } from './looks.ts'

describe('the color list', () => {
  it('is the same in the code and in index.css', () => {
    const inCss = [...css.matchAll(/--([a-z0-9-]+): light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)/g)].map(([, name, light, dark]) => [name, light, dark])
    expect(Object.entries(COLORS).map(([name, [light, dark]]) => [name, light, dark])).toEqual(inCss)
  })
})

// Text and what it can sit on, with the contrast each pair needs
const PAGE: ColorName[] = ['bg', 'surface', 'raised', 'card', 'dock', 'lift']
const PAIRS: [ColorName, ColorName[], number][] = [
  ['ink', PAGE, 7],
  ['ink-soft', PAGE, 4.5],
  ['accent', PAGE, 4.5],
  ['on-picked', ['picked'], 7],
  ['on-glow', ['glow'], 4.5],
  ['on-accent', ['accent'], 4.5],
  ['on-tone', ['accent'], 4.5],
  ['on-card-soft', ['e3', 'e4', 'e5', 'e6', 'e7'], 4.3],
  ['ink', ['e3', 'e4', 'e5', 'e6', 'e7'], 4.5],
  ['on-ember', ['e5', 'e6'], 4.5],
  ['field-line', ['bg', 'surface', 'field'], 3],
]
describe.each(THEMES.filter((t) => t.pair))('$name', ({ pair }) => {
  it.each([true, false])('reads well (dark: %s)', (dark) => {
    const colors = palette(pair!, dark)
    for (const [text, on, least] of PAIRS)
      for (const under of on) {
        const own = contrast(COLORS[text][dark ? 1 : 0], COLORS[under][dark ? 1 : 0])
        expect(contrast(colors[text], colors[under]), `${text} on ${under}`).toBeGreaterThanOrEqual(Math.min(least, own * 0.96))
      }
  })
  it('keeps every color as bright as in the default look', () => {
    for (const dark of [true, false])
      for (const [name, hex] of Object.entries(palette(pair!, dark)))
        if (!['glow', 'on-glow', 'bg'].includes(name)) expect(Math.abs(luminance(hex) - luminance(COLORS[name as ColorName][dark ? 1 : 0])), name).toBeLessThan(0.012)
  })
})
