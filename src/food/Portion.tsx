import { useState, type ReactNode } from 'react'
import { Minus, Plus } from '../components/Icons.tsx'
import { NumberField } from '../components/NumberField.tsx'
import { NUTRIENT, NUTRIENTS, scale, tidy, type Nutrient } from '../engine/food.ts'
import type { BankFood } from '../lib/foodBank.ts'
import { show } from '../lib/number.ts'
import { nutritionOf } from './log.ts'
import { servingOf } from './words.ts'
import './bank.css'

const round = (n: number) => Math.round(n * 100) / 100
const MOST = 5000 // g or ml

type Props = {
  food: Omit<BankFood, 'id' | 'starter'>
  about?: string
  atLeast?: Nutrient[] // numbers that are higher in real life, because some ingredients don't list them
  action: string
  onAdd: (servings: number) => void
  children?: ReactNode
}

// Pick how much of a food, with the numbers changing as you change the amount
export function Portion({ food, about, atLeast = [], action, onAdd, children }: Props) {
  const [servings, setServings] = useState(1)
  const now = tidy(scale(nutritionOf(food), servings))
  return (
    <form
      className="food-form"
      onSubmit={(e) => {
        e.preventDefault()
        onAdd(servings)
      }}
      noValidate
    >
      <p className="note">{about ?? `${food.type}. One serving is ${servingOf(food)}.`}</p>
      <div className="servings">
        <button type="button" className="round" aria-label="Half a serving less" disabled={servings <= 0.5} onClick={() => setServings(Math.max(0.5, round(servings - 0.5)))}>
          <Minus />
        </button>
        <p role="status">
          <strong>{show(servings, 2)}</strong> {food.serving === '1 serving' ? (servings === 1 ? 'serving' : 'servings') : `× ${food.serving}`}
        </p>
        <button type="button" className="round" aria-label="Half a serving more" disabled={servings >= 50} onClick={() => setServings(Math.min(50, round(servings + 0.5)))}>
          <Plus />
        </button>
      </div>
      {food.amount && <NumberField label={`Or the exact amount (${food.unit})`} value={food.amount * servings} max={MOST} needed onChange={(n) => n && setServings(n / food.amount!)} />}
      <dl className="facts">
        {NUTRIENTS.map((k) => (
          <div key={k}>
            <dt>{NUTRIENT[k].name}</dt>
            <dd>{now[k] === null ? 'Not listed' : `${show(now[k])} ${NUTRIENT[k].unit}${atLeast.includes(k) ? ' or more' : ''}`}</dd>
          </div>
        ))}
        {food.vitamins.length > 0 && (
          <div>
            <dt>High in vitamins</dt>
            <dd>{food.vitamins.join(', ')}</dd>
          </div>
        )}
      </dl>
      <button type="submit" className="key block">
        {action}
        {now.kcal !== null && `, ${show(now.kcal, 0)} kcal`}
      </button>
      {children}
    </form>
  )
}
