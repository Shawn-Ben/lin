import { useEffect, useState, type FormEvent } from 'react'
import { MOST_ALARMS } from '../lib/alarms.ts'
import { accountsConnected } from '../lib/auth.ts'
import { connectBukas, disconnectBukas, syncBukas, useBukas } from '../lib/bukas.ts'
import { WEEKDAYS, WEEKDAYS_SHORT } from '../lib/dates.ts'
import { blockAgain, blockedPeople, unblock, type Blocked } from '../lib/friends.ts'
import { usesWeight } from '../lib/progress.ts'
import { minutes } from '../lib/restTimer.ts'
import { LightOrDark, OwnColors, PictureForm, PresetForm, ThemeMaker } from '../looks/ThemeMaker.tsx'
import type { Preset } from '../looks/looks.ts'
import { setData, type Alarm, type Data, type Rest } from '../lib/store.ts'
import { syncNow, useSync } from '../lib/sync.ts'
import { showToast } from '../lib/toast.ts'
import { undoable, undoOnline } from '../lib/undo.ts'
import { Ban, Bell, Brush, ChevronRight, Cloud, Info, LockIcon, ScaleIcon, Tasks, TimerIcon } from './Icons.tsx'
import { Privacy } from './Privacy.tsx'
import { AlarmForm, Reminders, StreakForm } from './Reminders.tsx'
import type { SettingsView } from './settingsViews.ts'
import { Stepper } from './Stepper.tsx'
import { SwitchRow } from './Switch.tsx'
import { DeleteAccount, YourData } from './YourData.tsx'

type Props = { view: SettingsView; onView: (view: SettingsView) => void; data: Data }

export function Settings({ view, onView, data }: Props) {
  const [alarm, setAlarm] = useState<Alarm | null>(null) // the one being changed; null = a new one
  const open = (alarm: Alarm | null) => {
    setAlarm(alarm)
    onView('reminder')
  }
  const [preset, setPreset] = useState<Preset | null>(null) // the one being changed; null = a new one
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null) // just picked; null = the one that is on
  const [own, setOwn] = useState<'theme' | 'gothic' | 'binary'>('theme')
  const theme = () => onView('theme')
  if (view === 'theme')
    return (
      <ThemeMaker
        data={data}
        onPreset={(p) => {
          setPreset(p)
          onView('preset')
        }}
        onPhoto={(p) => {
          setPhoto(p)
          onView('picture')
        }}
        onColor={(what) => {
          setOwn(what)
          onView('own-colors')
        }}
      />
    )
  if (view === 'preset') return <PresetForm preset={preset} data={data} onDone={theme} />
  if (view === 'own-colors') return <OwnColors what={own} onDone={theme} />
  if (view === 'picture') return <PictureForm photo={photo} onDone={theme} />
  if (view === 'reminders') return <Reminders data={data} onOpen={open} onStreak={() => onView('streak')} />
  if (view === 'reminder') return <AlarmForm alarm={alarm} full={data.alarms.length >= MOST_ALARMS} onDone={() => onView('reminders')} />
  if (view === 'streak') return <StreakForm data={data} onDone={() => onView('reminders')} />
  if (view === 'rest') return <RestSettings rest={data.rest} />
  if (view === 'bukas') return <Bukas data={data} />
  if (view === 'blocked') return <BlockedList />
  if (view === 'data') return <YourData data={data} onView={onView} />
  if (view === 'privacy') return <Privacy />
  if (view === 'delete') return <DeleteAccount />
  if (view === 'model') return <Model />
  return <Main onView={onView} data={data} />
}

function Main({ onView, data }: Omit<Props, 'view'>) {
  const bukas = useBukas()
  return (
    <div className="profile">
      <LightOrDark />
      <div className="settings">
        <button type="button" className="setting" onClick={() => onView('theme')}>
          <Brush />
          <b>
            Theme maker
            <small>Style, font, colors and background</small>
          </b>
          <ChevronRight />
        </button>
      </div>
      <div className="settings">
        {accountsConnected && (
          <button type="button" className="setting" onClick={() => onView('reminders')}>
            <Bell />
            <b>
              Reminders
              <small>Choose the time and the days</small>
            </b>
            <ChevronRight />
          </button>
        )}
        <button type="button" className="setting" onClick={() => onView('rest')}>
          <TimerIcon />
          <b>
            Rest timer
            <small>{data.rest.on ? `${minutes(data.rest.big)} after big lifts, ${minutes(data.rest.small)} after others` : 'Off'}</small>
          </b>
          <ChevronRight />
        </button>
        {usesWeight(data) && (
          <SwitchRow
            icon={<ScaleIcon />}
            name="Ask me every Saturday"
            about="Shows a weigh-in card. You can still weigh in any day from the + button."
            on={data.weighAsk}
            onChange={(weighAsk) => undoable(weighAsk ? 'Lin asks you every Saturday' : 'Lin won’t ask on Saturdays', () => setData((d) => ({ ...d, weighAsk })), { steps: 'weighAsk' })}
          />
        )}
      </div>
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
        <button type="button" className="setting" onClick={() => onView('data')}>
          <LockIcon />
          <b>
            Your data
            <small>Privacy, download, delete your account</small>
          </b>
          <ChevronRight />
        </button>
        <button type="button" className="setting" onClick={() => onView('model')}>
          <Info />
          <b>About the 3D body</b>
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}

const rest = (said: string, change: Partial<Rest>) => undoable(said, () => setData((d) => ({ ...d, rest: { ...d.rest, ...change } })), { steps: `rest ${Object.keys(change)}` })
function RestSettings({ rest: { on, big, small } }: { rest: Rest }) {
  return (
    <div className="profile">
      <div className="settings">
        <SwitchRow icon={<TimerIcon />} name="Rest timer" about="Starts by itself when you tick a finished set." on={on} onChange={(on) => rest(`Rest timer ${on ? 'on' : 'off'}`, { on })} />
      </div>
      {on && (
        <>
          <Stepper label="After big lifts" value={big} min={30} max={600} step={15} unit="sec" onChange={(big) => rest(`${minutes(big)} after big lifts`, { big })} />
          <Stepper label="After smaller ones" value={small} min={30} max={600} step={15} unit="sec" onChange={(small) => rest(`${minutes(small)} after smaller ones`, { small })} />
          <p className="note">Big lifts use several muscles at once, like squats, presses and rows. They need a longer break than a curl or a calf raise.</p>
          <p className="note">A website can’t ring while the phone is locked, so Lin keeps the screen on until the break is over.</p>
        </>
      )}
    </div>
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
      showToast('Bukas is connected', undoOnline(() => disconnectBukas(true)))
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
    undoable('Workout days saved', () => setData((d) => ({ ...d, schedule: { ...plan, days } })), { steps: 'schedule days' })
  }
  const leave = async (remove: boolean) => {
    setBusy(true)
    try {
      showToast('Bukas is disconnected', undoOnline(await disconnectBukas(remove)))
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
        <input type="time" value={plan.time} onChange={(e) => {
          const time = e.target.value
          if (time) undoable('Workout time saved', () => setData((d) => ({ ...d, schedule: { ...plan, time } })), { steps: 'schedule time' })
        }} />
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
      const back = async () => {
        await blockAgain(person.id)
        setPeople((all) => all && [...all.filter((p) => p.id !== person.id), person])
      }
      showToast(`${person.name} is unblocked`, undoOnline(back))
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
      <p>Changes made for Lin: the muscles were joined into one smooth body, sorted into ten groups and 25 single muscles, the head, hands and feet were made plain, and a female, a heavier and a thinner shape were added. The people who made the original didn’t check or approve this version.</p>
      <p>
        Lin’s own body model and code are shared under the same license on <Out to={CODE}>GitHub</Out>.
      </p>
    </div>
  )
}
