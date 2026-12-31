import { useState, type FormEvent, type ReactNode } from 'react'
import { stillNeeds } from '../lib/answers.ts'
import type { User } from '../lib/auth.ts'
import { cleanName, LONGEST_NAME } from '../lib/names.ts'
import { openPhoto } from '../lib/photo.ts'
import { changeName, changePhoto, useProfile } from '../lib/profile.ts'
import { answersOf } from '../lib/progress.ts'
import { emptyData, setData, type Data } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { undoOnline } from '../lib/undo.ts'
import { checkForUpdate, version } from '../lib/update.ts'
import { Avatar } from './Avatar.tsx'
import { Cropper } from './Cropper.tsx'
import { CameraIcon, ChevronRight, Gear, Pencil, Refresh, Target, Trash } from './Icons.tsx'
import { Settings } from './Settings.tsx'
import { SETTINGS_BACK, SETTINGS_TITLE, type SettingsView } from './settingsViews.ts'
import { Sheet } from './Sheet.tsx'
import './ProfileSheet.css'

export type ProfileTask = 'menu' | 'name' | SettingsView
type Props = { task: ProfileTask | null; onTask: (task: ProfileTask | null) => void; onAnswers: () => void; user: User; data: Data; onLeave: () => void }

export function ProfileSheet({ task, onTask, ...props }: Props) {
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null)
  const { status } = useProfile()
  const close = () => {
    setPhoto(null)
    onTask(null)
  }
  const [shown, setShown] = useState<ProfileTask>('menu') // keeps its content while it slides away
  if (task && task !== shown) setShown(task)
  const mustName = status === 'needs_name'
  const title = photo ? 'Fit your photo' : shown === 'menu' ? 'Profile' : shown === 'name' ? (mustName ? 'Choose your name' : 'Change name') : SETTINGS_TITLE[shown]
  const back = photo ? () => setPhoto(null) : shown === 'menu' || (shown === 'name' && mustName) ? undefined : () => onTask(shown === 'name' || shown === 'settings' ? 'menu' : (SETTINGS_BACK[shown] ?? 'settings'))
  return (
    <Sheet open={task !== null} title={title} onClose={close} onBack={back}>
      {photo ? (
        <Fit photo={photo} onDone={() => setPhoto(null)} />
      ) : shown === 'name' ? (
        <Name onDone={() => (mustName ? close() : onTask('menu'))} />
      ) : shown === 'menu' ? (
        <Menu {...props} onClose={close} onName={() => onTask('name')} onSettings={() => onTask('settings')} onPhoto={setPhoto} />
      ) : (
        <Settings view={shown} onView={onTask} data={props.data} />
      )}
    </Sheet>
  )
}

type MenuProps = Pick<Props, 'user' | 'data' | 'onLeave' | 'onAnswers'> & { onClose: () => void; onName: () => void; onSettings: () => void; onPhoto: (photo: HTMLCanvasElement) => void }

function Menu({ user, data, onLeave, onAnswers, onClose, onName, onSettings, onPhoto }: MenuProps) {
  const { profile } = useProfile()
  const [problem, setProblem] = useState('')
  const [checking, setChecking] = useState(false)

  const pick = (file: File) => {
    setProblem('')
    openPhoto(file, 1600).then(onPhoto, (e: Error) => setProblem(e.message))
  }
  const removePhoto = async () => {
    const before = profile.photo
    setProblem('')
    try {
      await changePhoto(null)
      showToast('Photo removed', undoOnline(() => changePhoto(before)))
    } catch (e) {
      setProblem((e as Error).message)
    }
  }
  const check = async () => {
    setProblem('')
    setChecking(true)
    try {
      await checkForUpdate()
    } catch (e) {
      setProblem((e as Error).message)
      setChecking(false)
    }
  }
  const startFresh = () => {
    setData(() => emptyData())
    showToast('Sample data cleared', () => setData(() => data))
    onClose()
  }

  return (
    <div className="profile">
      <div className="profile-me">
        <PhotoInput label={profile.photo ? 'Change photo' : 'Add a photo'} className="profile-photo" onPick={pick}>
          <Avatar name={profile.name} photo={profile.photo} size={104} />
          <span className="profile-camera">
            <CameraIcon />
          </span>
        </PhotoInput>
        <div>
          <h3>{profile.name || 'No name yet'}</h3>
          <p className="note">{user.email || 'Looking around without an account'}</p>
        </div>
      </div>

      <p className="problem" role="alert">
        {problem}
      </p>
      <div className="settings">
        <PhotoInput className="setting" onPick={pick}>
          <CameraIcon />
          <b>{profile.photo ? 'Change photo' : 'Add a photo'}</b>
          <ChevronRight />
        </PhotoInput>
        {profile.photo && (
          <button type="button" className="setting" onClick={removePhoto}>
            <Trash />
            <b>Remove photo</b>
          </button>
        )}
        <button type="button" className="setting" onClick={onName}>
          <Pencil />
          <b>Change name</b>
          <ChevronRight />
        </button>
        {!data.sample && (
          <button type="button" className="setting" onClick={onAnswers}>
            <Target />
            <b>
              Your goal and answers
              <small>{!answersOf(data) ? '6 questions, about a minute' : stillNeeds(answersOf(data)!).length ? 'You skipped some of the questions' : 'Weight, height, food and goal'}</small>
            </b>
            <ChevronRight />
          </button>
        )}
        <button type="button" className="setting" onClick={onSettings}>
          <Gear />
          <b>
            Settings
            <small>Theme maker, reminders, Bukas, your data</small>
          </b>
          <ChevronRight />
        </button>
        <button type="button" className={checking ? 'setting checking' : 'setting'} disabled={checking} onClick={check}>
          <Refresh />
          <b>
            {checking ? 'Checking for updates…' : 'Check for update'}
            <small>{version}</small>
          </b>
        </button>
      </div>

      <p className="note">Friends see your name, photo and streak. What you log is saved in your account, and only you can see it.</p>
      {data.sample && (
        <button type="button" className="key block" onClick={startFresh}>
          Clear the sample data
        </button>
      )}
      <button type="button" className="key dark block" onClick={onLeave}>
        {user.email ? 'Log out' : 'Back to log in'}
      </button>
    </div>
  )
}

function PhotoInput({ label, className, onPick, children }: { label?: string; className: string; onPick: (file: File) => void; children: ReactNode }) {
  return (
    <label className={className}>
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={label}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // so picking the same photo again still counts as a change
          if (file) onPick(file)
        }}
      />
      {children}
    </label>
  )
}

function Fit({ photo, onDone }: { photo: HTMLCanvasElement; onDone: () => void }) {
  const before = useProfile().profile.photo
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const save = async (picture: string) => {
    setBusy(true)
    setProblem('')
    try {
      await changePhoto(picture)
      showToast('Photo saved', undoOnline(() => changePhoto(before)))
      onDone()
    } catch (e) {
      setProblem((e as Error).message)
      setBusy(false)
    }
  }
  return <Cropper photo={photo} busy={busy} problem={problem} onSave={save} onCancel={onDone} />
}

function Name({ onDone }: { onDone: () => void }) {
  const { profile, status } = useProfile()
  const wanted = status === 'needs_name' ? profile.name : ''
  const [name, setName] = useState(profile.name)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const input = e.currentTarget.querySelector('input')
    setBusy(true)
    setProblem('')
    try {
      const before = profile.name
      await changeName(name)
      showToast(`Your name is ${cleanName(name)}`, status === 'needs_name' || before === cleanName(name) ? undefined : undoOnline(() => changeName(before)))
      onDone()
    } catch (error) {
      setProblem((error as Error).message)
      setBusy(false)
      input?.focus()
    }
  }
  return (
    <form className="profile" onSubmit={submit} noValidate>
      {status === 'needs_name' && <p className="note">{wanted ? `“${wanted}” is taken or can’t be used. ` : ''}Pick a name that is only yours.</p>}
      <label className="field">
        <span>Name</span>
        <input value={name} maxLength={LONGEST_NAME + 6} autoComplete="nickname" autoCapitalize="words" spellCheck={false} aria-invalid={problem ? true : undefined} aria-describedby="name-problem" onChange={(e) => {
          setName(e.target.value)
          setProblem('')
        }} />
      </label>
      <p className="problem" role="alert" id="name-problem">
        {problem}
      </p>
      <p className="note">Nobody else can have the same name. Capital letters don’t make it different, so “shawn” and “Shawn” are the same.</p>
      <button type="submit" className="key block" disabled={busy}>
        {busy ? 'Saving…' : 'Save name'}
      </button>
    </form>
  )
}
