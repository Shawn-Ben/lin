import { MUSCLES, PARTS, type Exercise } from '../engine/exercises.ts'
import { title } from './words.ts'

// The exercises inside a <select>, grouped by muscle. `also` stays in the list even when it was removed from yours.
export function ExerciseOptions({ list, also }: { list: Exercise[]; also?: Exercise }) {
  const all = also && !list.some((e) => e.id === also.id) ? [...list, also] : list
  return MUSCLES.flatMap((m) =>
    PARTS[m].map((p) => {
      const fits = all.filter((e) => e.main === m && e.part === p.id)
      return (
        fits.length > 0 && (
          <optgroup key={m + p.id} label={`${title(m)}: ${p.name.toLowerCase()}`}>
            {fits.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </optgroup>
        )
      )
    }),
  )
}
