// Part of the service worker (see vite.config.ts), so it works while Lin is closed.

// What goes under the title, and where a tap takes you
const about = (id) =>
  id === 'streak'
    ? ['Reach one goal today to keep it going.', 'home']
    : id === 'xp'
      ? ['You haven’t reached one in 6 days. Any goal before tomorrow ends is enough.', 'home']
      : id === 'recap'
        ? ['See your workouts, averages and personal bests.', 'recap']
        : id.startsWith('cheer-')
          ? ['Tap to cheer back.', 'friends']
          : ['Tap to open Lin.', 'home']

self.addEventListener('push', (event) => {
  let sent = null
  try {
    sent = event.data?.json()
  } catch {
    // Not from this version of Lin: the text below still works
  }
  const weekend = [6, 0].includes(new Date().getDay())
  const kind = sent?.kind ?? (weekend ? 'weigh' : 'hello')
  const [title, body, page] =
    kind === 'own'
      ? [sent.text || 'Time to log your day', ...about(sent.id)]
      : kind === 'weigh'
        ? ['Time for your weigh-in', 'Before breakfast works best. It takes a few seconds.', 'workout']
        : ['Notifications are on', 'Lin can now remind you on this device.', 'home']
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/icon-192.png',
      tag: kind === 'own' ? `own-${sent.id}` : kind,
      renotify: true, // the same reminder makes a sound again the next day, even when the old one is still there
      data: { page },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const { page } = event.notification.data
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((open) => {
      if (!open.length) return self.clients.openWindow(`/#${page}`)
      open[0].postMessage({ goTo: page })
      return open[0].focus()
    }),
  )
})
