import { describe, expect, it } from 'vitest'
import { needsInstallGuide } from './install.ts'

const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1'
const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.5 Safari/605.1.15'
const android = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36'

describe('needsInstallGuide', () => {
  it('shows on an iPhone in the browser', () => {
    expect(needsInstallGuide({ userAgent: iPhone, maxTouchPoints: 5, standalone: false })).toBe(true)
  })
  it('hides once opened from the Home Screen', () => {
    expect(needsInstallGuide({ userAgent: iPhone, maxTouchPoints: 5, standalone: true })).toBe(false)
  })
  it('shows on an iPad, which reports itself as a Mac', () => {
    expect(needsInstallGuide({ userAgent: mac, maxTouchPoints: 5, standalone: false })).toBe(true)
  })
  it('hides on a Mac and on Android', () => {
    expect(needsInstallGuide({ userAgent: mac, maxTouchPoints: 0, standalone: false })).toBe(false)
    expect(needsInstallGuide({ userAgent: android, maxTouchPoints: 5, standalone: false })).toBe(false)
  })
})
