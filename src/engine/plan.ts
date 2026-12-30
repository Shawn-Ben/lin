// Daily calories and protein: formulas.md sections 2, 4 and 5. plan.test.ts compares it with the approved worked examples.
export type Sex = 'male' | 'female'
export type Activity = 'sedentary' | 'light' | 'active' | 'very_active'
export type Body = { sex: Sex; age: number; cm: number; kg: number; activity: Activity }

const PAL: Record<Activity, number> = { sedentary: 1.5, light: 1.61, active: 1.75, very_active: 2 }

export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2
export const kgAt = (value: number, cm: number) => value * (cm / 100) ** 2
export const LOWEST_BMI = 18.5

export const restingKcal = ({ sex, age, cm, kg }: Body) => 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161)
export const maintenance = (b: Body) => restingKcal(b) * PAL[b.activity]
// % of body weight that is fat, estimated from height, weight, age and sex. Very light bodies fall outside the formula, so it stops at 3%.
export const bodyFat = ({ sex, age, cm, kg }: Pick<Body, 'sex' | 'age' | 'cm' | 'kg'>) =>
  Math.min(65, Math.max(3, 0.14 * age + (sex === 'male' ? 37.31 : 39.96) * Math.log(bmi(kg, cm)) - (sex === 'male' ? 103.94 : 102.01)))

// Hall model (section 2.4). kcal per kg, and days.
const KJ = 1 / 4.184
const RHO_G = 17600 * KJ
const RHO_F = 39500 * KJ
const RHO_L = 7600 * KJ
const C = (10.4 * RHO_L) / RHO_F
const CARBS = 0.5

type Point = { kg: number; fat: number }

// Weight on every day from today on, when eating `kcal` a day.
// `scale` = how much more or less someone turns out to burn than the formula says (section 5.4). 1 = exactly as expected.
export function forecast(b: Body, kcal: number, days: number, scale = 1): Point[] {
  const tdee = maintenance(b) * scale
  const fat0 = (b.kg * bodyFat(b)) / 100
  const cost = (0.9 * tdee - restingKcal(b)) / b.kg
  const change = kcal - tdee
  const carbs0 = CARBS * tdee
  const carbs = CARBS * kcal
  const kG = carbs0 / 0.25
  const weigh = ([F, L, G, water]: number[]) => b.kg + (F - fat0) + L + 3.7 * (G - 0.5) + water
  const slope = (y: number[]) => {
    const [F, L, G, water, adapt] = y
    const dG = (carbs - kG * G * G) / RHO_G
    const lean = C / (C + F)
    const q = (lean * 960 * KJ) / RHO_L + ((1 - lean) * 750 * KJ) / RHO_F
    const base = tdee + 13 * KJ * (F - fat0) + 92 * KJ * L + cost * weigh(y) - cost * b.kg + 0.1 * change + adapt
    const spent = (base + (kcal - RHO_G * dG) * q) / (1 + q)
    const spare = kcal - spent - RHO_G * dG
    return [((1 - lean) * spare) / RHO_F, (lean * spare) / RHO_L, dG, (-3000 * water - 4000 * (1 - carbs / carbs0)) / 3220, (0.14 * change - adapt) / 14]
  }
  const step = (y: number[], k: number[], by: number) => y.map((v, i) => v + by * k[i])
  let y = [fat0, 0, 0.5, 0, 0]
  const out: Point[] = [{ kg: b.kg, fat: fat0 }]
  for (let day = 0; day < days; day++) {
    const k1 = slope(y)
    const k2 = slope(step(y, k1, 0.5))
    const k3 = slope(step(y, k2, 0.5))
    const k4 = slope(step(y, k3, 1))
    y = y.map((v, i) => v + (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6)
    out.push({ kg: weigh(y), fat: y[0] })
  }
  return out
}

// Halves the gap until it finds the border between "no" (low side) and "yes" (high side)
function border(low: number, high: number, rounds: number, yes: (n: number) => boolean) {
  for (let i = 0; i < rounds; i++) {
    const mid = (low + high) / 2
    if (yes(mid)) high = mid
    else low = mid
  }
  return { low, high }
}

// The biggest change in any one week, as % of body weight. The first two weeks are mostly water, so they don't count.
function fastestWeek(points: Point[]) {
  let most = 0
  for (let i = 14; i + 7 < points.length; i++) most = Math.max(most, (Math.abs(points[i].kg - points[i + 7].kg) / points[i].kg) * 100)
  return most
}

export type Profile = 'lean' | 'older' | 'novice_high_bf' | 'novice'
type Limits = { deficit: number; perWeek: number; protein: number; proteinHigh: number }
const LIMITS: Record<Profile, Limits> = {
  lean: { deficit: 0.1, perWeek: 0.5, protein: 2.7, proteinHigh: 3.1 }, // per kg of lean mass, the others per kg of body weight
  older: { deficit: 0.15, perWeek: 0.5, protein: 1.6, proteinHigh: 1.8 },
  novice_high_bf: { deficit: 0.25, perWeek: 1, protein: 1.8, proteinHigh: 2.4 },
  novice: { deficit: 0.2, perWeek: 0.7, protein: 2, proteinHigh: 2.4 },
}
// Training experience isn't asked, so nobody gets the "trained" row of the spec
export function profileOf(b: Body): Profile {
  const fat = bodyFat(b)
  const [lean, high] = b.sex === 'male' ? [12, 20] : [22, 30]
  return fat <= lean ? 'lean' : b.age >= 60 ? 'older' : fat >= high ? 'novice_high_bf' : 'novice'
}

// Losing weight and building muscle at once needs a smaller cut: about the middle of the ranges in section 4.5, and never over 500 kcal a day
const BUILD_CUT: Record<Profile, number> = { lean: 0.05, older: 0.1, novice_high_bf: 0.2, novice: 0.15 }
const MOST_BUILD_CUT = 500
const BUILD_PROTEIN = 2 // g per kg, the top of the range when not eating less (section 4.2)

const FLOOR = 1200 // kcal a day
const MOST_SURPLUS = 0.1
const MOST_GAIN = 0.5 // % a week
const LONGEST = 104 // weeks

export type Flag = 'INTAKE_BELOW_FLOOR' | 'DEFICIT_OVER_CAP' | 'CUT_TOO_BIG_TO_BUILD' | 'RATE_OVER_CAP' | 'SURPLUS_OVER_CAP' | 'TARGET_BEYOND_104_WEEKS' | 'PROJECTED_VERY_LEAN'
export type Plan = {
  maintenance: number
  kcal: number
  protein: number
  asked: number // kcal it would take to make the deadline
  weeks: number | null // null = more than two years
  kgInAYear: number
  flags: Flag[]
}

const ten = (n: number) => Math.round(n / 10) * 10

const leanOf = (b: Body) => b.kg * (1 - bodyFat(b) / 100)

// `building` = gaining muscle is part of the goal
export function stayPlan(b: Body, scale = 1, building = false): Plan {
  const kcal = ten(maintenance(b) * scale)
  return { maintenance: kcal, kcal, protein: Math.round(building ? Math.min(BUILD_PROTEIN * b.kg, 3.1 * leanOf(b)) : 1.6 * b.kg), asked: kcal, weeks: 0, kgInAYear: b.kg, flags: [] }
}

// Calories to go from today's weight to `goal`, never faster than the safe limits allow
export function weightPlan(b: Body, goal: number, weeks: number, scale = 1, building = false): Plan {
  const tdee = maintenance(b) * scale
  const losing = goal < b.kg
  const limits = LIMITS[profileOf(b)]
  const cap = losing ? limits.perWeek : MOST_GAIN
  const cut = losing && building ? Math.min(BUILD_CUT[profileOf(b)], MOST_BUILD_CUT / tdee) : limits.deficit
  const { low, high } = border(tdee - 6000, tdee + 6000, 45, (kcal) => forecast(b, kcal, weeks * 7, scale).at(-1)!.kg > goal)
  const asked = (low + high) / 2

  const flags: Flag[] = []
  if (losing && asked < FLOOR) flags.push('INTAKE_BELOW_FLOOR')
  if ((tdee - asked) / tdee > limits.deficit + 1e-9) flags.push('DEFICIT_OVER_CAP')
  else if (losing && (tdee - asked) / tdee > cut + 1e-9) flags.push('CUT_TOO_BIG_TO_BUILD')
  if ((asked - tdee) / tdee > MOST_SURPLUS + 1e-9) flags.push('SURPLUS_OVER_CAP')
  if (fastestWeek(forecast(b, asked, weeks * 7, scale)) > cap) flags.push('RATE_OVER_CAP')

  let kcal = ten(asked)
  const rushed = flags.length > 0
  let reached: number | null = weeks
  if (rushed) {
    // Everything on tdee's side of `edge` is within the limits
    const edge = losing ? Math.max(FLOOR, tdee * (1 - cut)) : tdee * (1 + MOST_SURPLUS)
    const tooFast = (k: number) => fastestWeek(forecast(b, k, 182, scale)) > cap
    let safe = edge
    if (tooFast(edge)) safe = losing ? border(edge, tdee, 25, (k) => !tooFast(k)).high : border(tdee, edge, 25, tooFast).low
    kcal = (losing ? Math.ceil(safe / 10) : Math.floor(safe / 10)) * 10
    const day = forecast(b, kcal, LONGEST * 7, scale).findIndex((p) => (losing ? p.kg <= goal : p.kg >= goal))
    reached = day < 0 ? null : Math.ceil(day / 7)
    if (reached === null) flags.push('TARGET_BEYOND_104_WEEKS')
  }

  const path = forecast(b, kcal, Math.max(365, (reached ?? LONGEST) * 7), scale)
  const end = path[(reached ?? LONGEST) * 7]
  if (losing && (end.fat / end.kg) * 100 < (b.sex === 'male' ? 12 : 22)) flags.push('PROJECTED_VERY_LEAN')

  const leanKg = leanOf(b)
  const perKg = !losing ? (building ? BUILD_PROTEIN : 1.6) : building || rushed || (tdee - asked) / tdee > 0.15 ? limits.proteinHigh : limits.protein
  const protein = Math.round(Math.min(perKg * (losing && profileOf(b) === 'lean' ? leanKg : b.kg), 3.1 * leanKg))
  return { maintenance: ten(tdee), kcal, protein, asked, weeks: reached, kgInAYear: path[365].kg, flags }
}

// ---- correcting from real weigh-ins (section 5.4) ----
const MOST_OFF = 0.15
export type Weighed = { day: number; kg: number } // day 0 = the first one

// Finds how much someone really burns, compared with the formula: the scale whose forecast fits their weigh-ins best
export function scaleFrom(b: Body, kcal: number, weighed: Weighed[]): number {
  const days = weighed.at(-1)!.day
  let best = { scale: 1, off: Infinity }
  for (let i = -15; i <= 15; i++) {
    const scale = 1 + (i * MOST_OFF) / 15
    const path = forecast({ ...b, kg: weighed[0].kg }, kcal, days, scale)
    const gaps = weighed.map((w) => w.kg - path[w.day].kg)
    const middle = gaps.reduce((a, g) => a + g, 0) / gaps.length // the first weigh-in can be off too, so only the direction counts
    const off = gaps.reduce((a, g) => a + (g - middle) ** 2, 0)
    if (off < best.off) best = { scale, off }
  }
  return best.scale
}
