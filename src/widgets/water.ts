import { getState, logOn } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'

export function logWater(ml: number) {
  const { today } = getState()
  logOn(today, (d) => ({ water: d.water + ml }))
  showToast(`Added ${ml} ml of water`, () => logOn(today, (d) => ({ water: Math.max(0, d.water - ml) })))
}
