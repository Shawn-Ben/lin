import { addDays, daysInMonth, weekday, weekOf, type DateKey } from './dates.ts'
import { usesWeight } from './progress.ts'
import { isDue, nextDue, type Goal, type Repeat } from './repeat.ts'
import { dayOf, isTicked, isWorkout, type Data } from './store.ts'

// Turns workouts, the weigh-in and goals into tasks the way Bukas saves them (newTask in its app.js)
type When = { due: DateKey; repeat: 'daily' | 'days' | 'dates' | 'weekly'; days: number[]; dates: DateKey[]; until: string }
export type Wanted = When & { id: string; name: string; type: 'Workout' | 'Personal'; cat: string; time: string; dur: number }

const pad = (n: number) => String(n).padStart(2, '0')
const sunday0 = (d: number) => (d + 1) % 7 // Lin counts from Monday, Bukas from Sunday
const onDays = (days: number[], today: DateKey): When => ({
  due: Array.from({ length: 7 }, (_, i) => addDays(today, i)).find((d) => days.includes(weekday(d))) ?? today,
  repeat: 'days',
  days: days.map(sunday0).sort((a, b) => a - b),
  dates: [],
  until: '',
})

// Bukas has no "any time this week", so those goals sit on the last day of their week, month or year
const lastDay = (repeat: Repeat, day: DateKey): DateKey => {
  const [y, m] = day.split('-').map(Number)
  return repeat.every === 'week' ? weekOf(day)[6] : repeat.every === 'month' ? `${y}-${pad(m)}-${pad(daysInMonth(y, m))}` : `${y}-12-31`
}
const anyTime = (repeat: Repeat) => repeat.every !== 'day' && repeat.on.length === 0

// The day in Bukas that stands for today's tick, or null when the goal isn't due
export const dayInBukas = (repeat: Repeat, day: DateKey) => (anyTime(repeat) ? lastDay(repeat, day) : isDue(repeat, day) ? day : null)

function whenOf(repeat: Repeat, today: DateKey): When {
  if (repeat.every === 'day') return { due: today, repeat: 'daily', days: [], dates: [], until: '' }
  if (repeat.every === 'week') return onDays(repeat.on.length ? repeat.on : [6], today)
  // The next year, day by day. A new month adds the dates that came closer.
  const start = `${today.slice(0, 7)}-01`
  const dates: DateKey[] = []
  for (let day = start, i = 0; i < 366; i++, day = addDays(day, 1)) if (dayInBukas(repeat, day) === day) dates.push(day)
  if (!dates.length) dates.push(nextDue(repeat, today) ?? today)
  return { due: dates[0], repeat: 'dates', days: [], dates, until: dates.at(-1)! }
}

export const WORKOUT = 'lin-workout'
export const WEIGH = 'lin-weigh-in'
export const idOf = (goal: Goal) => `lin-goal-${goal.id}`

export function wantedTasks(data: Data, today: DateKey): Wanted[] {
  const personal = { type: 'Personal' as const, cat: 'ty:personal', time: '', dur: 0 }
  const out: Wanted[] = []
  if (data.schedule?.days.length) out.push({ id: WORKOUT, name: 'Workout', type: 'Workout', cat: 'ty:workout', time: data.schedule.time, dur: 60, ...onDays(data.schedule.days, today) })
  if (data.weighAsk && usesWeight(data)) out.push({ id: WEIGH, name: 'Weigh in', ...personal, ...onDays([5], today) })
  for (const goal of data.goals) out.push({ id: idOf(goal), name: goal.title.slice(0, 120), ...personal, ...whenOf(goal.repeat, today) })
  return out
}

// Whether something changed that Bukas should know. The first day moves along every day, so it doesn't count.
export const markOf = (task: Wanted) => JSON.stringify({ ...task, due: '' })

// Days of the past two weeks that count as done
export function doneDays(data: Data, today: DateKey, id: string): DateKey[] {
  const past = Array.from({ length: 14 }, (_, i) => addDays(today, -i))
  if (id === WORKOUT) return past.filter((d) => isWorkout(dayOf(data, d)) && data.schedule?.days.includes(weekday(d)))
  if (id === WEIGH) return past.filter((d) => weekday(d) === 5 && [d, addDays(d, 1)].some((x) => dayOf(data, x).weight !== null))
  const goal = data.goals.find((g) => idOf(g) === id)
  if (!goal) return []
  return [...new Set(past.flatMap((d) => (isTicked(data, goal, d) ? [dayInBukas(goal.repeat, d) ?? []].flat() : [])))]
}

export type Tick = { day: DateKey; on: boolean }
// A goal can be ticked in Lin or in Bukas. Whoever changed since the last look wins; `before` is how it was then.
export function settleTick(before: Tick | undefined, day: DateKey, lin: boolean, bukas: boolean): boolean {
  if (before?.day !== day) return lin || bukas
  return lin !== before.on ? lin : bukas
}
