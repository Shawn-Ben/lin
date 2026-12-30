import { useState } from 'react'
import { NumberField } from '../components/NumberField.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { checkFood, NUTRIENT, NUTRIENTS, tidy, type Nutrient } from '../engine/food.ts'
import { removeFood, restoreFood, saveFood, TYPES, VITAMINS, type BankFood, type FoodDraft, type FoodType } from '../lib/foodBank.ts'
import type { DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import { pastDay } from '../lib/repeat.ts'
import { getState } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { addFoods, fromBank, nutritionOf } from './log.ts'
import { Portion } from './Portion.tsx'
import { WARNING } from './words.ts'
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

// Adds a food for everyone, or edits one. With `log`, it can go straight into the day as well.
export function BankForm({ start, log, dish = false, day, onDone }: { start: Partial<FoodDraft>; log: boolean; dish?: boolean; day: DateKey; onDone: () => void }) {
  const [food, setFood] = useState<FoodDraft>({ ...NEW, ...start })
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

  const save = async (andLog: boolean) => {
    if (busy) return
    const wrong = problemWith(food)
    if (wrong) return setProblem(wrong)
    setBusy(true)
    const done = { ...food, ...tidy(checked), name: food.name.trim().replace(/\s+/g, ' '), serving: food.serving.trim() || '1 serving' }
    try {
      await saveFood(done)
      if (andLog) addFoods([fromBank(done, 1)], day)
      else showToast(food.id ? 'Changes saved for everyone' : `${done.name} is in the Food Bank`)
      onDone()
    } catch (error) {
      setProblem((error as Error).message)
      setBusy(false)
    }
  }

  return (
    <form
      className="food-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        save(log)
      }}
    >
      <p className="note">Everyone who uses Lin will see this, and can edit or remove it.{dish && ' Only the numbers for one serving are shared. Your ingredients stay with you.'}</p>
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
    </form>
  )
}

export function RemoveFromBank({ food, onDone }: { food: BankFood; onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const remove = async () => {
    setBusy(true)
    try {
      await removeFood(food)
      showToast(`Removed ${food.name}`, () => void restoreFood(food).catch((e: Error) => showToast(e.message)))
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
