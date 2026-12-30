import { BankIcon, ChevronRight, Plus } from '../components/Icons.tsx'
import { PhotoTiles } from '../components/PhotoTiles.tsx'
import { EatingCheck } from '../food/EatingCheck.tsx'
import { FoodList } from '../food/FoodList.tsx'
import type { FoodTask } from '../food/FoodSheet.tsx'
import { MealRows, MOST_MEALS } from '../food/SavedMeals.tsx'
import { MealIdeas } from '../food/MealIdeas.tsx'
import { SupplementDoor } from '../food/Supplements.tsx'
import { TreatMeal } from '../food/TreatMeal.tsx'
import { addDays, type DateKey } from '../lib/dates.ts'
import { useFoodBank } from '../lib/foodBank.ts'
import { goTo, openDay } from '../lib/page.ts'
import { dayOf, type Data, type WidgetId } from '../lib/store.ts'
import { Card } from '../widgets/cards.tsx'
import './pages.css'
import '../food/bank.css'

type Props = { data: Data; today: DateKey; onLog: (id: WidgetId) => void; onFood: (task: FoodTask) => void }

export function Diet({ data, today, onLog, onFood }: Props) {
  const day = dayOf(data, today)
  const { foods } = useFoodBank()
  const cards = { data, today, editing: false, onOpen: onLog, onLog }
  return (
    <>
      <div className="page-cards">
        <Card id="calories" size="wide" {...cards} />
        <Card id="nutrition" size="wide" {...cards} />
      </div>
      <section className="section" aria-label="Read food from a photo">
        <PhotoTiles onPhoto={(mode, file) => onFood({ kind: 'photo', mode, file })} onBarcode={() => onFood({ kind: 'barcode' })} />
      </section>
      <div className="section bank-door">
        <button type="button" className="key dark block bank-open" onClick={() => goTo('food-bank')}>
          <BankIcon />
          <span>
            Food Bank
            <small>{foods ? `${foods.length} foods shared by everyone` : 'Foods shared by everyone'}</small>
          </span>
          <ChevronRight />
        </button>
      </div>
      {data.saved.length > 0 && (
        <section className="section" aria-labelledby="saved-title">
          <h2 id="saved-title">Saved meals</h2>
          <MealRows meals={data.saved} day={today} onOpen={(meal) => onFood({ kind: 'meal', meal })} />
        </section>
      )}
      <section className="section" aria-labelledby="eaten-title">
        <div className="section-top">
          <h2 id="eaten-title">Eaten today</h2>
          <button type="button" className="key dark small" onClick={() => onFood({ kind: 'new' })}>
            <Plus /> Type it in
          </button>
        </div>
        <FoodList day={day} onOpen={(food) => onFood({ kind: 'edit', food })} />
        {day.foods.length > 0 && data.saved.length < MOST_MEALS && (
          <button type="button" className="key dark block" onClick={() => onFood({ kind: 'meal', meal: null })}>
            Save as a meal
          </button>
        )}
        <button type="button" className="link forgot" onClick={() => openDay(addDays(today, -1))}>
          Forgot something yesterday?
        </button>
      </section>
      <EatingCheck data={data} today={today} />
      <MealIdeas data={data} today={today} />
      <TreatMeal data={data} today={today} />
      <SupplementDoor data={data} today={today} />
      <div className="page-cards">
        <Card id="water" size="wide" {...cards} />
        <Card id="protein" size="wide" {...cards} />
      </div>
    </>
  )
}
