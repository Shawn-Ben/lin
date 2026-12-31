import { gains, loses, type Aim } from '../engine/aims.ts'
import type { Plan } from '../engine/plan.ts'
import { deadline, monthAfter } from '../lib/answers.ts'
import type { DateKey } from '../lib/dates.ts'
import { show } from '../lib/number.ts'

export const WHY_TRAIN: Record<Aim, string> = {
  lose: 'Short on purpose. Lifting keeps your muscle, and walking does the rest.',
  lose_build: 'A full workout, because you only gain muscle while losing weight if you lift.',
  keep: 'Enough to stay strong.',
  gain: 'Lifting turns more of the extra food into muscle.',
  build: 'A few extra sets, because you want more muscle.',
  gain_build: 'A few extra sets, because you want to get bigger.',
}

// When the dream weight is reached, and why not sooner
export function story(a: { dreamKg: number | null; kg: number }, plan: Plan, today: DateKey): string {
  if (plan.weeks === 0 || a.dreamKg === null) return 'This is about what you burn in a day, so your weight should stay about the same.'
  const { year } = deadline(today)
  const goal = `${show(a.dreamKg)} kg`
  const flags = plan.flags.filter((f) => f !== 'PROJECTED_VERY_LEAN')
  if (!flags.length) return `Eating this much gets you to ${goal} by the end of ${year}.`
  const instead = plan.weeks === null ? `At a safe pace that takes more than two years, so your first stop is ${show(plan.kgInAYear, 0)} kg a year from now.` : `This safer pace gets you there around ${monthAfter(today, plan.weeks)}.`
  const eating = `eating ${show(plan.asked, 0)} kcal a day`
  const asked = !(a.dreamKg < a.kg)
    ? `${eating}, and most of the extra would turn into fat`
    : flags.every((f) => f === 'CUT_TOO_BIG_TO_BUILD' || f === 'TARGET_BEYOND_104_WEEKS')
      ? `${eating}, which is too little to gain muscle at the same time`
      : plan.asked < 800
        ? 'eating far too little to be safe'
        : `eating only ${show(plan.asked, 0)} kcal a day, which is ${plan.asked < 1200 ? 'too little' : 'too fast'} to be safe`
  return `Reaching ${goal} by the end of ${year} would mean ${asked}. ${instead}`
}

// `was` = the goal they had until now
export const dreamAsk = (aim: Aim, was: Aim | null, kg: number, dreamKg: number | null): string => {
  const down = loses(aim)
  if (dreamKg === null) return `Which weight do you want to ${down ? 'get down' : 'get up'} to?`
  const reached = Math.abs(dreamKg - kg) < 0.5 || (was !== null && (down ? loses(was) : gains(was)))
  return reached ? `You reached your dream weight of ${show(dreamKg)} kg. Choose Maintain weight to stay there, or enter a new one.` : `Your dream weight is ${show(dreamKg)} kg, which doesn’t fit this goal. Which weight do you want now?`
}
