import { EXERCISES, type Muscle } from '../engine/exercises.ts'
import { NOTHING, type Nutrition } from '../engine/food.ts'
import { addDays, toKey } from './dates.ts'
import { emptyData, type Data, type Day, type Food } from './store.ts'

const food = (id: string, name: string, amount: number, unit: Food['unit'], nutrition: Partial<Nutrition>, source: Food['source']): Food => ({ id, name, amount, unit, nutrition: { ...NOTHING, ...nutrition }, source })
const FOODS = [
  food('s1', 'Oatmeal with banana', 320, 'g', { kcal: 340, protein: 10, carbs: 62, fat: 7, fiber: 8, sugar: 17, sodium: 95 }, 'typed'),
  food('s2', 'Chicken rice bowl', 430, 'g', { kcal: 620, protein: 42, carbs: 71, fat: 16, fiber: 5, sugar: 6, sodium: 780 }, 'photo'),
  food('s3', 'Latte', 300, 'ml', { kcal: 180, protein: 10, carbs: 15, fat: 9, fiber: 0, sugar: 14, sodium: 140 }, 'label'),
  food('s4', 'Apple', 190, 'g', { kcal: 100, protein: 0, carbs: 25, fat: 0, fiber: 4, sugar: 19, sodium: 2 }, 'typed'),
]

const START_KG: Record<Muscle, number> = { chest: 45, back: 45, shoulders: 15, biceps: 15, triceps: 20, quads: 60, hamstrings: 40, glutes: 50, calves: 50, core: 30 }
const BODYWEIGHT = ['push_up', 'pull_up', 'plank']

// Made-up numbers for looking around before accounts are connected. Every screen that uses them says so.
export function sampleData(): Data {
  const data = emptyData()
  const today = toKey(new Date())
  const t = data.targets
  for (let ago = 0; ago < 24; ago++) {
    const wave = Math.sin(ago * 1.7)
    const missed = ago === 9 || ago === 16
    const day: Day = {
      kcal: Math.round(1820 + wave * 160),
      protein: Math.round(96 + wave * 12),
      water: missed ? 1250 : 2000 + (ago % 3) * 250,
      steps: Math.round(6800 + wave * 900),
      workout: ago % 2 ? 0 : 25,
      sleep: 7 + (ago % 3) * 0.5 - (ago % 4 === 0 ? 0.5 : 0),
      weight: ago % 2 === 0 ? Math.round((70.2 + ago * 0.05 + wave * 0.25) * 10) / 10 : null,
      foods: [],
      sets: [],
      closed: missed ? [] : ['water'],
    }
    const pick = EXERCISES.filter((_, i) => i % 7 === ago % 7)
    if (ago % 2 === 0) {
      day.sets = pick.flatMap(({ id, main, helpers }) =>
        Array.from({ length: 4 }, (_, s) => ({
          exercise: id,
          main,
          helpers,
          rpe: 8,
          kg: BODYWEIGHT.includes(id) ? null : START_KG[main] - Math.round(ago / 7) * 2.5,
          reps: (id === 'plank' ? 45 : 10) - (s < 2 ? 0 : 1),
        })),
      )
    }
    data.days[addDays(today, -ago)] = day
  }
  Object.assign(data.days[today], { kcal: 1240, protein: 62, foods: FOODS, water: 1500, steps: 5480, workout: 20, sleep: 7.5, closed: [] })
  t.kcal = 2000
  data.goals = [
    { id: 'sample-1', title: 'Stretch for 5 minutes', repeat: { every: 'day' } },
    { id: 'sample-2', title: 'Leg day', repeat: { every: 'week', on: [1, 4] } },
    { id: 'sample-3', title: 'Meal prep', repeat: { every: 'week', on: [] } },
    { id: 'sample-4', title: 'Progress photo', repeat: { every: 'month', on: [1] } },
  ]
  return { ...data, sample: true }
}
