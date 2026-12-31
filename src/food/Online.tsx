import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChevronRight, GlobeIcon } from '../components/Icons.tsx'
import { foundBefore, readingOf, searchOnline, type FoundOnline, type OnlineFood } from '../lib/onlineFood.ts'
import { show } from '../lib/number.ts'
import { ReadError, type PhotoProblem } from '../lib/readFood.ts'
import { SearchField } from './BankSearch.tsx'

type State = { at: 'start' } | { at: 'searching'; words: string } | { at: 'found'; words: string; found: FoundOnline } | { at: 'problem'; words: string; problem: PhotoProblem }
const first = (words: string): State => {
  const found = foundBefore(words)
  return found ? { at: 'found', words, found } : words ? { at: 'searching', words } : { at: 'start' }
}

const PROBLEM: Partial<Record<PhotoProblem, [title: string, about: string]>> = {
  offline: ['No connection', 'Searching online needs the internet. Check your connection and try again.'],
  log_in: ['Log in to search online', 'Your login has ended. Log out, log in again, then search once more.'],
  not_connected: ['Online search isn’t connected yet', 'Search the Food Bank or type the food in for now.'],
}

// Only searches when you ask for it: the free databases don't allow a search for every letter
export function Online({ words: start = '', bank = false, onSearch, onPick }: { words?: string; bank?: boolean; onSearch: (words: string) => void; onPick: (food: OnlineFood, words: string) => void }) {
  const [typed, setTyped] = useState(start)
  const [state, setState] = useState<State>(() => first(start))
  const field = useRef<HTMLFormElement>(null)
  const words = state.at === 'searching' ? state.words : null

  // Closing the sheet stops the search
  useEffect(() => {
    if (!words) return
    const stop = new AbortController()
    searchOnline(words, stop.signal).then(
      (found) => stop.signal.aborted || setState({ at: 'found', words, found }),
      (e) => stop.signal.aborted || setState({ at: 'problem', words, problem: e instanceof ReadError ? e.problem : 'failed' }),
    )
    return () => stop.abort()
  }, [words])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const wanted = typed.trim()
    if (wanted.replace(/[^\p{L}\p{N}]/gu, '').length < 2) return field.current?.querySelector('input')?.focus()
    onSearch(wanted) // so coming back from a food shows this list again
    setState(first(wanted))
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur() // puts the phone's keyboard away
  }
  const foods = state.at === 'found' ? state.found.foods : []
  const [title, about] = state.at === 'problem' ? (PROBLEM[state.problem] ?? ['The search is busy', 'Many people share it. Wait a minute, then try again.']) : []
  return (
    <div className="online">
      <form ref={field} className="online-form" onSubmit={submit} noValidate>
        <SearchField label="Brand, food or dish" value={typed} onChange={setTyped} />
        <button type="submit" className="key" disabled={state.at === 'searching'}>
          {state.at === 'searching' ? 'Searching…' : 'Search'}
        </button>
      </form>
      {state.at === 'start' && <p className="note">{bank ? 'Foods from USDA can go in the Food Bank. ' : ''}Try a brand and a flavor, like “Lucky Me pancit canton”.</p>}
      {state.at === 'searching' && (
        <p className="online-wait" role="status">
          <GlobeIcon /> Looking for “{state.words}”
        </p>
      )}
      {title && (
        <div role="alert">
          <h3>{title}</h3>
          <p className="note">{about}</p>
        </div>
      )}
      {state.at === 'found' && (
        <>
          <p className={foods.length ? 'sr-only' : 'note'} role="status">
            {foods.length ? `${foods.length} foods found` : `Nothing with numbers for “${state.words}”. Try fewer words, or the brand on its own.`}
          </p>
          <ul className="rows">
            {foods.map((f) => {
              const [one] = readingOf(f).foods
              return (
                <li key={f.id}>
                  <button type="button" className="row" onClick={() => onPick(f, state.words)}>
                    <span>
                      <b>{f.name}</b>
                      <small>{[f.brand, f.measure ? `${f.measure} (${show(one.amount!, 0)} ${one.unit})` : `${show(one.amount!, 0)} ${one.unit}`].filter(Boolean).join(', ')}</small>
                      <small>
                        {f.from === 'usda' ? 'USDA' : 'Open Food Facts'}
                        {bank && f.from === 'off' && ', only for your own log'}
                      </small>
                    </span>
                    <strong>{one.nutrition.kcal === null ? <ChevronRight /> : `${show(one.nutrition.kcal, 0)} kcal`}</strong>
                  </button>
                </li>
              )
            })}
          </ul>
          {state.found.missing.length > 0 && <p className="note">{state.found.missing.includes('off') ? 'Open Food Facts' : 'USDA'} couldn’t be reached just now, so there may be more later.</p>}
        </>
      )}
      <p className="note">
        Searches{' '}
        <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">
          Open Food Facts
        </a>{' '}
        and USDA FoodData Central. They only get your words, not who you are.
      </p>
    </div>
  )
}
