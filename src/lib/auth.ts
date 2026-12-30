import type { SupabaseClient } from '@supabase/supabase-js'

// Both values are safe to have in the browser. The secret key never is, so it must not appear in this project.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const accountsConnected = Boolean(url && key)
export type User = { id: string; name: string; email: string }

let client: Promise<SupabaseClient> | null = null
export function supabase() {
  if (!url || !key) throw new Error('Accounts are not connected yet.')
  // Loaded only when needed, so the first screen opens faster
  // "implicit" lets an email link work in any browser. On iPhone, Mail opens links in Safari, which can't see the installed app's storage.
  client ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key, { auth: { flowType: 'implicit' } }))
  return client
}

type SupabaseUser = { id: string; email?: string; user_metadata: Record<string, unknown> }
const toUser = (u: SupabaseUser): User => ({
  id: u.id,
  email: u.email ?? '',
  name: typeof u.user_metadata.name === 'string' ? u.user_metadata.name : '',
})

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'That email and password don’t match. Check both and try again.',
  email_not_confirmed: 'Confirm your email first. The link is in the message we sent you.',
  user_already_exists: 'That email already has an account. Log in instead.',
  email_exists: 'That email already has an account. Log in instead.',
  weak_password: 'That password is too easy to guess. Try a longer one.',
  same_password: 'That is your current password. Choose a different one.',
  over_email_send_rate_limit: 'Too many emails sent. Wait an hour, then try again.',
  over_request_rate_limit: 'Too many attempts. Wait a few minutes, then try again.',
  email_address_not_authorized: 'This project can’t send email to that address yet. Email sending still needs to be set up.',
}

function check(error: { code?: string; status?: number; name?: string } | null) {
  if (!error) return
  const offline = error.name === 'AuthRetryableFetchError' || !navigator.onLine
  throw new Error(MESSAGES[error.code ?? ''] ?? (offline ? 'No connection. Check your internet and try again.' : 'That didn’t work. Try again in a moment.'))
}

export async function logIn(email: string, password: string) {
  const { error } = await (await supabase()).auth.signInWithPassword({ email, password })
  check(error)
}

// Before something that can't be undone
export async function confirmPassword(email: string, password: string) {
  const { error } = await (await supabase()).auth.signInWithPassword({ email, password })
  if (error?.code === 'invalid_credentials') throw new Error('That password isn’t right, so nothing was deleted.')
  check(error)
}

// Returns true when the person still has to confirm their email
export async function signUp(name: string, email: string, password: string): Promise<boolean> {
  const { data, error } = await (await supabase()).auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo: location.origin },
  })
  check(error)
  return !data.session
}

export async function sendReset(email: string) {
  const { error } = await (await supabase()).auth.resetPasswordForEmail(email, { redirectTo: location.origin })
  check(error)
}

export async function changePassword(password: string) {
  const { error } = await (await supabase()).auth.updateUser({ password })
  check(error)
}

export async function logOut() {
  await (await supabase()).auth.signOut({ scope: 'local' })
}

// Calls back with the logged-in user (or null) now and whenever it changes.
// `resetting` is true when they arrive from a "forgot password" email.
export function watchUser(onChange: (user: User | null, resetting: boolean) => void): () => void {
  let stop = () => {}
  let stopped = false
  supabase().then(
    (sb) => {
      if (stopped) return
      const { data } = sb.auth.onAuthStateChange((event, session) => {
        onChange(session ? toUser(session.user) : null, event === 'PASSWORD_RECOVERY')
      })
      stop = () => data.subscription.unsubscribe()
    },
    () => onChange(null, false),
  )
  return () => {
    stopped = true
    stop()
  }
}
