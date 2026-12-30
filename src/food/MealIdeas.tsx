import { useMemo, useState } from 'react'
import { gains, loses } from '../engine/aims.ts'
import { Refresh } from '../components/Icons.tsx'
import { weekday, type DateKey } from '../lib/dates.ts'
import { useFoodBank } from '../lib/foodBank.ts'
import { mealIdeas, mealsLeft, slotAt, type Idea, type Slot } from '../lib/meals.ts'
import { show } from '../lib/number.ts'
import { answersOf } from '../lib/progress.ts'
import { dayOf, type Data } from '../lib/store.ts'
import { goalOn, loggedAt, usesCalories } from '../lib/treats.ts'
import { useNow } from '../lib/useNow.ts'
import { addFoods, fromBank } from './log.ts'

const TITLE: Record<Slot, string> = { breakfast: 'Breakfast ideas', main: 'Meal ideas', snack: 'Snack ideas' }
const USUAL: Record<Slot, { kcal: number; protein: number }> = { breakfast: { kcal: 400, protein: 20 }, main: { kcal: 550, protein: 30 }, snack: { kcal: 220, protein: 12 } }
const LEAST = 150 // kcal. Under this there is no room for a meal

export function MealIdeas({ data, today }: { data: Data; today: DateKey }) {
  const { foods } = useFoodBank()
  const [turn, setTurn] = useState(0)
  const day = dayOf(data, today)
  const numbers = usesCalories(data)
  const left = goalOn(data, today) - day.kcal
  const now = useNow()
  const hour = now.getHours() + now.getMinutes() / 60
  const slot = slotAt(hour)
  const last = Math.max(0, ...day.foods.map(loggedAt))
  const justAte = now.getTime() - last < 3_600_000
  const meals = mealsLeft(hour, data.meals, justAte)
  const aim = numbers ? answersOf(data)?.aim : undefined

  const ideas = useMemo(() => {
    if (!foods) return []
    const usual = USUAL[slot]
    // A skipped or unlogged meal doesn't turn the next one into a feast
    const most = slot === 'snack' ? 300 : Math.min(aim && gains(aim) ? 1000 : 900, 1.15 * (data.targets.kcal / data.meals))
    const kcal = numbers ? Math.min(most, Math.max(LEAST, left / meals)) : usual.kcal
    // An even share of the protein that is left, inside the range one meal can use (section 9.3)
    const protein = numbers ? Math.min(slot === 'snack' ? 25 : 45, Math.max(slot === 'snack' ? 10 : 20, (data.targets.protein - day.protein) / meals)) : usual.protein
    return mealIdeas(foods, { slot, kcal, protein, likes: answersOf(data)?.foods ?? [], turn: turn + weekday(today), aim })
  }, [foods, slot, numbers, left, meals, data, day.protein, turn, today, aim])
  if (ideas.length === 0) return null

  const full = numbers && left < LEAST
  return (
    <section className="section" aria-labelledby="ideas-title">
      <div className="section-top">
        <h2 id="ideas-title">{TITLE[slot]}</h2>
        {!full && (
          <button type="button" className="key dark small" onClick={() => setTurn(turn + 1)}>
            <Refresh /> Others
          </button>
        )}
      </div>
      {full ? (
        <p className="empty">You’re about at today’s calories. Still hungry? Eat something filling, like vegetables, fruit, soup or lean meat.</p>
      ) : (
        <>
          <ul className="rows">
            {ideas.map((idea) => (
              <Row key={idea.name} idea={idea} numbers={numbers} />
            ))}
          </ul>
          <p className="note">{numbers ? `Sized to the calories and protein you have left today${aim && loses(aim) ? ', with extra vegetables so you stay full' : aim && gains(aim) ? ', with more calories in less food' : ''}. ` : ''}Lin doesn’t know your allergies, so check the foods first.</p>
        </>
      )}
    </section>
  )
}

function Row({ idea: { name, parts, nutrition }, numbers }: { idea: Idea; numbers: boolean }) {
  const each = parts.map(({ food, servings }) => `${show((food.amount ?? 0) * servings, 0)} ${food.unit}`).join(', ')
  return (
    <li>
      <div className="row">
        <span>
          <b>{name}</b>
          <small>{each}</small>
          {numbers && (
            <small>
              {show(nutrition.kcal ?? 0, 0)} kcal, {show(nutrition.protein ?? 0, 0)} g protein
            </small>
          )}
        </span>
        <button type="button" className="key dark small" aria-label={`Add ${name}`} onClick={() => addFoods(parts.map(({ food, servings }) => fromBank(food, servings)))}>
          Add
        </button>
      </div>
    </li>
  )
}
