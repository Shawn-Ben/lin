import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ChevronDown, Close } from '../components/Icons.tsx'
import { PhotoTiles } from '../components/PhotoTiles.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { checkFood, NOTHING, total } from '../engine/food.ts'
import { accountsConnected } from '../lib/auth.ts'
import { newId } from '../lib/id.ts'
import type { DateKey } from '../lib/dates.ts'
import type { BankFood, FoodDraft } from '../lib/foodBank.ts'
import { settle } from '../lib/motion.ts'
import { show } from '../lib/number.ts'
import { exampleReading, ReadError, readPhoto, type PhotoMode, type PhotoProblem, type Reading } from '../lib/readFood.ts'
import { setFoods, type Data, type Dish, type Food, type SavedMeal } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { CopyFood, RecentFoods } from './Again.tsx'
import { AddFromBank, BankForm, RemoveFromBank } from './BankForms.tsx'
import { BankSearch } from './BankSearch.tsx'
import { Barcode } from './Barcode.tsx'
import { DishAmount, DishForm, DishPart, DishRows, LogDish } from './Dishes.tsx'
import { isEditing, newDish, putPart, useUnfinished } from './dishes.ts'
import { FoodFields } from './FoodFields.tsx'
import { addFoods, isEmpty, ready } from './log.ts'
import { AtHome, RecipeList, RecipeView } from './Recipes.tsx'
import { canCopy } from './recent.ts'
import type { Recipe } from './recipes.ts'
import { MealForm, MealRows } from './SavedMeals.tsx'
import { macros, problemOf } from './words.ts'
import './food.css'

export type FoodTask =
  | { kind: 'new' }
  | { kind: 'edit'; food: Food }
  | { kind: 'copy' } // the food of the day before
  | { kind: 'photo'; mode: PhotoMode; file: File; dish?: boolean } // with `dish`, it goes into the dish that is open
  | { kind: 'barcode'; dish?: boolean }
  | { kind: 'meal'; meal: SavedMeal | null } // change a saved meal, or make one from what was eaten
  | { kind: 'dish'; dish: Dish } // add it to the day
  | { kind: 'dish-form' } // the dish that openDish() opened
  | { kind: 'dish-amount'; food: BankFood }
  | { kind: 'dish-part'; part: Food | null; name?: string }
  | { kind: 'recipes' } // what you can cook
  | { kind: 'recipe'; recipe: Recipe; back?: boolean } // `back`: it was opened from that list
  | { kind: 'at-home' }
  | { kind: 'bank'; food: BankFood } // add it to the day
  | { kind: 'bank-save'; food: Partial<FoodDraft>; log: boolean; dish?: boolean } // add it to the Food Bank, or edit it there
  | { kind: 'bank-remove'; food: BankFood }
// `day` is where the food goes, and `about` names it when it isn't today
type Props = { task: FoodTask | null; onTask: (task: FoodTask | null) => void; data: Data; day: DateKey; about?: string }

function titleOf(task: FoodTask | null): string {
  if (task?.kind === 'edit') return 'Edit food'
  if (task?.kind === 'copy') return 'Copy food'
  if (task?.kind === 'photo') return task.mode === 'food' ? 'Food photo' : 'Nutrition label'
  if (task?.kind === 'barcode') return 'Barcode'
  if (task?.kind === 'meal') return task.meal ? 'Edit meal' : 'Save as a meal'
  if (task?.kind === 'dish') return task.dish.name
  if (task?.kind === 'dish-form') return isEditing() ? 'Edit dish' : 'New dish'
  if (task?.kind === 'dish-part') return task.part ? task.part.name : 'Type in an ingredient'
  if (task?.kind === 'recipes') return 'Recipes'
  if (task?.kind === 'recipe') return task.recipe.name
  if (task?.kind === 'at-home') return 'What’s at home?'
  if (task?.kind === 'bank' || task?.kind === 'dish-amount') return task.food.name
  if (task?.kind === 'bank-save') return task.food.id ? 'Edit for everyone' : task.dish ? 'Share this dish' : 'New shared food'
  if (task?.kind === 'bank-remove') return 'Remove this food?'
  return 'Add food'
}

export function FoodSheet({ task, onTask, data, day, about }: Props) {
  const close = () => onTask(null)
  const toDish = () => onTask({ kind: 'dish-form' })
  const inDish = task?.kind === 'dish-amount' || task?.kind === 'dish-part' || ((task?.kind === 'barcode' || task?.kind === 'photo') && !!task.dish)
  const back = inDish ? toDish : task?.kind === 'recipe' && task.back ? () => onTask({ kind: 'recipes' }) : undefined
  return (
    <Sheet open={task !== null} title={titleOf(task)} about={inDish || task?.kind === 'dish-form' ? undefined : about} step={task?.kind} onBack={back} onClose={close}>
      {task?.kind === 'photo' ? (
        <Photo key={`${task.mode}${task.file.name}${task.file.lastModified}`} mode={task.mode} file={task.file} dish={task.dish} day={day} onTask={onTask} />
      ) : task?.kind === 'edit' ? (
        <Edit food={task.food} day={day} onDone={close} />
      ) : task?.kind === 'copy' ? (
        <CopyFood key={day} data={data} day={day} onDone={close} />
      ) : task?.kind === 'barcode' ? (
        <Scanned dish={task.dish} day={day} onTask={onTask} />
      ) : task?.kind === 'meal' ? (
        <MealForm key={task.meal?.id ?? 'new'} meal={task.meal} data={data} day={day} onDone={close} />
      ) : task?.kind === 'dish' ? (
        <LogDish key={task.dish.id} dish={task.dish} day={day} onTask={onTask} />
      ) : task?.kind === 'dish-form' ? (
        <DishForm data={data} onTask={onTask} />
      ) : task?.kind === 'dish-amount' ? (
        <DishAmount food={task.food} onDone={toDish} />
      ) : task?.kind === 'dish-part' ? (
        <DishPart part={task.part} name={task.name} onDone={toDish} />
      ) : task?.kind === 'recipes' ? (
        <RecipeList data={data} onTask={onTask} />
      ) : task?.kind === 'recipe' ? (
        <RecipeView recipe={task.recipe} data={data} day={day} onTask={onTask} />
      ) : task?.kind === 'at-home' ? (
        <AtHome data={data} onDone={() => onTask({ kind: 'recipes' })} />
      ) : task?.kind === 'bank' ? (
        <AddFromBank food={task.food} day={day} onDone={close} />
      ) : task?.kind === 'bank-save' ? (
        <BankForm start={task.food} log={task.log} dish={task.dish} day={day} onDone={close} />
      ) : task?.kind === 'bank-remove' ? (
        <RemoveFromBank food={task.food} onDone={close} />
      ) : (
        <New data={data} day={day} about={about} onTask={onTask} />
      )}
    </Sheet>
  )
}

function New({ data, day, about, onTask }: Pick<Props, 'data' | 'day' | 'about' | 'onTask'>) {
  const [food, setFood] = useState<Food>(() => ({ id: newId(), name: '', amount: null, unit: 'g', nutrition: NOTHING, source: 'typed' }))
  const [problem, setProblem] = useState('')
  const [searching, setSearching] = useState(false)
  const unfinished = useUnfinished()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (isEmpty(food)) return setProblem('Enter the calories, or at least one other number.')
    if (problemOf(food) === 'impossible') return
    addFoods([food], day)
    onTask(null)
  }
  return (
    <>
      {accountsConnected && <BankSearch onTyping={setSearching} dishes={data.dishes} onPick={(f) => onTask({ kind: 'bank', food: f })} onDish={(dish) => onTask({ kind: 'dish', dish })} onMake={(name) => onTask(newDish(name))} onNew={(name) => onTask({ kind: 'bank-save', food: { name }, log: true })} />}
      <div hidden={searching}>
        <RecentFoods data={data} day={day} onAdded={() => onTask(null)} />
        {canCopy(data, day) && (
          <button type="button" className="link copy-food" onClick={() => onTask({ kind: 'copy' })}>
            {about ? 'Copy food from the day before' : 'Copy yesterday’s food'}
          </button>
        )}
        {(data.dishes.length > 0 || unfinished) && (
          <div className="new-meals">
            <h3>My dishes</h3>
            <DishRows dishes={data.dishes} day={day} onOpen={(dish) => onTask({ kind: 'dish', dish })} onAdded={() => onTask(null)} />
            <button type="button" className="link" onClick={() => onTask(newDish())}>
              {unfinished ? `Continue ${unfinished.name.trim() || 'your new dish'}` : 'New dish'}
            </button>
          </div>
        )}
        {data.saved.length > 0 && (
          <div className="new-meals">
            <h3>Saved meals</h3>
            <MealRows meals={data.saved} day={day} onOpen={(meal) => onTask({ kind: 'meal', meal })} onAdded={() => onTask(null)} />
          </div>
        )}
        <PhotoTiles onPhoto={(mode, file) => onTask({ kind: 'photo', mode, file })} onBarcode={() => onTask({ kind: 'barcode' })} />
      </div>
      <form className="food-form" onSubmit={submit} noValidate hidden={searching}>
        <h3>Or type it in just for you</h3>
        <FoodFields
          food={food}
          onChange={(f) => {
            setFood(f)
            setProblem('')
          }}
        />
        <p className="problem" role="alert">
          {problem}
        </p>
        <button type="submit" className="key block">
          Add food
        </button>
      </form>
    </>
  )
}

function Edit({ food: before, day, onDone }: { food: Food; day: DateKey; onDone: () => void }) {
  const [food, setFood] = useState(before)
  const [problem, setProblem] = useState('')
  const put = (next: Food) => setFoods((all) => all.map((f) => (f.id === next.id ? next : f)), day)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (isEmpty(food)) return setProblem('Enter at least one number, or delete this food.')
    if (problemOf(food) === 'impossible') return
    put(ready(food))
    showToast('Changes saved', () => put(before))
    onDone()
  }
  const remove = () => {
    let at = 0
    setFoods((all) => {
      at = all.findIndex((f) => f.id === before.id)
      return all.filter((f) => f.id !== before.id)
    }, day)
    showToast(`Deleted ${before.name}`, () => setFoods((all) => all.toSpliced(at, 0, before), day))
    onDone()
  }
  return (
    <form className="food-form" onSubmit={submit} noValidate>
      <FoodFields
        food={food}
        onChange={(f) => {
          setFood(f)
          setProblem('')
        }}
      />
      <p className="problem" role="alert">
        {problem}
      </p>
      <div className="food-actions">
        <button type="submit" className="key block">
          Save changes
        </button>
        <button type="button" className="link danger" onClick={remove}>
          Delete this food
        </button>
      </div>
    </form>
  )
}

const PROBLEM: Record<PhotoProblem, { title: string; about: string; retry: boolean }> = {
  not_connected: { title: 'Photo reading isn’t connected yet', about: 'It needs its own free Google key first. Until then, you can type food in.', retry: false },
  log_in: { title: 'Log in to read photos', about: 'Your login has ended. Log out, log in again, then retake the photo.', retry: false },
  offline: { title: 'No connection', about: 'Reading a photo needs the internet. Check your connection and try again.', retry: true },
  busy: { title: 'The photo reader is busy', about: 'Wait a minute, then try again. Your photo is still here.', retry: true },
  daily_limit: { title: 'Today’s free photos are used up', about: 'The free limit resets each day. You can still type food in.', retry: false },
  not_allowed: { title: 'This photo can’t be used', about: 'It may show something sexual or unsafe. If it really is food, take another photo or type it in.', retry: false },
  not_food: { title: 'That doesn’t look like food', about: 'Use a photo of a meal, a drink or a nutrition label.', retry: false },
  nothing_found: { title: 'Nothing readable in this photo', about: 'Try again in brighter light, closer, with the whole plate or label in the frame.', retry: false },
  cant_open: { title: 'This photo can’t be opened here', about: 'Save it as a JPEG or PNG, or take a new one.', retry: false },
  failed: { title: 'The photo couldn’t be read', about: 'Try again. If it keeps failing, type the food in.', retry: true },
}

const NEEDS_ANOTHER: PhotoProblem[] = ['not_allowed', 'not_food', 'nothing_found', 'cant_open']

type Step = { at: 'reading' } | { at: 'problem'; problem: PhotoProblem } | { at: 'review'; reading: Reading; example: boolean }

function Photo({ mode, file, dish, day, onTask }: { mode: PhotoMode; file: File; dish?: boolean } & Pick<Props, 'day' | 'onTask'>) {
  const [step, setStep] = useState<Step>({ at: 'reading' })
  const [attempt, setAttempt] = useState(0)
  const showPhoto = useCallback(
    (img: HTMLImageElement) => {
      const url = URL.createObjectURL(file)
      img.src = url
      return () => URL.revokeObjectURL(url)
    },
    [file],
  )

  // Closing the sheet stops the reading
  useEffect(() => {
    const stop = new AbortController()
    readPhoto(mode, file, stop.signal).then(
      (reading) => stop.signal.aborted || setStep({ at: 'review', reading, example: false }),
      (e) => stop.signal.aborted || setStep({ at: 'problem', problem: e instanceof ReadError ? e.problem : 'failed' }),
    )
    return () => stop.abort()
  }, [mode, file, attempt])

  const problem = step.at === 'problem' ? PROBLEM[step.problem] : null
  return (
    <>
      <motion.div className="photo-view" animate={{ height: step.at === 'review' ? 120 : 240 }} initial={false} transition={settle}>
        <img ref={showPhoto} alt="Your photo" />
        {step.at === 'reading' && <i className="photo-scan" aria-hidden="true" />}
      </motion.div>
      {step.at === 'reading' && (
        <div role="status">
          <h3>{mode === 'food' ? 'Working out what’s on the plate' : 'Reading the label'}</h3>
          <p className="note">This usually takes a few seconds.</p>
        </div>
      )}
      {problem && step.at === 'problem' && (
        <>
          <div role="alert">
            <h3>{problem.title}</h3>
            <p className="note">{problem.about}</p>
          </div>
          <div className="food-actions">
            {problem.retry && (
              <button
                type="button"
                className="key block"
                onClick={() => {
                  setStep({ at: 'reading' })
                  setAttempt(attempt + 1)
                }}
              >
                Try again
              </button>
            )}
            {!accountsConnected && (
              <button type="button" className="key block" onClick={() => setStep({ at: 'review', reading: exampleReading(mode), example: true })}>
                Show an example result
              </button>
            )}
            <button type="button" className="key dark block" onClick={() => onTask(dish ? { kind: 'dish-part', part: null } : { kind: 'new' })}>
              {NEEDS_ANOTHER.includes(step.problem) && !dish ? 'Use another photo or type it in' : 'Type it in'}
            </button>
          </div>
        </>
      )}
      {step.at === 'review' && <Review mode={mode} reading={step.reading} example={step.example} dish={dish} day={day} onTask={onTask} />}
    </>
  )
}

// A barcode, and then the same check as a label photo
function Scanned({ dish, day, onTask }: { dish?: boolean } & Pick<Props, 'day' | 'onTask'>) {
  const [found, setFound] = useState<{ reading: Reading; about: string } | null>(null)
  if (!found) return <Barcode dish={dish} onTask={onTask} onFound={(reading, about) => setFound({ reading, about })} />
  return (
    <>
      <Review mode="label" reading={found.reading} example={false} dish={dish} day={day} onTask={onTask} about={found.about === 'missing' ? 'Nobody listed how big one serving is, so these numbers are for 100 g or ml. Change the amount to what you eat.' : 'Anyone can edit this data, so compare it with the package before you save.'} />
      <p className="note">
        From{' '}
        <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">
          Open Food Facts
        </a>
        , a free food database made by volunteers (ODbL).
      </p>
    </>
  )
}

function Review({ mode, reading, example, dish = false, day, onTask, about }: { mode: PhotoMode; reading: Reading; example: boolean; dish?: boolean; about?: string } & Pick<Props, 'day' | 'onTask'>) {
  const [foods, setAll] = useState(reading.foods)
  const [open, setOpen] = useState<string | null>(foods.length === 1 ? foods[0].id : null)
  const kcal = total(foods.map((f) => checkFood(f.nutrition, f.amount).nutrition)).kcal
  const wrong = foods.find((f) => problemOf(f) === 'impossible')
  const single = reading.foods.length === 1

  const save = () => {
    if (wrong) return setOpen(wrong.id)
    if (dish) foods.forEach(putPart)
    else addFoods(foods, day)
    onTask(dish ? { kind: 'dish-form' } : null)
  }
  return (
    <>
      <p className="note">
        {example && <strong>This is a made-up example, not your photo. </strong>}
        {about ? about : mode === 'food' ? 'These are estimates. The amount is the hardest thing to see in a photo, so fix the grams if you know them.' : 'Check these against the label before you save.'}
      </p>
      <ul className="review">
        <AnimatePresence initial={false}>
          {foods.map((food) => (
            <motion.li key={food.id} layout="position" exit={{ opacity: 0, x: 40 }} transition={settle}>
              {!single && (
                <div className="review-top">
                  <button type="button" className="review-open" aria-expanded={open === food.id} onClick={() => setOpen(open === food.id ? null : food.id)}>
                    <b>{food.name || 'Food'}</b>
                    <small>
                      {[food.amount && `${show(food.amount, 0)} ${food.unit}`, food.nutrition.kcal !== null && `${show(food.nutrition.kcal, 0)} kcal`].filter(Boolean).join(', ')}
                      <br />
                      {macros(food.nutrition)}
                    </small>
                    <ChevronDown />
                  </button>
                  <button type="button" className="round" aria-label={`Leave out ${food.name}`} onClick={() => setAll((all) => all.filter((f) => f.id !== food.id))}>
                    <Close />
                  </button>
                </div>
              )}
              <AnimatePresence initial={false}>
                {open === food.id && (
                  <motion.div className="review-fields" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={settle}>
                    <FoodFields food={food} onChange={(next) => setAll((all) => all.map((f) => (f.id === next.id ? next : f)))} portions={mode === 'label'} used={dish} servings={reading.servings} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {foods.length > 0 ? (
        <button type="button" className="key block" onClick={save}>
          {dish ? 'Put it in' : single ? 'Add food' : `Add ${foods.length} ${foods.length === 1 ? 'food' : 'foods'}`}
          {kcal !== null && `, ${show(kcal, 0)} kcal`}
        </button>
      ) : (
        <button type="button" className="key dark block" onClick={() => onTask(dish ? { kind: 'dish-form' } : null)}>
          Nothing to add, close
        </button>
      )}
    </>
  )
}
