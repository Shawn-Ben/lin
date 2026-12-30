import { gains, loses, type Aim } from '../engine/aims.ts'
import { scale, tidy, total, type Nutrition } from '../engine/food.ts'
import { toCook, type BankFood, type FoodType } from './foodBank.ts'

// Meal ideas from the Food Bank: something with protein, a carb, and a vegetable or fruit, sized to what is left today
export type Part = { food: BankFood; servings: number }
export type Idea = { name: string; parts: Part[]; nutrition: Nutrition }
export type Slot = 'breakfast' | 'main' | 'snack'
export type Wish = { slot: Slot; kcal: number; protein: number; likes: string[]; turn: number; aim?: Aim }

type Role = { types: FoodType[]; servings: number[] }
const PLATE: Record<Slot, Role[]> = {
  breakfast: [
    { types: ['Egg', 'Yogurt', 'Dairy', 'Legumes', 'Seafood'], servings: [1, 1.5, 2, 3] },
    { types: ['Grain', 'Bread', 'Rice'], servings: [0.5, 1, 1.5, 2] },
    { types: ['Fruit'], servings: [1] },
  ],
  main: [
    { types: ['Meat', 'Seafood', 'Grilled', 'Steamed', 'Legumes', 'Egg'], servings: [1, 1.5, 2] },
    { types: ['Rice', 'Noodles', 'Pasta', 'Grain', 'Bread'], servings: [0.5, 1, 1.5, 2] },
    { types: ['Vegetable'], servings: [1, 2] },
  ],
  snack: [
    { types: ['Yogurt', 'Egg', 'Dairy', 'Nuts and seeds', 'Protein'], servings: [0.5, 1, 1.5, 2] },
    { types: ['Fruit'], servings: [1, 1.5] },
  ],
}
// Not something to build a plate around
const LEFT_OUT = /hotdog|bacon|ham\b|butter, salted|egg white|garlic|onion|raisin|date\b|granola|pan dulce|bagel|cheese|mozzarella|flax|chia|potato salad|tamarind/i

// The answers to "What do you usually eat?"
const LIKES: Record<string, (f: BankFood) => boolean> = {
  Pork: (f) => /pork/i.test(f.name),
  Chicken: (f) => /chicken|turkey/i.test(f.name),
  Beef: (f) => /beef|steak/i.test(f.name),
  Seafood: (f) => f.type === 'Seafood',
  Eggs: (f) => f.type === 'Egg',
  Grains: (f) => f.type === 'Grain' || f.type === 'Rice',
  Bread: (f) => f.type === 'Bread',
  Noodles: (f) => f.type === 'Noodles' || f.type === 'Pasta',
  Vegetables: (f) => f.type === 'Vegetable',
  Fruit: (f) => f.type === 'Fruit',
  Dairy: (f) => f.type === 'Dairy' || f.type === 'Yogurt',
  Beans: (f) => f.type === 'Legumes',
}
const likes = (like: string, f: BankFood) => (LIKES[like] ? LIKES[like](f) : like.length > 2 && f.name.toLowerCase().includes(like.toLowerCase()))
const ANIMAL_OR_BEAN = ['Pork', 'Chicken', 'Beef', 'Seafood', 'Eggs', 'Dairy', 'Beans']

// Eating less is easier with a full plate: the bigger serving of vegetables, and not most of the calories from fat (formulas.md section 13.13)
const filling = (sum: Nutrition, greens: number, servings: number[]) => 0.12 * (Math.max(...servings) - greens) + 0.5 * Math.max(0, (9 * (sum.fat ?? 0)) / sum.kcal! - 0.35)

// Eating more is easier with less on the plate: fewer grams (or ml) for the same calories
const heavy = (parts: Part[], sum: Nutrition) => (0.15 * parts.reduce((n, p) => n + p.food.amount! * p.servings, 0)) / sum.kcal!

const short = (f: BankFood) => f.name.split(',')[0]
const listed = (names: string[]) => names.map((n, i) => (i ? n[0].toLowerCase() + n.slice(1) : n)).join(', ').replace(/, ([^,]*)$/, ' and $1')

export function slotAt(hour: number): Slot {
  if (hour >= 4 && hour < 10) return 'breakfast'
  return (hour >= 14.5 && hour < 17) || hour >= 21 || hour < 4 ? 'snack' : 'main'
}

// How many of today's meals are still to come, when they are spread from 7 in the morning to 7 in the evening
export function mealsLeft(hour: number, meals: number, justAte: boolean): number {
  const times = Array.from({ length: meals }, (_, i) => 7 + (i * 12) / (meals - 1))
  return Math.max(1, times.filter((t) => t > hour + (justAte ? 0.5 : -1.5)).length)
}

export function mealIdeas(foods: BankFood[], wish: Wish): Idea[] {
  const usable = foods.filter((f) => f.kcal !== null && f.protein !== null && f.amount !== null && f.kcal >= 5 && f.kcal <= 700 && !LEFT_OUT.test(f.name) && !toCook(f))
  const eats = wish.likes.filter((l) => ANIMAL_OR_BEAN.includes(l) || !LIKES[l])
  const pick = ({ types }: Role, first: boolean) => {
    const all = usable.filter((f) => (types.includes(f.type) && !(wish.slot === 'main' && /oat/i.test(f.name))) || (first && f.type === 'Protein' && wish.slot === 'snack'))
    if (first) {
      // Someone who never ticked pork, meat or fish may not eat it, so the main part only comes from what they did tick
      const theirs = all.filter((f) => eats.some((l) => likes(l, f)))
      return theirs.length ? theirs : all.filter((f) => !LIKES.Pork(f))
    }
    const theirs = all.filter((f) => wish.likes.some((l) => likes(l, f)))
    return theirs.length > 1 ? theirs : all
  }
  const light = wish.aim !== undefined && loses(wish.aim)
  const more = wish.aim !== undefined && gains(wish.aim)
  const [mains, ...sides] = PLATE[wish.slot].map((role, i) => ({ ...role, servings: more && i === 1 ? [...role.servings, 2.5] : role.servings, foods: pick(role, i === 0) }))
  if (!mains.foods.length || sides.some((s) => !s.foods.length)) return []

  const found = mains.foods.map((main, i) => {
    const [a, b] = sides.map((s, k) => s.foods[(i * (3 + 2 * k) + wish.turn * (k + 1)) % s.foods.length])
    let best: { parts: Part[]; nutrition: Nutrition; off: number } | null = null
    for (const m of mains.servings)
      for (const x of sides[0].servings)
        for (const y of b ? sides[1].servings : [0]) {
          const parts = [{ food: main, servings: m }, { food: a, servings: x }, ...(b ? [{ food: b, servings: y }] : [])]
          const sum = total(parts.map((p) => scale(p.food, p.servings)))
          const over = sum.kcal! / wish.kcal - 1
          const off = (over > 0 ? 1.6 * over : -over) + 0.8 * Math.max(0, 1 - sum.protein! / wish.protein) + 0.4 * Math.max(0, sum.protein! / wish.protein - 1.4) + 0.05 * (m + x) + (light ? filling(sum, y, sides.length > 1 ? sides[1].servings : [0]) : 0) + (more ? heavy(parts, sum) : 0)
          if (!best || off < best.off) best = { parts, nutrition: tidy(sum), off }
        }
    return { name: listed(best!.parts.map((p) => short(p.food))), ...best! }
  })
  const good = found.toSorted((x, y) => x.off - y.off)
  const fits = good.filter((x) => x.off < 0.6)
  const from = fits.length >= 3 ? fits : good.slice(0, 3)
  const start = (wish.turn * 3) % from.length
  return [...from.slice(start), ...from.slice(0, start)].slice(0, 3).map(({ name, parts, nutrition }) => ({ name, parts, nutrition }))
}
