import { AnimatePresence, motion } from 'motion/react'
import { useDeferredValue, useRef, useState } from 'react'
import { More, Pencil, Plus, Trash } from '../components/Icons.tsx'
import type { FoodTask } from '../food/FoodSheet.tsx'
import { SearchField } from '../food/BankSearch.tsx'
import { newDish } from '../food/dishes.ts'
import { servingOf } from '../food/words.ts'
import { NUTRIENT } from '../engine/food.ts'
import { accountsConnected } from '../lib/auth.ts'
import { HIGH, loadFoods, showFoods, TYPES, useFoodBank, type BankFood, type FoodType, type Show } from '../lib/foodBank.ts'
import { settle } from '../lib/motion.ts'
import { show as number } from '../lib/number.ts'
import { useModal } from '../lib/useModal.ts'
import './pages.css'
import '../food/food.css'
import '../food/bank.css'

const SHOW: { id: Show; name: string }[] = [
  { id: 'az', name: 'A to Z' },
  { id: 'protein', name: 'High in protein' },
  { id: 'fiber', name: 'High in fiber' },
  { id: 'carbs', name: 'High in carbs' },
  { id: 'sugar', name: 'High in sugar' },
  { id: 'sodium', name: 'High in sodium' },
  { id: 'vitamins', name: 'High in vitamins' },
  { id: 'kcal', name: 'High in calories' },
]
const RULE = (show: Exclude<Show, 'az'>) => (show === 'vitamins' ? 'One serving gives 20% or more of a day for these vitamins. Most vitamins first.' : `${HIGH[show]} ${NUTRIENT[show].unit} or more in one serving. Highest first.`)

const value = (f: BankFood, show: Show) => {
  if (show === 'vitamins') return f.vitamins.join(', ')
  const k = show === 'az' ? 'kcal' : show
  return f[k] === null ? '' : `${number(f[k], k === 'kcal' ? 0 : 1)} ${NUTRIENT[k].unit}`
}
const letterOf = (f: BankFood) => {
  const first = f.name.normalize('NFD')[0].toUpperCase()
  return /[A-Z]/.test(first) ? first : '0–9'
}

type Open = { food: BankFood; at: DOMRect }

export function FoodBank({ onFood }: { onFood: (task: FoodTask) => void }) {
  const { foods, problem } = useFoodBank({ fresh: 2000 }) // others may have just added something
  const [typed, setTyped] = useState('')
  const [show, setShow] = useState<Show>('az')
  const [type, setType] = useState<FoodType | ''>('')
  const [menu, setMenu] = useState<Open | null>(null)
  const words = useDeferredValue(typed.trim()) // typing stays smooth when the list gets long

  if (!accountsConnected)
    return (
      <section className="section">
        <p className="empty">The Food Bank needs an account. Log out of the sample, then sign up to see it.</p>
      </section>
    )

  const list = foods ? showFoods(foods, words, show, type) : []
  const letters = show === 'az' && !words
  return (
    <>
      <section className="section bank-tools" aria-label="Find food">
        <SearchField label="Search for food" value={typed} onChange={setTyped} />
        <div className="food-numbers">
          <label className="field">
            <span>Show</span>
            <select value={show} onChange={(e) => setShow(e.target.value as Show)}>
              {SHOW.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Type</span>
            <select value={type} onChange={(e) => setType(e.target.value as FoodType | '')}>
              <option value="">All types</option>
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="section" aria-labelledby="bank-title">
        <div className="section-top">
          <h2 id="bank-title" role="status">
            {foods ? `${number(list.length)} ${list.length === 1 ? 'food' : 'foods'}` : 'Foods'}
          </h2>
          <button type="button" className="key small" disabled={!foods} onClick={() => onFood({ kind: 'bank-save', food: { name: '' }, log: false })}>
            <Plus /> Add food
          </button>
        </div>
        {show !== 'az' && <p className="note">{RULE(show)}</p>}
        {!foods && !problem && <p className="empty">Loading the Food Bank…</p>}
        {problem && (
          <div className="bank-problem" role="alert">
            <p>
              {foods ? 'This list may be out of date. ' : ''}
              {problem}
            </p>
            <button type="button" className="key dark small" onClick={loadFoods}>
              Try again
            </button>
          </div>
        )}
        {foods && list.length === 0 && (
          <div className="bank-none">
            <p>{words ? `Nothing matches “${words}”.` : 'No food matches these choices.'}</p>
            {words && (
              <button type="button" className="key dark block" onClick={() => onFood({ kind: 'bank-save', food: { name: words, ...(type && { type }) }, log: false })}>
                <Plus /> <span className="cut">Add “{words}”</span>
              </button>
            )}
            {words && (
              <button type="button" className="key dark block" onClick={() => onFood(newDish(words))}>
                <Plus /> Make it from ingredients
              </button>
            )}
          </div>
        )}
        <ul className="bank">
          {list.map((f, i) => (
            <li key={f.id}>
              {letters && (i === 0 || letterOf(list[i - 1]) !== letterOf(f)) && <h3>{letterOf(f)}</h3>}
              <div className="bank-row">
                <button type="button" className="row" aria-haspopup="dialog" onClick={() => onFood({ kind: 'bank', food: f })}>
                  <span>
                    <b>{f.name}</b>
                    <small>
                      {f.type}, {servingOf(f)}
                    </small>
                  </span>
                  <strong>{value(f, show)}</strong>
                </button>
                <button type="button" className="bank-dots" aria-label={`More for ${f.name}`} aria-haspopup="dialog" onClick={(e) => setMenu({ food: f, at: e.currentTarget.getBoundingClientRect() })}>
                  <More />
                </button>
              </div>
            </li>
          ))}
        </ul>
        {foods && list.length > 0 && <p className="note">Foods marked USDA in their menu use numbers from the US government’s food database. The rest were added by people who use Lin.</p>}
      </section>

      <AnimatePresence>
        {menu && (
          <Menu
            key={menu.food.id}
            {...menu}
            onClose={() => setMenu(null)}
            onPick={(task) => {
              setMenu(null)
              onFood(task)
            }}
          />
        )}
      </AnimatePresence>
    </>
  )
}

const WIDTH = 244
const TALL = 210

// Grows out of the three dots, upward when there is no room below
function Menu({ food, at, onClose, onPick }: Open & { onClose: () => void; onPick: (task: FoodTask) => void }) {
  const host = useRef<HTMLDialogElement>(null)
  useModal(host)
  const up = at.bottom + TALL > innerHeight - 20
  const right = Math.max(16, document.documentElement.clientWidth - at.right)
  return (
    <motion.dialog
      ref={host}
      className="sheet-host"
      aria-label={food.name}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <motion.div className="sheet-dim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
      <motion.div
        className="bank-menu"
        style={{ right, width: WIDTH, ...(up ? { bottom: innerHeight - at.top + 4 } : { top: at.bottom + 4 }), transformOrigin: `calc(100% - 22px) ${up ? 'calc(100% + 20px)' : '-20px'}` }}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.3, opacity: 0 }}
        transition={{ ...settle, duration: 0.3, opacity: { duration: 0.14 } }}
      >
        <button type="button" onClick={() => onPick({ kind: 'bank', food })}>
          <Plus /> Add to today
        </button>
        {food.starter ? (
          <p>From USDA, so it can’t be edited or removed.</p>
        ) : (
          <>
            <button type="button" onClick={() => onPick({ kind: 'bank-save', food, log: false })}>
              <Pencil /> Edit
            </button>
            <button type="button" className="bad" onClick={() => onPick({ kind: 'bank-remove', food })}>
              <Trash /> Remove
            </button>
          </>
        )}
      </motion.div>
    </motion.dialog>
  )
}
