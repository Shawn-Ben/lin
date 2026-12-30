import { newId } from '../lib/id.ts'
import { addDays, type DateKey } from '../lib/dates.ts'
import { loggedAt } from '../lib/treats.ts'
import { dayOf, type Data, type Food } from '../lib/store.ts'

const DAYS = 60 // how many logged days to look back

// What you ate lately, newest first. Each food once, with the amount of the last time.
export function recentFoods({ days }: Pick<Data, 'days'>, most = 15): Food[] {
  const seen = new Set<string>()
  const out: Food[] = []
  for (const day of Object.keys(days).sort().slice(-DAYS).reverse())
    for (const food of days[day].foods.toReversed()) {
      const name = food.name.trim().toLowerCase()
      if (name === 'quick add' || seen.has(name)) continue // only a number, nothing to eat again
      seen.add(name)
      out.push(food)
      if (out.length === most) return out
    }
  return out
}
// The day after, at the same time of day, so what were three meals doesn't look like a single big one
export const nextDay = (foods: Food[]): Food[] => foods.map((f) => ({ ...f, id: newId(loggedAt(f) + 86_400_000) }))
export const again = (foods: Food[]): Food[] => foods.map((f) => ({ ...f, id: newId() }))
export const canCopy = (data: Data, day: DateKey) => dayOf(data, addDays(day, -1)).foods.length > 0
