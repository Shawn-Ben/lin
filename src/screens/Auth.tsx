import { AnimatePresence, motion } from 'motion/react'
import { useId, useState, type FormEvent } from 'react'
import { Dots } from '../components/Dots.tsx'
import { Eye } from '../components/Icons.tsx'
import { Privacy } from '../components/Privacy.tsx'
import { Segmented } from '../components/Segmented.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { Wave } from '../components/Wave.tsx'
import { accountsConnected, changePassword, logIn, sendReset, signUp } from '../lib/auth.ts'
import { call } from '../lib/api.ts'
import { settle } from '../lib/motion.ts'
import { cleanName, LONGEST_NAME, nameProblem, TAKEN } from '../lib/names.ts'
import './Auth.css'

type Mode = 'login' | 'signup' | 'forgot' | 'reset'
type Problem = { field?: 'name' | 'email' | 'password'; text: string }

const TITLE: Record<Mode, string> = {
  login: 'Welcome back',
  signup: 'Create your account',
  forgot: 'Reset your password',
  reset: 'Choose a new password',
}
const ACTION: Record<Mode, [string, string]> = {
  login: ['Log in', 'Logging in…'],
  signup: ['Create account', 'Creating account…'],
  forgot: ['Send reset link', 'Sending…'],
  reset: ['Save password', 'Saving…'],
}
const MIN_PASSWORD = 8

export function Auth({ resetting, onReset, onLookAround }: { resetting: boolean; onReset: () => void; onLookAround: () => void }) {
  const [mode, setMode] = useState<Mode>(resetting ? 'reset' : 'login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [sent, setSent] = useState<string | null>(null)
  const [privacy, setPrivacy] = useState(false)
  const problemId = useId()

  const go = (next: Mode) => {
    setMode(next)
    setProblem(null)
  }

  const findProblem = (): Problem | null => {
    const badName = mode === 'signup' && nameProblem(cleanName(name))
    if (badName) return { field: 'name', text: badName }
    if (mode !== 'reset' && !/^\S+@\S+\.\S+$/.test(email.trim())) return { field: 'email', text: 'Enter a full email address, like name@example.com.' }
    if (mode === 'forgot') return null
    if (!password) return { field: 'password', text: 'Enter your password.' }
    if (mode !== 'login' && password.length < MIN_PASSWORD) return { field: 'password', text: `Use at least ${MIN_PASSWORD} characters for your password.` }
    return null
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const form = e.currentTarget
    const found = findProblem()
    setProblem(found)
    if (found) {
      form.querySelector<HTMLInputElement>(`[name="${found.field}"]`)?.focus()
      return
    }
    if (!accountsConnected) {
      setProblem({ text: 'Accounts aren’t connected yet, so nothing was sent. You can look around with sample data.' })
      return
    }
    setBusy(true)
    try {
      const address = email.trim()
      if (mode === 'login') await logIn(address, password)
      if (mode === 'signup') {
        const chosen = cleanName(name)
        if ((await call<string>('name_status', { wanted: chosen })) === 'taken') {
          setProblem({ field: 'name', text: TAKEN })
          form.querySelector<HTMLInputElement>('[name="name"]')?.focus()
          return
        }
        if (await signUp(chosen, address, password)) setSent(`We sent a link to ${address}. Open it to finish creating your account.`)
      }
      if (mode === 'forgot') {
        await sendReset(address)
        setSent(`If ${address} has an account, a reset link is on its way.`)
      }
      if (mode === 'reset') {
        await changePassword(password)
        onReset()
      }
    } catch (error) {
      setProblem({ text: (error as Error).message })
    } finally {
      setBusy(false)
    }
  }

  const bad = (field: Problem['field']) => (problem?.field === field ? { 'aria-invalid': true, 'aria-describedby': problemId } : {})

  return (
    <main className="auth">
      <Wave />
      <div className="auth-mark">
        <Dots text="LIN" />
        <span className="sr-only">Lin</span>
      </div>

      <div className="auth-form">
        {sent ? (
          <div role="status">
            <h1>Check your email</h1>
            <p className="lead">{sent}</p>
            <button
              type="button"
              className="key block"
              onClick={() => {
                setSent(null)
                go('login')
              }}
            >
              Back to log in
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h1>{TITLE[mode]}</h1>
            {(mode === 'login' || mode === 'signup') && (
              <Segmented
                label="Account"
                value={mode}
                onChange={go}
                options={[
                  { id: 'login', label: 'Log in' },
                  { id: 'signup', label: 'Sign up' },
                ]}
              />
            )}
            {mode === 'forgot' && <p className="lead">We’ll email you a link to set a new one.</p>}

            <AnimatePresence initial={false}>
              {mode === 'signup' && (
                <motion.div key="name" className="grow" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={settle}>
                  <label className="field">
                    <span>Name (friends add you with it)</span>
                    <input name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" spellCheck={false} maxLength={LONGEST_NAME + 6} {...bad('name')} />
                  </label>
                </motion.div>
              )}
              {mode !== 'reset' && (
                <motion.div key="email" className="grow" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={settle}>
                  <label className="field">
                    <span>Email</span>
                    <input name="email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoCapitalize="none" spellCheck={false} {...bad('email')} />
                  </label>
                </motion.div>
              )}
              {mode !== 'forgot' && (
                <motion.div key="password" className="grow" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={settle}>
                  <div className="field">
                    <label className="legend" htmlFor={`${problemId}p`}>
                      Password{mode !== 'login' && ` (${MIN_PASSWORD} or more characters)`}
                    </label>
                    <div className="password">
                      <input
                        id={`${problemId}p`}
                        name="password"
                        type={shown ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        maxLength={72}
                        {...bad('password')}
                      />
                      <button type="button" aria-label="Show password" aria-pressed={shown} onClick={() => setShown(!shown)}>
                        <Eye off={!shown} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="problem" id={problemId} role="alert">
              {problem?.text}
            </p>
            <button type="submit" className="key block" disabled={busy}>
              {ACTION[mode][busy ? 1 : 0]}
            </button>

            <div className="auth-more">
              {mode === 'login' && (
                <button type="button" className="link" onClick={() => go('forgot')}>
                  Forgot password?
                </button>
              )}
              {mode === 'signup' && (
                <button type="button" className="link" onClick={() => setPrivacy(true)}>
                  What Lin saves about you
                </button>
              )}
              {mode === 'forgot' && (
                <button type="button" className="link" onClick={() => go('login')}>
                  Back to log in
                </button>
              )}
              {!accountsConnected && (
                <button type="button" className="key dark block" onClick={onLookAround}>
                  Look around with sample data
                </button>
              )}
            </div>
          </form>
        )}
      </div>
      <Sheet open={privacy} title="Privacy" onClose={() => setPrivacy(false)}>
        <Privacy />
      </Sheet>
    </main>
  )
}
