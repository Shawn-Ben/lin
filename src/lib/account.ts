import { call } from './api.ts'
import { confirmPassword, logOut, supabase } from './auth.ts'
import { turnOffReminder } from './reminders.ts'
import { forgetLook } from '../looks/look.ts'
import { removePicture } from '../looks/picture.ts'
import { showToast } from './toast.ts'

// Removes what this device keeps about one account
function forget(id: string) {
  const mine = [`fitness.${id}`, `lin.sync.${id}`, `lin.bukas.${id}`, `lin.profile.${id}`, `lin.dish.${id}`, `lin.cheers.${id}`, 'lin.rest', 'lin.foods', 'lin.reminder']
  const login = Object.keys(localStorage).filter((k) => /^sb-.+-auth-token/.test(k))
  for (const key of [...mine, ...login]) localStorage.removeItem(key)
}

// Deletes the account and everything in it. There is no way back, so the password is asked for once more.
export async function deleteAccount(password: string) {
  const sb = await supabase()
  const me = (await sb.auth.getSession()).data.session?.user
  if (!me?.email) throw new Error('Log out and in again first, then try once more.')
  await confirmPassword(me.email, password)
  await call('delete_account')
  await clearDevice(me.id)
}

// Logs out and leaves nothing behind. The account is already gone, so no step may stop the next one.
async function clearDevice(id: string) {
  await turnOffReminder().catch(() => {})
  history.replaceState(null, '', location.pathname)
  await logOut().catch(() => {})
  const stuck = (await (await supabase()).auth.getSession().catch(() => null))?.data.session
  forget(id)
  forgetLook()
  await removePicture() // your own photo behind the pages
  if (stuck) location.reload()
}

// When the account was deleted on another device, this one clears itself. Returns whether it did.
export async function clearIfGone(id: string): Promise<boolean> {
  if (!(await call<boolean>('account_gone').catch(() => false))) return false
  await clearDevice(id)
  showToast('This account was deleted, so Lin removed it from this device too')
  return true
}
