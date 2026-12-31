import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { DotsButton, DotsMenu, type DotsItem, type DotsOpen } from '../components/DotsMenu.tsx'
import { BankIcon, Pencil, Trash } from '../components/Icons.tsx'
import { NUTRIENT, total } from '../engine/food.ts'
import { accountsConnected } from '../lib/auth.ts'
import type { DateKey } from '../lib/dates.ts'
import { settle } from '../lib/motion.ts'
import { show } from '../lib/number.ts'
import { isAdult } from '../lib/progress.ts'
import { logOn, useStore, type Day, type Food } from '../lib/store.ts'
import { undoable } from '../lib/undo.ts'
import type { FoodTask } from './FoodSheet.tsx'
import { removeFromDay } from './log.ts'
import { canShare, toDraft } from './share.ts'
import { macros, sourceOf } from './words.ts'
import './food.css'

export function FoodList({ day, on, past = false, onTask }: { day: Day; on: DateKey; past?: boolean; onTask: (task: FoodTask) => void }) {
  const adult = isAdult(useStore().data) // only adults get the photo reader
  const [menu, setMenu] = useState<DotsOpen | null>(null)
  const sum = total(day.foods.map((f) => f.nutrition))
  const loose = { kcal: Math.round(day.kcal - (sum.kcal ?? 0)), protein: Math.round((day.protein - (sum.protein ?? 0)) * 10) / 10 }
  const extra = (['fiber', 'sugar', 'sodium'] as const).filter((k) => sum[k] !== null)

  const itemsFor = (food: Food): DotsItem[] => [
    { name: 'Edit', icon: <Pencil />, onPick: () => onTask({ kind: 'edit', food }) },
    ...(accountsConnected && canShare(food) ? [{ name: 'Add to Food Bank', icon: <BankIcon />, onPick: () => onTask({ kind: 'bank-save', food: toDraft(food), log: false }) }] : []),
    { name: 'Remove', icon: <Trash />, bad: true, onPick: () => removeFromDay(food, on) },
  ]
  const removeLoose = () => undoable('Removed the older calories', () => logOn(on, (d) => ({ kcal: Math.max(0, d.kcal - Math.max(0, loose.kcal)), protein: Math.max(0, Math.round((d.protein - Math.max(0, loose.protein)) * 10) / 10) })))
  return (
    <>
      {day.foods.length === 0 && <p className="empty">{past ? 'No food logged on this day.' : adult ? 'Nothing logged today. Take a photo of your next meal, or type it in.' : 'Nothing logged today. Type in your next meal, or scan its barcode.'}</p>}
      <ul className="rows">
        <AnimatePresence initial={false}>
          {day.foods.map((food) => (
            <motion.li key={food.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={settle}>
              <div className="dots-row">
                <button type="button" className="row" aria-haspopup="dialog" onClick={() => onTask({ kind: 'edit', food })}>
                  <span>
                    <b>{food.name}</b>
                    <small>{macros(food.nutrition) || 'Only calories'}</small>
                    <small>
                      {food.amount ? `${show(food.amount, 0)} ${food.unit}, ${sourceOf(food)}` : sourceOf(food).replace(/^./, (c) => c.toUpperCase())}
                      {food.kcalWorkedOut && ', calories worked out'}
                    </small>
                  </span>
                  <strong>{food.nutrition.kcal === null ? <small>kcal not listed</small> : `${show(food.nutrition.kcal, 0)} kcal`}</strong>
                </button>
                <DotsButton name={food.name} onOpen={(at) => setMenu({ name: food.name, at, items: itemsFor(food) })} />
              </div>
            </motion.li>
          ))}
          {(loose.kcal > 0 || loose.protein > 0) && (
            <motion.li key="loose" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={settle}>
              <div className="dots-row">
                <div className="row">
                  <span>
                    <b>Logged without a name</b>
                    <small>From before Lin kept a list of foods</small>
                  </span>
                  <strong>{loose.kcal > 0 ? `${show(loose.kcal)} kcal` : `${show(loose.protein)} g protein`}</strong>
                </div>
                <DotsButton name="the calories without a name" onOpen={(at) => setMenu({ name: 'Logged without a name', at, items: [{ name: 'Remove', icon: <Trash />, bad: true, onPick: removeLoose }] })} />
              </div>
            </motion.li>
          )}
        </AnimatePresence>
      </ul>
      {extra.length > 0 && (
        <p className="note">
          {extra.map((k, i) => `${i ? k : NUTRIENT[k].name} ${show(sum[k]!, k === 'sodium' ? 0 : 1)} ${NUTRIENT[k].unit}`).join(', ')}, counting only foods that list {extra.length === 1 ? 'it' : 'them'}.
        </p>
      )}
      <DotsMenu open={menu} onClose={() => setMenu(null)} />
    </>
  )
}
