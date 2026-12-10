/**
 * Application Tracker Service
 * Persists tracked applications to localStorage
 * All functions return Promises for future backend replacement
 */

const STORAGE_KEY = 'schemes.tracker.v1'
const delay = (ms = 50) => new Promise(resolve => setTimeout(resolve, ms))

const getStored = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

const setStored = (data) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

const validateReferenceId = (id) => {
  if (!id) return true // optional
  return /^[A-Za-z0-9-]{1,40}$/.test(id)
}

export const getTrackedSchemes = async () => {
  await delay()
  return getStored()
}

export const addTrackedScheme = async (scheme) => {
  await delay()
  const tracked = getStored()

  // Check if already tracked
  if (tracked.find(t => t.schemeId === scheme.schemeId)) {
    throw new Error('Scheme already being tracked')
  }

  const newEntry = {
    id: Date.now().toString(),
    schemeId: scheme.schemeId,
    schemeName: scheme.schemeName,
    stage: 'not_started',
    referenceId: '',
    appliedDate: '',
    notes: '',
    addedAt: new Date().toISOString()
  }

  tracked.push(newEntry)
  setStored(tracked)
  return newEntry
}

export const updateTrackedScheme = async (id, updates) => {
  await delay()
  const tracked = getStored()
  const index = tracked.findIndex(t => t.id === id)

  if (index === -1) {
    throw new Error('Tracked scheme not found')
  }

  // Validate reference ID if provided
  if (updates.referenceId !== undefined && !validateReferenceId(updates.referenceId)) {
    throw new Error('Invalid reference ID format. Use letters, numbers, and hyphens only (max 40 chars)')
  }

  tracked[index] = { ...tracked[index], ...updates }
  setStored(tracked)
  return tracked[index]
}

export const removeTrackedScheme = async (id) => {
  await delay()
  const tracked = getStored()
  const filtered = tracked.filter(t => t.id !== id)
  setStored(filtered)
  return { success: true }
}

export const getTrackedSchemeById = async (id) => {
  await delay()
  const tracked = getStored()
  return tracked.find(t => t.id === id) || null
}

export const getTrackedBySchemeId = async (schemeId) => {
  await delay()
  const tracked = getStored()
  return tracked.find(t => t.schemeId === schemeId) || null
}

export const getStages = () => {
  return [
    { value: 'not_started', label: 'Not started' },
    { value: 'documents_ready', label: 'Documents ready' },
    { value: 'applied', label: 'Applied' },
    { value: 'under_review', label: 'Under review' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' }
  ]
}