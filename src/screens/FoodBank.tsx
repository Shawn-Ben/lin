import { useDeferredValue, useState } from 'react'
import { DotsButton, DotsMenu, type DotsItem, type DotsOpen } from '../components/DotsMenu.tsx'
import { GlobeIcon, Pencil, Plus, Refresh, Trash } from '../components/Icons.tsx'
import { PhotoTiles } from '../components/PhotoTiles.tsx'
import type { FoodTask } from '../food/FoodSheet.tsx'
import { SearchField } from '../food/BankSearch.tsx'
import { newDish } from '../food/dishes.ts'
import { servingOf } from '../food/words.ts'
import { NUTRIENT } from '../engine/food.ts'
import { accountsConnected } from '../lib/auth.ts'
import { HIGH, loadFoods, showFoods, TYPES, useFoodBank, type BankFood, type FoodType, type Show } from '../lib/foodBank.ts'
import { show as number } from '../lib/number.ts'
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

export function FoodBank({ onFood }: { onFood: (task: FoodTask) => void }) {
  const { foods, problem } = useFoodBank({ fresh: 2000 }) // others may have just added something
  const [typed, setTyped] = useState('')
  const [show, setShow] = useState<Show>('az')
  const [type, setType] = useState<FoodType | ''>('')
  const [menu, setMenu] = useState<DotsOpen | null>(null)
  const words = useDeferredValue(typed.trim()) // typing stays smooth when the list gets long

  if (!accountsConnected)
    return (
      <section className="section">
        <p className="empty">The Food Bank needs an account. Log out of the sample, then sign up to see it.</p>
      </section>
    )

  const list = foods ? showFoods(foods, words, show, type) : []
  const letters = show === 'az' && !words
  const itemsFor = (food: BankFood): DotsItem[] => [
    { name: 'Add to today', icon: <Plus />, onPick: () => onFood({ kind: 'bank', food }) },
    { name: 'Edit', icon: <Pencil />, onPick: () => onFood({ kind: 'bank-save', food, log: false }) },
    ...(food.usda ? [{ name: 'Back to USDA numbers', icon: <Refresh />, onPick: () => onFood({ kind: 'bank-reset', food }) }] : []),
    ...(food.starter ? [] : [{ name: 'Remove', icon: <Trash />, bad: true, onPick: () => onFood({ kind: 'bank-remove', food }) }]),
  ]
  const noteFor = (food: BankFood) => (food.usda ? 'From USDA, and changed by someone who uses Lin.' : food.starter ? 'From USDA, so it can’t be removed.' : undefined)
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

      {!words && (
        <section className="section" aria-labelledby="bank-add">
          <div className="section-top">
            <h2 id="bank-add">Add a food</h2>
            <button type="button" className="key small" disabled={!foods} onClick={() => onFood({ kind: 'bank-save', food: { name: '' }, log: false })}>
              <Plus /> Type it in
            </button>
          </div>
          <PhotoTiles onPhoto={(mode, file) => onFood({ kind: 'photo', mode, file, bank: true })} onOnline={() => onFood({ kind: 'online', bank: true })} />
        </section>
      )}

      <section className="section" aria-labelledby="bank-title">
        <div className="section-top">
          <h2 id="bank-title" role="status">
            {foods ? `${number(list.length)} ${list.length === 1 ? 'food' : 'foods'}` : 'Foods'}
          </h2>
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
              <button type="button" className="key dark block" onClick={() => onFood({ kind: 'online', words, bank: true })}>
                <GlobeIcon /> <span className="cut">Search “{words}” online</span>
              </button>
            )}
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
              <div className="dots-row">
                <button type="button" className="row" aria-haspopup="dialog" onClick={() => onFood({ kind: 'bank', food: f })}>
                  <span>
                    <b>{f.name}</b>
                    <small>
                      {f.type}, {servingOf(f)}
                    </small>
                  </span>
                  <strong>{value(f, show)}</strong>
                </button>
                <DotsButton name={f.name} onOpen={(at) => setMenu({ name: f.name, at, items: itemsFor(f), note: noteFor(f) })} />
              </div>
            </li>
          ))}
        </ul>
        {foods && list.length > 0 && <p className="note">The first foods here use numbers from USDA, the US government’s food database. The rest were added by people who use Lin. Anyone can edit any food, and USDA’s own numbers can always be put back.</p>}
      </section>

      <DotsMenu open={menu} onClose={() => setMenu(null)} />
    </>
  )
}
