import { AIM_RULES, stepsFor, USUAL, type Aim, type AimRule, type Training } from '../engine/aims.ts'
import { kgAt, LOWEST_BMI, type Body, type Plan } from '../engine/plan.ts'
import { aimFits, canPlan, dreamProblem, noPlan, planFor, type Answers } from './answers.ts'
import { addDays, type DateKey } from './dates.ts'
import { show } from './number.ts'
import { answersOf, weighIns } from './progress.ts'
import { changePlan, dayOf, emptyData, getState, type Auto, type AutoId, type Data, type Reached } from './store.ts'

// The question after a weigh-in, and what its answer changes: formulas.md section 13.13
const LEAST_KCAL = 50 // smaller changes are only noise from the scale
const LEAST_PROTEIN = 5
const MOST_KCAL = 200 // a day at once, while the goal stays the same (section 4.7)

// The answers, when there are enough of them for a plan
export const knownOf = (data: Data): (Answers & Body) | null => {
  const a = answersOf(data)
  return a && canPlan(a) ? a : null
}
// Only for adults without a health reason to leave this to a doctor. null = the questions it needs weren't answered yet
export const asksGoal = (data: Data): boolean | null => {
  if (knownOf(data)) return true
  const a = answersOf(data)
  return a && noPlan(a) ? false : null
}

// What the goal means for training. Without a plan everything stays as usual.
export const ruleOf = (data: Data): AimRule | null => {
  const aim = knownOf(data)?.aim
  return aim ? AIM_RULES[aim] : null
}
export const trainingOf = (data: Data): Training => ruleOf(data) ?? USUAL

const AUTO_IDS: AutoId[] = ['kcal', 'protein', 'steps', 'trainDays']
export const numberOf = (data: Data, id: AutoId) => (id === 'trainDays' ? data.trainDays : data.targets[id])

// The numbers Lin worked out itself. A goal that is something else was set by hand, so it's never changed without asking.
export function autoOf(data: Data): Auto {
  if (data.auto) return data.auto
  const { targets, trainDays } = emptyData()
  const start: Auto = { steps: targets.steps, trainDays }
  const a = knownOf(data)
  if (!a) return { ...start, kcal: targets.kcal, protein: targets.protein }
  if (!a.planned) return start // they chose to keep their own numbers
  // Before the goals had their own rules, building muscle didn't change the numbers
  const up = a.dreamKg !== null && a.dreamKg > a.kg
  const plain: Record<Aim, Aim> = { lose: 'lose', lose_build: 'lose', keep: 'keep', gain: 'gain', gain_build: 'gain', build: up ? 'gain' : 'keep' }
  const plan = planFor({ ...a, aim: a.aim && plain[a.aim] }, a.day)
  return { ...start, kcal: data.tuned?.to ?? plan?.kcal, protein: plan?.protein }
}

// One weigh-in jumps around from water and food, so the plan uses the average of the last 7 days
export function steadyKg(data: Data, today: DateKey): number | null {
  const all = weighIns(data).filter((w) => w.day <= today)
  const week = all.filter((w) => w.day > addDays(today, -7))
  const use = week.length ? week : all.slice(-1)
  return use.length ? Math.round((use.reduce((sum, w) => sum + w.kg, 0) / use.length) * 10) / 10 : null
}

// Goals that can't be picked, because losing more would be underweight
export const tooLight = (a: Pick<Body, 'cm'>, kg: number) => kg - 0.5 < kgAt(LOWEST_BMI, a.cm)

// Whether a new dream weight is needed before this goal makes sense
export const needsDream = (aim: Aim, kg: number, dreamKg: number | null) => aim !== 'keep' && aim !== 'build' && (dreamKg === null || !aimFits(aim, kg, dreamKg))

export function newDreamProblem(a: Pick<Body, 'cm'>, aim: Aim, kg: number, dreamKg: number | null): string | null {
  const wrong = dreamProblem(kg, a.cm, dreamKg)
  if (wrong) return wrong
  if (aimFits(aim, kg, dreamKg)) return null
  return aim === 'lose' || aim === 'lose_build' ? `To lose weight, enter ${show(kg - 0.5)} kg or less.` : `To gain weight, enter ${show(kg + 0.5)} kg or more.`
}

export type Change = { id: AutoId; from: number; to: number; own: boolean } // own = set by hand, so it only changes when they say so
export type Next = { answers: Answers & Body & { aim: Aim }; plan: Plan; changes: Change[]; same: boolean }

export function planAfter(data: Data, aim: Aim, dreamKg: number | null, today: DateKey): Next | null {
  const a = knownOf(data)
  if (!a) return null
  const kg = steadyKg(data, today) ?? a.kg
  const answers = { ...a, kg, aim, dreamKg: dreamKg ?? a.dreamKg, aimDay: today }
  const plan = planFor(answers, today, data.tuned?.scale ?? 1)
  if (!plan) return null
  const same = aim === a.aim && answers.dreamKg === a.dreamKg
  const changes = numbersOf(data, answers, plan).map((c) => {
    if (!same || c.own) return c
    if (c.id === 'kcal') return { ...c, to: Math.abs(c.to - c.from) < LEAST_KCAL ? c.from : Math.min(c.from + MOST_KCAL, Math.max(c.from - MOST_KCAL, c.to)) }
    return c.id === 'protein' && Math.abs(c.to - c.from) < LEAST_PROTEIN ? { ...c, to: c.from } : c
  })
  return { answers, plan, changes, same }
}

export function numbersOf(data: Data, a: Pick<Answers, 'aim'> & Pick<Body, 'age'>, plan: Plan): Change[] {
  const auto = autoOf(data)
  const aim = a.aim ?? 'keep' // no goal yet: the calories are for staying, so the steps and workouts are too
  const to: Record<AutoId, number> = { kcal: plan.kcal, protein: plan.protein, steps: stepsFor(aim, a.age), trainDays: AIM_RULES[aim].workouts }
  return AUTO_IDS.map((id) => ({ id, from: numberOf(data, id), to: to[id], own: numberOf(data, id) !== auto[id] }))
}

// Puts the numbers in place. The ones set by hand stay, unless they are in `also`.
export function takePlan({ answers, changes }: { answers: Answers; changes: Change[] }, also: AutoId[] = []) {
  const taken = changes.filter((c) => !c.own || also.includes(c.id))
  const kcal = taken.find((c) => c.id === 'kcal')
  changePlan((d) => ({
    answers: { ...answers, planned: answers.planned || kcal !== undefined },
    auto: { ...autoOf(d), ...Object.fromEntries(changes.map((c) => [c.id, c.to])) },
    // The scale keeps what it learned. Its own message is old news once the number changed again.
    tuned: d.tuned && kcal ? { ...d.tuned, to: kcal.to, seen: d.tuned.seen || kcal.to !== kcal.from } : d.tuned,
    numbers: Object.fromEntries(taken.map((c) => [c.id, c.to])),
  }))
}

export type Before = Pick<Data, 'answers' | 'auto' | 'tuned' | 'targets' | 'trainDays'> & { reached: Reached }
export const beforePlan = (data: Data = getState().data): Before => ({
  answers: data.answers,
  auto: data.auto,
  tuned: data.tuned,
  targets: data.targets,
  trainDays: data.trainDays,
  reached: { closed: dayOf(data, getState().today).closed, weeks: data.trainWeeks },
})
export const undoPlan = ({ answers, auto, tuned, targets, trainDays, reached }: Before) =>
  changePlan(() => ({ answers, auto, tuned, numbers: { kcal: targets.kcal, protein: targets.protein, steps: targets.steps, trainDays } }), reached)
