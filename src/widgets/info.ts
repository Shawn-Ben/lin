import type { Size } from '../lib/pack.ts'
import type { TargetId, WidgetId } from '../lib/store.ts'

export type WidgetInfo = {
  id: WidgetId
  name: string
  about: string
  sizes: Size[]
  target?: TargetId
  streak: boolean // finishing it lights the day
  unit: string
  left: (n: number) => string
}

const n = (x: number) => x.toLocaleString('en-US', { maximumFractionDigits: 1 })

export const WIDGETS: WidgetInfo[] = [
  { id: 'calories', name: 'Daily calories', about: 'Eaten today, as a percent or in kcal', sizes: ['large', 'wide', 'small'], target: 'kcal', streak: false, unit: 'kcal', left: (x) => `${n(x)} kcal` },
  { id: 'nutrition', name: 'Nutrition', about: 'Protein, carbs and fat today', sizes: ['wide', 'small'], streak: false, unit: 'g', left: () => '' },
  { id: 'water', name: 'Water', about: 'One tap adds a 250 ml glass', sizes: ['small', 'wide'], target: 'water', streak: true, unit: 'ml', left: (x) => `${n(x)} ml of water` },
  { id: 'protein', name: 'Protein', about: 'Grams so far today', sizes: ['small', 'wide'], target: 'protein', streak: true, unit: 'g', left: (x) => `${n(x)} g of protein` },
  { id: 'steps', name: 'Steps', about: 'Typed in for now', sizes: ['wide', 'small'], target: 'steps', streak: true, unit: 'steps', left: (x) => `${n(x)} steps` },
  { id: 'workout', name: 'Exercise', about: 'Active minutes today', sizes: ['small', 'wide'], target: 'workout', streak: true, unit: 'min', left: (x) => `${n(x)} min of exercise` },
  { id: 'sleep', name: 'Sleep', about: 'Last night, and the past week', sizes: ['small', 'wide'], target: 'sleep', streak: true, unit: 'h', left: (x) => `${n(x)} h of sleep` },
  { id: 'weight', name: 'Weight trend', about: 'A smooth line through your weigh-ins', sizes: ['wide', 'small'], streak: false, unit: 'kg', left: () => '' },
  { id: 'muscles', name: 'Muscle sets', about: 'Hard sets per muscle this week', sizes: ['large', 'small'], streak: false, unit: 'sets', left: () => '' },
]

export const infoOf = (id: WidgetId) => WIDGETS.find((w) => w.id === id)!
export const SIZE_NAME: Record<Size, string> = { small: 'Small', wide: 'Wide', large: 'Large' }
