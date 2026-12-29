import { addDays, type DateKey } from './dates.ts'

export type WeighIn = { day: DateKey; kg: number; trend: number }

// Body weight jumps around from water and food, so the line shows the average of each day's last 7 days.
export function weightTrend(kgOn: (day: DateKey) => number | null, today: DateKey, days = 28): WeighIn[] {
  const out: WeighIn[] = []
  for (let ago = days - 1; ago >= 0; ago--) {
    const day = addDays(today, -ago)
    const kg = kgOn(day)
    if (kg === null) continue
    const recent = Array.from({ length: 7 }, (_, i) => kgOn(addDays(day, -i))).filter((x) => x !== null)
    out.push({ day, kg, trend: recent.reduce((a, b) => a + b, 0) / recent.length })
  }
  return out
}
