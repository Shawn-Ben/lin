import { call } from './api.ts'
import { accountsConnected, supabase } from './auth.ts'
import { currentDevice, needsInstallGuide } from './install.ts'
import { goTo } from './page.ts'

// Notifications on this device. Each phone or laptop turns on its own. What they are about is the same everywhere (alarms.ts).
export type Reminder = 'off' | 'on' | 'install' | 'blocked' | 'missing'

const FLAG = 'lin.reminder' // stays when "Check for update" throws the subscription away, so it can be made again
const can = () => accountsConnected && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const worker = async () => (can() ? ((await navigator.serviceWorker.getRegistration()) ?? null) : null)
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

export async function reminderNow(): Promise<Reminder> {
  if (accountsConnected && needsInstallGuide(currentDevice())) return 'install' // iPhones only allow it from the Home Screen icon
  const reg = await worker()
  if (!reg) return 'missing'
  if (Notification.permission === 'denied') return 'blocked'
  return localStorage.getItem(FLAG) && Notification.permission === 'granted' && (await reg.pushManager.getSubscription()) ? 'on' : 'off'
}

// Tells the page when notifications were turned on or off somewhere else in the app
const changes = new EventTarget()
export function watchReminder(look: () => void) {
  changes.addEventListener('change', look)
  return () => changes.removeEventListener('change', look)
}

const bytes = (key: string) => Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))

async function subscribe(hello: boolean) {
  const reg = await worker()
  if (!reg) throw new Error('This browser can’t show reminders.')
  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    const { data, error } = await (await supabase()).functions.invoke('remind', { body: { want: 'key' }, timeout: 20_000 })
    if (error || !data?.key) throw new Error('Couldn’t turn it on. Check your internet and try again.')
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(data.key) })
  }
  // With this key only this device can read the message
  const { p256dh, auth } = sub.toJSON().keys ?? {}
  await call('save_device', { address: sub.endpoint, zone: zone(), hello, ...(p256dh && auth && { phone_key: p256dh.replace(/=+$/, ''), phone_secret: auth.replace(/=+$/, '') }) })
}

export async function turnOnReminder(): Promise<Reminder> {
  // Has to come first: iPhones only show the question right after a tap
  const answer = await Notification.requestPermission()
  if (answer !== 'granted') return answer === 'denied' ? 'blocked' : 'off'
  await subscribe(true)
  localStorage.setItem(FLAG, '1')
  changes.dispatchEvent(new Event('change'))
  // Sends one right away, so you can see that it works
  void supabase().then((sb) => sb.functions.invoke('remind', { body: { want: 'send' } })).catch(() => {})
  return 'on'
}

export async function turnOffReminder() {
  localStorage.removeItem(FLAG)
  const sub = await (await worker())?.pushManager.getSubscription()
  if (!sub) return
  await call('remove_device', { address: sub.endpoint }).catch(() => {})
  await sub.unsubscribe()
}

// When the app opens: keeps the reminder alive after an update, and follows you to another time zone
export async function keepReminder() {
  if (localStorage.getItem(FLAG) && can() && Notification.permission === 'granted') await subscribe(false).catch(() => {})
}

// Tapping the reminder while Lin is already open
export function watchReminderTaps() {
  const onMessage = (e: MessageEvent) => {
    const page = e.data?.goTo
    if (page === 'workout' || page === 'home' || page === 'friends') goTo(page)
    else if (page === 'recap') location.hash = page // opens on top of Home
  }
  navigator.serviceWorker?.addEventListener('message', onMessage)
  return () => navigator.serviceWorker?.removeEventListener('message', onMessage)
}
