import { clock } from './alarms.ts'
import { canPlan, noPlan, type Aim } from './answers.ts'
import { addDays, type DateKey } from './dates.ts'
import { show } from './number.ts'
import { answersOf } from './progress.ts'
import { dayOf, latestWeight, type Data } from './store.ts'

// Which supplements are worth it: formulas.md section 9.4. Only ones with strong evidence are suggested, and never as a fat burner.
type Goal = 'muscle' | 'gain' | 'lose'
const GOALS: Record<Aim, Goal[]> = { lose: ['lose'], lose_build: ['lose', 'muscle'], keep: [], gain: ['gain'], build: ['muscle'], gain_build: ['gain', 'muscle'] }

const CAFFEINE = { perKg: 3, most: 400, hoursBeforeBed: 8 }
const DAYS = 7
const LOGGED = 3 // days with food, before the protein gap means anything
const SMALL = 5 // g. A gap this small isn't worth buying powder for

export type Tip = { name: string; dose: string; why: string; notes?: string[] }

// How much protein is missing on an average day. null = not enough logged to tell.
export function proteinGap(data: Data, today: DateKey): number | null {
  const eaten = Array.from({ length: DAYS }, (_, i) => dayOf(data, addDays(today, -i - 1)).protein).filter((g) => g > 0)
  return eaten.length < LOGGED ? null : Math.max(0, Math.round(data.targets.protein - eaten.reduce((a, b) => a + b, 0) / eaten.length))
}

// The last good time for caffeine: "15:00" for a bedtime of 23:00
export function lastCoffee(bedtime: string): string {
  const [h, m] = bedtime.split(':').map(Number)
  return `${String((h + 24 - CAFFEINE.hoursBeforeBed) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

// "unknown" = the questions it needs weren't answered, so Lin can't tell if this is safe. "doctor" = under 18, or a doctor should decide.
export function supplementsFor(data: Data, today: DateKey): { state: 'unknown' | 'doctor' } | { state: 'ok'; tips: Tip[] } {
  const a = answersOf(data)
  if (a && noPlan(a)) return { state: 'doctor' }
  if (!a?.aim || !canPlan(a)) return { state: 'unknown' }
  const goals = GOALS[a.aim]
  const builds = goals.includes('muscle')
  const tips: Tip[] = []

  const missing = proteinGap(data, today)
  if (goals.length)
    tips.push({
      name: 'Protein powder',
      dose: missing === null ? 'Only what food doesn’t cover' : missing > SMALL ? `About ${missing} g of protein a day` : 'You don’t need it',
      why:
        missing === null
          ? 'Log your food for a few days, and Lin can tell you how much protein is missing.'
          : missing > SMALL
            ? `On an average day last week you were ${missing} g under your ${show(data.targets.protein, 0)} g goal. Whey, casein or plant protein can fill that, and so can more eggs, fish, meat or tofu.`
            : 'You already reach your protein goal with food. More on top of that adds nothing.',
      notes: goals.includes('lose') ? ['It protects your muscle while you lose weight. It doesn’t burn fat.'] : undefined,
    })
  if (builds || goals.includes('gain'))
    tips.push({
      name: 'Creatine monohydrate',
      dose: '3 to 5 g a day',
      why: 'The best studied one for strength and muscle. Any time of the day works.',
      notes: [
        'Expect 1 to 2 kg of extra water weight at first. That isn’t fat.',
        'Log it as a food the first time. Lin then leaves out 2 weeks of weigh-ins when it checks your calorie goal.',
      ],
    })
  if (goals.includes('lose')) {
    const kg = latestWeight(data) ?? a.kg
    tips.push({
      name: 'Caffeine',
      dose: `About ${Math.min(CAFFEINE.most, Math.round((CAFFEINE.perKg * kg) / 10) * 10)} mg, 30 to 60 minutes before training`,
      why: 'It helps you train harder. It isn’t a fat burner.',
      notes: [`Never more than ${CAFFEINE.most} mg in a whole day, with coffee, tea, cola and energy drinks counted.`, `Not after ${clock(lastCoffee(data.bedtime))}, because you go to bed around ${clock(data.bedtime)}.`],
    })
  }
  if (goals.includes('gain'))
    tips.push({ name: 'Mass gainer', dose: 'Only if eating enough is hard', why: 'These are just convenient calories. They count toward your daily goal like any food, and normal food works just as well.' })
  if (builds)
    tips.push(
      { name: 'HMB', dose: '1.5 to 3 g a day', why: 'It mostly helps people who are new to training.' },
      { name: 'Essential amino acids', dose: 'Only without enough protein', why: 'They add little once you reach your protein goal.' },
    )
  return { state: 'ok', tips }
}

export const MIXED = [
  { name: 'BCAAs', why: 'The results are mixed, and protein from food already has them.' },
  { name: 'Citrulline', why: 'The results are limited or mixed.' },
  { name: 'Phosphatidic acid and ATP', why: 'The results are limited or mixed.' },
]
export const SKIP = [
  { name: 'Fat burner blends', why: 'The review doesn’t rate blends. Two common ingredients, carnitine and CLA, have little or no proof.' },
  { name: 'Testosterone boosters', why: 'Tribulus, ZMA and D-aspartic acid have little or no proof.' },
  { name: 'Glutamine', why: 'Little or no proof that it builds muscle.' },
]
