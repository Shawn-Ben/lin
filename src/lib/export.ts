import type { Nutrition } from '../engine/food.ts'
import { CARDIO, describe } from './cardio.ts'
import { exerciseOf, isTimed } from './exercises.ts'
import type { Data, Day } from './store.ts'

// Your logs as a file. The spreadsheet has one row for each day. The other file has everything, the way Lin keeps it.
const COLUMNS: [string, (day: Day) => string | number | null][] = [
  ['Calories (kcal)', (d) => d.kcal],
  ['Protein (g)', (d) => d.protein],
  ['Carbs (g)', (d) => sum(d, 'carbs')],
  ['Fat (g)', (d) => sum(d, 'fat')],
  ['Water (ml)', (d) => d.water],
  ['Steps', (d) => d.steps],
  ['Exercise (min)', (d) => d.workout],
  ['Sleep (h)', (d) => d.sleep],
  ['Weight (kg)', (d) => d.weight],
  ['Food', (d) => d.foods.map((f) => f.name).join('; ')],
  ['Sets', (d) => sets(d)],
  ['Cardio', (d) => (d.cardio ?? []).map((c) => `${CARDIO[c.kind].name}: ${describe(c)}`).join('; ')],
]
const sum = (day: Day, key: keyof Nutrition) => Math.round(day.foods.reduce((n, f) => n + (f.nutrition[key] ?? 0), 0) * 10) / 10
// "Squat: 60 kg x 5, 60 kg x 5; Plank: 45 s"
function sets(day: Day): string {
  return [...new Set(day.sets.map((s) => s.exercise))]
    .map((id) => {
      const done = day.sets.filter((s) => s.exercise === id).map((s) => [s.kg && `${s.kg} kg`, s.reps && (isTimed(id) ? `${s.reps} s` : s.reps)].filter(Boolean).join(' x ') || '1 set')
      return `${exerciseOf(id)?.name ?? id}: ${done.join(', ')}`
    })
    .join('; ')
}

function cell(value: string | number | null): string {
  if (typeof value !== 'string') return value ? String(value) : '' // 0 means nothing was logged
  // A name that starts like a formula would be run by the spreadsheet
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function toSpreadsheet(data: Data): string {
  const rows = Object.keys(data.days)
    .sort()
    .map((key) => [key, ...COLUMNS.map(([, read]) => cell(read(data.days[key])))])
    .filter(([, ...cells]) => cells.some(Boolean))
  return [['Day', ...COLUMNS.map(([name]) => name)], ...rows].map((r) => r.join(',')).join('\r\n')
}

export const toEverything = (data: Data, profile: { name: string; photo: string | null }, today: string): string => JSON.stringify({ app: 'Lin', saved_on: today, profile, data }, null, 2)

// Phones get the share menu (Save to Files, send it to yourself), laptops a normal download.
// Returns whether something was saved.
export async function saveFile(name: string, text: string, type: string): Promise<boolean> {
  const file = new File([text], name, { type })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false // closed the menu
    }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
  return true
}
