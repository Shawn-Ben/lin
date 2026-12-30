import { useState } from 'react'
import { NumberField } from '../components/NumberField.tsx'
import { checkFood, NUTRIENT, scale, type Nutrient } from '../engine/food.ts'
import { show } from '../lib/number.ts'
import type { Food } from '../lib/store.ts'
import { WARNING } from './words.ts'

const PORTIONS = [
  { n: 0.5, label: '½' },
  { n: 1, label: '1' },
  { n: 1.5, label: '1½' },
  { n: 2, label: '2' },
]

type Props = { food: Food; onChange: (food: Food) => void; servings?: number | null; portions?: boolean; used?: boolean }

export function FoodFields({ food, onChange, servings = null, portions = false, used = false }: Props) {
  // A food that came with an amount grows and shrinks with it. When you type a new one, the numbers you enter stay put.
  const [scales] = useState(food.amount !== null)
  const [portion, setPortion] = useState(1)
  const { nutrition } = food
  const { nutrition: checked, problem } = checkFood(nutrition, food.amount)
  const workedOut = nutrition.kcal === null && checked.kcal !== null

  const set = (k: Nutrient, n: number | null) => onChange({ ...food, nutrition: { ...nutrition, [k]: n }, ...(k === 'kcal' ? { kcalWorkedOut: false } : {}) })
  const resize = (by: number) => {
    setPortion(portion * by)
    onChange({ ...food, amount: food.amount && food.amount * by, nutrition: scale(nutrition, by) })
  }
  const setAmount = (n: number | null) => {
    if (!scales) onChange({ ...food, amount: n || null })
    else if (n && food.amount) resize(n / food.amount)
  }
  const field = (k: Nutrient) => (
    <NumberField
      key={k}
      label={`${NUTRIENT[k].name} (${NUTRIENT[k].unit})`}
      value={nutrition[k]}
      max={NUTRIENT[k].max}
      whole={k === 'kcal' || k === 'sodium'}
      placeholder={k === 'kcal' && workedOut ? `about ${show(checked.kcal!, 0)}` : undefined}
      onChange={(n) => set(k, n)}
    />
  )
  const keys = servings && servings > 2 ? [...PORTIONS, { n: servings, label: 'All' }] : PORTIONS

  return (
    <div className="food-fields">
      <label className="field">
        <span>Name</span>
        <input value={food.name} maxLength={60} autoComplete="off" onChange={(e) => onChange({ ...food, name: e.target.value })} />
      </label>
      {portions && (
        <div className="field">
          <span>Servings {used ? 'used' : 'eaten'}</span>
          <div className="portion-keys">
            {keys.map((p) => (
              <button key={p.label} type="button" className="key dark small" aria-pressed={Math.abs(portion - p.n) < 0.01} aria-label={p.label === 'All' ? `The whole pack, ${show(p.n)} servings` : p.n === 1 ? '1 serving' : `${p.n} servings`} onClick={() => resize(p.n / portion)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {(!portions || food.amount !== null) && <NumberField label={`Amount ${used ? 'used' : 'eaten'} (${food.unit})${scales ? '' : ', if you know it'}`} value={food.amount} max={5000} needed={scales} onChange={setAmount} />}
      <div className="food-numbers">{(['kcal', 'protein', 'carbs', 'fat'] as const).map(field)}</div>
      <details className="food-more">
        <summary>Fiber, sugar and sodium</summary>
        <div className="food-numbers">{(['fiber', 'sugar', 'sodium'] as const).map(field)}</div>
      </details>
      <p className={problem === 'impossible' ? 'problem' : 'note'} role="status">
        {problem && (problem !== 'incomplete' || food.source !== 'typed') ? WARNING[problem] : ''}
      </p>
    </div>
  )
}
