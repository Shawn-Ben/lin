import { scaleFrom } from '../engine/plan.ts'
import { canPlan, planFor } from './answers.ts'
import { addDays, fromKey, type DateKey } from './dates.ts'
import { answersOf, weighIns } from './progress.ts'
import { autoOf } from './newPlan.ts'
import { setData, setTarget, type Data, type Tuned } from './store.ts'

// The calorie goal corrects itself from the scale: formulas.md section 5.4.
// The formula guesses what you burn. After 4 weeks of weigh-ins and food logs, your own weight says how far off that guess is.
const DAYS = 28
const WEIGH_INS = 4
const LOGGED = 0.7 // part of the days that need food logged
const REAL_DAY = 600 // kcal. Less than this is a day someone forgot to finish logging
const HALF = 0.5 // one weigh-in a week jumps around, so each correction goes halfway
const MOST = 200 // kcal a day at once (section 4.7)
const LEAST = 50

const gap = (a: DateKey, b: DateKey) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000)

export type Check = { need: 'weigh' | 'food' | 'time'; days: number } | { fix: Tuned } | null

// null = nothing to correct: no plan, or the person set their own goal
export function checkGoal(data: Data, today: DateKey): Check {
  const a = answersOf(data)
  if (!a?.planned || !canPlan(a)) return null
  const scale = data.tuned?.scale ?? 1
  if (data.targets.kcal !== data.tuned?.to && data.targets.kcal !== autoOf(data).kcal) return null

  // Creatine adds water weight for about two weeks, which isn't food
  const creatine = Object.keys(data.days).filter((d) => data.days[d].foods.some((f) => /creatine/i.test(f.name))).sort()[0]
  const since = [data.tuned?.day ?? '', a.day, creatine ? addDays(creatine, 14) : ''].filter((d) => d <= today).sort().at(-1)!
  const all = weighIns(data).filter((w) => w.day >= since && w.day <= today)
  const span = all.length ? gap(all[0].day, all.at(-1)!.day) : 0
  if (span < DAYS) return { need: 'time', days: DAYS - gap(all[0]?.day ?? today, today) }
  if (all.length < WEIGH_INS) return { need: 'weigh', days: 0 }

  const eaten = Array.from({ length: span }, (_, i) => data.days[addDays(all[0].day, i)]?.kcal ?? 0).filter((k) => k >= REAL_DAY)
  if (eaten.length < span * LOGGED) return { need: 'food', days: Math.ceil(span * LOGGED) - eaten.length }

  const body = { ...a, kg: all.at(-1)!.kg }
  const real = scaleFrom(body, eaten.reduce((x, k) => x + k, 0) / eaten.length, all.map((w) => ({ day: gap(all[0].day, w.day), kg: w.kg })))
  const next = Math.round((scale + (real - scale) * HALF) * 1000) / 1000
  const from = data.targets.kcal
  // The plan is made again with what you really burn, so all its limits still count
  const wanted = planFor(body, today, next)!.kcal
  // Stays the same when the change is small, or when it wouldn't come from what you burn
  const to = Math.max(1200, Math.min(from + MOST, Math.max(from - MOST, wanted)))
  return { fix: { day: today, from, to: Math.abs(to - from) < LEAST || (to < from) !== (next < scale) || Math.abs(next - scale) < 0.01 ? from : to, scale: next, seen: false } }
}

// A quick look first, because the full check is slow and most days there is nothing to do
export function fixFor(data: Data, today: DateKey): Tuned | null {
  const all = weighIns(data)
  if (all.length < WEIGH_INS || gap(all[0].day, all.at(-1)!.day) < DAYS || (data.tuned && gap(data.tuned.day, today) < DAYS)) return null
  const check = checkGoal(data, today)
  return check && 'fix' in check ? check.fix : null
}

export function applyFix(fix: Tuned) {
  // Nothing worth changing: remember what was learned and look again in 4 weeks
  setData((d) => ({ ...d, auto: { ...autoOf(d), kcal: fix.to }, tuned: { ...fix, seen: fix.to === fix.from } }))
  if (fix.to !== fix.from) setTarget('kcal', fix.to)
}
export const closeFix = () => setData((d) => ({ ...d, tuned: d.tuned && { ...d.tuned, seen: true } }))
export function undoFix(fix: Tuned) {
  setTarget('kcal', fix.from)
  setData((d) => ({ ...d, auto: { ...autoOf(d), kcal: fix.from }, tuned: d.tuned && { ...d.tuned, to: fix.from, scale: 1, seen: true } }))
}
