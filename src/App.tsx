import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { ToastHost } from './components/ToastHost.tsx'
import { accountsConnected, logOut, watchUser, type User } from './lib/auth.ts'
import { closeBukas, openBukas } from './lib/bukas.ts'
import { forgetFriends } from './lib/friends.ts'
import { openProfile } from './lib/profile.ts'
import { keepReminder, turnOffReminder, watchReminderTaps } from './lib/reminders.ts'
import { sampleData } from './lib/sample.ts'
import { openStore, watchDate } from './lib/store.ts'
import { startSync, stopSync, syncNow } from './lib/sync.ts'
import { showToast } from './lib/toast.ts'
import { updateResult } from './lib/update.ts'
import { Auth } from './screens/Auth.tsx'
import { Shell } from './screens/Shell.tsx'

const GUEST: User = { id: 'guest', name: 'Guest', email: '' }
const GUEST_FLAG = 'fitness.lookingAround'

function openGuest() {
  openStore(GUEST.id, sampleData)
  openProfile(GUEST)
  return GUEST
}
const guestReturning = () => (accountsConnected || !localStorage.getItem(GUEST_FLAG) ? null : openGuest())

export default function App() {
  // undefined = still checking who is logged in
  const [user, setUser] = useState<User | null | undefined>(() => (accountsConnected ? undefined : guestReturning()))
  const [resetting, setResetting] = useState(false)

  useEffect(() => watchDate(), [])
  useEffect(() => watchReminderTaps(), [])
  useEffect(() => {
    const result = updateResult()
    if (result) showToast(result)
  }, [])
  useEffect(() => {
    if (!accountsConnected) return
    let current: string | null = null
    return watchUser((next, fromResetEmail) => {
      if (next && next.id !== current) {
        startSync(next.id, openStore(next.id))
        openProfile(next)
        openBukas(next.id)
        setTimeout(keepReminder, 3000) // not straight away, for the same reason as the first sync
        forgetFriends() // the last person's friends, if someone else was logged in
      }
      if (!next) {
        stopSync()
        closeBukas()
      }
      current = next?.id ?? null
      if (fromResetEmail) setResetting(true)
      setUser(next)
    })
  }, [])

  const lookAround = () => {
    localStorage.setItem(GUEST_FLAG, '1')
    setUser(openGuest())
  }
  const leave = async () => {
    if (user === GUEST) localStorage.removeItem(GUEST_FLAG)
    else {
      // Send what is still waiting, and stop reminders on this device
      await Promise.race([Promise.allSettled([syncNow(), turnOffReminder()]), new Promise((r) => setTimeout(r, 3000))])
      await logOut()
    }
    history.replaceState(null, '', location.pathname) // the next login starts on Home
    setUser(null)
  }

  const screen = user === undefined ? null : user && !resetting ? 'home' : 'auth'
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait" initial={false}>
        {screen && (
          <motion.div key={screen} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.28 }}>
            {screen === 'home' ? (
              <Shell user={user!} onLeave={leave} />
            ) : (
              <Auth key={String(resetting)} resetting={resetting} onReset={() => setResetting(false)} onLookAround={lookAround} />
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <ToastHost />
      <UpdateNotice />
    </MotionConfig>
  )
}

function UpdateNotice() {
  const {
    needRefresh: [ready],
    updateServiceWorker,
  } = useRegisterSW()
  if (!ready) return null
  return (
    <div className="toast" role="status">
      <span>A new version is ready.</span>
      <button type="button" onClick={() => updateServiceWorker(true)}>
        Update
      </button>
    </div>
  )
}
