import { AnimatePresence, motion } from 'motion/react'
import { NUTRIENT, total } from '../engine/food.ts'
import { settle } from '../lib/motion.ts'
import { show } from '../lib/number.ts'
import { isAdult } from '../lib/progress.ts'
import { useStore, type Day, type Food } from '../lib/store.ts'
import { macros, SOURCE } from './words.ts'
import './food.css'

export function FoodList({ day, past = false, onOpen }: { day: Day; past?: boolean; onOpen: (food: Food) => void }) {
  const adult = isAdult(useStore().data) // only adults get the photo reader
  const sum = total(day.foods.map((f) => f.nutrition))
  const loose = { kcal: Math.round(day.kcal - (sum.kcal ?? 0)), protein: Math.round((day.protein - (sum.protein ?? 0)) * 10) / 10 }
  const extra = (['fiber', 'sugar', 'sodium'] as const).filter((k) => sum[k] !== null)
  return (
    <>
      {day.foods.length === 0 && <p className="empty">{past ? 'No food logged on this day.' : adult ? 'Nothing logged today. Take a photo of your next meal, or type it in.' : 'Nothing logged today. Type in your next meal, or scan its barcode.'}</p>}
      <ul className="rows">
        <AnimatePresence initial={false}>
          {day.foods.map((food) => (
            <motion.li key={food.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={settle}>
              <button type="button" className="row" onClick={() => onOpen(food)}>
                <span>
                  <b>{food.name}</b>
                  <small>{macros(food.nutrition) || 'Only calories'}</small>
                  <small>
                    {food.amount ? `${show(food.amount, 0)} ${food.unit}, ${SOURCE[food.source]}` : SOURCE[food.source].replace(/^./, (c) => c.toUpperCase())}
                    {food.kcalWorkedOut && ', calories worked out'}
                  </small>
                </span>
                <strong>{food.nutrition.kcal === null ? <small>kcal not listed</small> : `${show(food.nutrition.kcal, 0)} kcal`}</strong>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {(loose.kcal > 0 || loose.protein > 0) && (
        <p className="note">
          Also logged earlier without details: {[loose.kcal > 0 && `${show(loose.kcal)} kcal`, loose.protein > 0 && `${show(loose.protein)} g protein`].filter(Boolean).join(', ')}.
        </p>
      )}
      {extra.length > 0 && (
        <p className="note">
          {extra.map((k, i) => `${i ? k : NUTRIENT[k].name} ${show(sum[k]!, k === 'sodium' ? 0 : 1)} ${NUTRIENT[k].unit}`).join(', ')}, counting only foods that list {extra.length === 1 ? 'it' : 'them'}.
        </p>
      )}
    </>
  )
}
