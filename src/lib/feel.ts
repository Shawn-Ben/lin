import { addDays, type DateKey } from './dates.ts'
import { answersOf } from './progress.ts'
import { dayOf, type Data, type Feeling } from './store.ts'
import { loggedAt } from './treats.ts'

// "How are you feeling?": formulas.md section 6. Tips may help; they never promise anything.
export type Asked = { feeling: Exclude<Feeling, 'good'>; danger: boolean; diabetes: boolean; sleep: number; ateLately: boolean; hour: number; bedtime: string; adult: boolean; care: boolean }
export type Tip = { title: string; text: string }

const ENOUGH_SLEEP = 7
const CAFFEINE_GAP = 8 // hours before bed
const DAYS = 14
const MOST_DAYS = 9

const hours = (time: string) => Number(time.slice(0, 2)) + Number(time.slice(3)) / 60
export const untilBed = (hour: number, bedtime: string) => (hours(bedtime) - hour + 24) % 24

export function tipsFor(a: Asked): Tip[] {
  if (a.danger) return [{ title: 'Get medical help now', text: 'Fainting, chest pain, confusion or trouble breathing needs a doctor right away. Call your local emergency number, or ask someone near you to help.' }]
  const tips: Tip[] = []
  const bed = untilBed(a.hour, a.bedtime)
  const late = bed <= 2 || bed > 20 // close to bedtime, or already past it
  if (a.sleep > 0 && a.sleep < ENOUGH_SLEEP) tips.push({ title: 'Sleep is the most likely reason', text: `You slept ${Math.round(a.sleep * 10) / 10} hours. Most adults need 7 or more. Going to bed earlier tonight does more than any food.` })
  if (late) {
    tips.push({ title: 'It’s about bedtime', text: 'Feeling tired now is normal. Dim the lights, put your phone away and sleep.' })
    return tips
  }
  if (a.diabetes) {
    tips.push({ title: 'Check your blood sugar', text: 'Feeling like this can mean it’s too low or too high. Follow your care plan. Lin leaves out food tips, because your medicine changes what is safe.' })
    return tips
  }
  if (a.ateLately) {
    tips.push({ title: 'Take an easy 10-minute walk', text: 'A dip after a meal is common, and moving a little may help.' })
    tips.push({ title: 'At your next meal', text: 'Eat the protein and vegetables first and the rice or bread last. Pick high-fiber carbs like brown rice, oats or beans, and have fruit together with some protein.' })
  } else tips.push({ title: 'Have a small snack', text: 'Protein plus a high-fiber carb may help. Try yogurt with fruit, a boiled egg and a banana, or an apple with peanut butter.' })
  tips.push({ title: 'Get some bright light', text: 'Go outside or sit by a window for a few minutes. It may help you feel more awake.' })
  if (a.adult && !a.care)
    tips.push(
      bed > CAFFEINE_GAP
        ? { title: 'Coffee or black tea is fine now', text: 'It’s more than 8 hours before you sleep. It helps some people, not everyone.' }
        : { title: 'Skip the coffee', text: 'It’s less than 8 hours before you sleep, and it could cost you tonight’s sleep.' },
    )
  return tips
}

// Tired on most days for two weeks or more is worth a check by a doctor
export function tiredForWeeks(data: Data, today: DateKey): boolean {
  const days = Array.from({ length: DAYS }, (_, i) => addDays(today, -i))
  return days.filter((d) => dayOf(data, d).feels?.some((f) => f.feeling !== 'good')).length >= MOST_DAYS
}

const RECENT = 3 // hours
export function startFrom(data: Data, today: DateKey, now = new Date()) {
  const { foods, sleep } = dayOf(data, today)
  const last = Math.max(0, ...foods.map(loggedAt))
  const a = answersOf(data)
  return { sleep, ateLately: now.getTime() - last < RECENT * 3_600_000, adult: (a?.age ?? 0) >= 18, care: a?.care ?? false }
}
