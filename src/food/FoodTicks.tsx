import { show } from '../lib/number.ts'
import type { Food } from '../lib/store.ts'
import { macros } from './words.ts'
import '../screens/Questions.css'
import './barcode.css'

type Props = { list: { key: string; food: Omit<Food, 'id'> }[]; picked: string[]; label: string; onPicked: (picked: string[]) => void }

export function FoodTicks({ list, picked, label, onPicked }: Props) {
  return (
    <ul className="meal-foods" aria-label={label}>
      {list.map(({ key, food }) => (
        <li key={key}>
          <label className="ask-tick">
            <input type="checkbox" checked={picked.includes(key)} onChange={() => onPicked(picked.includes(key) ? picked.filter((k) => k !== key) : [...picked, key])} />
            <span>
              {food.name}
              <small>{[food.amount && `${show(food.amount, 0)} ${food.unit}`, macros(food.nutrition)].filter(Boolean).join(', ')}</small>
            </span>
            <strong>{food.nutrition.kcal === null ? '–' : show(food.nutrition.kcal, 0)}</strong>
          </label>
        </li>
      ))}
    </ul>
  )
}
