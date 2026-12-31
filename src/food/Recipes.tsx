import { useEffect, useRef, useState } from 'react'
import { ChevronRight, HomeFood } from '../components/Icons.tsx'
import { Stepper } from '../components/Stepper.tsx'
import { ASK_PROBLEM, askAi, problemOf, type AskProblem } from '../lib/askAi.ts'
import { accountsConnected } from '../lib/auth.ts'
import type { DateKey } from '../lib/dates.ts'
import { knownAs, searchFoods, useFoodBank, type BankFood } from '../lib/foodBank.ts'
import { show } from '../lib/number.ts'
import { isAdult } from '../lib/progress.ts'
import { pastDay } from '../lib/repeat.ts'
import { getState, setData, type Data } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { undoable } from '../lib/undo.ts'
import { usesCalories } from '../lib/treats.ts'
import { SearchField } from './BankSearch.tsx'
import { asFood, dropDish, fromDish, MOST_DISHES, putDish, servingOfDish } from './dishes.ts'
import type { FoodTask } from './FoodSheet.tsx'
import { addFoods } from './log.ts'
import { Portion } from './Portion.tsx'
import { Steps } from './Steps.tsx'
import { asDish, cook, inKitchen, KITCHEN, MOST_AT_HOME, RECIPES, shortName, toRecipes, toSend, whatToCook, type Cooked, type Recipe } from './recipes.ts'
import '../screens/Questions.css'
import './recipes.css'

type Go = (task: FoodTask | null) => void

const small = (names: string[]) => names.map((n) => shortName(n).toLowerCase())
const missingText = (missing: string[]) => (missing.length === 0 ? 'You have everything' : `Still need ${small(missing.slice(0, 3)).join(', ')}${missing.length > 3 ? ` and ${missing.length - 3} more` : ''}`)

function RecipeRows({ list, numbers, onOpen }: { list: Cooked[]; numbers: boolean; onOpen: (recipe: Recipe) => void }) {
  return (
    <ul className="rows">
      {list.map(({ recipe, dish, missing }) => {
        const { kcal } = servingOfDish(dish).nutrition
        return (
          <li key={recipe.name}>
            <button type="button" className="row" onClick={() => onOpen(recipe)}>
              <span>
                <b>{recipe.name}</b>
                <small className={missing.length ? undefined : 'have-all'}>{missingText(missing)}</small>
                <small>
                  {recipe.minutes} min{numbers && kcal !== null && `, ${show(kcal, 0)} kcal a serving`}
                </small>
              </span>
              <ChevronRight />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

const NOTHING_YET = 'Tick what you have at home, and Lin shows what you can cook with it.'

// The card on the Diet page
export function RecipeCard({ data, onTask }: { data: Data; onTask: (task: FoodTask) => void }) {
  const { foods } = useFoodBank()
  if (!accountsConnected) return null
  const found = foods && data.atHome.length ? whatToCook(RECIPES, foods, data.atHome) : []
  return (
    <section className="section" aria-labelledby="recipes-title">
      <div className="section-top">
        <h2 id="recipes-title">Recipes</h2>
        <button type="button" className="key dark small" onClick={() => onTask({ kind: 'at-home' })}>
          <HomeFood /> At home
        </button>
      </div>
      {found.length === 0 ? (
        <p className="empty">{data.atHome.length && foods ? 'Nothing fits what you have yet. Tick a few more things.' : NOTHING_YET}</p>
      ) : (
        <>
          <RecipeRows list={found.slice(0, 3)} numbers={usesCalories(data)} onOpen={(recipe) => onTask({ kind: 'recipe', recipe })} />
          <button type="button" className="key dark block" onClick={() => onTask({ kind: 'recipes' })}>
            {isAdult(data) ? 'More recipes and AI ideas' : 'More recipes'}
          </button>
        </>
      )}
    </section>
  )
}

// Made-up recipes stay until the app closes, so opening one and going back doesn't lose the others
let ideas: Recipe[] = []

export function RecipeList({ data, onTask }: { data: Data; onTask: Go }) {
  const { foods, problem } = useFoodBank()
  const [mine, setMine] = useState(ideas)
  const [asking, setAsking] = useState(false)
  const [wrong, setWrong] = useState<AskProblem | 'none' | null>(null)
  const stop = useRef<AbortController | null>(null)
  useEffect(() => () => stop.current?.abort(), [])
  if (!foods) return <p className="empty">{problem ?? 'Loading the Food Bank…'}</p>

  const numbers = usesCalories(data)
  const found = whatToCook(RECIPES, foods, data.atHome)
  const ready = found.filter((c) => !c.missing.length)
  const open = (recipe: Recipe) => onTask({ kind: 'recipe', recipe, back: true })
  const byName = new Map(foods.map((f) => [knownAs(f), f]))
  const fresh = mine.flatMap((r) => cook(r, byName, new Set(data.atHome)) ?? [])

  const ask = async () => {
    stop.current?.abort()
    const now = (stop.current = new AbortController())
    setAsking(true)
    setWrong(null)
    try {
      const sent = toSend(data.atHome)
      const got = toRecipes(await askAi({ kind: 'recipes', foods: sent }, now.signal), sent)
      if (now.signal.aborted) return
      if (got.length) setMine((ideas = got))
      else setWrong('none')
    } catch (e) {
      if (!now.signal.aborted) setWrong(problemOf(e))
    }
    setAsking(false)
  }

  return (
    <div className="recipes">
      <button type="button" className="key dark block" onClick={() => onTask({ kind: 'at-home' })}>
        <HomeFood /> At home: {data.atHome.length} {data.atHome.length === 1 ? 'thing' : 'things'}
      </button>
      {isAdult(data) && data.atHome.length > 0 && (
        <section aria-labelledby="ideas-ai">
          <h3 id="ideas-ai">Ideas from AI</h3>
          {fresh.length > 0 && <RecipeRows list={fresh} numbers={numbers} onOpen={open} />}
          <button type="button" className={fresh.length ? 'key dark block' : 'key block'} disabled={asking} onClick={ask}>
            {asking ? 'Making up recipes…' : fresh.length ? 'Think of others' : 'Think of new recipes'}
          </button>
          <p className="problem" role="alert">
            {wrong === 'none' ? 'Nothing good came back. Try again, or tick a few more things.' : wrong === 'not_food' ? 'Tick some food first.' : wrong && (ASK_PROBLEM[wrong] ?? ASK_PROBLEM.failed)}
          </p>
          <p className="note">{fresh.length ? 'Nobody has cooked these yet, so trust your own nose. The numbers come from the Food Bank, not from the AI.' : 'Only the names of the foods you ticked go to Google’s Gemini.'}</p>
        </section>
      )}
      {ready.length > 0 && (
        <section aria-labelledby="can-make">
          <h3 id="can-make">You can make these now</h3>
          <RecipeRows list={ready} numbers={numbers} onOpen={open} />
        </section>
      )}
      {found.length > ready.length && (
        <section aria-labelledby="almost">
          <h3 id="almost">{ready.length ? 'With a bit of shopping' : 'Closest to what you have'}</h3>
          <RecipeRows list={found.filter((c) => c.missing.length)} numbers={numbers} onOpen={open} />
        </section>
      )}
      {found.length === 0 && <p className="empty">{NOTHING_YET}</p>}
    </div>
  )
}

const KNOWN = new Set(KITCHEN.flatMap((g) => g.foods))

// Tick what is in the kitchen
export function AtHome({ data, onDone }: { data: Data; onDone: () => void }) {
  const { foods, problem } = useFoodBank()
  const [typed, setTyped] = useState('')
  const [others, setOthers] = useState(() => data.atHome.filter((n) => !KNOWN.has(n))) // they stay on screen when you untick them
  if (!foods) return <p className="empty">{problem ?? 'Loading the Food Bank…'}</p>

  const home = new Set(data.atHome)
  const full = home.size >= MOST_AT_HOME
  const flip = (name: string) => {
    if (!KNOWN.has(name) && !others.includes(name)) setOthers([...others, name])
    undoable(`${shortName(name)} ${home.has(name) ? 'unticked' : 'ticked'}`, () => setData((d) => ({ ...d, atHome: d.atHome.includes(name) ? d.atHome.filter((n) => n !== name) : [...d.atHome, name] })), { steps: `home ${name}` })
  }
  const exists = new Set(foods.map(knownAs))
  const words = typed.trim()
  const groups = words ? [{ name: 'Found in the Food Bank', foods: searchFoods(foods, words, 'raw').slice(0, 14).map(knownAs) }] : [...(others.length ? [{ name: 'Your own picks', foods: others }] : []), ...KITCHEN]
  const count = whatToCook(RECIPES, foods, data.atHome).length

  return (
    <div className="recipes">
      <p className="note">Water, salt and pepper always count as there.</p>
      <SearchField label="Search for something else" value={typed} onChange={setTyped} />
      {groups.map((g) => {
        const names = g.foods.filter((n) => exists.has(n) || home.has(n))
        return (
          <section key={g.name}>
            <h3>{g.name}</h3>
            {names.length === 0 ? (
              <p className="note">Nothing called “{words}” yet.</p>
            ) : (
              <div className="ask-chips">
                {names.map((name) => (
                  <button key={name} type="button" className="key dark small" aria-pressed={home.has(name)} disabled={full && !home.has(name)} onClick={() => flip(name)}>
                    {words || !KNOWN.has(name) ? name : shortName(name)}
                  </button>
                ))}
              </div>
            )}
          </section>
        )
      })}
      {full && <p className="note">That’s the most Lin can keep track of. Untick something to add another.</p>}
      <div className="recipes-done">
        <button type="button" className="key block" disabled={!home.size} onClick={onDone}>
          {count ? `See ${count} ${count === 1 ? 'recipe' : 'recipes'}` : 'Done'}
        </button>
        {home.size > 0 && (
          <button
            type="button"
            className="link danger"
            onClick={() => undoable('Unticked everything', () => setData((d) => ({ ...d, atHome: [] })))}
          >
            Untick everything
          </button>
        )}
      </div>
    </div>
  )
}

const MOST_SERVES = 12

// One recipe: what goes in, how to make it, and logging what you ate
export function RecipeView({ recipe, data, day, onTask }: { recipe: Recipe; data: Data; day: DateKey; onTask: Go }) {
  const { foods } = useFoodBank()
  const [serves, setServes] = useState(recipe.serves)
  const byName = new Map<string, BankFood>((foods ?? []).map((f) => [knownAs(f), f]))
  const cooked = cook(recipe, byName, new Set(data.atHome), serves)
  if (!cooked) return <p className="empty">This recipe uses a food that is no longer in the Food Bank.</p>
  const { today } = getState()
  const { dish, parts, missing } = cooked
  const saved = data.dishes.some((d) => d.name.toLowerCase() === recipe.name.toLowerCase())

  const save = () => {
    const next = asDish(cooked)
    putDish(next)
    showToast(`${recipe.name} saved to My dishes`, () => dropDish(next.id))
    onTask({ kind: 'dish', dish: next })
  }
  return (
    <div className="recipes">
      <p className="note">
        About {recipe.minutes} minutes. {missing.length ? `${missingText(missing)}.` : 'You have everything for it.'}
        {recipe.ai && ' An AI made this up, so check that it makes sense to you.'}
      </p>
      <Stepper label="Cook for" value={serves} min={1} max={MOST_SERVES} step={1} unit={serves === 1 ? 'serving' : 'servings'} onChange={setServes} />
      <section aria-labelledby="needs-title">
        <h3 id="needs-title">What goes in</h3>
        <ul className="dish-in recipe-in">
          {parts.map((p) => (
            <li key={p.id} className={missing.includes(p.name) ? 'missing' : undefined}>
              <span>
                {shortName(p.name)}
                {missing.includes(p.name) && <small>Not at home</small>}
              </span>
              <span>{inKitchen(byName.get(p.name), p.amount!, p.unit)}</span>
            </li>
          ))}
        </ul>
        <p className="note">Weights are without bones, peel and shells.</p>
      </section>
      <section aria-labelledby="steps-title">
        <h3 id="steps-title">How to make it</h3>
        <Steps steps={recipe.steps} />
      </section>
      <section aria-labelledby="ate-title">
        <h3 id="ate-title">Log it when you eat it</h3>
        <Portion
          food={asFood(dish)}
          about={`All of it makes ${serves} ${serves === 1 ? 'serving' : 'servings'}.`}
          atLeast={servingOfDish(dish).atLeast}
          action={`Add to ${day < today ? pastDay(day, today) : 'today'}`}
          onAdd={(servings) => {
            addFoods([fromDish(dish, servings)], day)
            onTask(null)
          }}
        >
          {saved ? (
            <p className="note">This one is already in My dishes.</p>
          ) : (
            data.dishes.length < MOST_DISHES && (
              <button type="button" className="key dark block" onClick={save}>
                Save to My dishes
              </button>
            )
          )}
        </Portion>
      </section>
    </div>
  )
}
