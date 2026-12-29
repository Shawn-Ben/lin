const CAME_FROM = 'lin.updatedFrom'

export const version = __VERSION__ === 'dev' ? 'Test version' : `Version ${new Date(__VERSION__).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}`

// A hard refresh: throws away the saved copy of the app and loads everything again. What you logged is kept somewhere else and stays.
export async function checkForUpdate() {
  // First make sure the site can be reached. Without internet, the saved copy is all there is.
  const answer = await fetch(`/?check=${Date.now()}`, { cache: 'no-store' }).catch(() => null)
  if (!answer?.ok) throw new Error('Couldn’t reach Lin. Check your internet and try again.')
  const workers = (await navigator.serviceWorker?.getRegistrations().catch(() => [])) ?? []
  await Promise.all(workers.map((w) => w.unregister()))
  if ('caches' in window) await Promise.all((await caches.keys()).map((name) => caches.delete(name)))
  sessionStorage.setItem(CAME_FROM, __VERSION__)
  location.reload()
}

// After that refresh: what to tell the person, once
export function updateResult(): string | null {
  const before = sessionStorage.getItem(CAME_FROM)
  sessionStorage.removeItem(CAME_FROM)
  if (!before) return null
  return before === __VERSION__ ? 'You have the newest version.' : 'Updated to the newest version.'
}
