// Part of the service worker (see vite.config.ts), so it works while Lin is closed. Reminders arrive empty, and the text is written here.
self.addEventListener('push', (event) => {
  const weekend = [6, 0].includes(new Date().getDay())
  event.waitUntil(
    self.registration.showNotification(weekend ? 'Time for your weigh-in' : 'Your Saturday reminder is on', {
      body: weekend ? 'Before breakfast works best. It takes a few seconds.' : 'You’ll hear from Lin on Saturday at 8 in the morning.',
      icon: '/icon-192.png',
      tag: 'weigh-in',
      data: { url: '/#workout' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const { url } = event.notification.data
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((open) => {
      if (!open.length) return self.clients.openWindow(url)
      open[0].postMessage({ goTo: 'workout' })
      return open[0].focus()
    }),
  )
})
