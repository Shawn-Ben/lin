import { useState, type FormEvent } from 'react'
import { Plus } from '../components/Icons.tsx'
import { total } from '../engine/food.ts'
import { addDays, type DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'
import { dayOf, type Data, type Food } from '../lib/store.ts'
import { FoodTicks } from './FoodTicks.tsx'
import { addFoods } from './log.ts'
import { again, nextDay, recentFoods } from './recent.ts'

const FIRST = 4
const amountOf = (f: Food) => [f.amount && `${show(f.amount, 0)} ${f.unit}`, f.nutrition.kcal !== null && `${show(f.nutrition.kcal, 0)} kcal`].filter(Boolean).join(', ')

// What you ate lately. One tap logs the same amount again.
export function RecentFoods({ data, day, onAdded }: { data: Data; day: DateKey; onAdded: () => void }) {
  const [all, setAll] = useState(false)
  const foods = recentFoods(data)
  if (!foods.length) return null
  return (
    <div className="new-meals">
      <h3>Recent</h3>
      <ul className="rows">
        {foods.slice(0, all ? undefined : FIRST).map((food) => (
          <li key={food.id}>
            <button
              type="button"
              className="row"
              aria-label={`Add ${food.name} again, ${amountOf(food)}`}
              onClick={() => {
                addFoods(again([food]), day)
                onAdded()
              }}
            >
              <span>
                <b>{food.name}</b>
                <small>{amountOf(food)}</small>
              </span>
              <Plus />
            </button>
          </li>
        ))}
      </ul>
      {!all && foods.length > FIRST && (
        <button type="button" className="link" onClick={() => setAll(true)}>
          Show {foods.length - FIRST} more
        </button>
      )}
    </div>
  )
}

// The food of the day before. Untick what you didn't have again.
export function CopyFood({ data, day, onDone }: { data: Data; day: DateKey; onDone: () => void }) {
  const [list] = useState(() => dayOf(data, addDays(day, -1)).foods.map((food) => ({ key: food.id, food })))
  const [picked, setPicked] = useState(() => list.map((f) => f.key))
  const foods = list.filter((f) => picked.includes(f.key)).map((f) => f.food)
  const { kcal } = total(foods.map((f) => f.nutrition))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    addFoods(nextDay(foods), day)
    onDone()
  }
  return (
    <form className="food-form" onSubmit={submit}>
      <p className="note">Untick what you didn’t have again.</p>
      <FoodTicks list={list} picked={picked} label="Foods to copy" onPicked={setPicked} />
      <div className="food-actions">
        <button type="submit" className="key block" disabled={!foods.length}>
          {foods.length ? `Add ${foods.length} ${foods.length === 1 ? 'food' : 'foods'}${kcal === null ? '' : `, ${show(kcal, 0)} kcal`}` : 'Pick at least one food'}
        </button>
        <button type="button" className="link" onClick={() => setPicked(foods.length ? [] : list.map((f) => f.key))}>
          {foods.length ? 'Untick all' : 'Tick all'}
        </button>
      </div>
    </form>
  )
}
