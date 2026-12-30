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
import { setFoods, type Data, type Food, type SavedMeal } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { AddFromBank, BankForm, RemoveFromBank } from './BankForms.tsx'
import { BankSearch } from './BankSearch.tsx'
import { Barcode } from './Barcode.tsx'
import { FoodFields } from './FoodFields.tsx'
import { addFoods, isEmpty, ready } from './log.ts'
import { MealForm, MealRows } from './SavedMeals.tsx'
import { macros, problemOf } from './words.ts'
import './food.css'

export type FoodTask =
  | { kind: 'new' }
  | { kind: 'edit'; food: Food }
  | { kind: 'photo'; mode: PhotoMode; file: File }
  | { kind: 'barcode' }
  | { kind: 'meal'; meal: SavedMeal | null } // change a saved meal, or make one from what was eaten
  | { kind: 'bank'; food: BankFood } // add it to the day
  | { kind: 'bank-save'; food: Partial<FoodDraft>; log: boolean } // add it to the Food Bank, or edit it there
  | { kind: 'bank-remove'; food: BankFood }
// `day` is where the food goes, and `about` names it when it isn't today
type Props = { task: FoodTask | null; onTask: (task: FoodTask | null) => void; data: Data; day: DateKey; about?: string }

function titleOf(task: FoodTask | null): string {
  if (task?.kind === 'edit') return 'Edit food'
  if (task?.kind === 'photo') return task.mode === 'food' ? 'Food photo' : 'Nutrition label'
  if (task?.kind === 'barcode') return 'Barcode'
  if (task?.kind === 'meal') return task.meal ? 'Edit meal' : 'Save as a meal'
  if (task?.kind === 'bank') return task.food.name
  if (task?.kind === 'bank-save') return task.food.id ? 'Edit for everyone' : 'New shared food'
  if (task?.kind === 'bank-remove') return 'Remove this food?'
  return 'Add food'
}

export function FoodSheet({ task, onTask, data, day, about }: Props) {
  const close = () => onTask(null)
  return (
    <Sheet open={task !== null} title={titleOf(task)} about={about} onClose={close}>
      {task?.kind === 'photo' ? (
        <Photo key={`${task.mode}${task.file.name}${task.file.lastModified}`} mode={task.mode} file={task.file} day={day} onTask={onTask} />
      ) : task?.kind === 'edit' ? (
        <Edit food={task.food} day={day} onDone={close} />
      ) : task?.kind === 'barcode' ? (
        <Scanned day={day} onTask={onTask} />
      ) : task?.kind === 'meal' ? (
        <MealForm key={task.meal?.id ?? 'new'} meal={task.meal} data={data} day={day} onDone={close} />
      ) : task?.kind === 'bank' ? (
        <AddFromBank food={task.food} day={day} onDone={close} />
      ) : task?.kind === 'bank-save' ? (
        <BankForm start={task.food} log={task.log} day={day} onDone={close} />
      ) : task?.kind === 'bank-remove' ? (
        <RemoveFromBank food={task.food} onDone={close} />
      ) : (
        <New data={data} day={day} onTask={onTask} />
      )}
    </Sheet>
  )
}

function New({ data, day, onTask }: Pick<Props, 'data' | 'day' | 'onTask'>) {
  const [food, setFood] = useState<Food>(() => ({ id: newId(), name: '', amount: null, unit: 'g', nutrition: NOTHING, source: 'typed' }))
  const [problem, setProblem] = useState('')
  const [searching, setSearching] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (isEmpty(food)) return setProblem('Enter the calories, or at least one other number.')
    if (problemOf(food) === 'impossible') return
    addFoods([food], day)
    onTask(null)
  }
  return (
    <>
      {accountsConnected && <BankSearch onTyping={setSearching} onPick={(f) => onTask({ kind: 'bank', food: f })} onNew={(name) => onTask({ kind: 'bank-save', food: { name }, log: true })} />}
      <div hidden={searching}>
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

function Photo({ mode, file, day, onTask }: { mode: PhotoMode; file: File } & Pick<Props, 'day' | 'onTask'>) {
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
            <button type="button" className="key dark block" onClick={() => onTask({ kind: 'new' })}>
              {NEEDS_ANOTHER.includes(step.problem) ? 'Use another photo or type it in' : 'Type it in'}
            </button>
          </div>
        </>
      )}
      {step.at === 'review' && <Review mode={mode} reading={step.reading} example={step.example} day={day} onDone={() => onTask(null)} />}
    </>
  )
}

// A barcode, and then the same check as a label photo
function Scanned({ day, onTask }: Pick<Props, 'day' | 'onTask'>) {
  const [found, setFound] = useState<{ reading: Reading; about: string } | null>(null)
  if (!found) return <Barcode onTask={onTask} onFound={(reading, about) => setFound({ reading, about })} />
  return (
    <>
      <Review mode="label" reading={found.reading} example={false} day={day} onDone={() => onTask(null)} about={found.about === 'missing' ? 'Nobody listed how big one serving is, so these numbers are for 100 g or ml. Change the amount to what you eat.' : 'Anyone can edit this data, so compare it with the package before you save.'} />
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

function Review({ mode, reading, example, day, onDone, about }: { mode: PhotoMode; reading: Reading; example: boolean; day: DateKey; onDone: () => void; about?: string }) {
  const [foods, setAll] = useState(reading.foods)
  const [open, setOpen] = useState<string | null>(foods.length === 1 ? foods[0].id : null)
  const kcal = total(foods.map((f) => checkFood(f.nutrition, f.amount).nutrition)).kcal
  const wrong = foods.find((f) => problemOf(f) === 'impossible')
  const single = reading.foods.length === 1

  const save = () => {
    if (wrong) return setOpen(wrong.id)
    addFoods(foods, day)
    onDone()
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
                    <FoodFields food={food} onChange={(next) => setAll((all) => all.map((f) => (f.id === next.id ? next : f)))} portions={mode === 'label'} servings={reading.servings} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {foods.length > 0 ? (
        <button type="button" className="key block" onClick={save}>
          {single ? 'Add food' : `Add ${foods.length} ${foods.length === 1 ? 'food' : 'foods'}`}
          {kcal !== null && `, ${show(kcal, 0)} kcal`}
        </button>
      ) : (
        <button type="button" className="key dark block" onClick={onDone}>
          Nothing to add, close
        </button>
      )}
    </>
  )
}
