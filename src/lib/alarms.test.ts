import { expect, test } from 'vitest'
import { alarmDays, alarmName, nextAlarm, nextInWords } from './alarms.ts'
import { changed, flatten, unflatten } from './flat.ts'
import { emptyData, upgrade, type Alarm } from './store.ts'

const at = (h: number, m = 0) => new Date(2027, 0, 8, h, m) // a Friday
const every = [0, 1, 2, 3, 4, 5, 6]

test('the next time is later today, tomorrow, or next week', () => {
  expect(nextAlarm({ days: every, time: '19:00' }, at(18, 59))).toBe('2027-01-08')
  expect(nextAlarm({ days: every, time: '19:00' }, at(19))).toBe('2027-01-09') // this minute is already too late
  expect(nextAlarm({ days: [4], time: '07:00' }, at(8))).toBe('2027-01-15')
  expect(nextAlarm({ days: [0, 2], time: '07:00' }, at(6))).toBe('2027-01-11')
  expect(nextAlarm({ days: [], time: '07:00' }, at(6))).toBe(null)
})

test('it reads like a sentence', () => {
  expect(nextInWords({ days: every, time: '19:00' }, at(12))).toMatch(/^today at 7:00.PM$/)
  expect(nextInWords({ days: every, time: '00:05' }, at(12))).toMatch(/^tomorrow at 12:05.AM$/)
  expect(nextInWords({ days: [0], time: '19:30' }, at(12))).toMatch(/^Mon, 11 Jan at 7:30.PM$/)
  expect([alarmDays(every), alarmDays([0, 1, 2, 3, 4]), alarmDays([2])]).toEqual(['Every day', 'Weekdays', 'Every Wednesday'])
  expect(alarmName({ text: '' })).toBe('Time to log your day')
})

test('each reminder syncs on its own, and broken ones are skipped', () => {
  const alarm: Alarm = { id: 'mabc1234x', text: 'Log dinner', days: [0, 4], time: '19:00', on: true }
  const data = { ...emptyData(), alarms: [alarm, { ...alarm, id: 'mabd1234x', on: false }], weighRemind: false }
  expect(unflatten(flatten(data))).toMatchObject({ alarms: data.alarms, weighRemind: false })
  expect(changed(data, { ...data, alarms: [{ ...alarm, time: '20:00' }, data.alarms[1]] })).toEqual(['alarm/mabc1234x'])
  expect(unflatten({ 'alarm/a': { text: 5 }, 'alarm/b': null, 'alarm/c': 'x' }).alarms).toEqual([])
})

test('logs from before reminders existed still open', () => {
  const { alarms: _, weighRemind: __, ...old } = emptyData()
  expect(upgrade(old)).toMatchObject({ alarms: [], weighRemind: true })
})
