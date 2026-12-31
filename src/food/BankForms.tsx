import { useEffect, useState, type ReactNode } from 'react'
import { NumberField } from '../components/NumberField.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { checkFood, NUTRIENT, NUTRIENTS, tidy, type Nutrient } from '../engine/food.ts'
import { loadFoods, removeFood, resetFood, restoreFood, saveFood, TYPES, useFoodBank, VITAMINS, type BankFood, type FoodDraft, type FoodType } from '../lib/foodBank.ts'
import type { DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import { pastDay } from '../lib/repeat.ts'
import { getState } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { undoOnline } from '../lib/undo.ts'
import { addFoods, fromBank, nutritionOf } from './log.ts'
import { Portion } from './Portion.tsx'
import { hasNumbers, sameName, similar } from './share.ts'
import { macros, servingOf, WARNING } from './words.ts'
import './bank.css'

// How much of it you ate
export function AddFromBank({ food, day, onDone }: { food: BankFood; day: DateKey; onDone: () => void }) {
  const { today } = getState()
  return (
    <Portion
      food={food}
      action={`Add to ${day < today ? pastDay(day, today) : 'today'}`}
      onAdd={(servings) => {
        addFoods([fromBank(food, servings)], day)
        onDone()
      }}
    />
  )
}

const LETTERS = /^[A-Za-z0-9À-ÖØ-öø-ÿ ,.'’&()%/+!:½¼¾⅓⅔-]+$/ // the same as food_text_ok in the database
const NEW: FoodDraft = { name: '', type: '' as FoodType, serving: '', amount: null, unit: 'g', kcal: null, protein: null, carbs: null, fat: null, fiber: null, sugar: null, sodium: null, vitamins: [] }

function problemWith(food: FoodDraft): string | null {
  const name = food.name.trim()
  if (name.length < 2) return 'Give the food a name.'
  if (!LETTERS.test(name) || !/\p{L}/u.test(name) || (food.serving.trim() && !LETTERS.test(food.serving.trim()))) return 'Use letters, numbers and simple signs like , . - ( ) in the name and serving.'
  if (!food.type) return 'Choose a type.'
  if (NUTRIENTS.every((k) => food[k] === null) && food.type !== 'Vitamin' && food.type !== 'Creatine') return 'Enter at least one number. Zero is fine.'
  return checkFood(nutritionOf(food), food.amount).problem === 'impossible' ? WARNING.impossible : null
}

type FormProps = {
  start: Partial<FoodDraft> & { starter?: boolean }
  log: boolean
  dish?: boolean
  day: DateKey
  more?: ReactNode // under the buttons
  onUse?: (food: BankFood) => void // it's already there, and they want that one
  onDone: () => void
}

// Adds a food for everyone, or edits one. With `log`, it can go straight into the day as well.
// A new food is first compared with the ones that are there, so the same food doesn't end up in the list twice.
export function BankForm({ start, log, dish = false, day, more, onUse, onDone }: FormProps) {
  const { foods } = useFoodBank()
  const [food, setFood] = useState<FoodDraft>({ ...NEW, ...start })
  const [asked, setAsked] = useState<{ name: string; then: 'form' | 'save' | 'log' } | null>(null) // showing the ones that look like it
  const [passed, setPassed] = useState('') // the name they said is new
  const [looking, setLooking] = useState(!start.id && !!start.name)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const { nutrition: checked, problem: warning } = checkFood(nutritionOf(food), food.amount)
  const set = (part: Partial<FoodDraft>) => {
    setFood((f) => ({ ...f, ...part }))
    setProblem('')
  }
  const field = (k: Nutrient) => (
    <NumberField
      key={k}
      label={`${NUTRIENT[k].name} (${NUTRIENT[k].unit})`}
      value={food[k]}
      max={NUTRIENT[k].max}
      whole={k === 'kcal' || k === 'sodium'}
      placeholder={k === 'kcal' && food.kcal === null && checked.kcal !== null ? `about ${show(checked.kcal, 0)}` : undefined}
      onChange={(n) => set({ [k]: n })}
    />
  )

  // It came with a name, so look for doubles right away. The newest list, because others add foods too.
  useEffect(() => {
    if (!looking) return
    let here = true
    void Promise.race([loadFoods(), new Promise((r) => setTimeout(r, 4000))]).then(() => {
      if (!here) return
      setLooking(false)
      setAsked({ name: start.name!, then: 'form' })
    })
    return () => {
      here = false
    }
  }, [looking, start.name])

  const save = async (andLog: boolean, name = passed) => {
    if (busy) return
    const wrong = problemWith(food)
    if (wrong) return setProblem(wrong)
    if (!food.id && name !== food.name.trim() && similar(foods ?? [], food.name).length) return setAsked({ name: food.name.trim(), then: andLog ? 'log' : 'save' })
    setBusy(true)
    const done = { ...food, ...tidy(checked), name: food.name.trim().replace(/\s+/g, ' '), serving: food.serving.trim() || '1 serving' }
    try {
      const back = await saveFood(done)
      if (andLog) addFoods([fromBank(done, 1)], day)
      else showToast(food.id ? 'Changed for everyone' : `${done.name} is in the Food Bank`, undoOnline(back))
      onDone()
    } catch (error) {
      setProblem((error as Error).message)
      setBusy(false)
    }
  }

  const doubles = asked ? similar(foods ?? [], asked.name) : []
  if (looking)
    return (
      <p className="note" role="status">
        Checking if it’s already in the Food Bank…
      </p>
    )
  if (asked && doubles.length)
    return (
      <Doubles
        name={asked.name}
        doubles={doubles}
        log={log}
        onUse={onUse}
        onDone={onDone}
        onNew={() => {
          setPassed(asked.name)
          setAsked(null)
          if (asked.then !== 'form' && !sameName(doubles, asked.name)) void save(asked.then === 'log', asked.name)
        }}
      />
    )
  return (
    <form
      className="food-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        save(log)
      }}
    >
      <p className="note">
        {food.id
          ? `This changes it for everyone who uses Lin. Days where it was already logged stay the same.${start.starter ? ' USDA’s own numbers are kept, so you can put them back from the menu.' : ''}`
          : `${start.name && hasNumbers(start) ? 'Check the name, the type and the numbers for one serving. ' : ''}Everyone who uses Lin will see this, and can edit or remove it.${dish ? ' Only the numbers for one serving are shared. Your ingredients stay with you.' : ''}`}
      </p>
      <label className="field">
        <span>Name</span>
        <input value={food.name} maxLength={60} autoComplete="off" autoCapitalize="sentences" onChange={(e) => set({ name: e.target.value })} />
      </label>
      <label className="field">
        <span>Type</span>
        <select value={food.type} onChange={(e) => set({ type: e.target.value as FoodType })}>
          <option value="" disabled>
            Choose a type
          </option>
          {TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <div className="food-numbers">
        <label className="field">
          <span>One serving is</span>
          <input value={food.serving} maxLength={24} placeholder="1 cup" autoComplete="off" onChange={(e) => set({ serving: e.target.value })} />
        </label>
        <NumberField label={`It weighs (${food.unit})`} value={food.amount} max={5000} onChange={(n) => set({ amount: n || null })} />
      </div>
      <Segmented
        label="Weighed in"
        options={[
          { id: 'g', label: 'Food, in grams' },
          { id: 'ml', label: 'Drink, in ml' },
        ]}
        value={food.unit}
        onChange={(unit) => set({ unit })}
      />
      <h3>In one serving</h3>
      <div className="food-numbers">{(['kcal', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'sodium'] as const).map(field)}</div>
      <fieldset className="vitamins">
        <legend>High in these vitamins (20% or more on the label)</legend>
        {VITAMINS.map((v) => {
          const on = food.vitamins.includes(v)
          return (
            <button key={v} type="button" className="key dark small" aria-pressed={on} aria-label={`Vitamin ${v}`} onClick={() => set({ vitamins: on ? food.vitamins.filter((x) => x !== v) : [...food.vitamins, v] })}>
              {v}
            </button>
          )
        })}
      </fieldset>
      {warning === 'mismatch' && <p className="note">{WARNING.mismatch}</p>}
      <p className="problem" role="alert">
        {problem}
      </p>
      <button type="submit" className="key block" disabled={busy}>
        {busy ? 'Saving…' : food.id ? 'Save for everyone' : log ? 'Save and add to today' : 'Add to the Food Bank'}
      </button>
      {log && (
        <button type="button" className="key dark block" disabled={busy} onClick={() => save(false)}>
          Only save to the Food Bank
        </button>
      )}
      {more}
    </form>
  )
}

// "Is it one of these?" Foods with a name that is the same or almost the same
function Doubles({ name, doubles, log, onUse, onNew, onDone }: { name: string; doubles: BankFood[]; log: boolean; onUse?: (food: BankFood) => void; onNew: () => void; onDone: () => void }) {
  const same = sameName(doubles, name)
  return (
    <div className="food-form">
      <div role="status">
        <h3>{same ? `${same.name} is already there` : 'Is it one of these?'}</h3>
        <p className="note">{same ? 'The Food Bank keeps one food per name. If yours is different, give it a clearer name, like its brand or how it’s cooked.' : `The Food Bank already has ${doubles.length === 1 ? 'a food' : 'foods'} that ${doubles.length === 1 ? 'looks' : 'look'} like “${name}”.`}</p>
      </div>
      <ul className="rows">
        {doubles.map((f) => (
          <li key={f.id}>
            {onUse ? (
              <button type="button" className="row" onClick={() => onUse(f)}>
                <Double food={f} />
              </button>
            ) : (
              <div className="row">
                <Double food={f} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {onUse && <p className="note">{log ? 'Tap one to log it instead.' : 'Tap one to see its numbers.'}</p>}
      <div className="two-keys">
        <button type="button" className="key dark" onClick={onDone}>
          It’s there already
        </button>
        <button type="button" className="key" onClick={onNew}>
          {same ? 'Rename mine' : 'No, it’s new'}
        </button>
      </div>
    </div>
  )
}

const Double = ({ food }: { food: BankFood }) => (
  <>
    <span>
      <b>{food.name}</b>
      <small>{servingOf(food)}</small>
      <small>{macros(food)}</small>
    </span>
    <strong>{food.kcal === null ? '' : `${show(food.kcal, 0)} kcal`}</strong>
  </>
)

// One food after another, when a photo or a meal had several
export function ShareFoods({ foods, day, onUse, onDone }: { foods: Partial<FoodDraft>[]; day: DateKey; onUse?: (food: BankFood) => void; onDone: () => void }) {
  const [at, setAt] = useState(0)
  const next = () => (at + 1 < foods.length ? setAt(at + 1) : onDone())
  const many = foods.length > 1
  return (
    <>
      {many && (
        <p className="note" role="status">
          Food {at + 1} of {foods.length}
        </p>
      )}
      <BankForm
        key={at}
        start={foods[at]}
        log={false}
        day={day}
        onUse={many ? undefined : onUse}
        onDone={next}
        more={
          many && (
            <button type="button" className="link" onClick={next}>
              Skip this one
            </button>
          )
        }
      />
    </>
  )
}

export function RemoveFromBank({ food, onDone }: { food: BankFood; onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const remove = async () => {
    setBusy(true)
    try {
      await removeFood(food)
      showToast(`Removed ${food.name}`, undoOnline(() => restoreFood(food)))
      onDone()
    } catch (error) {
      setProblem((error as Error).message)
      setBusy(false)
    }
  }
  return (
    <div className="food-form">
      <p>This removes {food.name} from the Food Bank for everyone. Days where it was already logged stay the same.</p>
      <p className="problem" role="alert">
        {problem}
      </p>
      <div className="two-keys">
        <button type="button" className="key dark" onClick={onDone}>
          Keep it
        </button>
        <button type="button" className="key" disabled={busy} onClick={remove}>
          {busy ? 'Removing…' : 'Remove'}
        </button>
      </div>
    </div>
  )
}

export function ResetInBank({ food, onDone }: { food: BankFood; onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const reset = async () => {
    setBusy(true)
    try {
      const back = await resetFood(food)
      showToast('Back to USDA numbers', undoOnline(back))
      onDone()
    } catch (error) {
      setProblem((error as Error).message)
      setBusy(false)
    }
  }
  return (
    <div className="food-form">
      <p>
        This puts back the name, serving and numbers that USDA lists{food.usda && food.usda !== food.name ? ` for ${food.usda}` : ''}, for everyone. Days where it was already logged stay the same.
      </p>
      <p className="problem" role="alert">
        {problem}
      </p>
      <div className="two-keys">
        <button type="button" className="key dark" onClick={onDone}>
          Keep it like this
        </button>
        <button type="button" className="key" disabled={busy} onClick={reset}>
          {busy ? 'Putting back…' : 'Put them back'}
        </button>
      </div>
    </div>
  )
}
