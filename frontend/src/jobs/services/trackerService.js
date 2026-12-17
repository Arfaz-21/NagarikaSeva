/**
 * Application Tracker Service for Jobs
 */
const TRACKER_KEY = 'jobs.tracker.v1'
const REMINDERS_KEY = 'jobs.reminders.v1'

const delay = (ms = 50) => new Promise(resolve => setTimeout(resolve, ms))

export const getTrackedJobs = async () => {
  await delay()
  try {
    const data = localStorage.getItem(TRACKER_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

export const addTrackedJob = async (job) => {
  await delay()
  const tracked = await getTrackedJobs()
  if (tracked.some(t => t.jobId === job.jobId)) {
    throw new Error('Job is already being tracked')
  }
  const newEntry = {
    id: Date.now().toString(),
    jobId: job.jobId,
    title: job.title,
    organisation: job.organisation,
    stage: 'interested',
    registrationNumber: '',
    notes: '',
    lastDate: job.lastDate,
    addedAt: new Date().toISOString()
  }
  tracked.push(newEntry)
  localStorage.setItem(TRACKER_KEY, JSON.stringify(tracked))
  return newEntry
}

export const updateTrackedJob = async (id, updates) => {
  await delay()
  const tracked = await getTrackedJobs()
  const index = tracked.findIndex(t => t.id === id)
  if (index === -1) throw new Error('Tracked job not found')
  tracked[index] = { ...tracked[index], ...updates }
  localStorage.setItem(TRACKER_KEY, JSON.stringify(tracked))
  return tracked[index]
}

export const removeTrackedJob = async (id) => {
  await delay()
  const tracked = await getTrackedJobs()
  const filtered = tracked.filter(t => t.id !== id)
  localStorage.setItem(TRACKER_KEY, JSON.stringify(filtered))
  return { success: true }
}

export const getReminders = async () => {
  await delay()
  try {
    const data = localStorage.getItem(REMINDERS_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

export const addReminder = async (reminder) => {
  await delay()
  const reminders = await getReminders()
  reminders.push({ id: Date.now().toString(), ...reminder })
  localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders))
  return reminders
}

export const removeReminder = async (id) => {
  await delay()
  const reminders = await getReminders()
  const filtered = reminders.filter(r => r.id !== id)
  localStorage.setItem(REMINDERS_KEY, JSON.stringify(filtered))
  return { success: true }
}
