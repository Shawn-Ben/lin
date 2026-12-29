import { useEffect, useState, type FormEvent } from 'react'
import { accountsConnected } from '../lib/auth.ts'
import { connectBukas, disconnectBukas, syncBukas, useBukas } from '../lib/bukas.ts'
import { WEEKDAYS, WEEKDAYS_SHORT } from '../lib/dates.ts'
import { blockedPeople, unblock, type Blocked } from '../lib/friends.ts'
import { usesWeight } from '../lib/progress.ts'
import { reminderNow, turnOffReminder, turnOnReminder, type Reminder } from '../lib/reminders.ts'
import { setData, type Data } from '../lib/store.ts'
import { syncNow, useSync } from '../lib/sync.ts'
import { showToast } from '../lib/toast.ts'
import { Ban, Bell, ChevronRight, Cloud, Info, ScaleIcon, Tasks } from './Icons.tsx'
import type { SettingsView } from './settingsViews.ts'
import { SwitchRow } from './Switch.tsx'

type Props = { view: SettingsView; onView: (view: SettingsView) => void; data: Data }

export function Settings({ view, onView, data }: Props) {
  if (view === 'bukas') return <Bukas data={data} />
  if (view === 'blocked') return <BlockedList />
  if (view === 'model') return <Model />
  return <Main onView={onView} data={data} />
}

function Main({ onView, data }: Omit<Props, 'view'>) {
  const bukas = useBukas()
  return (
    <div className="profile">
      {usesWeight(data) && (
        <div className="settings">
          <SwitchRow
            icon={<ScaleIcon />}
            name="Ask me every Saturday"
            about="Shows a weigh-in card. You can still weigh in any day from the + button."
            on={data.weighAsk}
            onChange={(weighAsk) => setData((d) => ({ ...d, weighAsk }))}
          />
          {accountsConnected && <ReminderRow asks={data.weighAsk} />}
        </div>
      )}
      <div className="settings">
        {accountsConnected && <SyncRow />}
        {accountsConnected && (
          <button type="button" className="setting" onClick={() => onView('bukas')}>
            <Tasks />
            <b>
              Bukas
              <small>{bukas.name ? (bukas.status === 'again' ? 'Log in again to keep going' : `Connected as ${bukas.name}`) : 'Show workouts and goals in your task manager'}</small>
            </b>
            <ChevronRight />
          </button>
        )}
        {accountsConnected && (
          <button type="button" className="setting" onClick={() => onView('blocked')}>
            <Ban />
            <b>Blocked people</b>
            <ChevronRight />
          </button>
        )}
        <button type="button" className="setting" onClick={() => onView('model')}>
          <Info />
          <b>About the 3D body</b>
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}

const REMINDER: Record<Reminder, string> = {
  off: 'A notification on Saturdays at 8 in the morning.',
  on: 'On for this device. Saturdays at 8 in the morning.',
  install: 'First add Lin to your Home Screen, then turn this on from there.',
  blocked: 'Notifications are blocked for Lin. Allow them in this device’s settings first.',
  missing: 'This browser can’t show reminders.',
}
function ReminderRow({ asks }: { asks: boolean }) {
  const [now, setNow] = useState<Reminder | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let here = true
    const look = () => void reminderNow().then((r) => here && setNow(r))
    look()
    // Coming back from the phone's settings
    document.addEventListener('visibilitychange', look)
    return () => {
      here = false
      document.removeEventListener('visibilitychange', look)
    }
  }, [])
  const change = async (on: boolean) => {
    setBusy(true)
    try {
      if (on) setNow(await turnOnReminder())
      else {
        await turnOffReminder()
        setNow('off')
      }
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
      name="Remind me on this device"
      about={!asks && now !== 'on' ? 'Turn on the Saturday question first.' : busy ? 'One moment…' : REMINDER[now ?? 'off']}
      on={now === 'on'}
      disabled={busy || (now !== 'on' && (!asks || now !== 'off'))}
      onChange={change}
    />
  )
}

function SyncRow() {
  const { status, waiting, at } = useSync()
  const [busy, setBusy] = useState(false)
  const time = at && new Date(at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  const changes = `${waiting} ${waiting === 1 ? 'change' : 'changes'}`
  return (
    <div className="setting">
      <Cloud />
      <b>
        {status === 'failed' ? 'Can’t reach your account' : waiting ? 'Sending changes' : 'Everything is synced'}
        <small role="status">
          {status === 'failed' ? (waiting ? `${changes} saved here. They go out when there is internet.` : 'Your logs are safe on this device.') : waiting ? `${changes} on the way.` : time ? `Same on all your devices, checked at ${time}.` : 'Checking your account…'}
        </small>
      </b>
      <button
        type="button"
        className="key dark small"
        disabled={busy}
        onClick={() => {
          setBusy(true)
          void Promise.all([syncNow(), new Promise((r) => setTimeout(r, 500))]).then(() => setBusy(false))
        }}
      >
        {busy ? 'Syncing…' : 'Sync now'}
      </button>
    </div>
  )
}

function Bukas({ data }: { data: Data }) {
  const { name, status } = useBukas()
  if (!name || status === 'again') return <BukasLogin again={status === 'again' ? name : null} />
  return <BukasOn data={data} name={name} failed={status === 'failed'} />
}

function BukasLogin({ again }: { again: string | null }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setProblem('')
    try {
      await connectBukas(String(form.get('bukas-name')), String(form.get('bukas-password')))
      showToast('Bukas is connected')
    } catch (error) {
      setProblem((error as Error).message)
      setBusy(false)
    }
  }
  return (
    <form className="profile" onSubmit={submit} noValidate>
      <p className="note">{again ? 'Your Bukas login ended. Log in once more to keep going.' : 'Your workout days, Saturday weigh-in and goals become tasks in Bukas. Tick a goal in one app and it is ticked in the other.'}</p>
      <label className="field">
        <span>Bukas username</span>
        <input name="bukas-name" defaultValue={again ?? ''} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      </label>
      <label className="field">
        <span>Bukas password</span>
        <input name="bukas-password" type="password" autoComplete="off" />
      </label>
      <p className="problem" role="alert">
        {problem}
      </p>
      <button type="submit" className="key block" disabled={busy}>
        {busy ? 'Connecting…' : 'Connect Bukas'}
      </button>
      <p className="note">Lin uses your password once to log in and doesn’t save it. The login stays on this device.</p>
    </form>
  )
}

function BukasOn({ data, name, failed }: { data: Data; name: string; failed: boolean }) {
  const [leaving, setLeaving] = useState(false)
  const [busy, setBusy] = useState(false)
  const plan = data.schedule ?? { days: [], time: '17:00' }
  const toggle = (day: number) => {
    const days = plan.days.includes(day) ? plan.days.filter((d) => d !== day) : [...plan.days, day].sort((a, b) => a - b)
    setData((d) => ({ ...d, schedule: { ...plan, days } }))
  }
  const leave = async (remove: boolean) => {
    setBusy(true)
    try {
      await disconnectBukas(remove)
      showToast('Bukas is disconnected')
    } catch {
      showToast('Couldn’t reach Bukas, so nothing changed. Try again in a moment.')
      setBusy(false)
    }
  }
  return (
    <div className="profile">
      <p className="note">
        Connected as <strong>{name}</strong>. Your goals and Saturday weigh-in are in Bukas under Personal.
      </p>
      {failed && (
        <div className="bukas-problem" role="alert">
          <p>Couldn’t reach Bukas just now. Lin keeps trying.</p>
          <button type="button" className="key dark small" onClick={() => void syncBukas()}>
            Try again
          </button>
        </div>
      )}
      <fieldset className="days">
        <legend>Workout days</legend>
        <div>
          {WEEKDAYS_SHORT.map((label, day) => (
            <button key={label} type="button" className="day-key" aria-pressed={plan.days.includes(day)} aria-label={WEEKDAYS[day]} onClick={() => toggle(day)}>
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Workout time</span>
        <input type="time" value={plan.time} onChange={(e) => e.target.value && setData((d) => ({ ...d, schedule: { ...plan, time: e.target.value } }))} />
      </label>
      <p className="note">{plan.days.length ? 'Logging an exercise on one of these days ticks the workout in Bukas.' : 'Pick the days you train, and they show up in Bukas as Workout.'} Friends you share Workout or Personal with in Bukas can see these too.</p>
      {leaving ? (
        <div className="bukas-leave" role="group" aria-label="Disconnect Bukas">
          <p>What should happen to the tasks Lin put in Bukas?</p>
          <button type="button" className="key dark" disabled={busy} onClick={() => leave(false)}>
            Keep them
          </button>
          <button type="button" className="key" disabled={busy} onClick={() => leave(true)}>
            Remove them
          </button>
        </div>
      ) : (
        <button type="button" className="link danger" onClick={() => setLeaving(true)}>
          Disconnect Bukas
        </button>
      )}
    </div>
  )
}

function BlockedList() {
  const [people, setPeople] = useState<Blocked[] | null>(null)
  const [problem, setProblem] = useState('')
  useEffect(() => {
    blockedPeople().then(setPeople, (e: Error) => setProblem(e.message))
  }, [])
  const free = async (person: Blocked) => {
    try {
      await unblock(person.id)
      setPeople((all) => all?.filter((p) => p.id !== person.id) ?? null)
      showToast(`${person.name} is unblocked`)
    } catch (e) {
      showToast((e as Error).message)
    }
  }
  return (
    <div className="profile">
      <p className="problem" role="alert">
        {problem}
      </p>
      {!people && !problem && <p className="note">Loading…</p>}
      {people?.length === 0 && <p className="note">Nobody. To block someone, open them on the Friends page.</p>}
      {people && people.length > 0 && (
        <>
          <div className="settings">
            {people.map((p) => (
              <div key={p.id} className="setting">
                <b>{p.name}</b>
                <button type="button" className="key dark small" aria-label={`Unblock ${p.name}`} onClick={() => free(p)}>
                  Unblock
                </button>
              </div>
            ))}
          </div>
          <p className="note">They can’t find you or ask to be friends. Unblocking doesn’t make you friends again.</p>
        </>
      )}
    </div>
  )
}

const CODE = 'https://github.com/Shawn-Ben/lin'
const Out = ({ to, children }: { to: string; children: string }) => (
  <a href={to} target="_blank" rel="noreferrer">
    {children}
  </a>
)
function Model() {
  return (
    <div className="profile credits">
      <p>
        The muscles come from <Out to="https://github.com/Z-Anatomy/Models-of-human-anatomy">Z-Anatomy</Out> by Gauthier Kervyn and Kousaku Okubo, shared under <Out to="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Out>.
      </p>
      <p>
        Z-Anatomy is based on <Out to="https://lifesciencedb.jp/bp3d/">BodyParts3D</Out> by the Database Center for Life Science, shared under <Out to="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Out>.
      </p>
      <p>Changes made for Lin: the muscles were joined into one smooth body in ten groups, the head, hands and feet were made plain, and a female, a heavier and a thinner shape were added. The people who made the original didn’t check or approve this version.</p>
      <p>
        Lin’s own body model and code are shared under the same license on <Out to={CODE}>GitHub</Out>.
      </p>
    </div>
  )
}
