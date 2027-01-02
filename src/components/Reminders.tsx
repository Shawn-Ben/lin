import { useEffect, useState, type FormEvent } from 'react'
import { alarmDays, alarmName, clock, LONGEST_ALARM, MOST_ALARMS, nextInWords } from '../lib/alarms.ts'
import { WEEKDAYS, WEEKDAYS_SHORT } from '../lib/dates.ts'
import { newId } from '../lib/id.ts'
import { usesWeight } from '../lib/progress.ts'
import { reminderNow, turnOffReminder, turnOnReminder, watchReminder, type Reminder } from '../lib/reminders.ts'
import { getState, setData, type Alarm, type Data } from '../lib/store.ts'
import { currentToast, showToast } from '../lib/toast.ts'
import { takeBack, undoable, undoOnline } from '../lib/undo.ts'
import { Bell, Flame, Plus } from './Icons.tsx'
import { SwitchRow } from './Switch.tsx'
import './Reminders.css'

const putAlarm = (alarm: Alarm) =>
  setData((d) => ({ ...d, alarms: d.alarms.some((a) => a.id === alarm.id) ? d.alarms.map((a) => (a.id === alarm.id ? alarm : a)) : [...d.alarms, alarm] }))

const WEIGH = '08:00' // the same hours are in the database
const RECAP = '19:00'

export function Reminders({ data, onOpen, onStreak }: { data: Data; onOpen: (alarm: Alarm | null) => void; onStreak: () => void }) {
  const { alarms } = data
  const row = (a: Alarm) => (
    <li key={a.id} className={a.on ? 'alarm' : 'alarm off'}>
      <button type="button" className="alarm-open" onClick={() => onOpen(a)}>
        <strong>{clock(a.time)}</strong>
        <b>{alarmName(a)}</b>
        <small>{alarmDays(a.days)}</small>
      </button>
      <Toggle name={`${alarmName(a)}, ${clock(a.time)}`} on={a.on} onChange={(on) => undoable(`${alarmName(a)} is ${on ? 'on' : 'off'}`, () => putAlarm({ ...a, on }), { steps: `alarm ${a.id}` })} />
    </li>
  )
  const rows = alarms.map((a) => ({ time: a.time, row: row(a) }))
  // The ones that Lin has by itself. People whose doctor should set their goals only get the recap, and the database checks that too.
  if (usesWeight(data) && data.weighAsk)
    rows.push({
      time: WEIGH,
      row: (
        <li key="weigh" className={data.weighRemind ? 'alarm' : 'alarm off'}>
          <div className="alarm-open">
            <strong>{clock(WEIGH)}</strong>
            <b>Weigh-in</b>
            <small>Every Saturday, unless you already weighed in</small>
          </div>
          <Toggle name="Weigh-in" on={data.weighRemind} onChange={(weighRemind) => undoable(`Weigh-in reminder is ${weighRemind ? 'on' : 'off'}`, () => setData((d) => ({ ...d, weighRemind })), { steps: 'weighRemind' })} />
        </li>
      ),
    })
  if (usesWeight(data))
    rows.push({
      time: data.streakTime,
      row: (
        <li key="streak" className={data.streakRemind ? 'alarm' : 'alarm off'}>
          <button type="button" className="alarm-open" onClick={onStreak}>
            <strong>{clock(data.streakTime)}</strong>
            <b>Streak warning</b>
            <small>Only when your streak is about to end</small>
          </button>
          <Toggle name="Streak warning" on={data.streakRemind} onChange={(streakRemind) => undoable(`Streak warning is ${streakRemind ? 'on' : 'off'}`, () => setData((d) => ({ ...d, streakRemind })), { steps: 'streakRemind' })} />
        </li>
      ),
    })
  if (usesWeight(data))
    rows.push({
      time: data.streakTime,
      row: (
        <li key="xp" className={data.xpRemind ? 'alarm' : 'alarm off'}>
          <div className="alarm-open">
            <strong>{clock(data.streakTime)}</strong>
            <b>XP warning</b>
            <small>A day before a week without a goal costs you XP</small>
          </div>
          <Toggle name="XP warning" on={data.xpRemind} onChange={(xpRemind) => undoable(`XP warning is ${xpRemind ? 'on' : 'off'}`, () => setData((d) => ({ ...d, xpRemind })), { steps: 'xpRemind' })} />
        </li>
      ),
    })
  rows.push({
    time: RECAP,
    row: (
      <li key="recap" className={data.recapRemind ? 'alarm' : 'alarm off'}>
        <div className="alarm-open">
          <strong>{clock(RECAP)}</strong>
          <b>Weekly recap</b>
          <small>Every Sunday, when you logged something that week</small>
        </div>
        <Toggle name="Weekly recap" on={data.recapRemind} onChange={(recapRemind) => undoable(`Weekly recap reminder is ${recapRemind ? 'on' : 'off'}`, () => setData((d) => ({ ...d, recapRemind })), { steps: 'recapRemind' })} />
      </li>
    ),
  })
  rows.sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0))
  return (
    <div className="profile">
      <div className="settings">
        <DeviceRow />
      </div>
      <ul className="settings alarms">{rows.map((r) => r.row)}</ul>
      <div className="settings">
        <SwitchRow
          icon={<Flame lit={data.cheerRemind} />}
          name="Cheers from friends"
          about={`Once a day per friend, between ${clock('07:00')} and ${clock('22:00')}`}
          on={data.cheerRemind}
          onChange={(cheerRemind) => undoable(`Notifications for cheers are ${cheerRemind ? 'on' : 'off'}`, () => setData((d) => ({ ...d, cheerRemind })), { steps: 'cheerRemind' })}
        />
      </div>
      {alarms.length < MOST_ALARMS ? (
        <button type="button" className="key block" onClick={() => onOpen(null)}>
          <Plus /> Add reminder
        </button>
      ) : (
        <p className="note">You have {MOST_ALARMS} reminders, which is the most Lin can send. Delete one to add another.</p>
      )}
      <p className="note">Your reminders are the same on all your devices. Notifications are turned on for each phone or laptop separately.</p>
    </div>
  )
}

function Toggle({ name, on, onChange }: { name: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" className="alarm-switch" role="switch" aria-checked={on} aria-label={name} onClick={() => onChange(!on)}>
      <span className="switch" aria-hidden="true" />
    </button>
  )
}

const ABOUT: Record<Reminder, string> = {
  off: 'Off. Turn this on to get your reminders here.',
  on: 'On. Reminders come in even when Lin is closed.',
  install: 'First add Lin to your Home Screen, then turn this on from there.',
  blocked: 'Notifications are blocked for Lin. Allow them in this device’s settings first.',
  missing: 'This browser can’t show notifications.',
}
function DeviceRow() {
  const [now, setNow] = useState<Reminder | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let here = true
    const look = () => void reminderNow().then((r) => here && setNow(r))
    look()
    // Coming back from the phone's settings
    document.addEventListener('visibilitychange', look)
    const stop = watchReminder(look)
    return () => {
      here = false
      stop()
      document.removeEventListener('visibilitychange', look)
    }
  }, [])
  const put = async (on: boolean) => {
    if (!on) await turnOffReminder()
    const next = on ? await turnOnReminder() : 'off'
    setNow(next)
    return next
  }
  const change = async (on: boolean) => {
    setBusy(true)
    try {
      const next = await put(on)
      if (!on || next === 'on') showToast(`Notifications are ${on ? 'on' : 'off'} for this device`, undoOnline(() => put(!on)))
    } catch (e) {
      showToast((e as Error).message)
      setNow(await reminderNow())
    } finally {
      setBusy(false)
    }
  }
  return (
    <SwitchRow
      icon={<Bell />}
      name="Notify me on this device"
      about={busy ? 'One moment…' : now ? ABOUT[now] : 'Checking this device…'}
      on={now === 'on'}
      disabled={busy || (now !== 'on' && now !== 'off')}
      onChange={change}
    />
  )
}

export function StreakForm({ data, onDone }: { data: Data; onDone: () => void }) {
  const [time, setTime] = useState(data.streakTime)
  const save = (e: FormEvent) => {
    e.preventDefault()
    undoable(`Streak warning at ${clock(time)}`, () => setData((d) => ({ ...d, streakTime: time, streakRemind: true })))
    onDone()
  }
  return (
    <form className="profile" onSubmit={save} noValidate>
      <p className="note">You get this one only when yesterday had a goal you reached and today doesn’t have one yet. Reach any goal before this time and it stays quiet.</p>
      <label className="field">
        <span>Time</span>
        <input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} />
      </label>
      <p className="note">Pick a time that still leaves you an hour or two before bed.</p>
      <button type="submit" className="key block">
        Save time
      </button>
    </form>
  )
}

export function AlarmForm({ alarm, full, onDone }: { alarm: Alarm | null; full: boolean; onDone: () => void }) {
  const [text, setText] = useState(alarm?.text ?? '')
  const [time, setTime] = useState(alarm?.time ?? '19:00')
  const [days, setDays] = useState(alarm?.days ?? [0, 1, 2, 3, 4, 5, 6])
  const [problem, setProblem] = useState('')

  const toggle = (day: number) => {
    setProblem('')
    setDays(days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b))
  }
  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!days.length) return setProblem('Pick at least one day.')
    if (!alarm && full) return onDone() // another device added the last one in the meantime
    const next: Alarm = { id: alarm?.id ?? newId(), text: text.trim(), days, time, on: true }
    // The very first time, the phone asks for permission. That has to start right from this tap.
    const first = 'Notification' in window && Notification.permission === 'default' ? turnOnReminder() : reminderNow()
    const before = getState().data
    putAlarm(next)
    const takeIt = takeBack(before)
    let undone = false
    const back = () => {
      undone = true
      takeIt()
    }
    const mine = `reminder ${next.id}`
    showToast('Reminder saved', back, mine)
    onDone()
    // Asking the phone can take a while. What it says only shows when nothing newer is on screen.
    const device = await first.catch(() => 'off' as Reminder)
    const shown = currentToast()
    if (undone || (shown && shown.steps !== mine)) return
    showToast(device === 'on' ? `Next one: ${nextInWords(next, new Date())}` : 'Reminder saved. This device doesn’t have notifications on yet.', back, mine)
  }
  const remove = () => {
    if (!alarm) return
    undoable('Reminder deleted', () => setData((d) => ({ ...d, alarms: d.alarms.filter((a) => a.id !== alarm.id) })))
    onDone()
  }
  return (
    <form className="profile" onSubmit={save} noValidate>
      <label className="field">
        <span>What should it say?</span>
        <input value={text} maxLength={LONGEST_ALARM} placeholder="Log my dinner" autoComplete="off" onChange={(e) => setText(e.target.value)} />
      </label>
      <label className="field">
        <span>Time</span>
        <input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} />
      </label>
      <fieldset className="days">
        <legend>Days</legend>
        <div>
          {WEEKDAYS_SHORT.map((label, day) => (
            <button key={label} type="button" className="day-key" aria-pressed={days.includes(day)} aria-label={WEEKDAYS[day]} onClick={() => toggle(day)}>
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="problem" role="alert">
        {problem}
      </p>
      {days.length > 0 && (
        <p className="note">
          {alarmDays(days)} at {clock(time)}, in the time zone you’re in.
        </p>
      )}
      <button type="submit" className="key block">
        Save reminder
      </button>
      {alarm && (
        <button type="button" className="link danger" onClick={remove}>
          Delete this reminder
        </button>
      )}
    </form>
  )
}
