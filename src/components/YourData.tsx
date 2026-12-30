import { useState, type FormEvent } from 'react'
import { deleteAccount } from '../lib/account.ts'
import { accountsConnected } from '../lib/auth.ts'
import { useBukas } from '../lib/bukas.ts'
import { saveFile, toEverything, toSpreadsheet } from '../lib/export.ts'
import { useProfile } from '../lib/profile.ts'
import { getState, type Data } from '../lib/store.ts'
import { showToast } from '../lib/toast.ts'
import { ChevronRight, DownloadIcon, LockIcon, TableIcon } from './Icons.tsx'
import type { SettingsView } from './settingsViews.ts'

export function YourData({ data, onView }: { data: Data; onView: (view: SettingsView) => void }) {
  const { profile } = useProfile()
  const save = async (kind: 'csv' | 'json') => {
    const { today } = getState()
    const text = kind === 'csv' ? `\uFEFF${toSpreadsheet(data)}` : toEverything(data, profile, today) // the first character tells Excel that ñ and é are fine
    if (await saveFile(`lin-${today}.${kind}`, text, kind === 'csv' ? 'text/csv' : 'application/json')) showToast('Your file is ready')
  }
  return (
    <div className="profile">
      <div className="settings">
        <button type="button" className="setting" onClick={() => onView('privacy')}>
          <LockIcon />
          <b>
            Privacy
            <small>What Lin saves and who can see it</small>
          </b>
          <ChevronRight />
        </button>
      </div>
      <div className="settings">
        <button type="button" className="setting" onClick={() => save('csv')}>
          <TableIcon />
          <b>
            Download as a spreadsheet
            <small>One row for each day, for Excel or Google Sheets</small>
          </b>
        </button>
        <button type="button" className="setting" onClick={() => save('json')}>
          <DownloadIcon />
          <b>
            Download everything
            <small>All your logs, answers and settings in one file</small>
          </b>
        </button>
      </div>
      {accountsConnected && (
        <button type="button" className="link danger" onClick={() => onView('delete')}>
          Delete my account
        </button>
      )}
    </div>
  )
}

export function DeleteAccount() {
  const bukas = useBukas()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const input = e.currentTarget.querySelector('input')
    if (!password) {
      setProblem('Enter your password first.')
      return input?.focus()
    }
    setBusy(true)
    setProblem('')
    try {
      await deleteAccount(password)
      showToast('Your account and everything in it is deleted')
    } catch (error) {
      setProblem((error as Error).message)
      setBusy(false)
      input?.focus()
    }
  }
  return (
    <form className="profile" onSubmit={submit} noValidate>
      <p>This deletes your logs, photo, friends, streak and settings right away. Your other devices clear themselves the next time you open Lin there. Nobody can bring any of it back.</p>
      <p className="note">Want to keep a copy? Go back and download everything first.{bukas.name && ' Tasks that Lin put in Bukas stay there. To remove those too, disconnect Bukas in Settings first.'}</p>
      <label className="field">
        <span>Your password</span>
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          maxLength={72}
          aria-invalid={problem ? true : undefined}
          aria-describedby="delete-problem"
          onChange={(e) => {
            setPassword(e.target.value)
            setProblem('')
          }}
        />
      </label>
      <p className="problem" role="alert" id="delete-problem">
        {problem}
      </p>
      <button type="submit" className="key block delete" disabled={busy}>
        {busy ? 'Deleting…' : 'Delete my account for good'}
      </button>
    </form>
  )
}
