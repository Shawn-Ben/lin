import { weekOf, type DateKey } from './dates.ts'
import { show } from './number.ts'
import type { Cardio, CardioKind, Data } from './store.ts'

export const CARDIO: Record<CardioKind, { name: string; many: string; tooFast: number }> = {
  run: { name: 'Run', many: 'runs', tooFast: 25 }, // km/h that hardly anyone reaches, so it's probably a typo
  walk: { name: 'Walk', many: 'walks', tooFast: 10 },
  ride: { name: 'Ride', many: 'rides', tooFast: 60 },
}
export const KINDS = Object.keys(CARDIO) as CardioKind[]
const LEAST_KM = 1 // a pace over less than this says little

const two = (n: number) => String(n).padStart(2, '0')
// "28:30", or "1:05:30" from an hour
export function clock(seconds: number): string {
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), Math.round(seconds % 60)]
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`
}
export function hours(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  const [h, m] = [Math.floor(minutes / 60), minutes % 60]
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`
}

type Moved = Pick<Cardio, 'kind' | 'seconds' | 'km'>
export const kmPerHour = ({ km, seconds }: Moved) => (km && seconds ? km / (seconds / 3600) : null)
// Runners and walkers think in minutes per km, cyclists in km per hour
export function speedOf(c: Moved): string | null {
  const speed = kmPerHour(c)
  if (speed === null) return null
  return c.kind === 'ride' ? `${show(speed)} km/h` : `${clock(Math.round(3600 / speed))} per km`
}
export const describe = (c: Moved) => [c.km ? `${show(c.km, 2)} km` : null, clock(c.seconds), speedOf(c)].filter(Boolean).join(', ')

export type Entry = Cardio & { day: DateKey }
export const entries = (data: Data, until: DateKey): Entry[] =>
  Object.keys(data.days)
    .filter((d) => d <= until)
    .sort()
    .flatMap((day) => (data.days[day].cardio ?? []).map((c) => ({ ...c, day })))

export function weekTotals(data: Data, today: DateKey): { times: number; seconds: number; km: number } {
  const week = weekOf(today).flatMap((d) => data.days[d]?.cardio ?? [])
  return { times: week.length, seconds: week.reduce((n, c) => n + c.seconds, 0), km: week.reduce((n, c) => n + (c.km ?? 0), 0) }
}

export type CardioBests = { kind: CardioKind; times: number; far: Entry | null; long: Entry; fast: Entry | null }
export function cardioBests(all: Entry[]): CardioBests[] {
  return KINDS.flatMap((kind) => {
    const list = all.filter((c) => c.kind === kind)
    if (!list.length) return []
    const most = (from: Entry[], by: (c: Entry) => number) => (from.length ? from.reduce((a, b) => (by(b) > by(a) ? b : a)) : null)
    return [
      {
        kind,
        times: list.length,
        far: most(list.filter((c) => c.km), (c) => c.km!),
        long: most(list, (c) => c.seconds)!,
        fast: most(list.filter((c) => (c.km ?? 0) >= LEAST_KM), (c) => kmPerHour(c)!),
      },
    ]
  })
}

// What this one beat, in words. The first of its kind has nothing to beat.
export function beaten(now: Entry, before: Entry[]): string | null {
  const [old] = cardioBests(before.filter((c) => c.id !== now.id && c.kind === now.kind))
  if (!old) return null
  if (old.far ? (now.km ?? 0) > old.far.km! : now.seconds > old.long.seconds) return `Your longest ${CARDIO[now.kind].name.toLowerCase()} yet`
  if (old.fast && (now.km ?? 0) >= LEAST_KM && kmPerHour(now)! > kmPerHour(old.fast)!) return `Your fastest ${CARDIO[now.kind].name.toLowerCase()} yet`
  return null
}
