/**
 * Profile Storage Service for Jobs Wizard (v1 schema)
 */
const STORAGE_KEY_GENERAL = 'jobs.profile.general.v1'
const STORAGE_KEY_SPORTS = 'jobs.profile.sports.v1'

export const getGeneralProfile = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_GENERAL)
    return data ? JSON.parse(data) : null
  } catch {
    return null
  }
}

export const saveGeneralProfile = (profile) => {
  try {
    localStorage.setItem(STORAGE_KEY_GENERAL, JSON.stringify(profile))
    return true
  } catch {
    return false
  }
}

export const clearGeneralProfile = () => {
  try {
    localStorage.removeItem(STORAGE_KEY_GENERAL)
    return true
  } catch {
    return false
  }
}

export const getSportsProfile = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY_SPORTS)
    return data ? JSON.parse(data) : null
  } catch {
    return null
  }
}

export const saveSportsProfile = (profile) => {
  try {
    localStorage.setItem(STORAGE_KEY_SPORTS, JSON.stringify(profile))
    return true
  } catch {
    return false
  }
}

export const clearSportsProfile = () => {
  try {
    localStorage.removeItem(STORAGE_KEY_SPORTS)
    return true
  } catch {
    return false
  }
}

export const getSchemesProfile = () => {
  try {
    const data = localStorage.getItem('schemes.profile.v2')
    return data ? JSON.parse(data) : null
  } catch {
    return null
  }
}
