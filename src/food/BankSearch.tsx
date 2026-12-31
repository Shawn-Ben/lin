import { useState } from 'react'
import { ChevronRight, Close, GlobeIcon, Plus, SearchIcon } from '../components/Icons.tsx'
import { matches, searchFoods, useFoodBank, type BankFood } from '../lib/foodBank.ts'
import { show } from '../lib/number.ts'
import type { Dish } from '../lib/store.ts'
import { servingOfDish } from './dishes.ts'
import { servingOf } from './words.ts'
import './bank.css'

export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (text: string) => void }) {
  return (
    <div className="search">
      <label className="field">
        <span>{label}</span>
        <input type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={60} value={value} onChange={(e) => onChange(e.target.value)} />
        <SearchIcon />
      </label>
      {value && (
        <button type="button" aria-label="Clear the search" onClick={() => onChange('')}>
          <Close />
        </button>
      )}
    </div>
  )
}

const MOST = 8

type Props = {
  label?: string
  raw?: boolean // foods that still have to be cooked come first
  dishes?: Dish[] // your own, shown above the Food Bank
  onPick: (food: BankFood) => void
  onDish?: (dish: Dish) => void
  onTyping: (typing: boolean) => void
  // What you can do when it isn't there: add it for everyone, make it from ingredients, or type its numbers
  onNew?: (name: string) => void
  onMake?: (name: string) => void
  onType?: (name: string) => void
  onOnline?: (words: string) => void
}

// Used while logging and cooking: pick a food from the Food Bank, or add it when it isn't there
export function BankSearch({ label = 'Search the Food Bank', raw = false, dishes = [], onPick, onDish, onTyping, onNew, onMake, onType, onOnline }: Props) {
  const { foods, problem } = useFoodBank()
  const [typed, setTyped] = useState('')
  const words = typed.trim()
  const found = words && foods ? searchFoods(foods, words, raw ? 'raw' : 'ready') : []
  const own = words ? dishes.filter((d) => matches(d.name, words)) : []
  return (
    <div className="bank-search">
      <SearchField
        label={label}
        value={typed}
        onChange={(text) => {
          setTyped(text)
          onTyping(text.trim() !== '')
        }}
      />
      {words && (
        <>
          <p className="note" role="status">
            {!foods ? (problem ?? 'Loading the Food Bank…') : found.length === 0 ? (own.length ? '' : `Nothing called “${words}” yet.`) : found.length > MOST ? `The best ${MOST} of ${found.length} matches` : ''}
          </p>
          <ul className="rows">
            {own.map((d) => {
              const { kcal } = servingOfDish(d).nutrition
              return (
                <li key={d.id}>
                  <button type="button" className="row" onClick={() => onDish?.(d)}>
                    <span>
                      <b>{d.name}</b>
                      <small>My dish, 1 serving</small>
                    </span>
                    <strong>{kcal === null ? <ChevronRight /> : `${show(kcal, 0)} kcal`}</strong>
                  </button>
                </li>
              )
            })}
            {found.slice(0, MOST).map((f) => (
              <li key={f.id}>
                <button type="button" className="row" onClick={() => onPick(f)}>
                  <span>
                    <b>{f.name}</b>
                    <small>{servingOf(f)}</small>
                  </span>
                  <strong>{f.kcal === null ? <ChevronRight /> : `${show(f.kcal, 0)} kcal`}</strong>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {words && onOnline && (
        <button type="button" className="key dark block" onClick={() => onOnline(words)}>
          <GlobeIcon /> <span className="cut">Search “{words}” online</span>
        </button>
      )}
      {words && onType && (
        <button type="button" className="key dark block" onClick={() => onType(words)}>
          <Plus /> <span className="cut">Type in “{words}”</span>
        </button>
      )}
      {words && onMake && (
        <button type="button" className="key dark block" onClick={() => onMake(words)}>
          <Plus /> <span className="cut">Make it from ingredients</span>
        </button>
      )}
      {foods && onNew && (
        <button type="button" className="key dark block" onClick={() => onNew(words)}>
          <Plus /> {words ? <span className="cut">Add “{words}” as a new food</span> : 'Add a new food to the Food Bank'}
        </button>
      )}
    </div>
  )
}
