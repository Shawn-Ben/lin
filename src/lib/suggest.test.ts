import { expect, test } from 'vitest'
import { emptyData, type Data } from './store.ts'
import { exercisesFor } from './suggest.ts'

const TODAY = '2027-01-02'

test('tapping a muscle lists only exercises for it', () => {
  const ids = (data: Data, muscle: 'shoulders' | 'chest' | 'back', part: string | null) => exercisesFor(data, TODAY, muscle, part).map((e) => e.id)
  const gym = emptyData()
  expect(ids(gym, 'shoulders', 'rear')[0]).toBe('rear_delt_fly')
  for (const e of exercisesFor(gym, TODAY, 'shoulders', 'rear').slice(1)) expect(e.helps?.shoulders).toBe('rear')
  for (const e of exercisesFor(gym, TODAY, 'chest', null)) expect(e.main).toBe('chest') // enough of its own, so no helpers
  const light: Data = { ...gym, gear: 'dumbbells' }
  expect(ids(light, 'shoulders', 'rear')).toContain('rear_delt_fly')
  expect(ids(light, 'chest', null)).not.toContain('barbell_bench_press')
  expect(ids({ ...light, pain: { rear_delt_fly: TODAY } }, 'shoulders', 'rear')).not.toContain('rear_delt_fly')
})
