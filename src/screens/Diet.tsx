import { BankIcon, ChevronRight, Plus } from '../components/Icons.tsx'
import { PhotoTiles } from '../components/PhotoTiles.tsx'
import { canCopy } from '../food/recent.ts'
import { EatingCheck } from '../food/EatingCheck.tsx'
import { FoodList } from '../food/FoodList.tsx'
import { MyDishes } from '../food/Dishes.tsx'
import type { FoodTask } from '../food/FoodSheet.tsx'
import { MealRows, MOST_MEALS } from '../food/SavedMeals.tsx'
import { RecipeCard } from '../food/Recipes.tsx'
import { MealIdeas } from '../food/MealIdeas.tsx'
import { SupplementDoor } from '../food/Supplements.tsx'
import { TreatMeal } from '../food/TreatMeal.tsx'
import { accountsConnected } from '../lib/auth.ts'
import { addDays, type DateKey } from '../lib/dates.ts'
import { useFoodBank } from '../lib/foodBank.ts'
import { goTo, openDay } from '../lib/page.ts'
import { usesWeight } from '../lib/progress.ts'
import { dayOf, type Data, type WidgetId } from '../lib/store.ts'
import { usesCalories } from '../lib/treats.ts'
import { cardPiece, otherCards, type Piece } from '../widgets/piece.tsx'
import { Pieces } from '../widgets/Pieces.tsx'
import { list } from '../widgets/places.ts'
import './pages.css'
import '../food/bank.css'

type Props = { data: Data; today: DateKey; editing: boolean; onEdit: (on: boolean) => void; onLog: (id: WidgetId) => void; onFood: (task: FoodTask) => void }

export function Diet({ data, today, editing, onEdit, onLog, onFood }: Props) {
  const day = dayOf(data, today)
  const { foods } = useFoodBank()
  const cards = { data, today, onLog }

  const photo = (
    <section className="section" aria-label="Read food from a photo">
      <PhotoTiles onPhoto={(mode, file) => onFood({ kind: 'photo', mode, file })} onBarcode={() => onFood({ kind: 'barcode' })} onOnline={() => onFood({ kind: 'online' })} />
    </section>
  )
  const bank = (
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
  )
  const saved = (
    <section className="section" aria-labelledby="saved-title">
      <h2 id="saved-title">Saved meals</h2>
      <MealRows meals={data.saved} day={today} onOpen={(meal) => onFood({ kind: 'meal', meal })} />
    </section>
  )
  const eaten = (
    <section className="section" aria-labelledby="eaten-title">
      <div className="section-top">
        <h2 id="eaten-title">Eaten today</h2>
        <button type="button" className="key small" onClick={() => onFood({ kind: 'new' })}>
          <Plus /> Add food
        </button>
      </div>
      <FoodList day={day} on={today} onTask={onFood} />
      {day.foods.length > 0 && data.saved.length < MOST_MEALS && (
        <button type="button" className="key dark block" onClick={() => onFood({ kind: 'meal', meal: null })}>
          Save as a meal
        </button>
      )}
      <div className="section-links">
        {canCopy(data, today) && (
          <button type="button" className="link" onClick={() => onFood({ kind: 'copy' })}>
            Copy yesterday’s food
          </button>
        )}
        <button type="button" className="link" onClick={() => openDay(addDays(today, -1))}>
          Forgot something yesterday?
        </button>
      </div>
    </section>
  )
  const pieces: Piece[] = [
    cardPiece('calories', cards, 'wide'),
    cardPiece('nutrition', cards, 'wide'),
    { ...list('eaten'), body: eaten },
    { ...list('photo'), body: photo },
    { ...list('bank'), body: bank },
    { ...list('dishes'), body: <MyDishes data={data} day={today} onTask={onFood} /> },
    { ...list('saved'), body: data.saved.length ? saved : null },
    { ...list('ideas'), body: <MealIdeas data={data} today={today} /> },
    ...(accountsConnected ? [{ ...list('recipes'), body: <RecipeCard data={data} onTask={onFood} /> }] : []),
    ...(usesCalories(data) ? [{ ...list('treat'), body: <TreatMeal data={data} today={today} /> }] : []),
    { ...list('supplements'), body: <SupplementDoor data={data} today={today} /> },
    cardPiece('water', cards, 'wide'),
    cardPiece('protein', cards, 'wide'),
  ]
  return (
    <>
      {!editing && <EatingCheck data={data} today={today} />}
      <Pieces page="diet" pieces={[...pieces, ...otherCards(pieces, cards, usesWeight(data) ? [] : ['weight'])]} data={data} editing={editing} onEdit={onEdit} />
    </>
  )
}
