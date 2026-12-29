import { useState } from 'react'
import { ChevronRight, Close, Plus, SearchIcon } from '../components/Icons.tsx'
import { searchFoods, useFoodBank, type BankFood } from '../lib/foodBank.ts'
import { show } from '../lib/number.ts'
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

// Used while logging: pick a food from the Food Bank, or add it when it isn't there
export function BankSearch({ onPick, onNew, onTyping }: { onPick: (food: BankFood) => void; onNew: (name: string) => void; onTyping: (typing: boolean) => void }) {
  const { foods, problem } = useFoodBank()
  const [typed, setTyped] = useState('')
  const words = typed.trim()
  const found = words && foods ? searchFoods(foods, words) : []
  return (
    <div className="bank-search">
      <SearchField
        label="Search the Food Bank"
        value={typed}
        onChange={(text) => {
          setTyped(text)
          onTyping(text.trim() !== '')
        }}
      />
      {words && (
        <>
          <p className="note" role="status">
            {!foods ? (problem ?? 'Loading the Food Bank…') : found.length === 0 ? `Nothing called “${words}” yet.` : found.length > MOST ? `The best ${MOST} of ${found.length} matches` : ''}
          </p>
          <ul className="rows">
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
      {foods && (
        <button type="button" className="key dark block" onClick={() => onNew(words)}>
          <Plus /> {words ? <span className="cut">Add “{words}” as a new food</span> : 'Add a new food to the Food Bank'}
        </button>
      )}
    </div>
  )
}
