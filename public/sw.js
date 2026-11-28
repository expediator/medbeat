// MedBeat Service Worker — persistent background notifications

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))

// Listen for schedule messages from the app
self.addEventListener('message', e => {
  if (e.data?.type === 'SCHEDULE_DOSES') {
    scheduleDoses(e.data.medicines, e.data.logs)
  }
  if (e.data?.type === 'CANCEL_ALL') {
    // Nothing to cancel for setTimeout-based approach; handled on re-schedule
  }
})

let scheduledTimers = []

function scheduleDoses(medicines, logs) {
  // Clear previous timers (service workers don't have clearTimeout across activations,
  // but we store them and skip if already logged)
  scheduledTimers = []

  const now = new Date()
  const DAY_MAP = ['sun','mon','tue','wed','thu','fri','sat']
  const todayKey = DAY_MAP[now.getDay()]
  const today = now.toISOString().split('T')[0]
  const nowMs = now.getTime()

  for (const med of medicines.filter(m => m.active)) {
    if (!med.days.includes(todayKey)) continue
    for (const time of med.times) {
      const [hh, mm] = time.split(':').map(Number)
      const slotDate = new Date(now)
      slotDate.setHours(hh, mm, 0, 0)
      const msUntil = slotDate.getTime() - nowMs

      if (msUntil < 0) continue // already passed

      const alreadyLogged = logs.some(
        l => l.medicineId === med.id && l.date === today && l.time === time
      )
      if (alreadyLogged) continue

      const timer = setTimeout(() => {
        self.registration.showNotification(`💊 Time for ${med.name}`, {
          body: med.description || `Take your ${med.name} now`,
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          tag: `medbeat-${med.id}-${time}`,
          requireInteraction: true,   // stays until dismissed — the "unremovable" behavior
          vibrate: [200, 100, 200],
          actions: [
            { action: 'took',    title: '✓ Took it' },
            { action: 'snooze',  title: '⏰ 10 min' },
          ],
          data: { medicineId: med.id, time, date: today, medName: med.name },
        })
      }, msUntil)

      scheduledTimers.push(timer)
    }
  }
}

// Handle notification action buttons
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const { action } = e
  const { medicineId, time, date, medName } = e.notification.data || {}

  if (action === 'took') {
    // Broadcast to open app tabs
    e.waitUntil(
      self.clients.matchAll({ type: 'window' }).then(clients => {
        const msg = { type: 'LOG_DOSE', medicineId, time, date, status: 'took' }
        if (clients.length > 0) {
          clients[0].postMessage(msg)
        } else {
          // Store in IndexedDB so app picks it up on next open
          storePendingLog(msg)
        }
      })
    )
  } else if (action === 'snooze') {
    // Re-fire in 10 minutes
    setTimeout(() => {
      self.registration.showNotification(`💊 Snooze: ${medName}`, {
        body: `Reminder: take your ${medName}`,
        icon: '/icon-192.png',
        tag: `medbeat-snooze-${medicineId}-${time}`,
        requireInteraction: true,
        vibrate: [200, 100, 200],
        actions: [
          { action: 'took',   title: '✓ Took it' },
          { action: 'snooze', title: '⏰ 10 min' },
        ],
        data: { medicineId, time, date, medName },
      })
    }, 10 * 60 * 1000)
  } else {
    // Tap on notification body — open app
    e.waitUntil(
      self.clients.matchAll({ type: 'window' }).then(clients => {
        if (clients.length > 0) clients[0].focus()
        else self.clients.openWindow('/')
      })
    )
  }
})

// Minimal IndexedDB helper for offline dose logs
function storePendingLog(log) {
  const req = indexedDB.open('medbeat', 1)
  req.onupgradeneeded = e => e.target.result.createObjectStore('pending', { autoIncrement: true })
  req.onsuccess = e => {
    const db = e.target.result
    db.transaction('pending', 'readwrite').objectStore('pending').add(log)
  }
}
