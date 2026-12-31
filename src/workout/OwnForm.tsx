import { useState, type FormEvent } from 'react'
import { Segmented } from '../components/Segmented.tsx'
import { MUSCLES, PARTS, type Muscle } from '../engine/exercises.ts'
import { allExercises, LONGEST_EXERCISE, ownExercise } from '../lib/exercises.ts'
import { newId } from '../lib/id.ts'
import { setData, type Data, type Gear, type OwnExercise } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import { list, title } from './words.ts'

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
const put = (exercise: OwnExercise) => setData((d) => ({ ...d, own: d.own.some((e) => e.id === exercise.id) ? d.own.map((e) => (e.id === exercise.id ? exercise : e)) : [...d.own, exercise] }))

// Make an exercise that isn't in the list, or change one you made. `onDone` gets its id, or null when it was removed.
export function OwnForm({ id, data, onDone, onUndone }: { id: string | null; data: Data; onDone: (id: string | null) => void; onUndone: (id: string) => void }) {
  const before = id ? ownExercise(id) : undefined
  const [name, setName] = useState(before?.name ?? '')
  const [muscle, setMuscle] = useState(before ? `${before.main}/${before.part}` : '')
  const [helpers, setHelpers] = useState<Muscle[]>(before?.helpers ?? [])
  const [count, setCount] = useState<'reps' | 'seconds'>(before?.timed ? 'seconds' : 'reps')
  const [gear, setGear] = useState<Gear>(before?.gear ?? 'gym')
  const [problem, setProblem] = useState<{ at: 'name' | 'muscle'; text: string } | null>(null)
  const [main, part] = muscle.split('/') as [Muscle, string]
  const helping = helpers.filter((m) => m !== main)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const called = name.replace(/\s+/g, ' ').trim()
    if (called.length < 2) return setProblem({ at: 'name', text: 'Give it a name.' })
    if (allExercises(data).some((x) => x.id !== id && same(x.name, called))) return setProblem({ at: 'name', text: `${title(called)} is already in the list.` })
    if (!muscle) return setProblem({ at: 'muscle', text: 'Choose the muscle it trains most.' })
    // The same name again: brings back the one that was removed, together with its old workouts
    const old = before ?? data.own.find((x) => x.gone && same(x.name, called))
    const exercise: OwnExercise = { id: old?.id ?? `own-${newId()}`, name: title(called), main, part, helpers: helping, timed: count === 'seconds', gear }
    undoable(before ? 'Exercise saved' : `${exercise.name} is in your list`, () => put(exercise), before ? {} : { also: () => onUndone(exercise.id) })
    onDone(exercise.id)
  }
  const remove = () => {
    undoable(`Removed ${before!.name}`, () => put({ ...before!, gone: true }))
    onDone(null)
  }

  return (
    <form className="sets-form" onSubmit={submit} noValidate>
      <label className="field">
        <span>Name</span>
        <input
          value={name}
          maxLength={LONGEST_EXERCISE}
          placeholder="Landmine press"
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="done"
          aria-invalid={problem?.at === 'name' || undefined}
          onChange={(e) => {
            setName(e.target.value)
            setProblem(null)
          }}
        />
      </label>
      <label className="field">
        <span>Trains mostly</span>
        <select
          value={muscle}
          aria-invalid={problem?.at === 'muscle' || undefined}
          onChange={(e) => {
            setMuscle(e.target.value)
            setProblem(null)
          }}
        >
          <option value="" disabled>
            Choose a muscle
          </option>
          {MUSCLES.map((m) => (
            <optgroup key={m} label={title(m)}>
              {PARTS[m].map((p) => (
                <option key={p.id} value={`${m}/${p.id}`}>
                  {title(m)}: {p.name.toLowerCase()}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <p className="problem" role="alert">
        {problem?.text}
      </p>
      <fieldset className="own-helpers">
        <legend>Also works (if any)</legend>
        <div>
          {MUSCLES.filter((m) => m !== main).map((m) => (
            <button key={m} type="button" className="day-key" aria-pressed={helpers.includes(m)} onClick={() => setHelpers(helpers.includes(m) ? helpers.filter((x) => x !== m) : [...helpers, m])}>
              {title(m)}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <span>Counted in</span>
        <Segmented
          label="Counted in"
          value={count}
          onChange={setCount}
          options={[
            { id: 'reps', label: 'Reps' },
            { id: 'seconds', label: 'Seconds' },
          ]}
        />
      </div>
      <div className="field">
        <span>What it needs</span>
        <Segmented<Gear>
          label="What it needs"
          value={gear}
          onChange={setGear}
          options={[
            { id: 'gym', label: 'Gym' },
            { id: 'dumbbells', label: 'Dumbbells' },
            { id: 'none', label: 'Nothing' },
          ]}
        />
      </div>
      {main && (
        <p className="note">
          A hard set counts as 1 for {main}
          {helping.length > 0 && `, and 0.5 for ${list(helping)}`}.
        </p>
      )}
      <div className="food-actions">
        <button type="submit" className="key block">
          {before ? 'Save changes' : 'Add to my exercises'}
        </button>
        {before && (
          <button type="button" className="link danger" onClick={remove}>
            Remove from my exercises
          </button>
        )}
      </div>
      {before && <p className="note">Workouts you already logged keep it, with the same name.</p>}
    </form>
  )
}
