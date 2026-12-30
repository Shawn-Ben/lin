import { addDays, toKey, weekday, type DateKey } from './dates.ts'
import { describeDay, describeRepeat } from './repeat.ts'
import type { Alarm } from './store.ts'

// Your own reminders. Supabase sends them (supabase/migrations/…_own_reminders.sql), so they arrive while Lin is closed.
export const MOST_ALARMS = 20 // the database sends no more than this
export const LONGEST_ALARM = 60

export const alarmName = (alarm: Pick<Alarm, 'text'>) => alarm.text || 'Time to log your day' // the same words are in public/push.js

// "19:00" the way this phone writes times: "7:00 PM"
export function clock(time: string): string {
  const [h, m] = time.split(':').map(Number)
  return new Date(2026, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export const alarmDays = (days: number[]) => describeRepeat({ every: 'week', on: days })

// The first day it goes off after now
export function nextAlarm({ days, time }: Pick<Alarm, 'days' | 'time'>, now: Date): DateKey | null {
  const today = toKey(now)
  const passed = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` >= time
  for (let i = passed ? 1 : 0; i <= 7; i++) if (days.includes(weekday(addDays(today, i)))) return addDays(today, i)
  return null
}

// "today at 7:00 PM", to use inside a sentence
export function nextInWords(alarm: Pick<Alarm, 'days' | 'time'>, now: Date): string {
  const day = nextAlarm(alarm, now)
  if (!day) return ''
  return `${describeDay(day, toKey(now)).replace(/^To/, 'to')} at ${clock(alarm.time)}`
}
