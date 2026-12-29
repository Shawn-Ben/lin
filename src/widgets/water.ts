import { logToday } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'

export function logWater(ml: number) {
  logToday((d) => ({ water: d.water + ml }))
  showToast(`Added ${ml} ml of water`, () => logToday((d) => ({ water: Math.max(0, d.water - ml) })))
}
