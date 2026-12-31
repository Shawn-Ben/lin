import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Close, Plus } from '../components/Icons.tsx'
import { Dots } from '../components/Dots.tsx'
import { NumberField } from '../components/NumberField.tsx'
import { Stepper } from '../components/Stepper.tsx'
import { NOTHING } from '../engine/food.ts'
import { accountsConnected } from '../lib/auth.ts'
import type { DateKey } from '../lib/dates.ts'
import type { BankFood } from '../lib/foodBank.ts'
import { newId } from '../lib/id.ts'
import { settle } from '../lib/motion.ts'
import { show } from '../lib/number.ts'
import { pastDay } from '../lib/repeat.ts'
import { getState, type Data, type Dish, type Food } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { BankSearch } from './BankSearch.tsx'
import { asFood, changeDish, closeDish, dropDish, dropPart, fromDish, MOST_DISHES, MOST_PARTS, MOST_SERVINGS, newDish, notToShare, openDish, putDish, putPart, servingOfDish, startOver, tooLight, toShare, useDish, useUnfinished } from './dishes.ts'
import { FoodFields } from './FoodFields.tsx'
import type { FoodTask } from './FoodSheet.tsx'
import { addFoods, fromBank, isEmpty } from './log.ts'
import { Portion } from './Portion.tsx'
import { Steps } from './Steps.tsx'
import { macros, problemOf } from './words.ts'
import '../screens/Questions.css'
import './barcode.css'
import './dishes.css'

type Go = (task: FoodTask | null) => void

const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)

export function DishRows({ dishes, day, onOpen, onAdded }: { dishes: Dish[]; day: DateKey; onOpen: (dish: Dish) => void; onAdded?: () => void }) {
  return (
    <ul className="rows">
      <AnimatePresence initial={false}>
        {dishes.map((dish) => {
          const { kcal } = servingOfDish(dish).nutrition
          return (
            <motion.li key={dish.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={settle}>
              <div className="meal-row">
                <button type="button" className="row" onClick={() => onOpen(dish)}>
                  <span>
                    <b>{dish.name}</b>
                    <small>
                      {kcal === null ? 'Calories not listed' : `${show(kcal, 0)} kcal a serving`}, makes {show(dish.servings)}
                    </small>
                  </span>
                </button>
                <button
                  type="button"
                  className="key dark small"
                  aria-label={`Add 1 serving of ${dish.name}`}
                  onClick={() => {
                    addFoods([fromDish(dish, 1)], day)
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

// The part of the Diet page with everything you cook
export function MyDishes({ data, day, onTask }: { data: Data; day: DateKey; onTask: (task: FoodTask) => void }) {
  const unfinished = useUnfinished()
  return (
    <section className="section" aria-labelledby="dishes-title">
      <div className="section-top">
        <h2 id="dishes-title">My dishes</h2>
        {!unfinished && data.dishes.length < MOST_DISHES && (
          <button type="button" className="key dark small" onClick={() => onTask(newDish())}>
            <Plus /> New dish
          </button>
        )}
      </div>
      {data.dishes.length === 0 && !unfinished && <p className="empty">Cooked something yourself? Add what went in and how many servings it makes. Lin works out one serving.</p>}
      {unfinished && (
        <div className="dish-draft">
          <span>
            <b>{unfinished.name.trim() || 'New dish'}</b>
            <small>
              Not finished yet, {unfinished.parts.length} {unfinished.parts.length === 1 ? 'ingredient' : 'ingredients'}
            </small>
          </span>
          <button type="button" className="key small" onClick={() => onTask(newDish())}>
            Continue
          </button>
        </div>
      )}
      <DishRows dishes={data.dishes} day={day} onOpen={(dish) => onTask({ kind: 'dish', dish })} />
    </section>
  )
}

// One of your dishes: how much of it you ate, and what's in it
export function LogDish({ dish, day, onTask }: { dish: Dish; day: DateKey; onTask: Go }) {
  const { today } = getState()
  const kept = notToShare(dish)
  return (
    <Portion
      food={asFood(dish)}
      about={`All of it makes ${show(dish.servings)} ${dish.servings === 1 ? 'serving' : 'servings'}${dish.cooked ? ` of about ${show(dish.cooked / dish.servings, 0)} g` : ''}.`}
      atLeast={servingOfDish(dish).atLeast}
      action={`Add to ${day < today ? pastDay(day, today) : 'today'}`}
      onAdd={(servings) => {
        addFoods([fromDish(dish, servings)], day)
        onTask(null)
      }}
    >
      <details className="food-more">
        <summary>
          What’s in it ({dish.parts.length} {dish.parts.length === 1 ? 'ingredient' : 'ingredients'})
        </summary>
        <ul className="dish-in">
          {dish.parts.map((p) => (
            <li key={p.id}>
              <span>{p.name}</span>
              <span>{p.amount ? `${show(p.amount, 0)} ${p.unit}` : p.nutrition.kcal !== null && `${show(p.nutrition.kcal, 0)} kcal`}</span>
            </li>
          ))}
        </ul>
      </details>
      {dish.steps && (
        <details className="food-more">
          <summary>How to make it</summary>
          <Steps steps={dish.steps} />
        </details>
      )}
      <div className="two-keys">
        <button
          type="button"
          className="key dark"
          onClick={() => {
            openDish(dish)
            onTask({ kind: 'dish-form' })
          }}
        >
          Edit dish
        </button>
        {accountsConnected && (
          <button type="button" className="key dark" disabled={kept.length > 0} onClick={() => onTask({ kind: 'bank-save', food: toShare(dish), log: false, dish: true })}>
            Share it
          </button>
        )}
      </div>
      {accountsConnected && kept.length > 0 && <p className="note">This one can’t be shared, because the numbers for {list(kept)} come from Open Food Facts. Its licence doesn’t allow mixing them into the Food Bank.</p>}
    </Portion>
  )
}

// Everything that goes into the pot
export function DishForm({ data, onTask }: { data: Data; onTask: Go }) {
  const dish = useDish()
  const [searching, setSearching] = useState(false)
  const [problem, setProblem] = useState('')
  const { nutrition: one, atLeast } = servingOfDish(dish)
  const before = data.dishes.find((d) => d.id === dish.id)
  const full = dish.parts.length >= MOST_PARTS
  const change = (part: Partial<Dish>) => {
    changeDish(part)
    setProblem('')
  }

  const save = () => {
    const name = dish.name.replace(/\s+/g, ' ').trim()
    if (!name) return setProblem('Give it a name.')
    if (data.dishes.some((d) => d.id !== dish.id && d.name.toLowerCase() === name.toLowerCase())) return setProblem('You already have a dish with that name.')
    if (!dish.parts.length) return setProblem('Add at least one ingredient.')
    if (tooLight(dish)) return setProblem('That’s too light for what went in. Check the weight, or leave it empty.')
    const next = { ...dish, name, id: dish.id || newId() }
    putDish(next)
    closeDish()
    showToast(before ? 'Changes saved. Days you already logged stay the same' : `${name} saved`, () => {
      if (before) return putDish(before)
      dropDish(next.id)
      changeDish({ ...next, id: '' }) // back to not finished, so nothing has to be typed again
    })
    onTask(before ? null : { kind: 'dish', dish: next })
  }
  const remove = () => {
    dropDish(dish.id)
    closeDish()
    showToast(`Deleted ${before!.name}`, () => putDish(before!))
    onTask(null)
  }

  return (
    <div className="food-form">
      <label className="field">
        <span>Name</span>
        <input value={dish.name} maxLength={60} placeholder="Chicken adobo" autoComplete="off" autoCapitalize="sentences" enterKeyHint="done" onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} onChange={(e) => change({ name: e.target.value })} />
      </label>
      <section className="dish-parts" aria-labelledby="parts-title">
        <h3 id="parts-title">What goes in</h3>
        {full ? (
          <p className="note">A dish can have up to {MOST_PARTS} ingredients.</p>
        ) : (
          accountsConnected && <BankSearch label="Search for an ingredient" raw onTyping={setSearching} onPick={(food) => onTask({ kind: 'dish-amount', food })} onType={(name) => onTask({ kind: 'dish-part', part: null, name })} onOnline={(words) => onTask({ kind: 'online', words, dish: true })} />
        )}
        <div hidden={searching}>
          {!full && (
            <div className="two-keys">
              <button type="button" className="key dark" onClick={() => onTask({ kind: 'dish-part', part: null })}>
                Type it in
              </button>
              <button type="button" className="key dark" onClick={() => onTask({ kind: 'barcode', dish: true })}>
                Scan a barcode
              </button>
            </div>
          )}
          <ul className="rows">
            <AnimatePresence initial={false}>
              {dish.parts.map((part) => (
                <motion.li key={part.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={settle}>
                  <div className="meal-row">
                    <button type="button" className="row" onClick={() => onTask({ kind: 'dish-part', part })}>
                      <span>
                        <b>{part.name}</b>
                        <small>{[part.amount && `${show(part.amount, 0)} ${part.unit}`, part.nutrition.kcal === null ? 'kcal not listed' : `${show(part.nutrition.kcal, 0)} kcal`].filter(Boolean).join(', ')}</small>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="round"
                      aria-label={`Take out ${part.name}`}
                      onClick={() => {
                        const { parts } = dish
                        dropPart(part.id)
                        showToast(`Took out ${part.name}`, () => changeDish({ parts }))
                      }}
                    >
                      <Close />
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <p className="note">Count only what gets eaten, so no bones, peel or shells. Add the cooking oil too, a spoon of it has over 100 kcal.</p>
        </div>
      </section>
      <div className="food-form" hidden={searching}>
        <Stepper label="It makes" value={dish.servings} min={1} max={MOST_SERVINGS} step={1} unit={dish.servings === 1 ? 'serving' : 'servings'} onChange={(servings) => change({ servings })} />
        <div>
          <NumberField label="Weight when cooked (g), optional" value={dish.cooked} max={50000} whole onChange={(n) => change({ cooked: n || null })} />
          <p className="note dish-hint">Weigh all of it without the pot. Then you can log exact grams too.</p>
        </div>
        {dish.parts.length > 0 && (
          <div className="ask-card" role="status">
            <h3>One serving</h3>
            {one.kcal === null ? (
              <p>No ingredient lists its calories yet.</p>
            ) : (
              <>
                <Dots text={show(one.kcal, 0).replace(/\D/g, '')} />
                <p>
                  <span className="sr-only">{show(one.kcal, 0)} </span>
                  {atLeast.includes('kcal') ? 'kcal or more' : 'kcal'}
                  {dish.cooked ? ` in ${show(dish.cooked / dish.servings, 0)} g` : ''}
                </p>
              </>
            )}
            {macros(one) && <p className="ask-protein">{macros(one)}</p>}
          </div>
        )}
        <p className="problem" role="alert">
          {problem}
        </p>
        <div className="food-actions">
          <button type="button" className="key block" onClick={save}>
            {before ? 'Save changes' : 'Save dish'}
          </button>
          {before ? (
            <button type="button" className="link danger" onClick={remove}>
              Delete this dish
            </button>
          ) : (
            (dish.parts.length > 0 || dish.name) && (
              <button
                type="button"
                className="link danger"
                onClick={() => {
                  startOver()
                  setProblem('')
                  showToast('Cleared', () => changeDish(dish))
                }}
              >
                Start over
              </button>
            )
          )}
        </div>
      </div>
    </div>
  )
}

export const DishAmount = ({ food, onDone }: { food: BankFood; onDone: () => void }) => (
  <Portion
    food={food}
    about="How much goes into the pot?"
    action="Put it in"
    onAdd={(servings) => {
      showToast(`Put in ${food.name}`, putPart(fromBank(food, servings)))
      onDone()
    }}
  />
)

// An ingredient that is typed in, or changed after it was added
export function DishPart({ part, name = '', onDone }: { part: Food | null; name?: string; onDone: () => void }) {
  const [food, setFood] = useState<Food>(() => part ?? { id: newId(), name, amount: null, unit: 'g', nutrition: NOTHING, source: 'typed' })
  const [problem, setProblem] = useState('')
  return (
    <form
      className="food-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (!food.name.trim()) return setProblem('Give it a name.')
        if (isEmpty(food) && !part) return setProblem('Enter the calories, or at least one other number.')
        if (problemOf(food) === 'impossible') return
        showToast(part ? 'Ingredient changed' : `Put in ${food.name.trim()}`, putPart(food))
        onDone()
      }}
    >
      {!part && <p className="note">Use the numbers for the whole amount that goes into the pot.</p>}
      <FoodFields
        food={food}
        used
        portions={part !== null && part.amount === null}
        onChange={(f) => {
          setFood(f)
          setProblem('')
        }}
      />
      <p className="problem" role="alert">
        {problem}
      </p>
      <button type="submit" className="key block">
        {part ? 'Save changes' : 'Put it in'}
      </button>
    </form>
  )
}

