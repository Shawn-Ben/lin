import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Plus } from '../components/Icons.tsx'
import { total } from '../engine/food.ts'
import type { DateKey } from '../lib/dates.ts'
import { newId, timeOf } from '../lib/id.ts'
import { settle } from '../lib/motion.ts'
import { show } from '../lib/number.ts'
import { dayOf, setData, type Data, type SavedMeal } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { addFoods } from './log.ts'
import { macros } from './words.ts'
import '../screens/Questions.css'
import './barcode.css'

export const MOST_MEALS = 30
const MOST_FOODS = 20
const TOGETHER = 90 * 60_000 // foods logged this close to each other are probably one meal

const kcalOf = (foods: SavedMeal['foods']) => total(foods.map((f) => f.nutrition)).kcal
const put = (meal: SavedMeal) => setData((d) => ({ ...d, saved: d.saved.some((m) => m.id === meal.id) ? d.saved.map((m) => (m.id === meal.id ? meal : m)) : [...d.saved, meal] }))

// Meals you eat often. One tap adds all of their foods.
export function MealRows({ meals, day, onOpen, onAdded }: { meals: SavedMeal[]; day: DateKey; onOpen: (meal: SavedMeal) => void; onAdded?: () => void }) {
  return (
    <ul className="rows">
      <AnimatePresence initial={false}>
        {meals.map((meal) => {
          const kcal = kcalOf(meal.foods)
          return (
            <motion.li key={meal.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={settle}>
              <div className="meal-row">
                <button type="button" className="row" onClick={() => onOpen(meal)}>
                  <span>
                    <b>{meal.name}</b>
                    <small>{[kcal !== null && `${show(kcal, 0)} kcal`, meal.foods.map((f) => f.name).join(', ')].filter(Boolean).join(', ')}</small>
                  </span>
                </button>
                <button
                  type="button"
                  className="key dark small"
                  aria-label={`Add ${meal.name}`}
                  onClick={() => {
                    addFoods(meal.foods.map((f) => ({ ...f, id: newId() })), day, meal.name)
                    onAdded?.()
                  }}
                >
                  <Plus /> Add
                </button>
              </div>
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}

// `meal` is the one to change. null makes a new one out of what was eaten that day.
export function MealForm({ meal, data, day, onDone }: { meal: SavedMeal | null; data: Data; day: DateKey; onDone: () => void }) {
  const eaten = dayOf(data, day).foods
  const [list] = useState(() => (meal ? meal.foods.map((food, i) => ({ key: String(i), food })) : eaten.map(({ id, ...food }) => ({ key: id, food }))))
  const [picked, setPicked] = useState(() => {
    if (meal) return list.map((f) => f.key)
    const last = Math.max(...eaten.map((f) => timeOf(f.id) || 0))
    return eaten.filter((f) => last - (timeOf(f.id) || 0) < TOGETHER).map((f) => f.id)
  })
  const [name, setName] = useState(meal?.name ?? '')
  const [problem, setProblem] = useState('')
  const foods = list.filter((f) => picked.includes(f.key)).map((f) => f.food)
  const kcal = kcalOf(foods)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const called = name.replace(/\s+/g, ' ').trim()
    if (!called) return setProblem('Give it a name.')
    if (data.saved.some((m) => m.id !== meal?.id && m.name.toLowerCase() === called.toLowerCase())) return setProblem('You already have a meal with that name.')
    if (!foods.length) return setProblem('Pick at least one food.')
    if (foods.length > MOST_FOODS) return setProblem(`A meal can have up to ${MOST_FOODS} foods.`)
    const next: SavedMeal = { id: meal?.id ?? newId(), name: called, foods }
    put(next)
    showToast(meal ? 'Changes saved' : `${called} saved. Add it with one tap next time`, () => (meal ? put(meal) : setData((d) => ({ ...d, saved: d.saved.filter((m) => m.id !== next.id) }))))
    onDone()
  }
  const remove = () => {
    setData((d) => ({ ...d, saved: d.saved.filter((m) => m.id !== meal!.id) }))
    showToast(`Deleted ${meal!.name}`, () => setData((d) => ({ ...d, saved: [...d.saved, meal!].sort((a, b) => (a.id < b.id ? -1 : 1)) })))
    onDone()
  }

  return (
    <form className="food-form" onSubmit={submit} noValidate>
      <label className="field">
        <span>Name</span>
        <input
          value={name}
          maxLength={40}
          placeholder="Usual breakfast"
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="done"
          onChange={(e) => {
            setName(e.target.value)
            setProblem('')
          }}
        />
      </label>
      <ul className="meal-foods" aria-label="Foods in this meal">
        {list.map(({ key, food }) => (
          <li key={key}>
            <label className="ask-tick">
              <input
                type="checkbox"
                checked={picked.includes(key)}
                onChange={() => {
                  setPicked(picked.includes(key) ? picked.filter((k) => k !== key) : [...picked, key])
                  setProblem('')
                }}
              />
              <span>
                {food.name}
                <small>{[food.amount && `${show(food.amount, 0)} ${food.unit}`, macros(food.nutrition)].filter(Boolean).join(', ')}</small>
              </span>
              <strong>{food.nutrition.kcal === null ? '–' : show(food.nutrition.kcal, 0)}</strong>
            </label>
          </li>
        ))}
      </ul>
      <p className="problem" role="alert">
        {problem}
      </p>
      <div className="food-actions">
        <button type="submit" className="key block">
          {meal ? 'Save changes' : 'Save meal'}
          {kcal !== null && `, ${show(kcal, 0)} kcal`}
        </button>
        {meal && (
          <button type="button" className="link danger" onClick={remove}>
            Delete this meal
          </button>
        )}
      </div>
    </form>
  )
}
